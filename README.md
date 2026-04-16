# Endpoint Radar

A Chrome extension that detects and logs all API endpoints in real-time while you browse. Built for pentesters, developers, and security researchers.

Modern SPAs (React, Next.js, etc.) hide endpoints inside dynamic API calls, JS bundles, and authenticated flows — traditional crawlers miss these. Endpoint Radar catches them all.

<img width="3022" height="1164" alt="image" src="https://github.com/user-attachments/assets/4b9ef7c3-b99a-43c7-8ebc-76a868675303" />

<img width="3024" height="1164" alt="image" src="https://github.com/user-attachments/assets/80dc8f64-dad7-42e6-a057-e9a3d360a3d8" />

## Features

- **Network Capture** — Intercepts all XHR/fetch requests and logs URL + method
- **JS Extraction** — Scans inline and external JavaScript files for hidden API paths
- **HTML Extraction** — Pulls endpoints from form actions, links, and data attributes
- **Deduplication** — Normalizes URLs (strips query params, trailing slashes) and shows unique endpoints only
- **Start/Stop Control** — Toggle capture on and off per tab
- **Copy to Clipboard** — One-click copy of all discovered endpoints
- **Dark UI** — Clean, scrollable popup with color-coded HTTP methods

## Installation

1. Clone or download this repository
2. Open `chrome://extensions/` in Chrome
3. Enable **Developer mode** (top-right toggle)
4. Click **Load unpacked**
5. Select the `endpoint-extenstion` folder

The Endpoint Radar icon will appear in your toolbar.

## Usage

1. Navigate to any website
2. Click the Endpoint Radar icon
3. Click **Start Capture**
4. Browse the site — endpoints appear in real-time
5. Click **Copy** to copy all endpoints to clipboard
6. Click **Clear** to reset, or **Stop Capture** to pause

## What Gets Captured

**Included patterns:**
- `/api/*`
- `/graphql`
- `/v1/*`, `/v2/*`, etc.
- `/auth/*`, `/rest/*`, `/oauth/*`, `/webhook/*`

**Excluded:**
- Static assets (images, CSS, fonts, media)
- Analytics/tracking scripts

## Project Structure

```
endpoint-extenstion/
├── manifest.json      # Manifest V3 configuration
├── background.js      # Service worker — network request capture
├── content.js         # Content script — JS & HTML extraction
├── popup.html         # Extension popup markup
├── popup.css          # Dark theme styles
├── popup.js           # Popup logic & rendering
└── icons/
    ├── icon16.png
    ├── icon48.png
    └── icon128.png
```

## Architecture

| Component | Role |
|-----------|------|
| **Background Script** | Listens to `chrome.webRequest` events, stores endpoints per tab in memory |
| **Content Script** | Scans page DOM for form actions, links, and JS files containing API paths |
| **Popup UI** | Displays deduplicated endpoints with method badges, provides controls |

## Roadmap

- [ ] Export endpoints as JSON/CSV
- [ ] Save to backend (Supabase)
- [ ] Status code tracking
- [ ] Endpoint diffing between sessions

## License

MIT
