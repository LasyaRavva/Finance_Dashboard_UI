# Finance Dashboard UI Assignment

This project is a frontend-only finance dashboard built from scratch using React (JavaScript), Vite, and Tailwind CSS.

## Tech Stack

- React 19 (JavaScript)
- Vite
- Tailwind CSS
- Context API for state management
- Local Storage for persistence

## How to Run

1. Install dependencies:

```bash
npm install
```

2. Start development server:

```bash
npm run dev
```

3. Build for production:

```bash
npm run build
```

## Features Implemented

### 1) Dashboard Overview

- Summary cards:
	- Total Balance
	- Income
	- Expenses
- Time based visualization:
	- Running monthly balance trend line chart
- Categorical visualization:
	- Spending breakdown by category (progress bars)

### 2) Transactions Section

- Transaction list includes:
	- Date
	- Description
	- Category
	- Type (income/expense)
	- Amount
- Interaction features:
	- Search by description/category
	- Filter by type
	- Filter by category
	- Sort by date and amount
- Empty state shown when no records match filters

### 3) Basic Role Based UI (Frontend Simulation)

- Role switcher with two roles:
	- Viewer: read-only dashboard and transaction data
	- Admin: can add/edit transactions
- Role behavior is controlled fully on the frontend (no backend RBAC)

### 4) Insights Section

- Highest spending category
- Monthly expense comparison (latest month vs previous)
- Top income stream/category

### 5) State Management

Managed in Context API (`FinanceContext`) with derived selectors using `useMemo`:

- Transactions data
- Filters/search/sorting
- Selected role
- Summary metrics
- Chart data
- Insights

### 6) UI/UX and Responsiveness

- Responsive layout across mobile, tablet, and desktop
- Clean card-based information hierarchy
- Soft gradient background with subtle entry animation
- Readable typography and contrast
- Graceful no-data/empty-filter handling

## Optional Enhancements Included

- Dark mode toggle (persisted)
- Local storage persistence for role, transactions, and theme
- Mock API integration with simulated async loading/syncing
- Export functionality for filtered data (CSV + JSON)
- Advanced filtering (date range + amount range)
- Grouping by category or month
- Lightweight motion and transitions

## Project Structure

```text
src/
	App.jsx
	main.jsx
	index.css
	context/
		FinanceContext.jsx
```

## Assumptions

- Initial data is loaded through a mock API module (simulated latency).
- Currency displayed in USD format.
- Role switch is meant for demonstration only.

## Notes for Evaluation

The implementation prioritizes clear component structure, frontend state handling, interaction quality, and responsiveness as requested in the assignment brief.
