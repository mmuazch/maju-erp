'use strict';
/* =========================================================
   Maju ERP — modules: every document type and master list
   ========================================================= */
const F = {
  no: (l, k = 'no') => ({ k, l, req: true }),
  date: (l = 'Date', k = 'date', req) => ({ k, l, t: 'date', req: req ?? true }),
  cust: (req = true) => ({ k: 'customerId', l: 'Customer', t: 'combo', src: 'customers', req }),
  supp: (req = true) => ({ k: 'supplierId', l: 'Supplier', t: 'combo', src: 'suppliers', req }),
  terms: () => ({ k: 'termId', l: 'Terms', t: 'combo', src: 'terms', req: true }),
  due: () => ({ k: 'dueDate', l: 'Due Date', t: 'date' }),
  ref: (l = 'Ref#') => ({ k: 'ref', l }),
  pos: (req = true) => ({ k: 'placeOfSupply', l: 'Place of Supply', t: 'select', src: 'provinces', req }),
  project: () => ({ k: 'projectId', l: 'Project', t: 'combo', src: 'projects' }),
  docRef: () => ({ k: 'docRef', l: 'Document Ref#' }),
  bank: (l = 'Bank', k = 'bankId', req = false) => ({ k, l, t: 'combo', src: 'banks', req }),
  amounts: () => ({ k: 'amountsAre', l: 'Amounts Are', t: 'select', src: 'amounts', req: true }),
  salesman: () => ({ k: 'salesmanId', l: 'Salesman', t: 'combo', src: 'salesmen' }),
  loc: (l = 'Location', k = 'locationId', req = false) => ({ k, l, t: 'combo', src: 'locations', req }),
  acct: (l = 'Account', k = 'accountId', req = false) => ({ k, l, t: 'combo', src: 'accounts', req }),
  method: () => ({ k: 'method', l: 'Payment Method', t: 'select', src: 'methods' }),
  num: (k, l, o = {}) => Object.assign({ k, l, t: 'num' }, o),
  recurring: () => [{ k: 'profile', l: 'Profile Name', req: true }, { k: 'startOn', l: 'Start On', t: 'date', req: true }, { k: 'endOn', l: 'End On', t: 'date' }, { k: 'neverExpire', l: 'Never Expired', t: 'check' }, { k: 'repeat', l: 'Repeat On', t: 'select', opts: ['Day', 'Week', 'Month', 'Year'], req: true }, { k: 'period', l: 'Period', t: 'num', req: true }, { k: 'active', l: 'Active', t: 'check' }],
};
const agingKpis = (k) => rows => { const t = U.today(), b = [0, 0, 0, 0]; rows.forEach(d => { if (!postable(k, d)) return; const bal = docBalance(k, d); if (bal <= 0) return; const od = U.days(d.dueDate || d.date, t); b[od <= 0 ? 0 : od <= 30 ? 1 : od <= 60 ? 2 : 3] += bal; }); const fb = i => d => { if (!postable(k, d) || docBalance(k, d) <= 0) return false; const od = U.days(d.dueDate || d.date, t); return [od <= 0, od > 0 && od <= 30, od > 30 && od <= 60, od > 60][i]; }; return [{ label: 'Current', value: U.cur(b[0]) .replace(/^(\w+) (.*)$/, (m, c, v) => c + ' ' + U.short(b[0])), icon: 'target', tone: 'ok', f: fb(0) }, { label: '1-30', value: S().currency + ' ' + U.short(b[1]), icon: 'clock', tone: 'warn', f: fb(1) }, { label: '31-60', value: S().currency + ' ' + U.short(b[2]), icon: 'clock', tone: 'info', f: fb(2) }, { label: '> 60', value: S().currency + ' ' + U.short(b[3]), icon: 'alert', tone: 'bad', f: fb(3) }]; };
const countKpis = (statusFn, defs) => rows => defs.map(([label, tone, icon]) => ({ label, tone, icon: icon || 'target', value: String(rows.filter(r => statusFn(r) === label).length), f: r => statusFn(r) === label }));
const dueViews = (k, noun) => [{ l: 'All ' + noun }, { l: 'Paid ' + noun, f: d => dueStatus(k, d) === 'Paid' }, { l: 'Pending ' + noun, f: d => ['Pending', 'Partially Paid'].includes(dueStatus(k, d)) }, { l: 'Overdue ' + noun, f: d => dueStatus(k, d) === 'Overdue' }, { l: 'Void ' + noun, f: d => d.void }, { l: 'Draft ' + noun, f: d => d.draft }];
const ITEM_COLS = ['item', 'desc', 'frac', 'qty', 'suQty', 'unit', 'suRate', 'rate', 'amount', 'disc', 'tax'];
const HIDE_UNIT = ['frac', 'suQty', 'unit', 'suRate'];
const lineQty = l => U.num(l.qty) * (U.num(l.frac) || 1);
const isInv = l => itemOf(l.itemId)?.type === 'Inventory';
const isBundle = l => itemOf(l.itemId)?.type === 'Bundle';
function bundleLines(l) { const it = itemOf(l.itemId); return (it.bundle || []).map(b => ({ itemId: b.itemId, qty: U.num(b.qty) * lineQty(l), frac: 1 })); }
function stockLines(d) { const out = []; (d.lines || []).forEach((l, i) => { if (isInv(l)) out.push([l, i, lineQty(l)]); else if (isBundle(l)) bundleLines(l).forEach((b, j) => { if (isInv(b)) out.push([b, i + ':' + j, U.num(b.qty)]); }); }); return out; }
const defLoc = () => DB.data.locations.find(l => l.isDefault)?.id || DB.data.locations[0]?.id;
const itemDesc = l => (itemOf(l.itemId)?.name || '') + (l.desc ? ' - ' + l.desc : '');

function chainStatus(k, d, finals, vias, done, part) {
  const own = U.sum(d.lines, l => U.num(l.qty)); let got = childQty(k, d, finals);
  childrenOf(k, d).forEach(([k2, x]) => { if (vias.includes(k2)) got += childQty(k2, x, finals); });
  if (!got) return 'Pending'; return got + 1e-9 >= own ? done : part;
}
/* ---------------- sales posting helpers ---------------- */
function salesGL(d, cost, sign = 1, skipStock = false) {
  const c = docCalc(d), ar = cust(d.customerId)?.arAcct || sysAcc('AR'), L = [];
  const P = (acct, dr, cr, desc, x = {}) => L.push(Object.assign({ acct, dr: sign > 0 ? dr : cr, cr: sign > 0 ? cr : dr, desc }, x));
  P(ar, c.total, 0, d.notes || '', { pt: 'C', party: d.customerId });
  (d.lines || []).forEach(l => { if (!l.itemId && !l.accountId) return; const x = lineCalc(l, d), it = itemOf(l.itemId); P(l.accountId || it?.salesAccount || sysAcc('SALES'), 0, x.net, itemDesc(l) || d.notes || '', { item: l.itemId, project: l.projectId || d.projectId }); if (x.tax) P(taxAcct(l.taxId, 'out'), 0, x.tax, 'Tax ' + (taxOf(l.taxId)?.title || '')); });
  if (c.discount) P(sysAcc('DISC_GIVEN'), c.discount, 0, 'Discount');
  if (c.freight) P(sysAcc('FREIGHT_IN'), 0, c.freight, 'Freight');
  if (!skipStock) stockLines(d).forEach(([l, i]) => { const v = Math.abs(cost(i)); if (!v) return; const it = itemOf(l.itemId); P(it?.cogsAccount || sysAcc('COGS'), v, 0, 'CGS /-' + (it?.name || ''), { item: l.itemId }); P(it?.invAccount || sysAcc('INV'), 0, v, 'CGS /-' + (it?.name || ''), { item: l.itemId }); });
  return L;
}
function taxAcct(taxId, side) { const t = taxOf(taxId); if (t && t[side === 'out' ? 'outAcct' : 'inAcct']) return t[side === 'out' ? 'outAcct' : 'inAcct']; return sysAcc(side === 'out' ? 'TAX_OUT' : 'TAX_IN'); }
const fromDN = d => d.fromK === 'deliveryNote' || (d.fromIds || []).some(f => f.k === 'deliveryNote');
const fromGRN = d => d.fromK === 'grn' || (d.fromIds || []).some(f => f.k === 'grn');

/* ---------------- purchase posting helpers ---------------- */
function purchaseGL(d, cost, sign = 1, credit) {
  const c = docCalc(d), L = [];
  const P = (acct, dr, cr, desc, x = {}) => L.push(Object.assign({ acct, dr: sign > 0 ? dr : cr, cr: sign > 0 ? cr : dr, desc }, x));
  credit(P, c);
  (d.cats || []).forEach(l => { if (!l.accountId) return; const x = lineCalc(l, d); P(l.accountId, x.net, 0, l.desc || d.notes || '', { project: l.projectId || d.projectId, cls: l.classId }); if (x.tax) P(taxAcct(l.taxId, 'in'), x.tax, 0, 'Tax ' + (taxOf(l.taxId)?.title || '')); });
  const grn = sign > 0 && fromGRN(d);
  (d.lines || []).forEach((l, i) => {
    if (!l.itemId) return; const x = lineCalc(l, d), it = itemOf(l.itemId);
    if (it?.type === 'Inventory') {
      if (grn && l.srcLine) { const gv = U.r2(lineQty(l) * U.num(l.grnRate ?? l.poRate ?? l.rate)); P(sysAcc('GRNI'), gv, 0, 'GRN cleared - ' + it.name, { item: l.itemId }); if (U.r2(x.net - gv)) P(it.invAccount || sysAcc('INV'), x.net - gv, 0, 'Price difference - ' + it.name, { item: l.itemId }); }
      else if (sign > 0) P(it.invAccount || sysAcc('INV'), x.net, 0, itemDesc(l), { item: l.itemId });
      else { const v = Math.abs(cost(i)); P(it.invAccount || sysAcc('INV'), v, 0, itemDesc(l), { item: l.itemId }); if (U.r2(x.net - v)) P(it.cogsAccount || sysAcc('COGS'), x.net - v, 0, 'Return price difference', { item: l.itemId }); }
    } else P(l.accountId || it?.purchaseAccount || sysAcc('COGS'), x.net, 0, itemDesc(l), { item: l.itemId, project: l.projectId || d.projectId });
    if (x.tax) P(taxAcct(l.taxId, 'in'), x.tax, 0, 'Tax ' + (taxOf(l.taxId)?.title || ''));
  });
  if (c.discount) P(sysAcc('DISC_RECV'), 0, c.discount, 'Discount');
  if (c.freight) P(sysAcc('FREIGHT_OUT'), c.freight, 0, 'Freight');
  return L;
}

