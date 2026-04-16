Chrome Extension – Endpoint Finder
🧠 Product Name

Endpoint Radar (working name)

🎯 Objective

Build a Chrome extension that:

Detects and logs all API endpoints a user interacts with while browsing a website
Works for both authenticated and non-authenticated sessions
Helps developers and pentesters map application surface area
👤 Target Users
🛡️ Pentesters
👨‍💻 Developers debugging APIs
🔍 Security researchers
🧩 Core Problem

Modern apps (React, Next.js, SPAs) hide endpoints inside:

dynamic API calls
JS bundles
authenticated flows

👉 Traditional crawlers miss these.

💡 Solution

A Chrome extension that:

Hooks into browser traffic
Extracts endpoints in real-time
Displays them in a clean UI
⚙️ Core Features (MVP)
1. 🔥 Network Endpoint Capture (Primary Feature)
Description:

Capture all outgoing requests from the browser tab.

Data captured:
URL
Method (GET, POST, etc.)
Status code (optional later)
Filtering:

Include:

/api/
/graphql
/v1/, /v2/
/auth/

Exclude:

images
CSS
fonts
2. 📜 JS Endpoint Extraction
Description:

Scan loaded JavaScript files for hidden endpoints.

Method:
Fetch JS files
Regex match endpoints
3. 🧾 HTML Endpoint Extraction
Description:

Extract endpoints from:

forms (action)
links (href)
4. 📊 Endpoint List UI
Description:

Extension popup displays:

GET  /api/user
POST /api/login
GET  /graphql
Features:
Unique endpoints only (deduplicated)
Scrollable list
5. 🧠 Deduplication Engine
Logic:
Use Set()
Normalize URLs:
remove query params
trim trailing /
6. ⏯️ Start / Stop Capture
UX:
Click extension icon → start capture
Click again → stop
🚫 Out of Scope (for MVP)
❌ AI vulnerability detection
❌ Backend storage
❌ Authentication automation
❌ Report generation
❌ Severity scoring
🏗️ Technical Architecture
🧩 Components
1. Background Script
Attaches debugger
Captures network requests
2. Content Script
Extracts:
JS endpoints
HTML endpoints
3. Popup UI
Displays endpoints
4. In-Memory Storage
Set<string> endpoints
🔄 Data Flow
User opens site
Clicks extension
Extension starts listening
Captures:
network requests
JS endpoints
HTML endpoints
Stores in memory
Displays in popup
🧪 Functional Requirements
FR-1: Capture Network Requests
Must capture all XHR/fetch requests
Must log URL + method
FR-2: Extract JS Endpoints
Must scan all loaded JS files
Must detect /api/* patterns
FR-3: Extract HTML Endpoints
Must capture form actions and links
FR-4: Deduplicate Endpoints
Must not show duplicates
FR-5: Toggle Capture
User must control start/stop
⚡ Non-Functional Requirements
Performance
Must not slow down browsing
JS parsing should be async
Security
Must not store sensitive data permanently
No cookies/token storage (for MVP)
Compatibility
Chrome (Manifest V3)
🧪 Edge Cases
SPAs with no page reload
Lazy-loaded JS
Obfuscated JS
Same endpoint with different query params
📊 Success Metrics
✅ Number of endpoints detected per session
✅ Accuracy (low noise)
✅ Extension responsiveness
🗺️ Future Roadmap
Phase 2:
Save to backend (Supabase)
Export endpoints (JSON/CSV)