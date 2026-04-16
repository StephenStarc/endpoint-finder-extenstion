// Endpoint Radar - Content Script
// Extracts endpoints from JS files and HTML elements

const ENDPOINT_PATTERNS = [
  // Explicit API paths in strings
  /['"`](\/(?:api|v\d+|graphql|auth|rest|oauth|webhook)\/[^\s'"`<>{}]*?)['"`]/g,
  // Fetch/axios calls with URL strings
  /(?:fetch|axios|\.get|\.post|\.put|\.patch|\.delete)\s*\(\s*['"`](\/[^\s'"`<>{}]+?)['"`]/g,
  // Full HTTP URLs pointing to APIs
  /['"`](https?:\/\/[^\s'"`<>{}]+?\/(?:api|v\d+|graphql|auth|rest)\/[^\s'"`<>{}]*?)['"`]/g,
];

function extractEndpointsFromText(text) {
  const endpoints = new Set();

  for (const pattern of ENDPOINT_PATTERNS) {
    // Reset regex lastIndex
    pattern.lastIndex = 0;
    let match;
    while ((match = pattern.exec(text)) !== null) {
      let url = match[1];
      // Clean up the URL
      url = url.replace(/['"`]+$/, "").trim();
      if (url.length > 1 && url.length < 500) {
        endpoints.add(url);
      }
    }
  }

  return endpoints;
}

function extractFromHTML() {
  const endpoints = [];

  // Extract from form actions
  document.querySelectorAll("form[action]").forEach((form) => {
    const action = form.getAttribute("action");
    if (action && action.startsWith("/")) {
      endpoints.push({ method: form.method?.toUpperCase() || "GET", url: action });
    }
  });

  // Extract from links that look like API endpoints
  document.querySelectorAll("a[href]").forEach((link) => {
    const href = link.getAttribute("href");
    if (href && /\/(?:api|v\d+|graphql|auth|rest|oauth)\//i.test(href)) {
      endpoints.push({ method: "GET", url: href });
    }
  });

  // Extract from data attributes
  document.querySelectorAll("[data-url], [data-endpoint], [data-api]").forEach((el) => {
    const url = el.getAttribute("data-url") || el.getAttribute("data-endpoint") || el.getAttribute("data-api");
    if (url) {
      endpoints.push({ method: "GET", url });
    }
  });

  return endpoints;
}

function extractFromScripts() {
  const endpoints = [];

  // Scan inline scripts
  document.querySelectorAll("script:not([src])").forEach((script) => {
    const text = script.textContent;
    if (text) {
      const found = extractEndpointsFromText(text);
      found.forEach((url) => endpoints.push({ method: "GET", url }));
    }
  });

  // Scan external scripts by fetching their content
  const scriptUrls = [];
  document.querySelectorAll("script[src]").forEach((script) => {
    const src = script.getAttribute("src");
    if (src && !src.includes("analytics") && !src.includes("gtag") && !src.includes("facebook")) {
      try {
        const fullUrl = new URL(src, window.location.origin).href;
        // Only fetch same-origin scripts to avoid CORS issues
        if (fullUrl.startsWith(window.location.origin)) {
          scriptUrls.push(fullUrl);
        }
      } catch {
        // Invalid URL, skip
      }
    }
  });

  // Fetch and scan external scripts
  const fetchPromises = scriptUrls.map((url) =>
    fetch(url)
      .then((res) => res.text())
      .then((text) => {
        const found = extractEndpointsFromText(text);
        found.forEach((ep) => endpoints.push({ method: "GET", url: ep }));
      })
      .catch(() => {})
  );

  return Promise.all(fetchPromises).then(() => endpoints);
}

async function extractAll() {
  const htmlEndpoints = extractFromHTML();
  const jsEndpoints = await extractFromScripts();

  const allEndpoints = [...htmlEndpoints, ...jsEndpoints];

  if (allEndpoints.length > 0) {
    // Convert relative URLs to full URLs
    const resolved = allEndpoints.map((ep) => {
      try {
        const fullUrl = new URL(ep.url, window.location.origin).href;
        return { method: ep.method, url: fullUrl };
      } catch {
        return ep;
      }
    });

    chrome.runtime.sendMessage({
      action: "endpointsFromContent",
      endpoints: resolved,
    });
  }
}

// Listen for extraction requests from background
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === "extractEndpoints") {
    extractAll().then(() => sendResponse({ done: true }));
    return true;
  }
});