/* =========================================================
   SALES
   ========================================================= */
DOCS.estimate = {
  title: 'Estimates', one: 'Estimate', group: 'sales', party: 'C', noLabel: 'Estimate#', grid: 'items', lineCols: ITEM_COLS, hideCols: HIDE_UNIT, itemSrc: 'saleItems', termsBox: true,
  head: d => [F.no('Estimate#'), F.cust(), F.date(), { k: 'expiry', l: 'Expiry Date', t: 'date' }, F.pos(), F.ref(), F.project(), F.salesman(), F.amounts()],
  totals: ['sub', 'freight', 'discount', 'total'], numbered: true, voidable: false,
  status: d => d.declined ? 'Declined' : childrenOf('estimate', d).some(([k]) => k === 'invoice') ? 'Invoiced' : childrenOf('estimate', d).length ? 'Accepted' : (d.expiry && d.expiry < U.today() ? 'Expired' : 'Drafted'),
  kpis: rows => countKpis(DOCS.estimate.status, [['Drafted', 'pri', 'doc'], ['Accepted', 'info', 'check'], ['Invoiced', 'ok', 'check'], ['Expired', 'bad', 'clock']])(rows),
  views: [{ l: 'All Estimates' }, { l: 'Drafted', f: d => DOCS.estimate.status(d) === 'Drafted' }, { l: 'Invoiced', f: d => DOCS.estimate.status(d) === 'Invoiced' }, { l: 'Declined', f: d => d.declined }],
  cols: ['date', 'no', 'customer', 'discount', 'amount', 'status', 'salesman', { h: 'Reference No', v: r => r.ref || '' }],
  convert: [{ l: 'Convert to Invoice', k: 'invoice' }, { l: 'Convert to Sales Order', k: 'salesOrder' }, { l: 'Convert to Delivery Note', k: 'deliveryNote' }],
  extraMenu: (d, r) => [{ label: d.declined ? 'Mark as open' : 'Mark as declined', icon: 'ban', fn: () => { d.declined = !d.declined; DB.upsert('estimate', d); r && r(); } }],
  tplTitle: 'ESTIMATE',
};
DOCS.salesOrder = {
  title: 'Sales Orders', one: 'Sales Order', group: 'sales', party: 'C', noLabel: 'Order#', grid: 'items', lineCols: ITEM_COLS, hideCols: HIDE_UNIT, itemSrc: 'saleItems', termsBox: true,
  head: d => [F.no('SO#'), F.cust(), F.date(), { k: 'expiry', l: 'Expiry Date', t: 'date' }, F.pos(), F.ref('Customer PO#'), F.project(), F.salesman(), F.amounts()],
  totals: ['sub', 'discount', 'total'], discLabel: 'Extra Discount', voidable: true,
  status: d => d.void ? 'Void' : chainStatus('salesOrder', d, ['invoice'], ['deliveryNote'], 'Invoiced', 'Partially Invoiced'),
  kpis: rows => countKpis(DOCS.salesOrder.status, [['Pending', 'warn', 'clock'], ['Partially Invoiced', 'info', 'doc'], ['Invoiced', 'ok', 'check']])(rows),
  views: [{ l: 'All Sales Orders' }, { l: 'Pending', f: d => DOCS.salesOrder.status(d) === 'Pending' }, { l: 'Invoiced', f: d => DOCS.salesOrder.status(d) === 'Invoiced' }],
  cols: ['date', 'no', 'customer', 'discount', 'amount', 'status', 'salesman'],
  convert: [{ l: 'Convert to Invoice', k: 'invoice' }, { l: 'Convert to Delivery Note', k: 'deliveryNote' }, { l: 'Create Purchase Order', k: 'purchaseOrder' }],
  tplTitle: 'SALES ORDER',
};
DOCS.deliveryNote = {
  title: 'Delivery Notes', one: 'Delivery Note', group: 'sales', party: 'C', noLabel: 'DN#', grid: 'items', qtyOnly: true, lineCols: ['item', 'desc', 'frac', 'qty', 'suQty', 'unit'], hideCols: ['frac', 'suQty'], itemSrc: 'saleItems', termsBox: true, stockOut: true,
  head: d => [F.no('DN#'), F.cust(), F.date(), F.ref(), F.docRef(), F.project(), F.loc('From Location', 'locationId', true), { k: 'vehicle', l: 'Vehicle / Carrier' }],
  totals: ['qty'], voidable: true,
  status: d => d.void ? 'Void' : progressStatus('deliveryNote', d, ['invoice'], 'Invoiced', 'Partially Invoiced'),
  kpis: rows => countKpis(DOCS.deliveryNote.status, [['Invoiced', 'ok', 'check'], ['Partially Invoiced', 'info', 'doc'], ['Pending', 'warn', 'clock']])(rows),
  cols: ['date', 'no', 'customer', 'status', { h: 'QTY', num: 1, v: r => U.qty(docCalc(r).qty) }],
  convert: [{ l: 'Convert to Invoice', k: 'invoice' }, { l: 'Convert to Delivery Note Return', k: 'dnReturn' }],
  stock: d => stockLines(d).map(([l, i, q]) => ({ item: l.itemId, loc: d.locationId || defLoc(), qty: -q, i })),
  gl: (d, cost) => { const L = []; stockLines(d).forEach(([l, i]) => { const v = Math.abs(cost(i)); if (!v) return; const it = itemOf(l.itemId); L.push({ acct: it.cogsAccount || sysAcc('COGS'), dr: v, desc: 'CGS /-' + it.name, item: l.itemId }, { acct: it.invAccount || sysAcc('INV'), cr: v, desc: 'CGS /-' + it.name, item: l.itemId }); }); return L; },
  tplTitle: 'DELIVERY NOTE',
};
DOCS.dnReturn = {
  title: 'Delivery Note Returns', one: 'Delivery Note Return', group: 'sales', party: 'C', noLabel: 'DNR#', grid: 'items', qtyOnly: true, lineCols: ['item', 'desc', 'frac', 'qty', 'suQty', 'unit'], hideCols: ['frac', 'suQty'], itemSrc: 'saleItems', termsBox: true,
  head: d => [F.no('DNR#'), F.cust(), F.date(), F.ref(), F.docRef(), F.project(), F.loc('To Location', 'locationId', true)],
  totals: ['qty'], voidable: true,
  status: d => d.void ? 'Void' : progressStatus('dnReturn', d, ['salesReturn'], 'Invoiced', 'Partially Invoiced'),
  kpis: rows => countKpis(DOCS.dnReturn.status, [['Invoiced', 'ok', 'check'], ['Partially Invoiced', 'info', 'doc'], ['Pending', 'warn', 'clock']])(rows),
  cols: ['date', 'no', 'customer', 'status', { h: 'QTY', num: 1, v: r => U.qty(docCalc(r).qty) }],
  convert: [{ l: 'Convert to Sales Return', k: 'salesReturn' }],
  stock: d => stockLines(d).map(([l, i, q]) => ({ item: l.itemId, loc: d.locationId || defLoc(), qty: q, unitCost: null, i })),
  gl: (d, cost) => { const L = []; stockLines(d).forEach(([l, i]) => { const v = Math.abs(cost(i)); if (!v) return; const it = itemOf(l.itemId); L.push({ acct: it.invAccount || sysAcc('INV'), dr: v, desc: 'Returned /-' + it.name, item: l.itemId }, { acct: it.cogsAccount || sysAcc('COGS'), cr: v, desc: 'Returned /-' + it.name, item: l.itemId }); }); return L; },
  tplTitle: 'DELIVERY NOTE RETURN',
};
DOCS.invoice = {
  title: 'Invoices', one: 'Invoice', group: 'sales', party: 'C', noLabel: 'Invoice#', grid: 'items', lineCols: ITEM_COLS.concat(['project', 'cls']), hideCols: HIDE_UNIT.concat(['project', 'cls']), itemSrc: 'saleItems', termsBox: true, packing: true, stockOut: true, draftable: true,
  head: d => [F.no('Invoice#'), F.cust(), F.date(), F.terms(), F.due(), F.ref('Ref/PO#'), F.pos(), F.project(), F.docRef(), F.bank('Bank', 'bankId', false), F.amounts(), F.salesman(), F.loc('Location', 'locationId', true), { k: 'orderNo', l: 'Order Number' }],
  totals: ['sub', 'discount', 'freight', 'total'], voidable: true,
  status: d => dueStatus('invoice', d),
  kpis: agingKpis('invoice'), views: dueViews('invoice', 'Invoices'),
  cols: ['date', 'no', 'customer', 'status', { h: 'Order Number', v: r => r.orderNo || '' }, 'amount', 'paid', 'due', 'salesman'],
  convert: [{ l: 'Convert to return', k: 'salesReturn' }, { l: 'Convert to delivery notes', k: 'deliveryNote' }, { l: 'Convert to delivery notes return', k: 'dnReturn' }, { l: 'Receive payment', k: 'receipt' }],
  extraMenu: d => [{ label: 'Packing Slip', icon: 'print', fn: () => printHtml(paperHtml('invoice', d, 'packingSlip')) }, { label: 'Delivery Note', icon: 'truck', fn: () => printHtml(paperHtml('invoice', d, 'saleDN')) }, { label: 'Add Expenses', icon: 'plus', fn: () => go(`#/expense/new?from=invoice:${d.id}`) }, { label: 'Send to FBR', icon: 'up', fn: () => fbrSync(d) }],
  afterFromExp: true,
  stock: d => fromDN(d) ? [] : stockLines(d).map(([l, i, q]) => ({ item: l.itemId, loc: d.locationId || defLoc(), qty: -q, i })),
  gl: (d, cost) => salesGL(d, cost, 1, fromDN(d)),
  metaExtra: d => d.orderNo ? [['Order No', d.orderNo]] : [],
  tplTitle: 'SALES INVOICE',
};
DOCS.salesReturn = {
  title: 'Sales Returns', one: 'Sales Return', group: 'sales', party: 'C', noLabel: 'SRV#', grid: 'items', lineCols: ITEM_COLS, hideCols: HIDE_UNIT, itemSrc: 'saleItems', termsBox: true,
  head: d => [F.no('SRV#'), F.cust(), F.date(), F.ref('Ref/PO#'), F.pos(), F.project(), F.amounts(), F.loc('Return to Location', 'locationId', true), { k: 'invoiceId', l: 'Against Invoice', t: 'combo', opts: () => DB.data.invoice.filter(x => !d.customerId || x.customerId === d.customerId).map(x => ({ v: x.id, l: x.no, s: U.money(docCalc(x).total) })) }],
  totals: ['sub', 'discount', 'total'], voidable: true,
  status: d => d.void ? 'Void' : d.invoiceId ? 'Adjusted' : 'Un-Adjusted',
  kpis: agingKpis('invoice'),
  views: [{ l: 'All Sales Return' }, { l: 'Adjusted', f: d => !!d.invoiceId }, { l: 'Un-Adjusted', f: d => !d.invoiceId }],
  cols: ['date', 'no', 'customer', 'status', 'amount', { h: 'Paid Amount', num: 1, v: r => U.cur(r.invoiceId ? docCalc(r).total : 0) }],
  stock: d => fromDN(d) || d.fromK === 'dnReturn' || d.noStock ? [] : stockLines(d).map(([l, i, q]) => ({ item: l.itemId, loc: d.locationId || defLoc(), qty: q, unitCost: null, i })),
  gl: (d, cost) => { const L = salesGL(d, () => 0, -1, true); if (!(d.fromK === 'dnReturn' || d.noStock)) stockLines(d).forEach(([l, i]) => { const v = Math.abs(cost(i)); if (!v) return; const it = itemOf(l.itemId); L.push({ acct: it.invAccount || sysAcc('INV'), dr: v, desc: 'Returned /-' + it.name, item: l.itemId }, { acct: it.cogsAccount || sysAcc('COGS'), cr: v, desc: 'Returned /-' + it.name, item: l.itemId }); }); return L; },
  tplTitle: 'SALES RETURN',
};
DOCS.receipt = {
  title: 'Payments Received', one: 'Payment Received', formTitle: 'Customer Receiving', group: 'sales', party: 'C', noLabel: 'Recovery#', grid: null, totals: false, notes: false,
  head: d => [F.no('Receiving#'), F.cust(), F.date(), F.method(), F.ref(), F.bank('Deposit To', 'bankId', true), F.num('bankCharges', 'Bank Charges'), F.num('amount', 'Payment Received', { req: true }), F.num('writeOff', 'Write Off Amount'), F.project(), { k: 'remarks', l: 'Remarks', t: 'textarea', full: true }],
  block: st => allocBlock(st), totalsHtml: st => allocTotals(st), wire: st => wireAlloc(st),
  onHead: (st, k, v) => { if (k === 'customerId') { st.d.allocs = []; $('#xblock').innerHTML = allocBlock(st); wireAlloc(st); } refreshCalc(st); },
  defaults: d => { d.method = 'Cash'; d.bankId = bankAccounts()[0]?.id || ''; d.allocs = []; },
  afterFrom: (d, sk, src) => { if (sk === 'invoice') { d._payInv = src.id; d.lines = []; } },
  validate: d => { const a = U.sum(d.allocs, x => U.num(x.amount)), s = U.num(d.amount) + U.num(d.bankCharges) + U.num(d.writeOff); if (!U.num(d.amount) && !U.num(d.writeOff)) return 'Enter the amount received'; if (a > s + 0.004) return 'Allocated to invoices is more than the amount received'; },
  kpis: rows => { const rec = U.sum(DB.data.invoice.filter(d => postable('invoice', d)), d => Math.max(0, docBalance('invoice', d))); const got = U.sum(rows.filter(r => postable('receipt', r)), r => U.num(r.amount)); return [{ label: 'Receivable', value: U.short(rec), tone: 'warn', icon: 'clock' }, { label: 'Received', value: U.short(got), tone: 'ok', icon: 'check' }]; },
  cols: ['date', 'no', 'bank', 'customer', 'ref', { h: 'Amount', num: 1, v: r => U.cur(r.amount), sortV: r => U.num(r.amount) }, { h: 'Invoices', v: r => (r.allocs || []).length ? (r.allocs.length + ' Invoice' + (r.allocs.length > 1 ? 's' : '')) : 'Advance' }],
  gl: d => { const ar = cust(d.customerId)?.arAcct || sysAcc('AR'), amt = U.num(d.amount), bc = U.num(d.bankCharges), wo = U.num(d.writeOff); return [{ acct: d.bankId, dr: amt, desc: d.remarks || 'Received from ' + partyName('C', d.customerId) }, { acct: sysAcc('BANK_CHG'), dr: bc, desc: 'Bank charges' }, { acct: sysAcc('BAD_DEBT'), dr: wo, desc: 'Written off' }, { acct: ar, cr: amt + bc + wo, pt: 'C', party: d.customerId, desc: d.remarks || 'Payment received' }]; },
  paper: (d, t) => voucherPaper('receipt', d, (d.allocs || []).length ? d.allocs : [{ docId: '', amount: d.amount }], { left: `<b>Received From:</b><br><b>${esc(partyName('C', d.customerId))}</b>`, meta: [['Payment Method', d.method || ''], ['Deposit To', accName(d.bankId)], ...(d.ref ? [['Ref#', d.ref]] : [])], cols: [['Invoice#', a => esc(DB.get('invoice', a.docId)?.no || 'Advance')], ['Invoice Date', a => U.fdate(DB.get('invoice', a.docId)?.date || '')], ['Invoice Amount', a => a.docId ? U.money(docCalc(DB.get('invoice', a.docId) || {}).total) : '', 'n'], ['Payment', a => U.money(a.amount), 'n']], sum: [['Amount Received', S().currency + ' ' + U.money(d.amount), 'big'], ...(U.num(d.bankCharges) ? [['Bank Charges', U.money(d.bankCharges)]] : []), ...(U.num(d.writeOff) ? [['Write Off', U.money(d.writeOff)]] : [])], total: U.num(d.amount), signLast: 'Received By' }),
  tplTitle: 'PAYMENT RECEIPT', noDup: true,
};
DOCS.recurringInvoice = {
  title: 'Recurring Invoices', one: 'Recurring Invoice', recurring: true, target: 'invoice', group: 'sales', party: 'C', grid: 'items', lineCols: ITEM_COLS, hideCols: HIDE_UNIT, itemSrc: 'saleItems', termsBox: true, numbered: false,
  head: d => [F.cust(), F.terms(), F.ref('Ref/PO#'), F.pos(), F.project(), F.amounts(), F.salesman(), F.loc('Location', 'locationId', true), ...F.recurring()],
  totals: ['sub', 'discount', 'freight', 'total'],
  status: d => d.active === false || (d.endOn && !d.neverExpire && d.endOn < U.today()) ? 'Stopped' : 'Active',
  kpis: rows => countKpis(DOCS.recurringInvoice.status, [['Active', 'ok', 'repeat'], ['Stopped', 'grey', 'ban']])(rows),
  cols: [{ h: 'Customer Name', v: r => partyName('C', r.customerId), html: r => `<a class="lnk" data-open="${r.id}">${esc(partyName('C', r.customerId))}</a>` }, 'branch', { h: 'Profile', v: r => r.profile }, { h: 'Frequency', v: r => `Every ${r.period} ${r.repeat}(s)` }, { h: 'Last Invoice', v: r => U.fdate(r.last) }, { h: 'Next Invoice', v: r => U.fdate(nextRun(r)) }, 'status', 'amount'], dateK: 'startOn',
  extraMenu: (d, r) => [{ label: d.active === false ? 'Resume' : 'Stop', icon: 'repeat', fn: () => { d.active = d.active === false; DB.upsert('recurringInvoice', d); r && r(); } }, { label: 'Create invoice now', icon: 'plus', fn: () => { const n = makeFromProfile('recurringInvoice', d, U.today()); toast('Invoice ' + n.no + ' created'); r && r(); } }],
};

