# NovaPulse Analytics — Interactive Dashboard Web Application

NovaPulse is a modern, responsive, and accessible interactive business intelligence and telemetry dashboard built with HTML5, CSS3, Vanilla JavaScript (ES6+), and Chart.js.

## 🚀 Key Features

- **Dynamic Data Visualization**: Interactive Area/Line charts with metric toggling (Revenue, Users, Transactions) and timeframe selection (7D, 30D, 90D).
- **Category & Channel Analysis**: Donut charts for subscription tier distribution and horizontal bar charts for acquisition channels.
- **Interactive Data Table**:
  - Instant multi-field search (Customer, Email, ID, Plan)
  - Multi-attribute filtering by Status and Plan
  - Bi-directional column sorting (Ascending / Descending)
  - Configurable pagination (5, 10, 25 records per page)
  - Row-click detail modal with full transaction breakdown and audit hash
- **Data Export**: Export filtered views directly to CSV and JSON formats.
- **Theme Switching**: Dark and Light modes with `localStorage` persistence and automatic chart color synchronization.
- **Live Stream Simulation**: Real-time event generator simulation with toast notifications.
- **Accessibility (WCAG 2.1 AA)**: Screen reader announcements (`aria-live`), full keyboard navigability (`Tab`, `Enter`, `Esc`, `Ctrl+K`), high-contrast focus rings, and skip links.

---

## 📁 Project Structure

```
week 5/
├── index.html                   # Semantic HTML5 layout & ARIA landmarks
├── css/
│   └── styles.css               # Design system, CSS tokens, responsive grid & themes
├── js/
│   ├── app.js                   # Application state, data fetching, table filtering & modal
│   └── charts.js                # Chart.js initialization, rendering & theme sync
├── data/
│   └── dashboard_data.json      # Static JSON dataset (KPIs, time-series, transactions)
├── PROJECT_REPORT.md            # Detailed project documentation & testing report
├── README.md                    # Quick start documentation
└── novapulse_dashboard_project.zip # Compressed submission archive
```

---

## 💻 How to Run Locally

### Option 1: Using Python Built-in Server (Recommended)
From the project folder, run:
```bash
python -m http.server 3000
```
Then navigate to `http://localhost:3000` in your web browser.

### Option 2: Using Node.js `npx serve` or `live-server`
```bash
npx serve .
```

### Option 3: Direct Browser File Opening
Open `index.html` directly in modern browsers (Chrome, Edge, Firefox, Safari).

---

## 📄 Documentation
For detailed architecture, wireframe layout, accessibility compliance, performance optimizations, and test results, please refer to [PROJECT_REPORT.md](file:///c:/Users/RAJ%20KARAN/OneDrive/Desktop/week%205/PROJECT_REPORT.md).
