// Endpoint Radar - Background Service Worker
// Captures network requests and manages endpoint storage per tab

const state = {
  capturing: {},    // tabId -> boolean
  endpoints: {},    // tabId -> Set of "METHOD url"
};

// URL patterns to include
const INCLUDE_PATTERNS = [
  /\/api\//i,
  /\/graphql/i,
  /\/v\d+\//i,
  /\/auth\//i,
  /\/rest\//i,
  /\/webhook/i,
  /\/oauth/i,
];

// Extensions to exclude (static assets)
const EXCLUDE_EXTENSIONS = /\.(css|js|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot|map|webp|mp4|mp3|pdf)(\?|$)/i;

// Content types to exclude
const EXCLUDE_TYPES = ["stylesheet", "image", "font", "media"];

function isApiEndpoint(url) {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname;

    // Exclude static assets
    if (EXCLUDE_EXTENSIONS.test(path)) return false;

    // Include if matches any API pattern
    if (INCLUDE_PATTERNS.some((p) => p.test(path))) return true;

    // Include JSON endpoints
    if (url.includes("format=json") || url.includes("content-type=json")) return true;

    // Include if it looks like an API path (has segments, no file extension)
    if (/^\/[a-z0-9_-]+\/[a-z0-9_-]+/i.test(path) && !/\.\w{2,4}$/.test(path)) return true;

    return false;
  } catch {
    return false;
  }
}

function normalizeUrl(url) {
  try {
    const parsed = new URL(url);
    // Remove query params and hash for deduplication
    let path = parsed.pathname;
    // Trim trailing slash
    if (path.length > 1 && path.endsWith("/")) {
      path = path.slice(0, -1);
    }
    return parsed.origin + path;
  } catch {
    return url;
  }
}

function addEndpoint(tabId, method, url) {
  if (!state.endpoints[tabId]) {
    state.endpoints[tabId] = new Set();
  }
  const normalized = normalizeUrl(url);
  const entry = `${method.toUpperCase()} ${normalized}`;
  state.endpoints[tabId].add(entry);
}

// Listen for network requests
chrome.webRequest.onCompleted.addListener(
  (details) => {
    if (details.tabId < 0) return;
    if (!state.capturing[details.tabId]) return;
    if (EXCLUDE_TYPES.includes(details.type)) return;

    if (isApiEndpoint(details.url)) {
      addEndpoint(details.tabId, details.method, details.url);
    }
  },
  { urls: ["<all_urls>"] }
);

// Also capture requests that errored (still valid endpoints)
chrome.webRequest.onErrorOccurred.addListener(
  (details) => {
    if (details.tabId < 0) return;
    if (!state.capturing[details.tabId]) return;
    if (EXCLUDE_TYPES.includes(details.type)) return;

    if (isApiEndpoint(details.url)) {
      addEndpoint(details.tabId, details.method || "GET", details.url);
    }
  },
  { urls: ["<all_urls>"] }
);

// Handle messages from popup and content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const tabId = message.tabId || (sender.tab && sender.tab.id);

  switch (message.action) {
    case "toggleCapture": {
      const isCapturing = !state.capturing[message.tabId];
      state.capturing[message.tabId] = isCapturing;
      if (isCapturing && !state.endpoints[message.tabId]) {
        state.endpoints[message.tabId] = new Set();
      }
      // If starting capture, trigger content script extraction
      if (isCapturing) {
        chrome.tabs.sendMessage(message.tabId, { action: "extractEndpoints" }).catch(() => {});
      }
      sendResponse({ capturing: isCapturing });
      break;
    }

    case "getState": {
      const endpoints = state.endpoints[message.tabId]
        ? Array.from(state.endpoints[message.tabId])
        : [];
      sendResponse({
        capturing: !!state.capturing[message.tabId],
        endpoints,
      });
      break;
    }

    case "clearEndpoints": {
      if (state.endpoints[message.tabId]) {
        state.endpoints[message.tabId].clear();
      }
      sendResponse({ success: true });
      break;
    }

    case "endpointsFromContent": {
      // Endpoints extracted by content script (JS + HTML)
      if (tabId && state.capturing[tabId] && message.endpoints) {
        message.endpoints.forEach((ep) => {
          addEndpoint(tabId, ep.method || "GET", ep.url);
        });
      }
      sendResponse({ success: true });
      break;
    }

    default:
      sendResponse({ error: "Unknown action" });
  }

  return true; // Keep message channel open for async response
});

// Clean up when tab is closed
chrome.tabs.onRemoved.addListener((tabId) => {
  delete state.capturing[tabId];
  delete state.endpoints[tabId];
});