/* =========================================================
   PURCHASES
   ========================================================= */
const CAT_COLS = ['acct', 'desc', 'taxable', 'tax', 'total', 'customer', 'project', 'branch'];
const PITEM_COLS = ['item', 'desc', 'frac', 'qty', 'suQty', 'unit', 'suRate', 'rate', 'tax', 'disc', 'amount', 'customer', 'project'];
DOCS.expense = {
  title: 'Expenses', one: 'Expense', group: 'purchase', party: 'S', noLabel: 'Expense#', side: 'buy', cats: true, grid: 'items', catCols: CAT_COLS, lineCols: PITEM_COLS, hideCols: HIDE_UNIT.concat(['customer', 'project', 'branch']), termsBox: true, minLines: 0, noDefaultCat: false,
  newLine: (g) => g === 'cats' ? { accountId: '', desc: '', taxable: '', taxId: '' } : { qty: 1, frac: 1, rate: '', disc: '', taxId: '' },
  head: d => [F.no('Expense#'), F.supp(false), F.date(), { k: 'ref', l: 'Ref#' }, { k: 'payType', l: 'Payment Type', t: 'select', opts: ['Cash', 'Bank', 'Credit'], rerender: true }, ...(d.payType === 'Credit' ? [F.terms(), F.due()] : [F.bank('Payment Account', 'paymentAccount', true)]), F.amounts(), F.project(), F.loc('Location', 'locationId')],
  defaults: d => { d.payType = 'Cash'; d.paymentAccount = bankAccounts()[0]?.id || ''; },
  afterFrom: (d, sk, src) => { if (sk === 'invoice') { d.lines = []; d.cats = [{ accountId: '', desc: 'Expense for invoice ' + src.no, taxable: '', customerId: src.customerId }]; d.supplierId = ''; d.customerId = src.customerId; } },
  totals: ['sub', 'discount', 'total'],
  validate: d => !d.lines.length && !d.cats.length ? 'Add at least one category or item line' : d.payType === 'Credit' && !d.supplierId ? 'Select a supplier for credit expenses' : '',
  status: d => d.void ? 'Void' : d.payType === 'Credit' ? dueStatus('bill', d) === 'Paid' ? 'Paid' : 'Unpaid' : 'Paid',
  kpis: rows => { const by = {}; rows.filter(r => postable('expense', r)).forEach(r => { const a = r.payType === 'Credit' ? 'Credit (A/P)' : accName(r.paymentAccount); by[a] = (by[a] || 0) + docCalc(r).total; }); return Object.entries(by).slice(0, 4).map(([k, v], i) => ({ label: k, value: S().currency + ' ' + U.short(v), tone: ['pri', 'warn', 'info', 'ok'][i], icon: 'pay', f: r => (r.payType === 'Credit' ? 'Credit (A/P)' : accName(r.paymentAccount)) === k })); },
  views: [{ l: 'All Expenses' }, { l: 'Cash / Bank', f: d => d.payType !== 'Credit' }, { l: 'On Credit', f: d => d.payType === 'Credit' }],
  cols: ['date', 'no', 'status', { h: 'Bank', v: r => r.payType === 'Credit' ? 'Credit' : accName(r.paymentAccount) }, 'supplier', 'amount'],
  extraFilter: { l: 'Payment Account', opts: () => SRC.banks(), f: (r, v) => r.paymentAccount === v },
  voidable: true,
  stock: d => stockLines(d).map(([l, i, q]) => ({ item: l.itemId, loc: d.locationId || defLoc(), qty: q, unitCost: lineQty(l) ? lineCalc(l, d).net / lineQty(l) : 0, i })),
  gl: (d, cost) => purchaseGL(d, cost, 1, (P, c) => d.payType === 'Credit' ? P(supp(d.supplierId)?.apAcct || sysAcc('AP'), 0, c.total, d.notes || 'Expense', { pt: 'S', party: d.supplierId }) : P(d.paymentAccount, 0, c.total, d.notes || 'Expense ' + (partyName('S', d.supplierId) || ''))),
  tplTitle: 'EXPENSE VOUCHER',
};
DOCS.recurringExpense = Object.assign({}, DOCS.expense, {
  title: 'Recurring Expenses', one: 'Recurring Expense', recurring: true, target: 'expense', numbered: false, stock: null, gl: null, voidable: false, kpis: null, views: null, extraFilter: null,
  head: d => [F.supp(false), { k: 'payType', l: 'Payment Type', t: 'select', opts: ['Cash', 'Bank', 'Credit'], rerender: true }, ...(d.payType === 'Credit' ? [F.terms()] : [F.bank('Payment Account', 'paymentAccount', true)]), F.amounts(), ...F.recurring()],
  status: d => d.active === false || (d.endOn && !d.neverExpire && d.endOn < U.today()) ? 'Stopped' : 'Active',
  cols: [{ h: 'Supplier Name', v: r => partyName('S', r.supplierId) || '—', html: r => `<a class="lnk" data-open="${r.id}">${esc(partyName('S', r.supplierId) || r.profile)}</a>` }, 'branch', { h: 'Profile', v: r => r.profile }, { h: 'Frequency', v: r => `Every ${r.period} ${r.repeat}(s)` }, { h: 'Last Expense', v: r => U.fdate(r.last) }, { h: 'Next Expense', v: r => U.fdate(nextRun(r)) }, 'status', 'amount'], dateK: 'startOn',
  extraMenu: (d, r) => [{ label: d.active === false ? 'Resume' : 'Stop', icon: 'repeat', fn: () => { d.active = d.active === false; DB.upsert('recurringExpense', d); r && r(); } }],
});
DOCS.recurringExpense.kpis = rows => countKpis(DOCS.recurringExpense.status, [['Active', 'ok', 'repeat'], ['Stopped', 'grey', 'ban']])(rows);
DOCS.purchaseRequest = {
  title: 'Purchase Requests', one: 'Purchase Request', group: 'purchase', noLabel: 'PR#', grid: 'items', qtyOnly: true, lineCols: ['item', 'desc', 'qty', 'unit'], side: 'buy', copyFrom: [{ k: 'demand', l: 'Copy From Demand' }],
  head: d => [F.no('PR#'), F.date(), F.ref(), { k: 'requestedBy', l: 'Requested By' }, F.project(), F.loc('For Location')],
  totals: ['qty'],
  status: d => progressStatus('purchaseRequest', d, ['purchaseOrder'], 'Ordered', 'Partially Ordered'),
  kpis: rows => countKpis(DOCS.purchaseRequest.status, [['Pending', 'warn', 'clock'], ['Partially Ordered', 'info', 'doc'], ['Ordered', 'ok', 'check']])(rows),
  views: [{ l: 'All Purchase Requests' }],
  cols: ['date', 'no', { h: 'Reference#', v: r => r.ref || '' }, 'status', 'qty'],
  convert: [{ l: 'Convert to Purchase Order', k: 'purchaseOrder' }], tplTitle: 'PURCHASE REQUEST',
};
DOCS.purchaseOrder = {
  title: 'Purchase Orders', one: 'Purchase Order', group: 'purchase', party: 'S', noLabel: 'PO#', side: 'buy', cats: true, grid: 'items', catCols: ['acct', 'desc', 'taxable', 'tax', 'total'], lineCols: ['item', 'desc', 'frac', 'qty', 'suQty', 'unit', 'suRate', 'rate', 'tax', 'disc', 'amount'], hideCols: HIDE_UNIT, termsBox: true, minLines: 1, noDefaultCat: true, copyFrom: [{ k: 'purchaseRequest', l: 'Copy From Purchase Request' }],
  head: d => [F.no('PO#'), F.supp(), F.date(), F.terms(), { k: 'expected', l: 'Expected Delivery', t: 'date' }, F.ref('Ref/PO#'), F.loc('Purchase Location'), F.amounts(), F.project()],
  totals: ['sub', 'discount', 'freight', 'total'], voidable: true,
  status: d => d.void ? 'Void' : chainStatus('purchaseOrder', d, ['bill'], ['grn'], 'Billed', 'Partially Billed'),
  kpis: rows => countKpis(DOCS.purchaseOrder.status, [['Pending', 'warn', 'clock'], ['Partially Billed', 'info', 'doc'], ['Billed', 'ok', 'check']])(rows),
  views: [{ l: 'All Purchase Orders' }, { l: 'Pending', f: d => DOCS.purchaseOrder.status(d) === 'Pending' }, { l: 'Billed', f: d => DOCS.purchaseOrder.status(d) === 'Billed' }],
  cols: ['date', 'no', 'supplier', 'status', 'amount'],
  convert: [{ l: 'Convert to Bill', k: 'bill' }, { l: 'Convert to GRN', k: 'grn' }],
  metaExtra: d => d.expected ? [['Expected Delivery', U.fdate(d.expected)]] : [], tplTitle: 'PURCHASE ORDER',
};
DOCS.grn = {
  title: 'Goods Receive Notes', one: 'GRN', group: 'purchase', party: 'S', noLabel: 'GRN#', grid: 'items', qtyOnly: true, side: 'buy', lineCols: ['item', 'desc', 'frac', 'qty', 'suQty', 'unit'], hideCols: ['frac', 'suQty'], copyFrom: [{ k: 'purchaseOrder', l: 'Copy From Purchase Order' }],
  head: d => [F.no('GRN#'), F.supp(), F.date(), F.ref(), F.loc('Location', 'locationId', true), { k: 'vehicle', l: 'Vehicle / Gate pass' }],
  totals: ['qty'], voidable: true,
  onItem: (st, l, it) => { l.grnRate = U.num(it.purchaseRate); },
  beforeSave: d => d.lines.forEach(l => { if (l.grnRate === undefined) l.grnRate = U.num(l.poRate ?? l.rate ?? itemOf(l.itemId)?.purchaseRate); }),
  status: d => d.void ? 'Void' : progressStatus('grn', d, ['bill'], 'Billed', 'Partially Billed'),
  kpis: rows => countKpis(DOCS.grn.status, [['Pending', 'warn', 'clock'], ['Billed', 'ok', 'check'], ['Partially Billed', 'info', 'doc']])(rows),
  views: [{ l: 'All GRN' }],
  cols: ['date', 'no', { h: 'Reference#', v: r => r.ref || '' }, 'status', 'qty', 'supplier'],
  convert: [{ l: 'Convert to Bill', k: 'bill' }, { l: 'Purchase Return', k: 'purchaseReturn' }],
  afterFrom: (d, sk) => { if (sk === 'purchaseOrder') d.lines.forEach(l => { l.grnRate = U.num(l.rate); }); },
  stock: d => stockLines(d).map(([l, i, q]) => ({ item: l.itemId, loc: d.locationId || defLoc(), qty: q, unitCost: U.num(l.grnRate ?? l.poRate ?? itemOf(l.itemId)?.purchaseRate) / (U.num(l.frac) || 1), i })),
  gl: (d, cost) => { const L = []; stockLines(d).forEach(([l, i]) => { const v = cost(i); if (!v) return; L.push({ acct: itemOf(l.itemId).invAccount || sysAcc('INV'), dr: v, desc: 'GRN - ' + itemOf(l.itemId).name, item: l.itemId }, { acct: sysAcc('GRNI'), cr: v, desc: 'GRN - ' + itemOf(l.itemId).name }); }); return L; },
  tplTitle: 'GOODS RECEIVE NOTE',
};
DOCS.bill = {
  title: 'Bills', one: 'Bill', group: 'purchase', party: 'S', noLabel: 'Bill#', side: 'buy', cats: true, grid: 'items', catCols: CAT_COLS, lineCols: PITEM_COLS, hideCols: HIDE_UNIT.concat(['customer', 'project', 'branch']), termsBox: true, minLines: 1, noDefaultCat: true, draftable: true, copyFrom: [{ k: 'purchaseOrder', l: 'Copy From PO' }, { k: 'grn', l: 'Copy From GRN' }],
  head: d => [F.no('Bill#'), F.supp(), F.date(), F.terms(), F.due(), { k: 'supplierRef', l: 'Supplier Bill Ref' }, F.ref('Ref/PO#'), F.loc('Purchase Location'), F.amounts(), F.project()],
  totals: ['sub', 'discount', 'freight', 'total'], voidable: true,
  afterFrom: (d, sk) => { if (sk === 'grn') d.lines.forEach(l => { l.rate = U.num(l.grnRate ?? itemOf(l.itemId)?.purchaseRate); l.taxId = itemOf(l.itemId)?.purchaseTax || ''; }); },
  status: d => dueStatus('bill', d),
  kpis: agingKpis('bill'), views: dueViews('bill', 'Bills'),
  cols: ['date', 'no', 'supplier', 'status', { h: 'PO#', v: r => r.poNo || (r.fromK === 'purchaseOrder' ? DB.get('purchaseOrder', r.fromId)?.no : '') || '' }, 'due', 'amount', 'paid'],
  convert: [{ l: 'Convert to Purchase Return', k: 'purchaseReturn' }, { l: 'Make Payment', k: 'payment' }],
  stock: d => fromGRN(d) ? stockLines(d).map(([l, i, q]) => l.srcLine ? { item: l.itemId, loc: d.locationId || defLoc(), qty: 0, valueOverride: lineCalc(l, d).net - U.r2(lineQty(l) * U.num(l.grnRate ?? l.poRate ?? l.rate)), i } : { item: l.itemId, loc: d.locationId || defLoc(), qty: q, unitCost: lineQty(l) ? lineCalc(l, d).net / lineQty(l) : 0, i }) : stockLines(d).map(([l, i, q]) => ({ item: l.itemId, loc: d.locationId || defLoc(), qty: q, unitCost: lineQty(l) ? lineCalc(l, d).net / lineQty(l) : 0, i })),
  gl: (d, cost) => purchaseGL(d, cost, 1, (P, c) => P(supp(d.supplierId)?.apAcct || sysAcc('AP'), 0, c.total, d.notes || 'Bill ' + (d.supplierRef || ''), { pt: 'S', party: d.supplierId })),
  metaExtra: d => d.supplierRef ? [['Supplier Bill Ref', d.supplierRef]] : [], tplTitle: 'BILL',
};
DOCS.recurringBill = Object.assign({}, DOCS.bill, {
  title: 'Recurring Bills', one: 'Recurring Bill', recurring: true, target: 'bill', numbered: false, stock: null, gl: null, voidable: false, views: null, draftable: false, copyFrom: null,
  head: d => [F.supp(), F.terms(), F.ref('Ref/PO#'), F.loc('Purchase Location'), F.amounts(), ...F.recurring()],
  status: d => d.active === false || (d.endOn && !d.neverExpire && d.endOn < U.today()) ? 'In-Active' : 'Active',
  cols: [{ h: 'Supplier Name', v: r => partyName('S', r.supplierId), html: r => `<a class="lnk" data-open="${r.id}">${esc(partyName('S', r.supplierId))}</a>` }, 'branch', { h: 'Profile', v: r => r.profile }, { h: 'Frequency', v: r => `Every ${r.period} ${r.repeat}(s)` }, { h: 'Last Bill', v: r => U.fdate(r.last) }, { h: 'Next Bill', v: r => U.fdate(nextRun(r)) }, 'status', 'amount'], dateK: 'startOn',
  extraMenu: (d, r) => [{ label: d.active === false ? 'Resume' : 'Stop', icon: 'repeat', fn: () => { d.active = d.active === false; DB.upsert('recurringBill', d); r && r(); } }],
});
DOCS.recurringBill.kpis = rows => countKpis(DOCS.recurringBill.status, [['Active', 'ok', 'repeat'], ['In-Active', 'grey', 'ban']])(rows);
DOCS.payment = {
  title: 'Payments Made', one: 'Payment Made', formTitle: 'Supplier Payment', group: 'purchase', party: 'S', noLabel: 'Payment#', grid: null, totals: false, notes: false,
  head: d => [F.no('Payment#'), F.supp(), F.date(), F.method(), F.ref('Ref# / Cheque#'), F.bank('Paid Through', 'bankId', true), F.num('bankCharges', 'Bank Charges'), F.num('amount', 'Amount Paid', { req: true }), F.num('writeOff', 'Write Off Amount (discount)'), F.project(), { k: 'remarks', l: 'Remarks', t: 'textarea', full: true }],
  block: st => allocBlock(st), totalsHtml: st => allocTotals(st), wire: st => wireAlloc(st),
  onHead: (st, k) => { if (k === 'supplierId') { st.d.allocs = []; $('#xblock').innerHTML = allocBlock(st); wireAlloc(st); } refreshCalc(st); },
  defaults: d => { d.method = 'Cash'; d.bankId = bankAccounts()[0]?.id || ''; d.allocs = []; },
  afterFrom: (d, sk, src) => { if (sk === 'bill') { d._payBill = src.id; d.lines = []; } },
  validate: d => { const a = U.sum(d.allocs, x => U.num(x.amount)); if (!U.num(d.amount) && !U.num(d.writeOff)) return 'Enter the amount paid'; if (a > U.num(d.amount) + U.num(d.writeOff) + 0.004) return 'Allocated to bills is more than the amount paid'; },
  kpis: rows => { const pay = U.sum(DB.data.bill.filter(d => postable('bill', d)), d => Math.max(0, docBalance('bill', d))); const paid = U.sum(rows.filter(r => postable('payment', r)), r => U.num(r.amount)); return [{ label: 'Payable', value: U.short(pay), tone: 'warn', icon: 'clock' }, { label: 'Paid', value: U.short(paid), tone: 'ok', icon: 'check' }]; },
  cols: ['date', 'no', 'bank', { h: 'Supplier', v: r => partyName('S', r.supplierId) }, 'ref', { h: 'Amount', num: 1, v: r => U.cur(r.amount), sortV: r => U.num(r.amount) }, { h: 'Bills', v: r => (r.allocs || []).length ? r.allocs.length + ' Bill' + (r.allocs.length > 1 ? 's' : '') : 'Advance' }],
  gl: d => { const ap = supp(d.supplierId)?.apAcct || sysAcc('AP'), amt = U.num(d.amount), bc = U.num(d.bankCharges), wo = U.num(d.writeOff), wht = U.sum(d.allocs, a => U.num(a.wht)); return [{ acct: ap, dr: amt + wo + wht, pt: 'S', party: d.supplierId, desc: d.remarks || 'Payment made' }, { acct: d.bankId, cr: amt + bc, desc: d.remarks || 'Paid to ' + partyName('S', d.supplierId) }, { acct: sysAcc('BANK_CHG'), dr: bc, desc: 'Bank charges' }, { acct: sysAcc('DISC_RECV'), cr: wo, desc: 'Discount received' }, { acct: sysAcc('WHT_P'), cr: wht, desc: 'Income tax withheld' }]; },
  paper: (d, t) => voucherPaper('payment', d, (d.allocs || []).length ? d.allocs : [{ docId: '', amount: d.amount }], { left: `<b>Paid To:</b><br><b>${esc(partyName('S', d.supplierId))}</b>`, meta: [['Payment Method', d.method || ''], ['Paid Through', accName(d.bankId)], ...(d.ref ? [['Ref#', d.ref]] : [])], cols: [['Bill#', a => esc((DB.get('bill', a.docId) || DB.get('expense', a.docId))?.no || 'Advance')], ['Bill Date', a => U.fdate((DB.get('bill', a.docId) || DB.get('expense', a.docId))?.date || '')], ['WHT', a => U.num(a.wht) ? U.money(a.wht) : '', 'n'], ['Payment', a => U.money(a.amount), 'n']], sum: [['Amount Paid', S().currency + ' ' + U.money(d.amount), 'big']], total: U.num(d.amount), signLast: 'Received By' }),
  tplTitle: 'PAYMENT VOUCHER', noDup: true,
};
DOCS.purchaseReturn = {
  title: 'Purchase Returns', one: 'Purchase Return', group: 'purchase', party: 'S', noLabel: 'PRV#', side: 'buy', cats: true, grid: 'items', catCols: ['acct', 'desc', 'taxable', 'tax', 'total'], lineCols: ['item', 'desc', 'frac', 'qty', 'suQty', 'unit', 'suRate', 'rate', 'tax', 'disc', 'amount'], hideCols: HIDE_UNIT, termsBox: true, minLines: 1, noDefaultCat: true, stockOut: true,
  head: d => [F.no('PRV#'), F.supp(), F.date(), F.terms(), F.due(), F.ref('Ref/PO#'), F.loc('Purchase Location', 'locationId', true), F.amounts(), { k: 'billId', l: 'Against Bill', t: 'combo', opts: () => DB.data.bill.filter(x => !d.supplierId || x.supplierId === d.supplierId).map(x => ({ v: x.id, l: x.no, s: U.money(docCalc(x).total) })) }],
  totals: ['sub', 'discount', 'total'], voidable: true,
  status: d => d.void ? 'Void' : d.billId ? 'Adjusted' : 'Un-Adjusted',
  kpis: rows => countKpis(DOCS.purchaseReturn.status, [['Adjusted', 'ok', 'check'], ['Un-Adjusted', 'warn', 'clock']])(rows),
  views: [{ l: 'All Purchase Return' }],
  cols: ['date', 'no', 'supplier', 'status', 'amount', { h: 'Paid Amount', num: 1, v: r => U.cur(r.billId ? docCalc(r).total : 0) }],
  stock: d => stockLines(d).map(([l, i, q]) => ({ item: l.itemId, loc: d.locationId || defLoc(), qty: -q, i })),
  gl: (d, cost) => purchaseGL(d, cost, -1, (P, c) => P(supp(d.supplierId)?.apAcct || sysAcc('AP'), 0, c.total, d.notes || 'Purchase return', { pt: 'S', party: d.supplierId })),
  tplTitle: 'PURCHASE RETURN',
};

