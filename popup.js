// Endpoint Radar - Popup Script

const toggleBtn = document.getElementById("toggleBtn");
const clearBtn = document.getElementById("clearBtn");
const copyBtn = document.getElementById("copyBtn");
const endpointList = document.getElementById("endpointList");
const countEl = document.getElementById("count");
const domainEl = document.getElementById("domain");

let currentTabId = null;
let isCapturing = false;

// Get current tab
async function getCurrentTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

// Render endpoints in the list
function renderEndpoints(endpoints) {
  const count = endpoints.length;
  countEl.textContent = `${count} endpoint${count !== 1 ? "s" : ""}`;

  if (count === 0) {
    endpointList.innerHTML = `<div class="empty-state">${
      isCapturing
        ? '<span class="capturing-indicator"></span>Listening... Browse the site to discover endpoints.'
        : 'Click "Start Capture" and browse the site to discover endpoints.'
    }</div>`;
    return;
  }

  // Sort: group by method, then alphabetical
  endpoints.sort((a, b) => a.localeCompare(b));

  endpointList.innerHTML = endpoints
    .map((ep) => {
      const spaceIdx = ep.indexOf(" ");
      const method = ep.substring(0, spaceIdx);
      const url = ep.substring(spaceIdx + 1);

      // Show path only (strip origin if same as current page)
      let displayUrl = url;
      try {
        const parsed = new URL(url);
        displayUrl = parsed.pathname;
      } catch {
        // Keep as-is
      }

      return `<div class="endpoint-item">
        <span class="method method-${method.toLowerCase()}">${method}</span>
        <span class="endpoint-url" title="${url}">${displayUrl}</span>
      </div>`;
    })
    .join("");
}

// Update the UI state
function updateUI(capturing, endpoints = []) {
  isCapturing = capturing;

  if (capturing) {
    toggleBtn.textContent = "Stop Capture";
    toggleBtn.className = "btn btn-stop";
  } else {
    toggleBtn.textContent = "Start Capture";
    toggleBtn.className = "btn btn-start";
  }

  renderEndpoints(endpoints);
}

// Send message to background
function sendMessage(action, extra = {}) {
  return chrome.runtime.sendMessage({ action, tabId: currentTabId, ...extra });
}

// Initialize popup
async function init() {
  const tab = await getCurrentTab();
  if (!tab) return;

  currentTabId = tab.id;

  // Show current domain
  try {
    const url = new URL(tab.url);
    domainEl.textContent = url.hostname;
  } catch {
    domainEl.textContent = "";
  }

  // Get current state
  const state = await sendMessage("getState");
  updateUI(state.capturing, state.endpoints);

  // Poll for updates while popup is open
  setInterval(async () => {
    const state = await sendMessage("getState");
    updateUI(state.capturing, state.endpoints);
  }, 1000);
}

// Toggle capture
toggleBtn.addEventListener("click", async () => {
  const response = await sendMessage("toggleCapture");
  const state = await sendMessage("getState");
  updateUI(state.capturing, state.endpoints);
});

// Clear endpoints
clearBtn.addEventListener("click", async () => {
  await sendMessage("clearEndpoints");
  const state = await sendMessage("getState");
  updateUI(state.capturing, state.endpoints);
});

// Copy all endpoints to clipboard
copyBtn.addEventListener("click", async () => {
  const state = await sendMessage("getState");
  if (state.endpoints.length === 0) return;

  const text = state.endpoints.join("\n");
  await navigator.clipboard.writeText(text);

  copyBtn.textContent = "Copied!";
  setTimeout(() => {
    copyBtn.textContent = "Copy";
  }, 1500);
});

init();
