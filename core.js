'use strict';
/* =========================================================
   Maju ERP — core: utilities, data, chart of accounts, ledger
   ========================================================= */
const APP = { name: 'Maju ERP', version: '3.0.0', schema: 3 };
const STORE_KEY = 'majuErp.data.v3';
const CLOUD = () => !!(window.Cloud && window.Cloud.enabled);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const U = {
  uid: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
  today() { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); },
  esc: s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  num(v) { const n = parseFloat(String(v ?? '').replace(/,/g, '')); return isFinite(n) ? n : 0; },
  r2: n => Math.round((+n + Number.EPSILON) * 100) / 100,
  money(n, dp = 2) { n = +n || 0; const s = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: dp, maximumFractionDigits: dp }); return n < -0.0049 ? '-' + s : s; },
  cur(n, dp = 0) { return (DB.data?.settings?.currency || 'PKR') + ' ' + U.money(n, dp); },
  short(n) { const a = Math.abs(n), s = n < 0 ? '-' : ''; return a >= 1e9 ? s + (a / 1e9).toFixed(2) + 'B' : a >= 1e6 ? s + (a / 1e6).toFixed(2) + 'M' : a >= 1e3 ? s + (a / 1e3).toFixed(2) + 'k' : s + U.money(a, 0); },
  qty: n => (+n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 }),
  fdate(d) {
    if (!d) return '';
    const f = DB.data?.settings?.locale?.dateFormat || 'YYYY-MM-DD';
    const [y, m, dd] = String(d).slice(0, 10).split('-');
    const M = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[+m - 1];
    return f === 'DD-MM-YYYY' ? `${dd}-${m}-${y}` : f === 'DD-MMM-YYYY' ? `${dd}-${M}-${y}` : f === 'MM/DD/YYYY' ? `${m}/${dd}/${y}` : `${y}-${m}-${dd}`;
  },
  addDays(d, n) { const x = new Date(d + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + n); return x.toISOString().slice(0, 10); },
  addMonths(d, n) { const x = new Date(d + 'T00:00:00Z'); const day = x.getUTCDate(); x.setUTCDate(1); x.setUTCMonth(x.getUTCMonth() + n); const last = new Date(Date.UTC(x.getUTCFullYear(), x.getUTCMonth() + 1, 0)).getUTCDate(); x.setUTCDate(Math.min(day, last)); return x.toISOString().slice(0, 10); },
  days(a, b) { return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 86400000); },
  monthEnd(d) { const x = new Date(d.slice(0, 7) + '-01T00:00:00Z'); x.setUTCMonth(x.getUTCMonth() + 1); x.setUTCDate(0); return x.toISOString().slice(0, 10); },
  fyStart(d) { const m0 = DB.data?.settings?.fyStart || 1; const [y, m] = d.split('-').map(Number); return `${m >= m0 ? y : y - 1}-${String(m0).padStart(2, '0')}-01`; },
  sum: (a, f) => (a || []).reduce((s, x) => s + (f ? +f(x) || 0 : +x || 0), 0),
  by: (a, f) => a.reduce((m, x) => { const k = f(x); (m[k] = m[k] || []).push(x); return m; }, {}),
  clone: o => JSON.parse(JSON.stringify(o)),
  words(n) {
    n = Math.floor(Math.abs(+n || 0));
    const a = 'Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen'.split(' ');
    const t = ',,Twenty,Thirty,Forty,Fifty,Sixty,Seventy,Eighty,Ninety'.split(',');
    const h = x => x < 20 ? a[x] : x < 100 ? t[Math.floor(x / 10)] + (x % 10 ? ' ' + a[x % 10] : '') : a[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' + h(x % 100) : '');
    if (n === 0) return 'Zero';
    const parts = [[1e9, 'Billion'], [1e6, 'Million'], [1e3, 'Thousand']]; let out = '';
    for (const [v, w] of parts) if (n >= v) { out += h(Math.floor(n / v)) + ' ' + w + ' '; n %= v; }
    if (n) out += h(n);
    return out.trim();
  },
  csv(rows) { return rows.map(r => r.map(v => { v = String(v ?? ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }).join(',')).join('\r\n'); },
  parseCsv(text) {
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"') q = true; else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += c;
    }
    if (f || row.length) { row.push(f); rows.push(row); }
    return rows.filter(r => r.some(x => x.trim() !== ''));
  },
  download(name, text, type = 'text/csv') { const b = new Blob(['﻿' + text], { type }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); },
};
const esc = U.esc;