/* =========================================================
   ITEMS: adjustments & consumption
   ========================================================= */
DOCS.adjustment = {
  title: 'Inventory Adjustments', one: 'Adjustment', noLabel: 'Adjustment#', grid: 'items', qtyOnly: true, itemSrc: 'stockItems', stockDoc: true, currencyNote: false,
  typeRadio: { k: 'adjType', l: 'Adjustment Type', t: 'radio', opts: [['qty', 'Quantity'], ['value', 'Value']], req: true },
  head: d => [F.no('Adjustment#'), F.acct('Account', 'accountId', true), F.ref('Reference#'), { k: 'reason', l: 'Reason', t: 'select', src: 'adjReasons', req: true }, F.date(), F.loc('Location', 'locationId', true)],
  defaults: d => { d.adjType = 'qty'; d.accountId = sysAcc('SHRINK'); d.reason = DB.data.adjReasons[0]?.name; },
  totals: false, notes: true,
  onItem: (st, l, it) => { l.inHand = stockOf(it.id, st.d.locationId).qty; l.rate = U.r2(stockOf(it.id).avg); l.newValue = stockOf(it.id).value; },
  validate: d => !d.lines.length ? 'Add at least one item' : '',
  kpis: rows => DB.data.adjReasons.slice(0, 4).map((r, i) => ({ label: r.name, value: String(rows.filter(x => x.reason === r.name).length), tone: ['bad', 'warn', 'grey', 'info'][i], icon: 'alert', f: x => x.reason === r.name })),
  cols: [{ h: 'Name', v: r => r.no, html: r => `<a class="lnk" data-open="${r.id}">${esc(r.no)}</a>` }, 'date', { h: 'Account', v: r => accName(r.accountId) }, { h: 'Reason', v: r => r.reason || '' }, { h: 'Type', v: r => r.adjType === 'value' ? 'Value' : 'Quantity' }],
  stock: d => (d.lines || []).map((l, i) => { if (!isInv(l)) return null; if (d.adjType === 'value') { return { item: l.itemId, loc: d.locationId || defLoc(), qty: 0, valueOverride: U.num(l.newValue) - U.num(l.curValue ?? 0), i }; } const q = U.num(l.adjQty ?? (U.num(l.inHand) - U.num(l.sysQty))); return q ? { item: l.itemId, loc: d.locationId || defLoc(), qty: q, unitCost: q > 0 ? (U.num(l.rate) || null) : undefined, i } : null; }).filter(Boolean),
  beforeSave: d => d.lines.forEach(l => { if (d.adjType === 'value') { l.curValue = stockOf(l.itemId, null, d.date).value; } else { const sq = stockOf(l.itemId, d.locationId, d.date).qty; const old = d.id ? (DB.get('adjustment', d.id)?.lines || []).find(x => x.itemId === l.itemId) : null; l.sysQty = old && old.sysQty !== undefined && U.num(old.inHand) === U.num(l.inHand) ? old.sysQty : sq; l.adjQty = U.r2((U.num(l.inHand) - U.num(l.sysQty)) * 1000) / 1000; } }),
  gl: (d, cost) => { const L = []; (d.lines || []).forEach((l, i) => { const v = cost(i); if (!v) return; const it = itemOf(l.itemId); L.push({ acct: it.invAccount || sysAcc('INV'), dr: v > 0 ? v : 0, cr: v < 0 ? -v : 0, desc: (d.reason || 'Adjustment') + ' - ' + it.name, item: l.itemId }, { acct: d.accountId || sysAcc('SHRINK'), dr: v < 0 ? -v : 0, cr: v > 0 ? v : 0, desc: (d.reason || 'Adjustment') + ' - ' + it.name, item: l.itemId }); }); return L; },
  paper: (d, t) => voucherPaper('adjustment', d, d.lines, { meta: [['Reason', d.reason || ''], ['Account', accName(d.accountId)], ['Location', loc(d.locationId)?.name || '']], cols: d.adjType === 'value' ? [['Item', l => esc(itemOf(l.itemId)?.name || '')], ['Old Value', l => U.money(l.curValue), 'n'], ['New Value', l => U.money(l.newValue), 'n']] : [['Item', l => esc(itemOf(l.itemId)?.name || '')], ['System Qty', l => U.qty(l.sysQty), 'n'], ['Qty in Hand', l => U.qty(l.inHand), 'n'], ['Adj. Qty', l => U.qty(l.adjQty), 'n'], ['Description', l => esc(l.desc || '')]], total: 0 }),
  tplTitle: 'INVENTORY ADJUSTMENT',
};
DOCS.consumption = {
  title: 'Inventory Consumption', one: 'Consumption', noLabel: 'Consumption#', grid: 'items', qtyOnly: true, itemSrc: 'stockItems', stockDoc: true, stockOut: true, currencyNote: false,
  lineCols: ['item', 'sysQty', 'qty', 'remain', 'frac', 'suQty', 'unit', 'cost', 'desc', 'cls', 'project'], hideCols: ['frac', 'suQty', 'cls', 'project'], colLabel: { qty: 'Qty Consumed' },
  head: d => [F.no('Consumption#'), F.ref('Reference#'), F.acct('Account', 'accountId', true), { k: 'reason', l: 'Reason', t: 'select', src: 'consReasons', req: true }, F.date(), F.loc('Location', 'locationId', true), F.project()],
  defaults: d => { d.accountId = DB.data.accounts.find(a => a.name === 'SUPPLIES')?.id || sysAcc('COGS'); d.reason = DB.data.consReasons[0]?.name; },
  totals: ['qty'],
  kpis: rows => { const low = DB.data.items.filter(i => i.type === 'Inventory' && U.num(i.reorder) > 0 && stockOf(i.id).qty <= U.num(i.reorder) && stockOf(i.id).qty > 0).length; const out = DB.data.items.filter(i => i.type === 'Inventory' && stockOf(i.id).qty <= 0).length; return [{ label: 'Low Stock', value: String(low), tone: 'warn', icon: 'alert' }, { label: 'Out of Stock', value: String(out), tone: 'bad', icon: 'ban' }]; },
  cols: [{ h: 'Name', v: r => r.no, html: r => `<a class="lnk" data-open="${r.id}">${esc(r.no)}</a>` }, 'date', { h: 'Account', v: r => accName(r.accountId) }, { h: 'Reason', v: r => r.reason || '' }, 'qty'],
  stock: d => stockLines(d).map(([l, i, q]) => ({ item: l.itemId, loc: d.locationId || defLoc(), qty: -q, i })),
  gl: (d, cost) => { const L = []; stockLines(d).forEach(([l, i]) => { const v = Math.abs(cost(i)); if (!v) return; const it = itemOf(l.itemId); L.push({ acct: d.accountId || sysAcc('COGS'), dr: v, desc: (d.reason || 'Consumed') + ' - ' + it.name, item: l.itemId, project: l.projectId || d.projectId, cls: l.classId }, { acct: it.invAccount || sysAcc('INV'), cr: v, desc: (d.reason || 'Consumed') + ' - ' + it.name, item: l.itemId }); }); return L; },
  tplTitle: 'INVENTORY CONSUMPTION',
};

