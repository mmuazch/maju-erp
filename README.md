# Maju ERP 3.0

Cloud accounting & inventory ERP for small and medium businesses in Pakistan — sold to companies on a **monthly subscription**.

- **Customer app:** https://mmuazch.github.io/maju-erp/
- **Owner panel (only you):** https://mmuazch.github.io/maju-erp/owner.html

## What's in version 3
Rebuilt screen-by-screen: left menu, blue top bar, KPI cards on every list, list filters (period, customer/supplier, search), **More → Import / Export**, row actions (edit, delete, ⋯ menu), a details side panel with **Details · Activity Logs · Journal · Stock · References · Attachments**, and print templates.

| Menu | Screens |
|---|---|
| Dashboards | Home (Overview, Announcements, Activity Logs, Favorites), Analytics (Business, Sales, Purchase, Assets), Management (P&L, Balance Sheet, Trial Balance, Cash Flow) |
| Items | Items (Inventory / Non-Inventory / Service / Bundle, P1–P4 prices, opening stock), Items Price List, Inventory Adjustments (quantity or value), Inventory Consumption |
| Cash & Banks | Accounts with balances, Record Funds-In / Funds-Out, Transfers, Bank Rules, Statement import, Reconciliation |
| Sales | Customers, Estimates, Sales Order, Delivery Notes, Delivery Note Return, Invoices, Payments Received, Recurring Invoices, Sales Returns, Salesman |
| Purchases | Suppliers, Expenses (cash / bank / credit), Recurring Expenses, Purchase Requests, Purchase Orders, GRN, Bills, Recurring Bills, Payments Made (with WHT), Purchase Returns |
| Project Management | Projects (income / cost / profit), BOM (issue materials, produce finished goods) |
| Accounts | Journals, Recurring Journals, Chart of Accounts (Type → Detail Type → Account), Transaction Locking, Budget |
| Stock | Demand, Issue to Location, Receipt in Location (stock in transit) |
| Taxation | FBR Invoices, FBR Returns, Sales Tax Return, Tax Payments |
| Reports | 70+ reports in 10 groups, with favourites, Excel export, PDF and print |
| Settings | Organization, branches & locations, tax / WHT / FBR, templates, table columns, approvals, users & subscription, locale, colors, language, currencies, SMTP, project, sales, serials, stock, other configurations, definitions, import, backup & restore |

Every document converts to the next one (Estimate → Sales Order → Delivery Note → Invoice → Payment; Purchase Request → PO → GRN → Bill → Payment), posts its own journal, and moves stock at weighted-average cost.

## Files
```
index.html        page
erp.css          look & feel
core.js     data, chart of accounts, ledger and stock engine
ui.js     layout, menus, lists, pop-ups
docs.js     document forms, details panel, print templates
modules.js     every document type and its accounting
masters.js     items, customers, suppliers, banks, chart of accounts, projects…
reports.js     all reports
admin.js     dashboards, settings, templates, import, start-up
cloud.js         online sign-in, subscription and saving (Supabase)
config.js        your Supabase keys
owner.html       owner panel
supabase/        database set-up (unchanged)
```

## Upgrading from version 2
Version 3 uses a new data format. When a company opens version 3 for the first time it starts with a clean company file; the old version-2 data is **kept inside the company file** and can be downloaded from **Settings → Backup & Restore → Download old data**. The online database set-up (`supabase/setup.sql`) and the owner panel do not change.

## Offline use
Replace the two values in `config.js` with text containing `YOUR` to run Maju ERP without sign-in; data is then saved only in that browser.