/* ---------------- Chart of accounts (Type → Detail Type → Account) ---------------- */
const ACC_TYPES = [
  ['CASH AND CASH EQUIVALENTS', 'Asset', 'Current Assets'], ['ACCOUNT RECEIVABLE (A/R)', 'Asset', 'Current Assets'], ['CURRENT ASSETS', 'Asset', 'Current Assets'],
  ['FIXED ASSETS', 'Asset', 'Non-Current Assets'], ['NON-CURRENT ASSETS', 'Asset', 'Non-Current Assets'],
  ['ACCOUNTS PAYABLE (A/P)', 'Liability', 'Current Liabilities'], ['CREDIT CARD', 'Liability', 'Current Liabilities'], ['CURRENT LIABILITIES', 'Liability', 'Current Liabilities'],
  ['NON-CURRENT LIABILITIES', 'Liability', 'Non-Current Liabilities'], ["OWNER'S EQUITY", 'Equity', 'Equity'],
  ['INCOME', 'Income', 'Income'], ['OTHER INCOME', 'Income', 'Other Income'],
  ['COST OF SALES', 'Expense', 'Cost of Sales'], ['EXPENSES', 'Expense', 'Expenses'], ['OTHER EXPENSES', 'Expense', 'Other Expenses'],
].map(([name, cls, grp]) => ({ name, cls, grp }));
const accType = t => ACC_TYPES.find(x => x.name === t) || ACC_TYPES[0];
const BANK_TYPES = ['CASH AND CASH EQUIVALENTS', 'CREDIT CARD'];
const DEBIT_CLS = { Asset: 1, Expense: 1 };