/* =========================================================
   ACCOUNTS
   ========================================================= */
DOCS.journal = {
  title: 'Journals', one: 'Journal', noLabel: 'Journal#', grid: 'jv', lineCols: ['jacct', 'desc', 'debit', 'credit', 'contact', 'project', 'employee', 'branch'], hideCols: ['employee', 'branch'], draftable: true, minLines: 2,
  newLine: () => ({ accountId: '', desc: '', dr: '', cr: '' }),
  head: d => [F.no('Journal#'), F.date(), { k: 'jtype', l: 'Journal Type', t: 'select', src: 'jtypes', req: true }, F.ref(), F.pos(false), { k: 'currency', l: 'Currency', t: 'select', src: 'currencies', req: true }],
  defaults: d => { d.jtype = DB.data.journalTypes[0]?.id; d.currency = S().currency; },
  totals: ['jv'],
  validate: d => { if (d.lines.length < 2) return 'A journal needs at least two lines'; const dr = U.sum(d.lines, l => U.num(l.dr)), cr = U.sum(d.lines, l => U.num(l.cr)); if (Math.abs(dr - cr) > 0.004) return 'Debits and credits must be equal (difference ' + U.money(dr - cr) + ')'; if (!dr) return 'Enter amounts'; if (d.lines.some(l => !l.accountId)) return 'Every line needs an account'; },
  status: d => d.draft ? 'Un-Published' : 'Published',
  kpis: rows => [{ label: 'All', value: String(rows.length), tone: 'pri', icon: 'doc' }, { label: 'Published', value: String(rows.filter(r => !r.draft).length), tone: 'ok', icon: 'check', f: r => !r.draft }, { label: 'Un-Published', value: String(rows.filter(r => r.draft).length), tone: 'warn', icon: 'clock', f: r => r.draft }],
  views: [{ l: 'All Journals' }],
  cols: ['date', 'no', { h: 'Type', v: r => DB.data.journalTypes.find(t => t.id === r.jtype)?.code || 'JV' }, 'status', 'ref', { h: 'Amount', num: 1, v: r => U.cur(U.sum(r.lines, l => U.num(l.dr))), sortV: r => U.sum(r.lines, l => U.num(l.dr)) }],
  extraFilter: { l: 'Account', opts: () => SRC.accounts(), f: (r, v) => r.lines.some(l => l.accountId === v) },
  gl: d => d.lines.map(l => { const [pt, party] = (l.contact || '').split(':'); return { acct: l.accountId, dr: U.num(l.dr), cr: U.num(l.cr), desc: l.desc || d.notes || '', pt: party ? pt : '', party: party || '', project: l.projectId, branch: l.branchId, employee: l.employeeId }; }),
  paper: (d, t) => voucherPaper('journal', d, d.lines, { meta: [['Type', DB.data.journalTypes.find(x => x.id === d.jtype)?.name || 'Journal Voucher'], ...(d.ref ? [['Ref#', d.ref]] : [])], cols: [['Account', l => esc(accName(l.accountId)) + (l.contact ? `<br><small>${esc(partyName(...l.contact.split(':')))}</small>` : '')], ['Description', l => esc(l.desc || '')], ['Debit', l => U.num(l.dr) ? U.money(l.dr) : '', 'n'], ['Credit', l => U.num(l.cr) ? U.money(l.cr) : '', 'n']], foot: ['', 'Total', U.money(U.sum(d.lines, l => U.num(l.dr))), U.money(U.sum(d.lines, l => U.num(l.cr)))], total: U.sum(d.lines, l => U.num(l.dr)), notesLabel: 'Notes' }),
  tplTitle: 'JOURNAL VOUCHER', voidable: false,
};
DOCS.recurringJournal = Object.assign({}, DOCS.journal, {
  title: 'Recurring Journals', one: 'Recurring Journal', recurring: true, target: 'journal', numbered: false, gl: null, draftable: false, kpis: null, views: null, extraFilter: null,
  head: d => [{ k: 'jtype', l: 'Journal Type', t: 'select', src: 'jtypes', req: true }, F.ref(), { k: 'currency', l: 'Currency', t: 'select', src: 'currencies', req: true }, ...F.recurring()],
  status: d => d.active === false || (d.endOn && !d.neverExpire && d.endOn < U.today()) ? 'In-Active' : 'Active',
  cols: [{ h: 'Profile', v: r => r.profile, html: r => `<a class="lnk" data-open="${r.id}">${esc(r.profile)}</a>` }, 'branch', { h: 'Frequency', v: r => `Every ${r.period} ${r.repeat}(s)` }, { h: 'Last Journal', v: r => U.fdate(r.last) }, { h: 'Next Journal', v: r => U.fdate(nextRun(r)) }, 'status', { h: 'Amount', num: 1, v: r => U.cur(U.sum(r.lines, l => U.num(l.dr))) }], dateK: 'startOn',
  extraMenu: (d, r) => [{ label: d.active === false ? 'Resume' : 'Stop', icon: 'repeat', fn: () => { d.active = d.active === false; DB.upsert('recurringJournal', d); r && r(); } }],
});
DOCS.recurringJournal.kpis = rows => countKpis(DOCS.recurringJournal.status, [['Active', 'ok', 'repeat'], ['In-Active', 'grey', 'ban']])(rows);