// "TYPE|Detail type|Account name|systemKey"  (account omitted = same as detail type)
const COA_SEED = `CASH AND CASH EQUIVALENTS|CASH ON HAND||CASH
CASH AND CASH EQUIVALENTS|BANK||BANK
CASH AND CASH EQUIVALENTS|CASH AND CASH EQUIVALENTS
CASH AND CASH EQUIVALENTS|CLIENT TRUST ACCOUNT
CASH AND CASH EQUIVALENTS|MONEY MARKET
CASH AND CASH EQUIVALENTS|RENTS HELD IN TRUST
CASH AND CASH EQUIVALENTS|SAVINGS
CASH AND CASH EQUIVALENTS|PETTY CASH
ACCOUNT RECEIVABLE (A/R)|ACCOUNT RECEIVABLE (A/R)||AR
CURRENT ASSETS|ADVANCES TO VENDORS||ADV_VEND
CURRENT ASSETS|ALLOWANCE FOR BAD DEBTS
CURRENT ASSETS|ASSETS AVAILABLE FOR SALE
CURRENT ASSETS|DEVELOPMENT COSTS
CURRENT ASSETS|EMPLOYEE CASH ADVANCES
CURRENT ASSETS|EMPLOYEE CASH ADVANCES|ADVANCES TO EMPLOYEE
CURRENT ASSETS|EMPLOYEE CASH ADVANCES|LOANS TO EMPLOYEE
CURRENT ASSETS|INVENTORY
CURRENT ASSETS|INVENTORY|INVENTORY ASSET|INV
CURRENT ASSETS|INVENTORY|STOCK IN TRANSIT|TRANSIT
CURRENT ASSETS|INVESTMENTS-OTHER
CURRENT ASSETS|LOANS TO OFFICERS
CURRENT ASSETS|LOANS TO OTHERS
CURRENT ASSETS|LOANS TO SHAREHOLDERS
CURRENT ASSETS|OTHER CURRENT ASSETS
CURRENT ASSETS|OTHER CURRENT ASSETS|VAT INPUT|TAX_IN
CURRENT ASSETS|OTHER CURRENT ASSETS|Tax Withheld Sales|WHT_S
CURRENT ASSETS|PREPAID EXPENSES
CURRENT ASSETS|RETAINAGE
CURRENT ASSETS|UNDEPOSITED FUNDS||UNDEP
FIXED ASSETS|ACCUMULATED DEPLETION
FIXED ASSETS|ACCUMULATED DEPRECIATION ON PROPERTY, PLANT AND EQUIPMENT
FIXED ASSETS|BUILDINGS
FIXED ASSETS|DEPLETABLE ASSETS
FIXED ASSETS|FURNITURE AND FIXTURES
FIXED ASSETS|LAND
FIXED ASSETS|LEASEHOLD IMPROVEMENTS
FIXED ASSETS|MACHINERY AND EQUIPMENT
FIXED ASSETS|OTHER FIXED ASSETS
FIXED ASSETS|VEHICLES
NON-CURRENT ASSETS|ACCUMULATED AMORTISATION OF NON-CURRENT ASSETS
NON-CURRENT ASSETS|ASSETS HELD FOR SALE
NON-CURRENT ASSETS|DEFERRED TAX
NON-CURRENT ASSETS|GOOD WILL
NON-CURRENT ASSETS|INTANGIBLE ASSETS
NON-CURRENT ASSETS|LEASE BUYOUT
NON-CURRENT ASSETS|LICENCES
NON-CURRENT ASSETS|LONG-TERM INVESTMENTS
NON-CURRENT ASSETS|ORGANISATIONAL COSTS
NON-CURRENT ASSETS|OTHER NON-CURRENT ASSETS
NON-CURRENT ASSETS|SECURITY DEPOSITS
ACCOUNTS PAYABLE (A/P)|ACCOUNTS PAYABLE (A/P)||AP
CREDIT CARD|CREDIT CARD
CURRENT LIABILITIES|ACCRUED LIABILITIES||ACCRUED
CURRENT LIABILITIES|ACCRUED LIABILITIES|GOODS RECEIVED NOT BILLED|GRNI
CURRENT LIABILITIES|ADVANCES FROM CUSTOMERS||ADV_CUST
CURRENT LIABILITIES|CLIENT TRUST ACCOUNTS - LIABILITIES
CURRENT LIABILITIES|CURRENT PORTION OF OBLIGATIONS UNDER FINANCE LEASES
CURRENT LIABILITIES|CURRENT TAX LIABILITY
CURRENT LIABILITIES|CURRENT TAX LIABILITY|VAT OUTPUT|TAX_OUT
CURRENT LIABILITIES|DIVIDENDS PAYABLE
CURRENT LIABILITIES|INCOME TAX PAYABLE
CURRENT LIABILITIES|INSURANCE PAYABLE
CURRENT LIABILITIES|LINE OF CREDIT
CURRENT LIABILITIES|LOAN PAYABLE
CURRENT LIABILITIES|OTHER CURRENT LIABILITIES
CURRENT LIABILITIES|OTHER CURRENT LIABILITIES|TAX PAYABLE|TAX_PAY
CURRENT LIABILITIES|OTHER CURRENT LIABILITIES|Tax Withheld Purchase|WHT_P
CURRENT LIABILITIES|PAYROLL CLEARING
CURRENT LIABILITIES|PAYROLL LIABILITIES
CURRENT LIABILITIES|PREPAID EXPENSES PAYABLE
CURRENT LIABILITIES|RENTS IN TRUST - LIABILITY
CURRENT LIABILITIES|SALES AND SERVICE TAX PAYABLE
NON-CURRENT LIABILITIES|ACCRUED HOLIDAY PAYABLE
NON-CURRENT LIABILITIES|ACCRUED NON-CURRENT LIABILITIES
NON-CURRENT LIABILITIES|LIABILITIES RELATED TO ASSETS HELD FOR SALE
NON-CURRENT LIABILITIES|LONG-TERM DEBT
NON-CURRENT LIABILITIES|NOTES PAYABLE
NON-CURRENT LIABILITIES|OTHER NON-CURRENT LIABILITIES
OWNER'S EQUITY|ACCUMULATED ADJUSTMENT
OWNER'S EQUITY|DIVIDEND DISBURSED
OWNER'S EQUITY|EQUITY IN EARNINGS OF SUBSIDIARIES
OWNER'S EQUITY|OPENING BALANCE EQUITY||OBE
OWNER'S EQUITY|OPENING BALANCE EQUITY|OPENING BALANCE ADJUSTMENT
OWNER'S EQUITY|ORDINARY SHARES
OWNER'S EQUITY|OTHER COMPREHENSIVE INCOME
OWNER'S EQUITY|OWNER'S EQUITY
OWNER'S EQUITY|PAID-IN CAPITAL OR SURPLUS
OWNER'S EQUITY|PARTNER CONTRIBUTIONS
OWNER'S EQUITY|PARTNER DISTRIBUTIONS
OWNER'S EQUITY|PARTNER'S EQUITY
OWNER'S EQUITY|PREFERRED SHARES
OWNER'S EQUITY|RETAINED EARNINGS||RE
OWNER'S EQUITY|SHARE CAPITAL
OWNER'S EQUITY|TREASURY SHARES
INCOME|DISCOUNTS/REFUNDS GIVEN
INCOME|DISCOUNTS/REFUNDS GIVEN|DISCOUNT RECEIVED|DISC_RECV
INCOME|SALES OF PRODUCT INCOME
INCOME|SALES OF PRODUCT INCOME|INCOME FROM SALES|SALES
INCOME|SERVICE/FEE INCOME
INCOME|SERVICE/FEE INCOME|MARKUP
INCOME|NON-PROFIT INCOME
INCOME|OTHER PRIMARY INCOME
INCOME|OTHER PRIMARY INCOME|FREIGHT CHARGES RECOVERED|FREIGHT_IN
INCOME|REVENUE - GENERAL
INCOME|SALES - RETAIL
INCOME|SALES - WHOLESALE
INCOME|UNAPPLIED CASH PAYMENT INCOME
COST OF SALES|COST OF LABOUR - COS
COST OF SALES|SUPPLIES AND MATERIALS - COS
COST OF SALES|SUPPLIES AND MATERIALS - COS|COST OF SALES|COGS
COST OF SALES|SUPPLIES AND MATERIALS - COS|INVENTORY SHRINKAGE|SHRINK
COST OF SALES|SUPPLIES AND MATERIALS - COS|PURCHASE
COST OF SALES|DISCOUNTS GIVEN||DISC_GIVEN
COST OF SALES|EQUIPMENT RENTAL - COS
COST OF SALES|FREIGHT AND DELIVERY - COS||FREIGHT_OUT
COST OF SALES|OTHER COST OF SALES - COS
EXPENSES|ADVERTISING/PROMOTIONAL
EXPENSES|AMORTISATION EXPENSE
EXPENSES|AUTO
EXPENSES|BAD DEBTS||BAD_DEBT
EXPENSES|BANK CHARGES||BANK_CHG
EXPENSES|COMMISSIONS AND FEES
EXPENSES|COST OF LABOUR
EXPENSES|DUES AND SUBSCRIPTIONS
EXPENSES|EQUIPMENT RENTAL
EXPENSES|INCOME TAX EXPENSE
EXPENSES|INSURANCE - DISABILITY
EXPENSES|INSURANCE - GENERAL
EXPENSES|INSURANCE - LIABILITY
EXPENSES|INTEREST EXPENSE
EXPENSES|INTEREST PAID
EXPENSES|LEGAL AND PROFESSIONAL FEES
EXPENSES|LOSS ON DISCONTINUED OPERATIONS, NET OF TAX
EXPENSES|MANAGEMENT COMPENSATION
EXPENSES|MEALS AND ENTERTAINMENT
EXPENSES|OFFICE EXPENSES
EXPENSES|OTHER GENERAL AND ADMINISTRATIVE EXPENSES
EXPENSES|OTHER SELLING EXPENSES
EXPENSES|PAYROLL EXPENSES
EXPENSES|PURCHASES
EXPENSES|RENT OR LEASE PAYMENTS
EXPENSES|REPAIRS AND MAINTENANCE
EXPENSES|SHIPPING AND DELIVERY EXPENSE
EXPENSES|STATIONERY AND PRINTING
EXPENSES|SUPPLIES
EXPENSES|TRAVEL EXPENSES - GENERAL AND ADMIN EXPENSES
EXPENSES|TRAVEL EXPENSES - GENERAL AND ADMIN EXPENSES|FREIGHT AND DELIVERY
EXPENSES|TRAVEL EXPENSES - SELLING EXPENSES
EXPENSES|UNCATEGORISED EXPENSE
EXPENSES|UTILITIES
EXPENSES|UTILITIES|ELECTRICITY BILL
EXPENSES|UTILITIES|INTERNET BILL
EXPENSES|WAGE EXPENSES
OTHER EXPENSES|AMORTISATION
OTHER EXPENSES|DEPRECIATION
OTHER EXPENSES|EXCHANGE GAIN OR LOSS
OTHER EXPENSES|EXCHANGE GAIN OR LOSS|ROUNDING DIFFERENCE ADJUSTMENT|ROUND
OTHER EXPENSES|OTHER EXPENSES
OTHER EXPENSES|PENALTIES AND SETTLEMENTS
OTHER INCOME|DIVIDEND INCOME
OTHER INCOME|INTEREST INCOME
OTHER INCOME|LOSS ON DISPOSAL OF ASSETS
OTHER INCOME|OTHER INVESTMENT INCOME
OTHER INCOME|OTHER MISCELLANEOUS INCOME
OTHER INCOME|OTHER OPERATING INCOME
OTHER INCOME|TAX-EXEMPT INTEREST
OTHER INCOME|UNREALISED LOSS ON SECURITIES, NET OF TAX`;

function seedAccounts() {
  const A = [], sys = {};
  COA_SEED.split('\n').forEach((ln, i) => {
    const [type, detail, nm, key] = ln.split('|');
    const name = nm || detail;
    const a = { id: 'a' + (i + 1), name, type, detailType: detail, parentId: '', code: '', opening: 0, openingDate: '', discontinued: false, sys: key || '' };
    if (nm && nm !== detail) { const p = A.find(x => x.name === detail && x.detailType === detail); if (p && (detail === 'UTILITIES' || detail === 'EMPLOYEE CASH ADVANCES')) a.parentId = p.id; }
    A.push(a); if (key) sys[key] = a.id;
  });
  return { accounts: A, links: sys };
}

/* ---------------- Defaults ---------------- */
function defaultData() {
  const { accounts, links } = seedAccounts();
  return {
    schema: APP.schema,
    settings: {
      org: { name: 'My Company', legalName: '', address: '', city: '', country: 'Pakistan', phone: '', email: '', website: '', ntn: '', strn: '', logo: '', industry: '' },
      currency: 'PKR', currencyName: 'PAKISTANI RUPEE', fyStart: 1, links,
      locale: { dateFormat: 'YYYY-MM-DD', timeZone: 'Asia/Karachi', decimals: 2 },
      colors: { primary: '#1081cf' }, dark: false, lang: 'English', miniSide: false,
      serials: { estimate: 'EST', salesOrder: 'SO', deliveryNote: 'DN', dnReturn: 'DNR', invoice: 'INV', receipt: 'CP', salesReturn: 'SRV', expense: 'EXP', purchaseRequest: 'REQ', purchaseOrder: 'PO', grn: 'PRC', bill: 'PV', payment: 'VP', purchaseReturn: 'PRV', journal: 'JV', adjustment: 'ADJ', consumption: 'CON', demand: 'DMD', itl: 'ITL', ril: 'RIL', fundsIn: 'BR', fundsOut: 'BP', transfer: 'FT', project: 'P-', vatReturn: 'VR', vatPayment: 'VTP' },
      sales: { defaultTerms: 'Due on receipt', showLastRate: true, disableNegative: true, cgsOnDelivery: false, salesmanRequired: false, invoiceNotes: 'In case of discrepancy in current invoice please report within seven days.', invoiceTerms: '', estimateNotes: '', organizeSO: true, multiPricing: true },
      stock: { allowNegative: false, defaultUnit: 'NOS', lowStockLevel: 0, trackSerials: false },
      tax: { enabled: true, defaultSalesTax: '', defaultPurchaseTax: '', placeOfSupply: 'Punjab', registered: true },
      wht: [{ id: 'w1', name: 'WHT 4.5% (Goods)', rate: 4.5 }, { id: 'w2', name: 'WHT 10% (Services)', rate: 10 }],
      fbr: { enabled: false, sellerProvince: 'Punjab', token: '', scenario: 'SN001' },
      smtp: { host: '', port: '587', user: '', from: '' },
      approvals: {}, tableCols: {}, formStyle: { density: 'normal' },
      project: { codePrefix: 'P-', trackActivities: false },
      other: { managementDashboard: true, customTaxTypes: true, multiPricing: true, showLastSaleRate: false, cgsOnDelivery: false, fundsUtilization: false, integratedLedgers: false, lockAfterDays: 0 },
      tpl: {}, lockDate: '', favorites: [], favMenus: [],
    },
    branches: [{ id: 'b1', name: 'Head Office', code: 'HO', address: '' }],
    locations: [{ id: 'l1', name: 'Main Store', branchId: 'b1', isDefault: true }],
    accounts,
    customers: [], suppliers: [], items: [], salesmen: [], projects: [], priceLists: [], budgets: [],
    creditTerms: [['Net 15', 15], ['Net 30', 30], ['Net 45', 45], ['Net 60', 60], ['Due end of the month', -1], ['Due end of next month', -2], ['Due on receipt', 0]].map(([name, days], i) => ({ id: 'ct' + i, name, days, sys: true })),
    currencies: [{ id: 'c1', name: 'PAKISTANI RUPEE', code: 'PKR', symbol: '₨', rate: 1, isDefault: true }],
    journalTypes: [{ id: 'jt1', code: 'JV', name: 'Journal Voucher', color: '#1081cf' }],
    taxTypes: [{ id: 't1', title: 'GST 18%', description: 'General Sales Tax', rate: 18 }, { id: 't2', title: 'Further Tax', description: 'Further Tax', rate: 4 }, { id: 't0', title: 'Exempt', description: 'Zero rated / exempt', rate: 0 }],
    paymentMethods: ['Cash', 'Cheque', 'Bank Transfer', 'Online', 'Credit Card', 'JazzCash', 'Easypaisa'].map((name, i) => ({ id: 'pm' + i, name })),
    classes: [], categories: [{ id: 'cat0', name: 'Default' }], subCategories: [{ id: 'sc0', name: 'Default', categoryId: 'cat0' }], brands: [], units: ['NOS', 'PCS', 'KG', 'LTR', 'MTR', 'BOX', 'SET', 'FT', 'DOZ'].map((name, i) => ({ id: 'u' + i, name })),
    adjReasons: ['Damaged goods', 'Stock on fire', 'Stock Written off', 'Stolen goods', 'Stock count correction'].map((name, i) => ({ id: 'ar' + i, name })),
    consReasons: ['Internal use', 'Production', 'Samples', 'Repairs'].map((name, i) => ({ id: 'cr' + i, name })),
    docTypesCustomer: [], bankRules: [],
    estimate: [], salesOrder: [], deliveryNote: [], dnReturn: [], invoice: [], receipt: [], salesReturn: [], recurringInvoice: [],
    expense: [], recurringExpense: [], purchaseRequest: [], purchaseOrder: [], grn: [], bill: [], recurringBill: [], payment: [], purchaseReturn: [],
    journal: [], recurringJournal: [], adjustment: [], consumption: [], demand: [], itl: [], ril: [], fundsIn: [], fundsOut: [], transfer: [],
    vatReturn: [], vatPayment: [], bom: [], recon: [],
    counters: {}, logs: [], announcements: [{ id: 'an1', date: U.today(), title: 'Welcome to Maju ERP', body: 'Set up your company in Settings → Organization Management, then add your customers, suppliers and items.' }],
    tickets: [], templates: [],
  };
}