/* =========================================================
   STOCK: demand, issue to location, receipt in location
   ========================================================= */
DOCS.demand = {
  title: 'Demands', one: 'Demand', noLabel: 'DM#', grid: 'items', qtyOnly: true, lineCols: ['item', 'desc', 'qty', 'unit'], saveNew: true, currencyNote: false, itemSrc: 'stockItems',
  head: d => [F.no('DM#'), F.loc('Demand Location', 'locationId', true), F.date(), F.ref(), { k: 'demandTo', l: 'Demand To (store)', t: 'combo', src: 'locations' }],
  totals: ['qty'],
  status: d => progressStatus('demand', d, ['itl', 'purchaseRequest'], 'Demanded', 'Partially Demanded'),
  kpis: rows => countKpis(DOCS.demand.status, [['Demanded', 'ok', 'check'], ['Partially Demanded', 'info', 'doc'], ['Pending', 'warn', 'clock']])(rows),
  views: [{ l: 'All Demands' }],
  cols: ['date', 'no', { h: 'Demand To', v: r => loc(r.demandTo || r.locationId)?.name || '' }, 'status', 'qty'],
  convert: [{ l: 'Issue to Location', k: 'itl' }, { l: 'Create Purchase Request', k: 'purchaseRequest' }], metaLeft: d => `<b>Demand Location:</b><br>${esc(loc(d.locationId)?.name || '')}`, tplTitle: 'DEMAND',
};
DOCS.itl = {
  title: 'Issue To Locations', one: 'Issue To Location', noLabel: 'ITL#', grid: 'items', qtyOnly: true, lineCols: ['item', 'frac', 'desc', 'qty', 'unit', 'suQty'], hideCols: ['frac', 'suQty'], saveNew: true, stockOut: true, currencyNote: false, itemSrc: 'stockItems', copyFrom: [{ k: 'demand', l: 'Copy From Demand' }],
  head: d => [F.no('ITL#'), F.loc('Issue From', 'fromLoc', true), F.loc('Location (issue to)', 'locationId', true), F.date(), F.ref(), { k: 'carrier', l: 'Carrier' }],
  defaults: d => { d.fromLoc = defLoc(); d.locationId = DB.data.locations.find(l => l.id !== d.fromLoc)?.id || ''; },
  stockLoc: d => d.fromLoc,
  validate: d => !d.lines.length ? 'Add at least one item' : d.fromLoc === d.locationId ? 'Issue-from and issue-to locations must be different' : '',
  totals: ['qty'],
  status: d => progressStatus('itl', d, ['ril'], 'Received', 'Partially Received'),
  kpis: rows => countKpis(DOCS.itl.status, [['Received', 'ok', 'check'], ['Partially Received', 'info', 'doc'], ['Pending', 'warn', 'clock']])(rows),
  views: [{ l: 'All Issue To Locations' }],
  cols: ['date', 'no', { h: 'Issue To', v: r => loc(r.locationId)?.name || '' }, 'status', 'qty'],
  convert: [{ l: 'Receipt in Location', k: 'ril' }],
  stock: d => { const out = []; stockLines(d).forEach(([l, i, q]) => { out.push({ item: l.itemId, loc: d.fromLoc || defLoc(), qty: -q, transfer: true, i }, { item: l.itemId, loc: 'transit', qty: q, transfer: true, i: i + 't' }); }); return out; },
  metaLeft: d => `<b>Issue From:</b> ${esc(loc(d.fromLoc)?.name || '')}<br><b>Issue To:</b> ${esc(loc(d.locationId)?.name || '')}${d.carrier ? '<br><b>Carrier:</b> ' + esc(d.carrier) : ''}`, tplTitle: 'ISSUE TO LOCATION',
};
DOCS.ril = {
  title: 'Receipt In Location', one: 'Receipt In Location', noLabel: 'RIL#', grid: 'items', qtyOnly: true, lineCols: ['item', 'frac', 'desc', 'qty', 'unit', 'suQty'], hideCols: ['frac', 'suQty'], saveNew: true, currencyNote: false, itemSrc: 'stockItems', copyFrom: [{ k: 'itl', l: 'Copy From ITL' }],
  head: d => [F.no('RIL#'), F.loc('Location', 'locationId', true), F.date(), F.ref(), F.acct('Chart of Account'), { k: 'carrier', l: 'Carrier' }],
  defaults: d => { d.fromLoc = 'transit'; },
  validate: d => !d.lines.length ? 'Add at least one item' : !d.fromK && !(d.fromIds || []).length ? 'Use “Copy From ITL” to receive stock that was issued' : '',
  totals: ['qty'], draftable: true,
  status: d => d.draft ? 'Drafted' : 'Issued',
  kpis: rows => [{ label: 'Drafted', value: String(rows.filter(r => r.draft).length), tone: 'grey', icon: 'doc', f: r => r.draft }, { label: 'Issued', value: String(rows.filter(r => !r.draft).length), tone: 'ok', icon: 'check', f: r => !r.draft }],
  cols: ['date', 'no', { h: 'Issue Store', v: r => loc(DB.get('itl', r.fromId)?.fromLoc)?.name || '' }, 'qty'],
  stock: d => { const out = []; stockLines(d).forEach(([l, i, q]) => { out.push({ item: l.itemId, loc: 'transit', qty: -q, transfer: true, i }, { item: l.itemId, loc: d.locationId, qty: q, transfer: true, i: i + 'r' }); }); return out; },
  metaLeft: d => `<b>Received at:</b> ${esc(loc(d.locationId)?.name || '')}`, tplTitle: 'RECEIPT IN LOCATION',
};