/* ---------------- Storage ---------------- */
const DB = {
  data: null,
  load() {
    let raw = null;
    try { raw = CLOUD() ? (Cloud.data ? U.clone(Cloud.data) : null) : JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch (e) { raw = null; }
    if (raw && raw.schema !== APP.schema) { const keep = U.clone(raw); raw = null; this.data = defaultData(); this.data._v2backup = keep; }
    else this.data = raw || defaultData();
    const d = defaultData();
    for (const k in d) if (this.data[k] === undefined) this.data[k] = d[k];
    for (const k in d.settings) if (this.data.settings[k] === undefined) this.data.settings[k] = d.settings[k];
    for (const k of ['serials', 'sales', 'stock', 'tax', 'other', 'locale', 'links', 'org']) for (const p in d.settings[k]) if (this.data.settings[k][p] === undefined) this.data.settings[k][p] = d.settings[k][p];
    Ledger.invalidate();
  },
  save() {
    if (CLOUD()) Cloud.queueSave();
    else try { localStorage.setItem(STORE_KEY, JSON.stringify(this.data)); } catch (e) { toast('Could not save: browser storage is full.', 'err'); }
    Ledger.invalidate();
  },
  list(k) { return this.data[k] || (this.data[k] = []); },
  get(k, id) { return this.list(k).find(x => x.id === id); },
  upsert(k, obj, logMsg) {
    const arr = this.list(k); const isNew = !obj.id;
    if (isNew) { obj.id = U.uid(); obj.createdAt = Date.now(); obj.createdBy = curUser(); if (!obj.branchId && DOCS[k]) obj.branchId = curBranch(); arr.push(obj); }
    else { obj.updatedAt = Date.now(); obj.updatedBy = curUser(); const i = arr.findIndex(x => x.id === obj.id); if (i >= 0) arr[i] = obj; else arr.push(obj); }
    log(k, obj, logMsg || (isNew ? 'Created' : 'Updated'));
    this.save(); return obj;
  },
  remove(k, id) { const o = this.get(k, id); this.data[k] = this.list(k).filter(x => x.id !== id); if (o) log(k, o, 'Deleted'); this.save(); },
  peekNo(k, date) { return makeNo(k, date, false); },
  takeNo(k, date) { return makeNo(k, date, true); },
};
function makeNo(k, date, take) {
  const s = DB.data.settings.serials, pre = s[k] ?? k.toUpperCase().slice(0, 3);
  date = date || U.today();
  const monthly = !['salesOrder', 'deliveryNote', 'dnReturn', 'project'].includes(k);
  const ym = date.slice(0, 4) + date.slice(5, 7);
  const ck = monthly ? k + ':' + ym : k;
  const n = (DB.data.counters[ck] || 0) + 1;
  if (take) DB.data.counters[ck] = n;
  const five = ['estimate', 'invoice', 'salesReturn', 'expense', 'purchaseOrder', 'grn', 'bill', 'purchaseReturn'].includes(k);
  if (k === 'project') return pre + ym + String(n).padStart(4, '0');
  return monthly ? pre + ym + String(n).padStart(five ? 5 : 4, '0') : pre + String(n).padStart(5, '0');
}
function log(k, obj, msg) {
  const L = DB.data.logs; L.unshift({ id: U.uid(), at: Date.now(), by: curUser(), kind: k, ref: obj.id, no: obj.no || obj.name || obj.title || '', msg });
  if (L.length > 1500) L.length = 1500;
}
const curUser = () => { const m = window.Cloud && Cloud.acct && Cloud.acct.member; return m ? (m.full_name || m.email || 'User') : (DB.data?.settings?.userName || 'Admin User'); };
const curBranch = () => DB.data.settings.branch || DB.data.branches[0].id;
const S = () => DB.data.settings;
const sysAcc = k => S().links[k];
const acc = id => DB.data.accounts.find(a => a.id === id);
const accName = id => acc(id)?.name || '—';
const accCls = id => accType(acc(id)?.type).cls;
const leafAccounts = () => DB.data.accounts.filter(a => !a.discontinued);
const bankAccounts = () => DB.data.accounts.filter(a => BANK_TYPES.includes(a.type) && !a.discontinued);
const cust = id => DB.data.customers.find(x => x.id === id);
const supp = id => DB.data.suppliers.find(x => x.id === id);
const itemOf = id => DB.data.items.find(x => x.id === id);
const loc = id => DB.data.locations.find(x => x.id === id);
const taxOf = id => DB.data.taxTypes.find(x => x.id === id);
const nameOf = (k, id) => { const o = DB.get(k, id); return o ? (o.name || o.title || o.no || '') : ''; };
const partyName = (t, id) => (t === 'C' ? cust(id) : supp(id))?.name || '';

/* ---------------- Line & document totals ----------------
   line: {itemId|accountId, desc, qty, rate, disc (amount or %), discType, taxId, frac, unit}
   doc.amountsAre: 'Exclusive of Tax' | 'Inclusive of Tax' | 'Out of Scope of Tax'                       */
function lineCalc(l, doc) {
  const qty = U.num(l.qty === undefined ? 1 : l.qty), rate = U.num(l.rate);
  const gross = l.taxable !== undefined && !l.itemId && l.accountId ? U.num(l.taxable) : qty * rate;
  const d = l.discType === 'amt' ? U.num(l.disc) : gross * U.num(l.disc) / 100;
  const mode = doc.amountsAre || 'Exclusive of Tax';
  const r = mode === 'Out of Scope of Tax' ? 0 : U.num(taxOf(l.taxId)?.rate);
  let net = gross - d, tax;
  if (mode === 'Inclusive of Tax') { const base = net / (1 + r / 100); tax = net - base; net = base; }
  else tax = net * r / 100;
  return { gross: U.r2(gross), disc: U.r2(d), net: U.r2(net), tax: U.r2(tax), amount: U.r2(net + tax), rate: r };
}
function docCalc(doc) {
  const lines = (doc.lines || []).concat(doc.cats || []);
  let gross = 0, disc = 0, net = 0, tax = 0, qty = 0;
  lines.forEach(l => { const c = lineCalc(l, doc); gross += c.gross; disc += c.disc; net += c.net; tax += c.tax; if (l.itemId) qty += U.num(l.qty); });
  const hdDisc = doc.discType === '%' ? net * U.num(doc.discount) / 100 : U.num(doc.discount);
  const freight = U.num(doc.freight), receiving = U.num(doc.receiving), wht = U.num(doc.whtAmount);
  const total = U.r2(net + tax - hdDisc + freight);
  return { gross: U.r2(gross), lineDisc: U.r2(disc), sub: U.r2(net), tax: U.r2(tax), discount: U.r2(hdDisc), freight, receiving, total, qty, wht };
}

/* =========================================================
   Ledger engine — journal entries and stock movements are
   derived from documents (weighted-average costing).
   ========================================================= */
const Ledger = {
  _c: null,
  invalidate() { this._c = null; },
  get() { if (!this._c) this._c = buildLedger(); return this._c; },
  entries() { return this.get().gl; },
  moves() { return this.get().moves; },
};
function postable(k, d) { return !d.void && !d.draft && d.status !== 'Draft' && d.status !== 'Void'; }
function buildLedger() {
  const D = DB.data, gl = [], moves = [], events = [];
  // 1. stock events
  for (const k in DOCS) {
    const T = DOCS[k]; if (!T.stock) continue;
    for (const d of D[k] || []) if (postable(k, d)) (T.stock(d) || []).forEach((e, i) => events.push(Object.assign(e, { k, d, i, date: e.date || d.date, seq: (d.createdAt || 0) })));
  }
  // opening stock
  D.items.forEach(it => { if (it.type === 'Inventory' && U.num(it.openingQty)) events.push({ k: 'item', d: it, item: it.id, loc: it.openingLoc || D.locations[0]?.id, qty: U.num(it.openingQty), unitCost: U.num(it.openingRate || it.purchaseRate), date: it.openingDate || '1900-01-01', seq: 0 }); });
  events.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.qty > 0 ? 0 : 1) - (b.qty > 0 ? 0 : 1) || a.seq - b.seq);
  const pos = {};
  for (const e of events) {
    const p = pos[e.item] || (pos[e.item] = { q: 0, v: 0 });
    const avg = p.q > 0 ? p.v / p.q : U.num(itemOf(e.item)?.purchaseRate);
    if (e.transfer) { e.value = U.r2(Math.abs(e.qty) * avg) * Math.sign(e.qty); }
    else if (e.qty >= 0) {
      e.value = e.valueOverride !== undefined ? U.r2(e.valueOverride) : U.r2(e.qty * (e.unitCost !== undefined && e.unitCost !== null ? e.unitCost : avg));
      p.q += e.qty; p.v += e.value;
    } else {
      e.value = e.valueOverride !== undefined ? U.r2(e.valueOverride) : -U.r2(-e.qty * avg);
      p.q += e.qty; p.v += e.value; if (Math.abs(p.q) < 1e-9) p.v = 0;
    }
    moves.push({ date: e.date, item: e.item, loc: e.loc, qty: e.qty, value: e.value, k: e.k, id: e.d.id, no: e.d.no || e.d.name, party: e.party || e.d.customerId || e.d.supplierId || '', transfer: !!e.transfer, desc: e.desc || '', branch: e.d.branchId, project: e.d.projectId });
    e.d.__ev = e.d.__ev || {}; e.d.__ev[e.i ?? 'o'] = e;
  }
  // 2. GL
  for (const k in DOCS) {
    const T = DOCS[k]; if (!T.gl) continue;
    for (const d of D[k] || []) {
      if (!postable(k, d)) continue;
      const ev = d.__ev || {};
      (T.gl(d, i => ev[i]?.value || 0) || []).forEach(x => {
        if (!x.acct || (!U.r2(x.dr) && !U.r2(x.cr))) return;
        gl.push({ date: x.date || d.date, acct: x.acct, dr: U.r2(x.dr || 0), cr: U.r2(x.cr || 0), k, id: d.id, no: d.no || d.name || '', desc: x.desc ?? (d.notes || d.memo || ''), pt: x.pt || '', party: x.party || '', branch: d.branchId || '', project: x.project || d.projectId || '', cls: x.cls || '', item: x.item || '', employee: x.employee || '' });
      });
    }
  }
  // opening balances
  const obe = sysAcc('OBE');
  D.accounts.forEach(a => { const v = U.num(a.opening); if (!v) return; const dr = DEBIT_CLS[accType(a.type).cls]; gl.push({ date: a.openingDate || '1900-01-01', acct: a.id, dr: dr ? v : 0, cr: dr ? 0 : v, k: 'opening', id: a.id, no: 'Opening', desc: 'Opening balance' }, { date: a.openingDate || '1900-01-01', acct: obe, dr: dr ? 0 : v, cr: dr ? v : 0, k: 'opening', id: a.id, no: 'Opening', desc: 'Opening balance' }); });
  D.customers.forEach(c => { const v = U.num(c.opening); if (!v) return; const ar = c.arAcct || sysAcc('AR'); gl.push({ date: c.openingDate || '1900-01-01', acct: ar, dr: v > 0 ? v : 0, cr: v < 0 ? -v : 0, pt: 'C', party: c.id, k: 'openingC', id: c.id, no: 'Opening', desc: 'Opening balance' }, { date: c.openingDate || '1900-01-01', acct: obe, dr: v < 0 ? -v : 0, cr: v > 0 ? v : 0, k: 'openingC', id: c.id, no: 'Opening', desc: 'Opening balance' }); });
  D.suppliers.forEach(c => { const v = U.num(c.opening); if (!v) return; const ap = c.apAcct || sysAcc('AP'); gl.push({ date: c.openingDate || '1900-01-01', acct: ap, cr: v > 0 ? v : 0, dr: v < 0 ? -v : 0, pt: 'S', party: c.id, k: 'openingS', id: c.id, no: 'Opening', desc: 'Opening balance' }, { date: c.openingDate || '1900-01-01', acct: obe, cr: v < 0 ? -v : 0, dr: v > 0 ? v : 0, k: 'openingS', id: c.id, no: 'Opening', desc: 'Opening balance' }); });
  D.items.forEach(it => { if (it.__ev && it.__ev.o) { const v = it.__ev.o.value; gl.push({ date: it.openingDate || '1900-01-01', acct: sysAcc('INV'), dr: v, cr: 0, k: 'openingI', id: it.id, no: 'Opening', desc: 'Opening stock ' + it.name, item: it.id }, { date: it.openingDate || '1900-01-01', acct: obe, dr: 0, cr: v, k: 'openingI', id: it.id, no: 'Opening', desc: 'Opening stock ' + it.name }); } });
  // clean temp
  for (const k in DOCS) (D[k] || []).forEach(d => delete d.__ev);
  D.items.forEach(it => delete it.__ev);
  gl.sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
  return { gl, moves };
}
/* balance helpers */
function accBalance(id, to, from, opts = {}) {
  let dr = 0, cr = 0;
  for (const e of Ledger.entries()) {
    if (e.acct !== id) continue; if (to && e.date > to) continue; if (from && e.date < from) continue;
    if (opts.branch && e.branch && e.branch !== opts.branch) continue;
    dr += e.dr; cr += e.cr;
  }
  return DEBIT_CLS[accCls(id)] ? U.r2(dr - cr) : U.r2(cr - dr);
}
function partyBalance(t, id, to) {
  let b = 0;
  for (const e of Ledger.entries()) if (e.pt === t && e.party === id && (!to || e.date <= to)) b += t === 'C' ? e.dr - e.cr : e.cr - e.dr;
  return U.r2(b);
}
function stockOf(itemId, locId, to) {
  let q = 0, v = 0;
  for (const m of Ledger.moves()) { if (m.item !== itemId) continue; if (locId && m.loc !== locId) continue; if (to && m.date > to) continue; q += m.qty; v += m.value; }
  return { qty: U.r2(q * 1000) / 1000, value: U.r2(v), avg: q ? v / q : U.num(itemOf(itemId)?.purchaseRate) };
}

/* ---------------- Open items: invoice / bill balances ---------------- */
function paidOn(k, d) {
  const D = DB.data; let paid = 0;
  if (k === 'invoice') {
    D.receipt.forEach(r => { if (!postable('receipt', r)) return; (r.allocs || []).forEach(a => { if (a.docId === d.id) paid += U.num(a.amount); }); });
    D.salesReturn.forEach(r => { if (postable('salesReturn', r) && r.invoiceId === d.id) paid += docCalc(r).total; });
  } else if (k === 'bill') {
    D.payment.forEach(r => { if (!postable('payment', r)) return; (r.allocs || []).forEach(a => { if (a.docId === d.id) paid += U.num(a.amount) + U.num(a.wht); }); });
    D.purchaseReturn.forEach(r => { if (postable('purchaseReturn', r) && r.billId === d.id) paid += docCalc(r).total; });
  }
  return U.r2(paid);
}
function docBalance(k, d) { return U.r2(docCalc(d).total - paidOn(k, d)); }
function dueStatus(k, d) {
  if (d.void || d.status === 'Void') return 'Void';
  if (d.draft) return 'Draft';
  const tot = docCalc(d).total, paid = paidOn(k, d), bal = U.r2(tot - paid);
  if (tot > 0 && bal <= 0.004) return 'Paid';
  if ((d.dueDate || d.date) < U.today()) return 'Overdue';
  return paid > 0 ? 'Partially Paid' : 'Pending';
}
function termDays(termId, date) {
  const t = DB.data.creditTerms.find(x => x.id === termId || x.name === termId); if (!t) return date;
  if (t.days === -1) return U.monthEnd(date);
  if (t.days === -2) return U.monthEnd(U.addMonths(date.slice(0, 8) + '01', 1));
  return U.addDays(date, t.days);
}
const DOCS = {};   // filled by modules.js