/* =========================================================
   CASH & BANKS vouchers
   ========================================================= */
DOCS.fundsIn = {
  title: 'Funds In', one: 'Funds-In', noLabel: 'Voucher#', grid: 'jv', lineCols: ['jacct', 'desc', 'amount2', 'contact', 'project'], cols2: null, minLines: 1, hideCols: ['project'],
  newLine: () => ({ accountId: '', desc: '', amt: '' }),
  head: d => [F.no('Voucher#'), F.date(), F.bank('Deposit To', 'bankId', true), F.method(), F.ref('Ref# / Cheque#'), { k: 'receivedFrom', l: 'Received From' }],
  defaults: d => { d.bankId = bankAccounts()[0]?.id; d.method = 'Cash'; },
  totalsHtml: st => `<div class="totals"><div class="tr big"><span>Total (${S().currency})</span><b>${U.money(U.sum(st.d.lines, l => U.num(l.amt)))}</b></div></div>`,
  validate: d => !d.lines.length || !U.sum(d.lines, l => U.num(l.amt)) ? 'Enter at least one line with an amount' : d.lines.some(l => !l.accountId) ? 'Every line needs an account' : '',
  cols: ['date', 'no', 'bank', { h: 'Received From', v: r => r.receivedFrom || '' }, 'ref', { h: 'Amount', num: 1, v: r => U.cur(U.sum(r.lines, l => U.num(l.amt))) }],
  gl: d => [{ acct: d.bankId, dr: U.sum(d.lines, l => U.num(l.amt)), desc: d.notes || 'Funds in ' + (d.receivedFrom || '') }].concat(d.lines.map(l => { const [pt, party] = (l.contact || '').split(':'); return { acct: l.accountId, cr: U.num(l.amt), desc: l.desc || d.notes || '', pt: party ? pt : '', party: party || '', project: l.projectId }; })),
  paper: (d, t) => voucherPaper('fundsIn', d, d.lines, { left: `<b>Received From:</b> ${esc(d.receivedFrom || '')}<br><b>Deposit To:</b> ${esc(accName(d.bankId))}`, meta: [['Method', d.method || ''], ...(d.ref ? [['Ref#', d.ref]] : [])], cols: [['Account', l => esc(accName(l.accountId))], ['Description', l => esc(l.desc || '')], ['Amount', l => U.money(l.amt), 'n']], sum: [['Total', S().currency + ' ' + U.money(U.sum(d.lines, l => U.num(l.amt))), 'big']], total: U.sum(d.lines, l => U.num(l.amt)), notesLabel: 'Notes' }),
  tplTitle: 'BANK RECEIPT VOUCHER',
};
DOCS.fundsOut = Object.assign({}, DOCS.fundsIn, {
  title: 'Funds Out', one: 'Funds-Out', head: d => [F.no('Voucher#'), F.date(), F.bank('Paid From', 'bankId', true), F.method(), F.ref('Ref# / Cheque#'), { k: 'paidTo', l: 'Paid To' }],
  cols: ['date', 'no', 'bank', { h: 'Paid To', v: r => r.paidTo || '' }, 'ref', { h: 'Amount', num: 1, v: r => U.cur(U.sum(r.lines, l => U.num(l.amt))) }],
  gl: d => [{ acct: d.bankId, cr: U.sum(d.lines, l => U.num(l.amt)), desc: d.notes || 'Funds out ' + (d.paidTo || '') }].concat(d.lines.map(l => { const [pt, party] = (l.contact || '').split(':'); return { acct: l.accountId, dr: U.num(l.amt), desc: l.desc || d.notes || '', pt: party ? pt : '', party: party || '', project: l.projectId }; })),
  paper: (d, t) => voucherPaper('fundsOut', d, d.lines, { left: `<b>Paid To:</b> ${esc(d.paidTo || '')}<br><b>Paid From:</b> ${esc(accName(d.bankId))}`, meta: [['Method', d.method || ''], ...(d.ref ? [['Ref#', d.ref]] : [])], cols: [['Account', l => esc(accName(l.accountId))], ['Description', l => esc(l.desc || '')], ['Amount', l => U.money(l.amt), 'n']], sum: [['Total', S().currency + ' ' + U.money(U.sum(d.lines, l => U.num(l.amt))), 'big']], total: U.sum(d.lines, l => U.num(l.amt)), notesLabel: 'Notes', signLast: 'Received By' }),
  tplTitle: 'BANK PAYMENT VOUCHER',
});
LCOL.amount2 = { h: 'Amount', t: 'num', k: 'amt' };
DOCS.transfer = {
  title: 'Fund Transfers', one: 'Fund Transfer', noLabel: 'Transfer#', grid: null, totals: false,
  head: d => [F.no('Transfer#'), F.date(), F.bank('From Account', 'fromBank', true), F.bank('To Account', 'toBank', true), F.num('amount', 'Amount', { req: true }), F.ref(), { k: 'remarks', l: 'Remarks', t: 'textarea', full: true }],
  validate: d => d.fromBank === d.toBank ? 'From and To accounts must be different' : !U.num(d.amount) ? 'Enter the amount' : '',
  cols: ['date', 'no', { h: 'From', v: r => accName(r.fromBank) }, { h: 'To', v: r => accName(r.toBank) }, 'ref', { h: 'Amount', num: 1, v: r => U.cur(r.amount) }],
  gl: d => [{ acct: d.toBank, dr: U.num(d.amount), desc: d.remarks || 'Transfer from ' + accName(d.fromBank) }, { acct: d.fromBank, cr: U.num(d.amount), desc: d.remarks || 'Transfer to ' + accName(d.toBank) }],
  paper: d => voucherPaper('transfer', d, [d], { cols: [['From', x => esc(accName(x.fromBank))], ['To', x => esc(accName(x.toBank))], ['Amount', x => U.money(x.amount), 'n']], total: U.num(d.amount) }), tplTitle: 'FUND TRANSFER',
};

/* =========================================================
   TAXATION
   ========================================================= */
function taxTotals(from, to) {
  const out = { sales: 0, salesTax: 0, purch: 0, purchTax: 0, rows: [] };
  const add = (k, d, sign, side) => { if (!postable(k, d) || d.date < from || d.date > to) return; const c = docCalc(d); if (side === 'out') { out.sales += sign * c.sub; out.salesTax += sign * c.tax; } else { out.purch += sign * c.sub; out.purchTax += sign * c.tax; } if (c.tax) out.rows.push({ k, d, side, sign, sub: c.sub * sign, tax: c.tax * sign }); };
  DB.data.invoice.forEach(d => add('invoice', d, 1, 'out')); DB.data.salesReturn.forEach(d => add('salesReturn', d, -1, 'out'));
  DB.data.bill.forEach(d => add('bill', d, 1, 'in')); DB.data.expense.forEach(d => add('expense', d, 1, 'in')); DB.data.purchaseReturn.forEach(d => add('purchaseReturn', d, -1, 'in'));
  ['sales', 'salesTax', 'purch', 'purchTax'].forEach(k => out[k] = U.r2(out[k]));
  return out;
}
DOCS.vatReturn = {
  title: 'Sales Tax Returns', one: 'Sales Tax Return', noLabel: 'Return#', grid: null, totals: false, notes: true,
  head: d => [F.no('Return#'), { k: 'from', l: 'Period From', t: 'date', req: true }, { k: 'to', l: 'Period To', t: 'date', req: true }, F.date('Filed on', 'date'), { k: 'filed', l: 'Filed with FBR', t: 'check' }, { k: 'psid', l: 'PSID / CPR#' }],
  defaults: d => { const s = U.addMonths(U.today().slice(0, 8) + '01', -1); d.from = s; d.to = U.monthEnd(s); d.filed = false; },
  block: st => vatBlock(st.d), onHead: st => { $('#xblock').innerHTML = vatBlock(st.d); },
  status: d => d.filed ? 'Filed' : 'Un-Filed',
  kpis: rows => countKpis(DOCS.vatReturn.status, [['Filed', 'ok', 'check'], ['Un-Filed', 'warn', 'clock']])(rows),
  cols: ['date', 'no', { h: 'Period', v: r => U.fdate(r.from) + ' – ' + U.fdate(r.to) }, { h: 'Filed on', v: r => r.filed ? U.fdate(r.date) : '' }, 'status', { h: 'Total Tax Payable', num: 1, v: r => U.cur(taxTotals(r.from, r.to).salesTax) }, { h: 'Total Tax Reclaimable', num: 1, v: r => U.cur(taxTotals(r.from, r.to).purchTax) }, { h: 'Balance Due', num: 1, v: r => { const t = taxTotals(r.from, r.to); return U.cur(t.salesTax - t.purchTax - vatPaid(r.id)); } }],
  gl: d => { if (!d.filed) return []; const t = taxTotals(d.from, d.to); return [{ acct: sysAcc('TAX_OUT'), dr: t.salesTax, desc: 'Sales tax return ' + d.no }, { acct: sysAcc('TAX_IN'), cr: t.purchTax, desc: 'Sales tax return ' + d.no }, { acct: sysAcc('TAX_PAY'), cr: t.salesTax - t.purchTax > 0 ? t.salesTax - t.purchTax : 0, dr: t.salesTax - t.purchTax < 0 ? t.purchTax - t.salesTax : 0, desc: 'Sales tax return ' + d.no }]; },
  paper: d => { const t = taxTotals(d.from, d.to); return voucherPaper('vatReturn', d, [['Taxable sales (output)', t.sales, t.salesTax], ['Taxable purchases (input)', t.purch, t.purchTax]], { meta: [['Period', U.fdate(d.from) + ' – ' + U.fdate(d.to)], ['Status', d.filed ? 'Filed' : 'Un-Filed']], cols: [['Description', r => r[0]], ['Value', r => U.money(r[1]), 'n'], ['Tax', r => U.money(r[2]), 'n']], sum: [['Tax payable', U.money(t.salesTax - t.purchTax), 'big']], total: 0 }); },
  tplTitle: 'SALES TAX RETURN', convert: [{ l: 'Record Tax Payment', k: 'vatPayment', when: d => d.filed }],
};
function vatPaid(id) { return U.sum(DB.data.vatPayment.filter(p => p.returnId === id && postable('vatPayment', p)), p => U.num(p.amount)); }
function vatBlock(d) {
  if (!d.from || !d.to) return '';
  const t = taxTotals(d.from, d.to);
  return `<div class="sec-t">Return summary</div><div class="pad"><table class="g"><thead><tr><th>Section</th><th class="num">Taxable Value</th><th class="num">Tax</th></tr></thead><tbody><tr><td>Sales (output tax)</td><td class="num">${U.money(t.sales)}</td><td class="num">${U.money(t.salesTax)}</td></tr><tr><td>Purchases & expenses (input tax)</td><td class="num">${U.money(t.purch)}</td><td class="num">${U.money(t.purchTax)}</td></tr></tbody><tfoot><tr><td>Net tax payable / (refundable)</td><td></td><td class="num">${U.money(t.salesTax - t.purchTax)}</td></tr></tfoot></table><p class="muted sm mt">${t.rows.length} taxed document(s) in this period. Filing posts the output and input tax to “TAX PAYABLE”.</p></div>`;
}
DOCS.vatPayment = {
  title: 'Tax Payments', one: 'Tax Payment', noLabel: 'Payment#', grid: null, totals: false,
  head: d => [F.no('Payment#'), F.date(), { k: 'returnId', l: 'Tax Return', t: 'combo', opts: () => DB.data.vatReturn.map(r => ({ v: r.id, l: r.no, s: U.fdate(r.from) + ' – ' + U.fdate(r.to) })), req: true }, F.bank('Paid Through', 'bankId', true), F.num('amount', 'Amount', { req: true }), F.ref('PSID / CPR#'), { k: 'remarks', l: 'Remarks', t: 'textarea', full: true }],
  afterFrom: (d, sk, src) => { d.returnId = src.id; const t = taxTotals(src.from, src.to); d.amount = U.r2(t.salesTax - t.purchTax - vatPaid(src.id)); d.lines = []; },
  defaults: d => { d.bankId = bankAccounts()[0]?.id; },
  validate: d => !U.num(d.amount) ? 'Enter the amount' : '',
  kpis: rows => { let pay = 0, cl = 0; DB.data.vatReturn.forEach(r => { const t = taxTotals(r.from, r.to); pay += t.salesTax; cl += t.purchTax; }); const paid = U.sum(rows, r => U.num(r.amount)); return [{ label: 'Total Payable', value: U.cur(pay), tone: 'warn', icon: 'tax' }, { label: 'Total Claimable', value: U.cur(cl), tone: 'info', icon: 'tax' }, { label: 'Balance Due', value: U.cur(pay - cl - paid), tone: 'bad', icon: 'alert' }]; },
  cols: ['date', 'no', { h: 'Tax Return', v: r => DB.get('vatReturn', r.returnId)?.no || '' }, 'bank', 'ref', { h: 'Amount', num: 1, v: r => U.cur(r.amount) }],
  gl: d => [{ acct: sysAcc('TAX_PAY'), dr: U.num(d.amount), desc: 'Tax paid ' + (d.ref || '') }, { acct: d.bankId, cr: U.num(d.amount), desc: 'Tax paid ' + (d.ref || '') }],
  paper: d => voucherPaper('vatPayment', d, [d], { cols: [['Tax Return', x => esc(DB.get('vatReturn', x.returnId)?.no || '')], ['Paid Through', x => esc(accName(x.bankId))], ['Amount', x => U.money(x.amount), 'n']], total: U.num(d.amount) }), tplTitle: 'TAX PAYMENT',
};

/* ---------------- defaults for every doc type ---------------- */
for (const k in DOCS) DOCS[k].key = k;
['receipt', 'payment', 'transfer', 'vatPayment', 'vatReturn'].forEach(k => DOCS[k].noDup = true);
/* adjustment uses different columns per type */
DOCS.adjustment.lineColsFor = d => d.adjType === 'value' ? ['item', 'curVal', 'newVal', 'desc'] : ['item', 'sysQty', 'inHand', 'adjQty', 'frac', 'suQty', 'unit', 'rate', 'desc'];

/* ---------------- recurring profiles ---------------- */
function nextRun(p) {
  let n = p.last ? stepDate(p.last, p) : p.startOn;
  if (!p.neverExpire && p.endOn && n > p.endOn) return '';
  return n;
}
function stepDate(d, p) { const n = Math.max(1, U.num(p.period) || 1); return p.repeat === 'Day' ? U.addDays(d, n) : p.repeat === 'Week' ? U.addDays(d, 7 * n) : p.repeat === 'Year' ? U.addMonths(d, 12 * n) : U.addMonths(d, n); }
function makeFromProfile(k, p, date) {
  const T = DOCS[k], tk = T.target, d = U.clone(p);
  ['id', 'createdAt', 'createdBy', 'updatedAt', 'profile', 'startOn', 'endOn', 'neverExpire', 'repeat', 'period', 'active', 'last'].forEach(f => delete d[f]);
  d.date = date; d.no = DB.takeNo(tk, date); d.recurringId = p.id;
  if (d.termId) d.dueDate = termDays(d.termId, date);
  const saved = DB.upsert(tk, d, 'Created from recurring profile ' + p.profile);
  p.last = date; DB.upsert(k, p, 'Generated ' + saved.no);
  return saved;
}
function runRecurring() {
  let n = 0; const t = U.today();
  ['recurringInvoice', 'recurringExpense', 'recurringBill', 'recurringJournal'].forEach(k => DB.list(k).forEach(p => {
    if (p.active === false) return;
    let guard = 0;
    for (let next = nextRun(p); next && next <= t && guard < 60; next = nextRun(p), guard++) { if (isLocked(next)) { p.last = next; continue; } makeFromProfile(k, p, next); n++; }
  }));
  return n;
}

/* =========================================================
   ROUTES for documents
   ========================================================= */
for (const k in DOCS) {
  route('/' + k, () => docList(k));
  route('/' + k + '/:id', (id, q) => docForm(k, id, q));
}
/* adjustment columns depend on type: patch visibleCols */
const _visibleCols = visibleCols;
visibleCols = function (st, g) { if (st.k === 'adjustment' && g === 'lines') return DOCS.adjustment.lineColsFor(st.d).filter(c => !(LCOL[c]?.opt && (S().tableCols['adjustment:lines'] || ['frac', 'suQty', 'unit']).includes(c))); return _visibleCols(st, g); };
