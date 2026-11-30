'use strict';
/* =========================================================
   Maju ERP — document engine: list, form, line grids,
   allocations, detail drawer, print templates, conversions
   ========================================================= */

/* ---------------- line columns ---------------- */
const LCOL = {
  item: { h: 'Products/Services', t: 'combo', k: 'itemId', w: '24%', src: T => T.itemSrc || 'items' },
  acct: { h: 'Category Account', t: 'combo', k: 'accountId', w: '22%', src: () => 'accounts' },
  jacct: { h: 'Account', t: 'combo', k: 'accountId', w: '22%', src: () => 'accounts' },
  desc: { h: 'Description', t: 'text', k: 'desc', w: '18%' },
  frac: { h: 'Unit Fraction', t: 'num', k: 'frac', def: 1, opt: true },
  qty: { h: 'Quantity', t: 'num', k: 'qty', w: '8%' },
  suQty: { h: 'SU Qty', t: 'calc', f: l => U.qty(U.num(l.qty) * (U.num(l.frac) || 1)), opt: true },
  unit: { h: 'Unit', t: 'select', k: 'unit', src: 'units', opt: true },
  suRate: { h: 'SU Rate', t: 'calc', f: l => U.money(U.num(l.rate) / (U.num(l.frac) || 1)), opt: true },
  rate: { h: 'Rate', t: 'num', k: 'rate', w: '10%' },
  amount: { h: 'Amount', t: 'calc', f: (l, d) => U.money(lineCalc(l, d).gross) },
  taxable: { h: 'Taxable Amount', t: 'num', k: 'taxable' },
  disc: { h: 'Discount %', t: 'num', k: 'disc', w: '8%' },
  tax: { h: 'Tax', t: 'select', k: 'taxId', src: 'taxes', w: '11%' },
  total: { h: 'Total', t: 'calc', f: (l, d) => U.money(lineCalc(l, d).amount) },
  customer: { h: 'Customer', t: 'combo', k: 'customerId', src: () => 'customers', opt: true },
  project: { h: 'Project', t: 'combo', k: 'projectId', src: () => 'projects', opt: true },
  branch: { h: 'Branch', t: 'select', k: 'branchId', src: 'branches', opt: true },
  cls: { h: 'Class', t: 'select', k: 'classId', src: 'classes', opt: true },
  employee: { h: 'Employee', t: 'combo', k: 'employeeId', src: () => 'employees', opt: true },
  contact: { h: 'Customer / Supplier', t: 'combo', k: 'contact', src: () => 'contacts', opt: true },
  debit: { h: 'Debit', t: 'num', k: 'dr' },
  credit: { h: 'Credit', t: 'num', k: 'cr' },
  sysQty: { h: 'System Qty', t: 'calc', f: (l, d) => l.itemId ? U.qty(stockOf(l.itemId, d.locationId || d.fromLoc).qty) : '' },
  inHand: { h: 'Qty in Hand', t: 'num', k: 'inHand' },
  adjQty: { h: 'Adj. Qty', t: 'calc', f: (l, d) => l.itemId ? U.qty(U.num(l.inHand) - stockOf(l.itemId, d.locationId).qty) : '' },
  curVal: { h: 'Current Value', t: 'calc', f: (l, d) => l.itemId ? U.money(stockOf(l.itemId).value) : '' },
  newVal: { h: 'New Value', t: 'num', k: 'newValue' },
  remain: { h: 'Remaining Qty', t: 'calc', f: (l, d) => l.itemId ? U.qty(stockOf(l.itemId, d.locationId).qty - U.num(l.qty) * (U.num(l.frac) || 1)) : '' },
  cost: { h: 'Cost Price', t: 'calc', f: l => l.itemId ? U.money(stockOf(l.itemId).avg) : '' },
};
SRC.contacts = () => SRC.customers().map(o => ({ v: 'C:' + o.v, l: o.l, s: 'Customer' })).concat(SRC.suppliers().map(o => ({ v: 'S:' + o.v, l: o.l, s: 'Supplier' })));

/* ---------------- generic list for a document type ---------------- */
function docList(k) {
  const T = DOCS[k];
  listPage({
    k, title: T.title, party: T.party, dateK: T.dateK, period: T.period,
    rows: () => DB.list(k).filter(d => !T.branchFilter || !d.branchId || d.branchId === curBranch() || S().allBranches),
    views: T.views, kpis: T.kpis, cols: T.cols.map(c => typeof c === 'string' ? stdCol(k, c) : c),
    add: T.noAdd ? null : () => go(`#/${k}/new`), edit: T.noEdit ? null : r => go(`#/${k}/${r.id}`),
    del: T.noDel ? null : r => { if (isLocked(r.date)) return toast('This period is locked', 'err'); DB.remove(k, r.id); toast(T.one + ' deleted'); },
    open: r => openDetail(k, r.id), rowMenu: (r, redraw) => rowMenu(k, r, redraw),
    more: [{ label: 'Import ' + T.title, icon: 'imp', fn: () => go('#/import?type=' + k) }, { label: 'Export ' + T.title, icon: 'dl', fn: () => exportDocs(k) }, ...(T.more || [])],
    bulk: [{ l: 'Export selected', fn: rs => exportDocs(k, rs) }, { l: 'Print selected', fn: rs => printHtml(rs.map(r => paperHtml(k, r)).join('<div style="page-break-after:always"></div>')) }, { l: 'Delete selected', fn: (rs, done) => confirmBox(`Delete ${rs.length} record(s)?`, () => { rs.forEach(r => { if (!isLocked(r.date)) DB.remove(k, r.id); }); done(); toast('Deleted'); }, 'Delete') }],
    extraFilter: T.extraFilter, buttons: T.listButtons, wire: T.listWire,
  });
  const vid = qs().view_id; if (vid && DB.get(k, vid)) openDetail(k, vid);
}
function stdCol(k, c) {
  const T = DOCS[k];
  const map = {
    date: { h: 'Date', v: r => U.fdate(r.date), sortV: r => r.date },
    no: { h: T.noLabel || '#', v: r => r.no || '', html: r => `<a class="lnk" data-open="${r.id}">${esc(r.no || '—')}</a>` },
    customer: { h: 'Customer', v: r => partyName('C', r.customerId) },
    supplier: { h: T.supplierH || 'Supplier Name', v: r => partyName('S', r.supplierId) },
    status: { h: 'Status', v: r => T.status ? T.status(r) : '', html: r => T.status ? chip(T.status(r)) : '' },
    amount: { h: 'Amount', num: 1, v: r => U.cur(docCalc(r).total), sortV: r => docCalc(r).total },
    paid: { h: 'Paid Amount', num: 1, v: r => U.cur(paidOn(k, r)), sortV: r => paidOn(k, r) },
    due: { h: 'Due Date', v: r => U.fdate(r.dueDate), sortV: r => r.dueDate || '' },
    qty: { h: 'Quantity', num: 1, v: r => U.qty(docCalc(r).qty), sortV: r => docCalc(r).qty },
    ref: { h: T.refH || 'Ref#', v: r => r.ref || '' },
    salesman: { h: 'Sales Man', v: r => nameOf('salesmen', r.salesmanId) },
    discount: { h: 'Discount', num: 1, v: r => U.cur(docCalc(r).discount + docCalc(r).lineDisc) },
    bank: { h: 'Bank', v: r => accName(r.bankId || r.paymentAccount) },
    project: { h: 'Project', v: r => nameOf('projects', r.projectId) },
    branch: { h: 'Branch', v: r => nameOf('branches', r.branchId) },
    loc: { h: T.locH || 'Location', v: r => loc(r.locationId)?.name || '' },
  };
  return map[c] || { h: c, v: r => r[c] ?? '' };
}
function exportDocs(k, rows) {
  const T = DOCS[k]; rows = rows || DB.list(k);
  const out = [['Date', 'Number', 'Party', 'Status', 'Ref', 'Item/Account', 'Description', 'Qty', 'Rate', 'Discount %', 'Tax', 'Line Amount', 'Document Total']];
  rows.forEach(d => { const tot = docCalc(d).total; const ls = (d.lines || []).concat(d.cats || []); (ls.length ? ls : [{}]).forEach(l => out.push([d.date, d.no, partyName(T.party, d.customerId || d.supplierId), T.status ? T.status(d) : '', d.ref || '', l.itemId ? itemOf(l.itemId)?.name : accName(l.accountId), l.desc || '', l.qty ?? '', l.rate ?? '', l.disc ?? '', taxOf(l.taxId)?.title || '', l.itemId || l.accountId ? lineCalc(l, d).amount : '', tot])); });
  U.download(`${T.title.replace(/\s+/g, '-')}-${U.today()}.csv`, U.csv(out)); toast('Exported ' + rows.length + ' record(s)');
}
function isLocked(date) { const l = S().lockDate; return !!(l && date && date <= l); }

/* ---------------- children / references ---------------- */
function childrenOf(k, d) { const out = []; for (const k2 in DOCS) (DB.data[k2] || []).forEach(x => { if (x.fromK === k && x.fromId === d.id) out.push([k2, x]); if ((x.fromIds || []).some(f => f.k === k && f.id === d.id)) out.push([k2, x]); if (k === 'invoice' && k2 === 'receipt' && (x.allocs || []).some(a => a.docId === d.id)) out.push([k2, x]); if (k === 'bill' && k2 === 'payment' && (x.allocs || []).some(a => a.docId === d.id)) out.push([k2, x]); if (k === 'invoice' && k2 === 'salesReturn' && x.invoiceId === d.id && x.fromId !== d.id) out.push([k2, x]); if (k === 'bill' && k2 === 'purchaseReturn' && x.billId === d.id && x.fromId !== d.id) out.push([k2, x]); }); return out; }
function childQty(k, d, kinds) { let q = 0; childrenOf(k, d).forEach(([k2, x]) => { if (!kinds || kinds.includes(k2)) if (postable(k2, x) || ['purchaseOrder', 'purchaseRequest', 'salesOrder'].includes(k2)) q += U.sum(x.lines, l => U.num(l.qty)); }); return q; }
function progressStatus(k, d, kinds, done, part, pend = 'Pending') {
  if (d.void) return 'Void';
  const own = U.sum(d.lines, l => U.num(l.qty)), got = childQty(k, d, kinds);
  if (!got) return pend; return got + 1e-9 >= own ? done : part;
}

/* ---------------- new document defaults ---------------- */
function newDoc(k) {
  const T = DOCS[k], t = U.today();
  const d = { date: t, no: T.numbered === false ? '' : DB.peekNo(T.serial || k, t), lines: [], branchId: curBranch(), amountsAre: S().tax.enabled ? 'Exclusive of Tax' : 'Out of Scope of Tax' };
  if (T.cats) d.cats = [];
  if (T.party === 'C') { d.placeOfSupply = S().tax.placeOfSupply; d.termId = DB.data.creditTerms.find(x => x.name === S().sales.defaultTerms)?.id || ''; d.dueDate = t; }
  if (T.party === 'S') { d.termId = DB.data.creditTerms.find(x => x.name === 'Due on receipt')?.id || ''; d.dueDate = t; }
  if (T.stockDoc || T.party) d.locationId = DB.data.locations.find(l => l.isDefault)?.id || DB.data.locations[0]?.id;
  if (k === 'invoice') { d.notes = S().sales.invoiceNotes; d.terms = S().sales.invoiceTerms; d.bankId = bankAccounts()[0]?.id || ''; }
  if (k === 'estimate') { d.notes = S().sales.estimateNotes; d.expiry = U.addDays(t, 15); }
  if (T.recurring) Object.assign(d, { startOn: t, endOn: '', neverExpire: true, repeat: 'Month', period: 1, active: true });
  T.defaults && T.defaults(d);
  return d;
}
function fromDoc(k, srcK, src) {
  const T = DOCS[k], d = newDoc(k), S0 = DOCS[srcK];
  ['customerId', 'supplierId', 'projectId', 'placeOfSupply', 'amountsAre', 'salesmanId', 'locationId', 'notes', 'terms', 'termId', 'docRef'].forEach(f => { if (src[f] !== undefined && src[f] !== '') d[f] = src[f]; });
  d.ref = src.no; d.fromK = srcK; d.fromId = src.id;
  const done = {}; childrenOf(srcK, src).forEach(([k2, x]) => { if (k2 === k || (DOCS[k2]?.group === T.group)) (x.lines || []).forEach(l => { if (l.srcLine) done[l.srcLine] = (done[l.srcLine] || 0) + U.num(l.qty); }); });
  d.lines = (src.lines || []).map((l, i) => { const key = src.id + ':' + i; const rem = U.num(l.qty) - (done[key] || 0); return Object.assign(U.clone(l), { qty: Math.max(0, U.r2(rem * 1000) / 1000), srcLine: key }); }).filter(l => U.num(l.qty) > 0 || !l.itemId);
  if (!d.lines.length) d.lines = (src.lines || []).map(l => U.clone(l));
  if (T.cats && src.cats && !['grn', 'purchaseRequest'].includes(srcK)) d.cats = U.clone(src.cats);
  if (k === 'salesReturn' && srcK === 'invoice') d.invoiceId = src.id;
  if (k === 'purchaseReturn' && srcK === 'bill') d.billId = src.id;
  if (k === 'bill' && srcK === 'purchaseOrder') d.poNo = src.no;
  if (k === 'invoice' && srcK === 'salesOrder') d.orderNo = src.no;
  if ((k === 'grn' || k === 'bill') && srcK === 'purchaseOrder') d.lines.forEach(l => l.poRate = l.rate);
  if (k === 'ril' && srcK === 'itl') { d.locationId = src.locationId; d.fromLoc = 'transit'; }
  if (k === 'itl' && srcK === 'demand') { d.locationId = src.locationId; }
  if (k === 'purchaseRequest' && srcK === 'demand') d.lines.forEach(l => { delete l.rate; });
  T.afterFrom && T.afterFrom(d, srcK, src);
  if (d.termId && d.date) d.dueDate = termDays(d.termId, d.date);
  return d;
}

/* =========================================================
   FORM ENGINE
   ========================================================= */
function docForm(k, id, q = {}) {
  const T = DOCS[k];
  const isNew = id === 'new';
  let d;
  if (isNew) {
    if (q.from) { const [sk, sid] = q.from.split(':'); const src = DB.get(sk, sid); d = src ? fromDoc(k, sk, src) : newDoc(k); }
    else if (q.dup) { const src = DB.get(k, q.dup); d = src ? Object.assign(U.clone(src), { id: undefined, no: DB.peekNo(T.serial || k, U.today()), date: U.today(), void: false, fromK: '', fromId: '', allocs: src.allocs ? [] : undefined, attachments: [] }) : newDoc(k); delete d.id; delete d.createdAt; }
    else { d = newDoc(k); if (q.party) d[T.party === 'C' ? 'customerId' : 'supplierId'] = q.party; if (q.bank) d.bankId = d.paymentAccount = q.bank; if (q.inv) { d.customerId = DB.get('invoice', q.inv)?.customerId; d._payInv = q.inv; } if (q.bill) { d.supplierId = DB.get('bill', q.bill)?.supplierId; d._payBill = q.bill; } }
  } else { const o = DB.get(k, id); if (!o) return page('Not found', `<div class="card empty">This ${esc(T.one)} was not found.</div>`); d = U.clone(o); }
  if (!isNew && isLocked(d.date)) toast('This document is in a locked period — it cannot be saved', 'err');
  if (!d.lines) d.lines = []; if (T.cats && !d.cats) d.cats = [];
  const st = { d, T, k, isNew, dirty: false };
  if (T.grid && !d.lines.length) addLine(st, 'lines', T.minLines === 0 ? 1 : (T.minLines || 1)); if (T.cats && !d.cats.length && !T.noDefaultCat) addLine(st, 'cats', 1);
  renderForm(st);
}
function addLine(st, g, n = 1) { for (let i = 0; i < n; i++) st.d[g].push(st.T.newLine ? st.T.newLine(g, st.d) : { qty: g === 'lines' ? 1 : undefined, frac: 1, rate: '', disc: '', taxId: '' }); }
function headFields(st) { return st.T.head(st.d, st); }
function visibleCols(st, g) {
  const T = st.T, all = (g === 'cats' ? T.catCols : T.cols2 || T.lineCols) || [];
  const hidden = (S().tableCols[st.k + ':' + g] || T.hideCols || []);
  return all.filter(c => !(LCOL[c]?.opt && hidden.includes(c)) || !LCOL[c]);
}
function renderForm(st) {
  const { d, T, k, isNew } = st;
  const fields = headFields(st);
  const sec = (g, title) => {
    const cols = visibleCols(st, g);
    return `<div class="sec-t">${esc(title)}<span class="grow"></span>${g === 'lines' && T.copyFrom ? T.copyFrom.map(c => `<button class="btn sm" data-copy="${c.k}">${esc(c.l)}</button>`).join('') : ''}<button class="btn sm" data-cols="${g}">${icon('gear')} Columns Customization</button></div>
      <div class="grid-wrap"><table class="lines" data-g="${g}"><thead><tr><th style="width:30px"></th>${cols.map(c => `<th class="${LCOL[c]?.t === 'num' || LCOL[c]?.t === 'calc' ? 'num' : ''}" style="${LCOL[c]?.w ? 'width:' + LCOL[c].w : ''}">${esc(T.colLabel?.[c] || LCOL[c]?.h || c)}</th>`).join('')}<th style="width:34px"></th></tr></thead>
      <tbody>${d[g].map((l, i) => lineRow(st, g, l, i, cols)).join('')}</tbody></table></div>
      <div class="addl">${g === 'lines' && T.grid === 'items' ? `<div class="combo scan"><input class="in" id="scan" placeholder="Select/Scan Item"></div>` : ''}<button class="btn sm" data-addl="${g}">${icon('plus')} Add line</button>${g === 'lines' && T.grid === 'items' ? `<button class="btn sm ghost" data-addl5="${g}">Add 5 lines</button>` : ''}</div>`;
  };
  $('#main').innerHTML = `
  <div class="card" id="docf">
    <div class="fhead"><h3>${isNew ? 'New' : 'Edit'} ${esc(T.formTitle || T.one)}</h3><span class="grow"></span>${!isNew && T.status ? chip(T.status(d)) : ''}${d.fromK ? `<span class="chip pri">From ${esc(DOCS[d.fromK]?.one || '')} ${esc(DB.get(d.fromK, d.fromId)?.no || '')}</span>` : ''}</div>
    ${T.typeRadio ? `<div class="fgrid" style="padding-bottom:0">${fieldHtml(T.typeRadio, d[T.typeRadio.k])}</div>` : ''}
    <form class="fgrid" id="hdr" onsubmit="return false">${fields.map(f => fieldHtml(f, d[f.k])).join('')}</form>
    ${T.currencyNote !== false ? `<div class="cur-note">Currency: ${esc(S().currencyName)} (${esc(S().currency)})</div>` : ''}
    ${T.cats ? sec('cats', T.catTitle || 'Category Details') : ''}
    ${T.grid ? sec('lines', T.gridTitle || 'Product Details') : ''}
    <div id="xblock">${T.block ? T.block(st) : ''}</div>
    <div class="below">
      <div>${T.notes === false ? '' : `<div class="fld mb"><label>Notes</label><textarea data-x="notes" rows="3">${esc(d.notes || '')}</textarea></div>`}${T.termsBox ? `<div class="fld mb"><label>Terms & Conditions</label><textarea data-x="terms" rows="3">${esc(d.terms || '')}</textarea></div>` : ''}${T.packing ? packingHtml(d) : ''}
        <div class="fld"><label>Attachments</label><div class="attach-list" id="atts"></div><input type="file" id="attIn" multiple style="margin-top:6px"><span class="hint">Up to 800 KB per file</span></div></div>
      <div id="tots">${totalsHtml(st)}</div>
    </div>
    <div class="ffoot"><button class="btn" id="fCancel">Cancel</button><span class="grow"></span>${T.draftable ? `<button class="btn" id="fDraft">Save as Draft</button>` : ''}
      <div class="split"><button class="btn pri" id="fSave">${T.saveNew ? 'Save & New' : 'Save & Close'}</button><button class="btn pri" id="fSaveM">${icon('down')}</button></div></div>
  </div>`;
  wireForm(st, fields);
}
function lineRow(st, g, l, i, cols) {
  const { T, d } = st;
  return `<tr data-i="${i}"><td class="ix">${i + 1}</td>${cols.map(c => {
    const C = LCOL[c]; if (!C) return '<td></td>';
    if (C.t === 'calc') return `<td><input class="cell num" readonly tabindex="-1" value="${esc(C.f(l, d))}" data-calc="${c}"></td>`;
    if (C.t === 'num') return `<td><input class="cell num" data-lk="${C.k}" value="${esc(l[C.k] ?? (C.def ?? ''))}" inputmode="decimal"></td>`;
    if (C.t === 'text') return `<td><input class="cell" data-lk="${C.k}" value="${esc(l[C.k] ?? '')}"></td>`;
    if (C.t === 'select') { const o = SRC[C.src](); return `<td><select class="cell" data-lk="${C.k}">${(C.k === 'unit' ? [] : C.k === 'taxId' ? [] : [{ v: '', l: '' }]).concat(o).map(x => `<option value="${esc(x.v)}" ${String(x.v) === String(l[C.k] ?? '') ? 'selected' : ''}>${esc(x.l)}${x.s && C.k === 'taxId' ? '' : ''}</option>`).join('')}</select></td>`; }
    if (C.t === 'combo') { const src = typeof C.src === 'function' ? C.src(T) : C.src; const o = SRC[src]().find(x => String(x.v) === String(l[C.k] ?? '')); return `<td><div class="combo"><input class="cell" data-lc="${C.k}" data-src="${src}" data-v="${esc(l[C.k] || '')}" value="${esc(o ? o.l : '')}" placeholder="${C.k === 'itemId' ? 'Type or click to select an item' : ''}"></div></td>`; }
    return '<td></td>';
  }).join('')}<td><button class="ib del" data-dl="${i}" title="Remove">${icon('x')}</button></td></tr>`;
}
function totalsHtml(st) {
  const { d, T } = st; if (T.totals === false) return '';
  if (T.totalsHtml) return T.totalsHtml(st);
  const c = docCalc(d), cur = S().currency, list = T.totals || ['sub', 'discount', 'total'];
  const row = (l, v, cls = '') => `<div class="tr ${cls}"><span>${l}</span><b>${v}</b></div>`;
  return `<div class="totals">${list.map(t => {
    if (t === 'qty') return row('Total Quantity', U.qty(c.qty));
    if (t === 'sub') return row(`Sub Total (${cur}) <small class="muted">(${d.amountsAre === 'Inclusive of Tax' ? 'Tax Inclusive' : 'Tax Exclusive'})</small>`, U.money(c.sub)) + (c.tax ? row('Tax', U.money(c.tax)) : '');
    if (t === 'discount') return `<div class="tr"><span>${T.discLabel || 'Discount'} <select data-x="discType" class="in-sm" style="width:66px;height:26px;padding:0 4px"><option ${d.discType !== '%' ? 'selected' : ''}>${cur}</option><option ${d.discType === '%' ? 'selected' : ''}>%</option></select></span><input class="in" data-x="discount" value="${esc(d.discount ?? '')}" placeholder="0.00"></div>`;
    if (t === 'freight') return `<div class="tr"><span>Freight</span><input class="in" data-x="freight" value="${esc(d.freight ?? '')}" placeholder="0.00"></div>`;
    if (t === 'receiving') return `<div class="tr"><span>Receiving (advance)</span><input class="in" data-x="receiving" value="${esc(d.receiving ?? '')}" placeholder="0.00"></div>`;
    if (t === 'total') return row(`Total (${cur})`, U.money(c.total), 'big');
    if (t === 'jv') { const dr = U.sum(d.lines, l => U.num(l.dr)), cr = U.sum(d.lines, l => U.num(l.cr)); return row('Total Debit', U.money(dr)) + row('Total Credit', U.money(cr)) + row('Difference', `<span class="${Math.abs(dr - cr) > 0.004 ? 'bad' : 'ok'}">${U.money(dr - cr)}</span>`, 'big'); }
    return '';
  }).join('')}</div>`;
}
function packingHtml(d) {
  const p = d.packing || {};
  return `<details class="mb" ${p.lc ? 'open' : ''}><summary class="b" style="cursor:pointer">Packing Slip Details</summary><div class="grid2 mt">${[['lc', 'LC No'], ['issue', 'Date of Issue'], ['loading', 'Loading Port'], ['discharge', 'Discharge Port'], ['vessel', 'Vessel / Carrier'], ['packages', 'No. of packages']].map(([k, l]) => `<div class="fld"><label>${l}</label><input data-pk="${k}" value="${esc(p[k] || '')}" ${k === 'issue' ? 'type="date"' : ''}></div>`).join('')}</div></details>`;
}
function refreshCalc(st) {
  const { d } = st;
  $$('#docf table.lines[data-g]').forEach(tb => { const g = tb.dataset.g; $$('tbody tr', tb).forEach(tr => { const l = d[g][tr.dataset.i]; if (!l) return; $$('[data-calc]', tr).forEach(inp => inp.value = LCOL[inp.dataset.calc].f(l, d)); }); });
  const t = $('#tots'); if (t) { const a = document.activeElement, ax = a && a.dataset.x; t.innerHTML = totalsHtml(st); wireTotals(st); if (ax) { const n = $(`#tots [data-x="${ax}"]`); if (n) { n.focus(); n.setSelectionRange && n.setSelectionRange(n.value.length, n.value.length); } } }
  st.T.onCalc && st.T.onCalc(st);
}
function wireTotals(st) {
  $$('#tots [data-x]').forEach(el => { el.oninput = el.onchange = () => { st.d[el.dataset.x] = el.tagName === 'SELECT' ? el.value : el.value; st.dirty = true; if (el.tagName === 'SELECT' || el.type !== 'text') refreshCalc(st); else { const c = docCalc(st.d); const big = $('#tots .tr.big b'); if (big) big.textContent = U.money(c.total); st.T.onCalc && st.T.onCalc(st); } }; el.onblur = () => refreshCalc(st); });
}
function setHead(st, k, v) { st.d[k] = v; const el = $(`#hdr [data-k="${k}"]`); if (!el) return; const f = headFields(st).find(f => f.k === k); if (f && f.t === 'combo') { el.dataset.v = v || ''; el.value = (optList(f).find(o => String(o.v) === String(v)) || {}).l || ''; } else if (el.type === 'checkbox') el.checked = !!v; else el.value = v ?? ''; }
function wireForm(st, fields) {
  const { d, T, k } = st, F = $('#docf');
  if (T.typeRadio) $$(`[data-k="${T.typeRadio.k}"]`, F).forEach(r => r.onchange = () => { d[T.typeRadio.k] = r.value; T.typeRadio.on && T.typeRadio.on(st); renderForm(st); });
  wireFields($('#hdr'), fields, (key, v) => {
    d[key] = v; st.dirty = true;
    const f = fields.find(f => f.k === key);
    if (key === 'date' && d.termId) setHead(st, 'dueDate', termDays(d.termId, v));
    if (key === 'date' && st.isNew && T.numbered !== false && !st.noTouched) setHead(st, 'no', DB.peekNo(T.serial || k, v));
    if (key === 'termId') setHead(st, 'dueDate', termDays(v, d.date));
    if (key === 'customerId' || key === 'supplierId') { const p = key === 'customerId' ? cust(v) : supp(v); if (p) { if (p.termId) setHead(st, 'termId', p.termId), setHead(st, 'dueDate', termDays(p.termId, d.date)); if (p.placeOfSupply && fields.some(f => f.k === 'placeOfSupply')) setHead(st, 'placeOfSupply', p.placeOfSupply); if (p.salesmanId && fields.some(f => f.k === 'salesmanId')) setHead(st, 'salesmanId', p.salesmanId); } }
    if (key === 'amountsAre') refreshCalc(st);
    if (f && f.rerender) { Object.assign(d, readFields($('#hdr'), fields)); renderForm(st); return; }
    if (T.onHead) T.onHead(st, key, v);
  });
  $(`#hdr [data-k="no"]`) && $(`#hdr [data-k="no"]`).addEventListener('input', () => st.noTouched = true);
  // lines
  $$('#docf table.lines[data-g]').forEach(tb => wireLines(st, tb.dataset.g, tb));
  $$('[data-addl]', F).forEach(b => b.onclick = () => { collect(st); addLine(st, b.dataset.addl); renderForm(st); focusLast(b.dataset.addl); });
  $$('[data-addl5]', F).forEach(b => b.onclick = () => { collect(st); addLine(st, b.dataset.addl5, 5); renderForm(st); });
  $$('[data-cols]', F).forEach(b => b.onclick = () => columnsDialog(st, b.dataset.cols));
  $$('[data-copy]', F).forEach(b => b.onclick = () => copyFromDialog(st, b.dataset.copy));
  const scan = $('#scan');
  if (scan) combo(scan, SRC[T.itemSrc || 'items'], v => { if (!v) return; collect(st); const ex = d.lines.find(l => l.itemId === v); if (ex && S().stock.mergeScan !== false) ex.qty = U.num(ex.qty) + 1; else { const empty = d.lines.find(l => !l.itemId && !l.desc); const l = empty || {}; if (!empty) d.lines.push(l); fillItem(st, l, v); } renderForm(st); setTimeout(() => $('#scan')?.focus(), 0); }, ADDNEW.items);
  wireTotals(st);
  $$('[data-x]', F).forEach(el => { if (el.closest('#tots')) return; el.oninput = () => { d[el.dataset.x] = el.value; st.dirty = true; }; });
  $$('[data-pk]', F).forEach(el => el.oninput = () => { d.packing = d.packing || {}; d.packing[el.dataset.pk] = el.value; });
  // attachments
  const drawAtt = () => { $('#atts').innerHTML = (d.attachments || []).map((a, i) => `<span class="chip pri" data-att="${i}" title="Click to open · right-click to remove">${icon('clip')} ${esc(a.name)} <b data-rm="${i}" style="margin-left:4px">×</b></span>`).join('') || '<span class="muted sm">No attachments</span>'; $$('#atts [data-rm]').forEach(b => b.onclick = e => { e.stopPropagation(); d.attachments.splice(+b.dataset.rm, 1); drawAtt(); }); $$('#atts [data-att]').forEach(c => c.onclick = () => openAttachment(d.attachments[c.dataset.att])); };
  drawAtt();
  $('#attIn').onchange = e => { [...e.target.files].forEach(f => { if (f.size > 800 * 1024) return toast(f.name + ' is larger than 800 KB', 'err'); const r = new FileReader(); r.onload = () => { (d.attachments = d.attachments || []).push({ name: f.name, type: f.type, data: r.result, at: Date.now() }); drawAtt(); }; r.readAsDataURL(f); }); e.target.value = ''; };
  if (T.wire) T.wire(st);
  $('#fCancel').onclick = () => history.length > 1 ? history.back() : go('#/' + k);
  const doSave = (after) => saveDoc(st, after);
  $('#fSave').onclick = () => doSave(T.saveNew ? 'new' : 'close');
  $('#fSaveM').onclick = e => menu(e.currentTarget, [{ label: 'Save & Close', fn: () => doSave('close') }, { label: 'Save & New', fn: () => doSave('new') }, { label: 'Save & Print', fn: () => doSave('print') }, { label: 'Save & View', fn: () => doSave('view') }]);
  $('#fDraft') && ($('#fDraft').onclick = () => { d.draft = true; doSave('close'); });
}
function focusLast(g) { const rows = $$(`#docf table.lines[data-g="${g}"] tbody tr`); const r = rows[rows.length - 1]; r && $('input', r)?.focus(); }
function fillItem(st, l, v) {
  const it = itemOf(v); l.itemId = v; if (!it) return;
  const side = st.T.side || (st.T.party === 'S' ? 'buy' : 'sell');
  l.desc = (side === 'buy' ? it.purchaseDesc : it.saleDesc) || l.desc || '';
  l.unit = it.unit || S().stock.defaultUnit; l.frac = 1;
  if (st.T.grid === 'items' && !st.T.qtyOnly) {
    let rate = side === 'buy' ? U.num(it.purchaseRate) : U.num(it.saleRate);
    const party = side === 'buy' ? supp(st.d.supplierId) : cust(st.d.customerId);
    if (side === 'sell' && party?.priceLevel && it['p' + party.priceLevel]) rate = U.num(it['p' + party.priceLevel]);
    const pl = side === 'sell' && party?.priceListId ? DB.get('priceLists', party.priceListId) : null;
    if (pl) rate = priceListRate(pl, it, rate);
    if (side === 'sell' && S().sales.showLastRate && st.d.customerId) { const last = lastRate('invoice', 'customerId', st.d.customerId, v); if (last) l.hint = 'Last sold at ' + U.money(last); }
    l.rate = rate; l.taxId = (side === 'buy' ? it.purchaseTax : it.saleTax) || '';
  }
  if (l.qty === undefined || l.qty === '') l.qty = 1;
  st.T.onItem && st.T.onItem(st, l, it);
}
function priceListRate(pl, it, rate) { if (pl.mode === 'items') { const r = (pl.rates || []).find(x => x.itemId === it.id); return r ? U.num(r.rate) : rate; } const p = U.num(pl.percent); return U.r2(rate * (pl.kind === 'Markdown' ? 1 - p / 100 : 1 + p / 100)); }
function lastRate(k, pk, pid, itemId) { const ds = DB.list(k).filter(x => x[pk] === pid).sort((a, b) => b.date.localeCompare(a.date)); for (const x of ds) { const l = (x.lines || []).find(l => l.itemId === itemId); if (l) return U.num(l.rate); } return 0; }
function wireLines(st, g, tb) {
  const { d, T } = st;
  $$('tbody tr', tb).forEach(tr => {
    const i = +tr.dataset.i, l = d[g][i];
    $$('[data-lk]', tr).forEach(el => { const h = () => { l[el.dataset.lk] = el.value; st.dirty = true; if (el.dataset.lk === 'dr' && U.num(el.value)) { l.cr = ''; const c = $('[data-lk="cr"]', tr); if (c) c.value = ''; } if (el.dataset.lk === 'cr' && U.num(el.value)) { l.dr = ''; const c = $('[data-lk="dr"]', tr); if (c) c.value = ''; } refreshCalc(st); }; el.oninput = h; el.onchange = h; });
    $$('[data-lc]', tr).forEach(el => combo(el, SRC[el.dataset.src], v => {
      l[el.dataset.lc] = v; st.dirty = true;
      if (el.dataset.lc === 'itemId' && v) { fillItem(st, l, v); const keep = $$(`#docf table.lines[data-g="${g}"] tbody tr`).length; renderForm(st); if (i === d[g].length - 1 && T.grid) { addLine(st, g); renderForm(st); } const nr = $(`#docf table.lines[data-g="${g}"] tbody tr[data-i="${i}"] [data-lk="qty"]`); nr && nr.focus(); return; }
      if (el.dataset.lc === 'accountId' && v && g === 'cats' && i === d[g].length - 1) { refreshCalc(st); }
      refreshCalc(st);
    }, ADDNEW[el.dataset.src]));
    $('[data-dl]', tr).onclick = () => { collect(st); d[g].splice(i, 1); if (!d[g].length) addLine(st, g); renderForm(st); };
    if (l.hint) tr.title = l.hint;
  });
}
function collect(st) { Object.assign(st.d, readFields($('#hdr'), headFields(st))); }
function columnsDialog(st, g) {
  const all = ((g === 'cats' ? st.T.catCols : st.T.cols2 || st.T.lineCols) || []).filter(c => LCOL[c]?.opt);
  if (!all.length) return toast('All columns are already shown');
  const key = st.k + ':' + g, hidden = S().tableCols[key] || st.T.hideCols || [];
  const m = modal('Columns Customization', `<p class="muted sm">Choose the optional columns to show in this table.</p>${all.map(c => `<label class="opt"><span>${esc(LCOL[c].h)}</span><input type="checkbox" data-c="${c}" ${hidden.includes(c) ? '' : 'checked'}></label>`).join('')}`, `<button class="btn" data-close>Cancel</button><button class="btn pri" id="ccOk">Apply</button>`);
  $('#ccOk', m).onclick = () => { collect(st); S().tableCols[key] = all.filter(c => !$(`[data-c="${c}"]`, m).checked); DB.save(); m.remove(); renderForm(st); };
}
function copyFromDialog(st, srcK) {
  const S0 = DOCS[srcK], rows = DB.list(srcK).filter(x => !x.void && (!S0.party || !st.d[S0.party === 'C' ? 'customerId' : 'supplierId'] || x[S0.party === 'C' ? 'customerId' : 'supplierId'] === st.d[S0.party === 'C' ? 'customerId' : 'supplierId'])).slice(-200).reverse();
  const m = modal('Copy From ' + S0.one, rows.length ? table([{ label: '', html: r => `<input type="checkbox" data-pick="${r.id}">` }, { label: 'Date', get: r => U.fdate(r.date) }, { label: S0.noLabel || '#', get: r => r.no }, { label: 'Status', html: r => S0.status ? chip(S0.status(r)) : '' }, { label: 'Quantity', cls: 'num', get: r => U.qty(docCalc(r).qty) }], rows) : `<div class="empty">No ${esc(S0.title.toLowerCase())} found.</div>`, `<button class="btn" data-close>Cancel</button><button class="btn pri" id="cpOk">Copy</button>`, true);
  $('#cpOk', m).onclick = () => {
    collect(st); const picks = $$('[data-pick]:checked', m).map(c => DB.get(srcK, c.dataset.pick)); if (!picks.length) return toast('Select at least one', 'err');
    st.d.lines = st.d.lines.filter(l => l.itemId || l.accountId);
    picks.forEach(p => { const tmp = fromDoc(st.k, srcK, p); st.d.lines.push(...tmp.lines); (st.d.fromIds = st.d.fromIds || []).push({ k: srcK, id: p.id }); if (picks.length === 1) { st.d.fromK = srcK; st.d.fromId = p.id; if (tmp.locationId) st.d.locationId = tmp.locationId; } });
    m.remove(); renderForm(st);
  };
}
function saveDoc(st, after) {
  const { d, T, k, isNew } = st;
  collect(st);
  const hdr = $('#hdr'); if (!hdr.reportValidity()) return;
  const req = headFields(st).filter(f => f.req && f.t === 'combo' && !d[f.k]); if (req.length) return toast(req[0].l + ' is required', 'err');
  if (isLocked(d.date)) return toast('The date falls in a locked period (locked up to ' + U.fdate(S().lockDate) + ')', 'err');
  // clean empty lines
  if (T.grid) d.lines = d.lines.filter(l => l.itemId || l.accountId || U.num(l.dr) || U.num(l.cr) || (T.grid !== 'items' && (U.num(l.rate) || U.num(l.taxable))));
  if (T.cats) d.cats = d.cats.filter(l => l.accountId && (U.num(l.taxable) || U.num(l.rate) || U.num(l.amount)));
  d.lines.forEach(l => { delete l.hint; });
  const err = T.validate ? T.validate(d, st) : (T.grid && !d.lines.length && !(d.cats || []).length ? 'Add at least one line' : '');
  if (err) { if (!d.lines.length) addLine(st, 'lines'); if (T.cats && !d.cats.length) addLine(st, 'cats'); renderForm(st); return toast(err, 'err'); }
  if (T.stockOut && !S().stock.allowNegative && !d.draft) { const short = stockShort(k, d); if (short) { if (!d.lines.length) addLine(st, 'lines'); return toast(short, 'err'); } }
  if (isNew && T.numbered !== false) { const peek = DB.peekNo(T.serial || k, d.date); if (!d.no || d.no === peek) d.no = DB.takeNo(T.serial || k, d.date); else if (DB.list(k).some(x => x.no === d.no)) return toast('Number ' + d.no + ' is already used', 'err'); }
  else if (T.numbered !== false && DB.list(k).some(x => x.no === d.no && x.id !== d.id)) return toast('Number ' + d.no + ' is already used', 'err');
  if (!d.draft) delete d.draft;
  delete d._payInv; delete d._payBill;
  T.beforeSave && T.beforeSave(d);
  const saved = DB.upsert(k, d);
  toast(`${T.one} ${saved.no || ''} saved`);
  if (after === 'new') go(`#/${k}/new`);
  else if (after === 'print') { go(`#/${k}`); setTimeout(() => printDoc(k, saved), 120); }
  else if (after === 'view') go(`#/${k}?view_id=${saved.id}`);
  else go(`#/${k}`);
}
function stockShort(k, d) {
  const need = {};
  d.lines.forEach(l => { const it = itemOf(l.itemId); if (it && it.type === 'Inventory') need[l.itemId] = (need[l.itemId] || 0) + U.num(l.qty) * (U.num(l.frac) || 1); });
  if (k === 'invoice' && (d.fromK === 'deliveryNote' || (d.fromIds || []).some(f => f.k === 'deliveryNote'))) return '';
  const old = d.id ? DB.get(k, d.id) : null;
  for (const id in need) {
    let have = stockOf(id, DOCS[k].stockLoc ? DOCS[k].stockLoc(d) : d.locationId).qty;
    if (old && postable(k, old)) (old.lines || []).forEach(l => { if (l.itemId === id) have += U.num(l.qty) * (U.num(l.frac) || 1); });
    if (need[id] > have + 1e-9) return `Not enough stock for ${itemOf(id).name}: available ${U.qty(have)}, needed ${U.qty(need[id])}. (Settings → Item & Stock Settings → allow negative stock)`;
  }
  return '';
}
function openAttachment(a) { const w = window.open(); if (!w) return toast('Allow pop-ups to open attachments', 'err'); if (/^image\//.test(a.type)) w.document.write(`<img src="${a.data}" style="max-width:100%">`); else w.location = a.data; }

/* =========================================================
   DETAIL DRAWER
   ========================================================= */
function openDetail(k, id, tab = 'details') {
  const T = DOCS[k], d = DB.get(k, id); if (!d) return;
  setQs({ view_id: id });
  const tabs = [['details', 'Details', 'doc'], ['logs', 'Activity Logs', 'log'], ...(T.gl ? [['journal', 'Journal', 'acc']] : []), ...(T.stock ? [['stock', 'Stock', 'box']] : []), ['refs', 'References', 'link'], ['att', 'Attachments', 'clip']];
  const st = T.status ? T.status(d) : '';
  const tools = docTools(k, d);
  const w = openDrawerEl(`
    <div class="dtabs">${tabs.map(t => `<button class="t ${t[0] === tab ? 'on' : ''}" data-t="${t[0]}">${icon(t[2])}${t[1]}</button>`).join('')}<span class="grow"></span><button class="ib" id="dLink" title="Copy link">${icon('link')}</button><button class="ib" id="dClose">${icon('x')}</button></div>
    <div class="dhead"><div class="grow"><h3>${esc(d.no || d.name || '')}</h3><small class="muted">Branch: ${esc(nameOf('branches', d.branchId) || DB.data.branches[0].name)}</small></div>${st ? chip(st) : ''}</div>
    <div class="dtools">${tools.map((t, i) => `<button class="btn" data-tool="${i}">${icon(t.icon)} ${esc(t.label)}</button>`).join('')}</div>
    <div class="dbody" id="dBody"></div>`);
  const body = $('#dBody', w);
  const show = t => {
    $$('.dtabs .t', w).forEach(b => b.classList.toggle('on', b.dataset.t === t));
    if (t === 'details') body.innerHTML = paperHtml(k, d);
    if (t === 'logs') { const L = DB.data.logs.filter(x => x.ref === d.id); body.innerHTML = `<div class="card"><ul class="feed">${L.map(x => `<li><span class="d"></span><div><b>${esc(x.msg)}</b> ${esc(DOCS[x.kind]?.one || x.kind)} ${esc(x.no)}<br><small>${esc(x.by)} · ${new Date(x.at).toLocaleString()}</small></div></li>`).join('') || '<li class="muted">No activity yet.</li>'}</ul></div>`; }
    if (t === 'journal') { const E = Ledger.entries().filter(e => e.id === d.id && e.k === k); const dr = U.sum(E, e => e.dr), cr = U.sum(E, e => e.cr); body.innerHTML = `<div class="card"><div class="card-h"><h4>Journal</h4></div>${E.length ? `<table class="g"><thead><tr><th>Account</th><th>Description</th><th class="num">Debit</th><th class="num">Credit</th></tr></thead><tbody>${E.map(e => `<tr><td>${esc(accName(e.acct))}${e.party ? `<br><small class="muted">${esc(partyName(e.pt, e.party))}</small>` : ''}</td><td>${esc(e.desc || '')}</td><td class="num">${U.cur(e.dr, 2)}</td><td class="num">${U.cur(e.cr, 2)}</td></tr>`).join('')}</tbody><tfoot><tr><td colspan="2">Total</td><td class="num">${U.money(dr)}</td><td class="num">${U.money(cr)}</td></tr></tfoot></table>` : '<div class="empty">This document does not post to accounts' + (d.draft ? ' (it is a draft)' : d.void ? ' (it is void)' : '') + '.</div>'}</div>`; }
    if (t === 'stock') { const M = Ledger.moves().filter(m => m.id === d.id && m.k === k); body.innerHTML = `<div class="card">${M.length ? `<table class="g"><thead><tr><th>Item</th><th>Location</th><th class="num">Qty</th><th class="num">Value</th></tr></thead><tbody>${M.map(m => `<tr><td>${esc(itemOf(m.item)?.name || '')}</td><td>${esc(m.loc === 'transit' ? 'Stock in Transit' : loc(m.loc)?.name || '')}</td><td class="num ${m.qty < 0 ? 'bad' : 'ok'}">${U.qty(m.qty)}</td><td class="num">${U.money(m.value)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">No stock movement.</div>'}</div>`; }
    if (t === 'refs') { const ch = childrenOf(k, d), par = d.fromK ? [[d.fromK, DB.get(d.fromK, d.fromId)]] : []; const extra = (d.fromIds || []).map(f => [f.k, DB.get(f.k, f.id)]); const all = par.concat(extra).filter(x => x[1]).map(x => ['Source', ...x]).concat(ch.map(x => ['Created from this', ...x])); body.innerHTML = `<div class="card">${all.length ? `<table class="g"><thead><tr><th>Relation</th><th>Type</th><th>Number</th><th>Date</th><th class="num">Amount</th><th>Status</th></tr></thead><tbody>${all.map(([r, k2, x]) => `<tr><td>${r}</td><td>${esc(DOCS[k2].one)}</td><td><a class="lnk" data-ref="${k2}:${x.id}">${esc(x.no)}</a></td><td>${U.fdate(x.date)}</td><td class="num">${U.money(docCalc(x).total)}</td><td>${DOCS[k2].status ? chip(DOCS[k2].status(x)) : ''}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">No linked documents.</div>'}</div>`; $$('[data-ref]', body).forEach(a => a.onclick = () => { const [k2, i2] = a.dataset.ref.split(':'); closeDrawer(true); go(`#/${k2}?view_id=${i2}`); }); }
    if (t === 'att') { body.innerHTML = `<div class="card pad"><div class="attach-list">${(d.attachments || []).map((a, i) => `<span class="chip pri" data-a="${i}" style="cursor:pointer">${icon('clip')} ${esc(a.name)}</span>`).join('') || '<span class="muted">No attachments.</span>'}</div><p class="mt"><input type="file" id="dAtt" multiple></p></div>`; $$('[data-a]', body).forEach(c => c.onclick = () => openAttachment(d.attachments[c.dataset.a])); $('#dAtt', body).onchange = e => { [...e.target.files].forEach(f => { if (f.size > 800 * 1024) return toast('Max 800 KB', 'err'); const r = new FileReader(); r.onload = () => { (d.attachments = d.attachments || []).push({ name: f.name, type: f.type, data: r.result, at: Date.now() }); DB.upsert(k, d, 'Attachment added'); show('att'); }; r.readAsDataURL(f); }); }; }
  };
  show(tab);
  $$('.dtabs .t', w).forEach(b => b.onclick = () => show(b.dataset.t));
  $('#dClose', w).onclick = () => closeDrawer();
  $('#dLink', w).onclick = () => { navigator.clipboard?.writeText(location.href); toast('Link copied'); };
  $$('[data-tool]', w).forEach(b => b.onclick = () => tools[b.dataset.tool].fn(b));
}
function docTools(k, d) {
  const T = DOCS[k], conv = (T.convert || []).filter(c => !c.when || c.when(d));
  const t = [];
  if (!T.noEdit) t.push({ label: 'Edit', icon: 'edit', fn: () => { closeDrawer(true); go(`#/${k}/${d.id}`); } });
  t.push({ label: 'Send Email', icon: 'mail', fn: () => emailDoc(k, d) }, { label: 'Download', icon: 'dl', fn: () => printDoc(k, d, true) }, { label: 'Print', icon: 'print', fn: () => printDoc(k, d) });
  if (conv.length) t.push({ label: 'Convert', icon: 'conv', fn: b => menu(b, conv.map(c => ({ label: c.l, fn: () => { closeDrawer(true); go(`#/${c.k}/new?from=${k}:${d.id}`); } })), 'left') });
  if (k === 'invoice' && docBalance(k, d) > 0 && !d.void) t.push({ label: 'Make Payment', icon: 'pay', fn: () => { closeDrawer(true); go(`#/receipt/new?inv=${d.id}`); } });
  if (k === 'bill' && docBalance(k, d) > 0 && !d.void) t.push({ label: 'Make Payment', icon: 'pay', fn: () => { closeDrawer(true); go(`#/payment/new?bill=${d.id}`); } });
  t.push({ label: 'More', icon: 'dots', fn: b => menu(b, rowMenu(k, d, () => { closeDrawer(); navigate(); }).filter(x => x.label !== 'Details'), 'left') });
  return t;
}
function rowMenu(k, d, redraw) {
  const T = DOCS[k], m = [{ label: 'Details', icon: 'doc', fn: () => openDetail(k, d.id) }];
  (T.convert || []).filter(c => !c.when || c.when(d)).forEach(c => m.push({ label: c.l, icon: 'conv', fn: () => go(`#/${c.k}/new?from=${k}:${d.id}`) }));
  if (T.voidable) m.push({ label: d.void ? 'Restore (un-void)' : 'Make Void', icon: 'ban', fn: () => confirmBox(d.void ? 'Restore this document?' : `Void ${d.no}? It will stay on record but no longer count in accounts or stock.`, () => { if (isLocked(d.date)) return toast('Locked period', 'err'); d.void = !d.void; DB.upsert(k, d, d.void ? 'Voided' : 'Restored'); toast(d.void ? 'Voided' : 'Restored'); redraw && redraw(); }, d.void ? 'Restore' : 'Make Void') });
  if (d.draft) m.push({ label: 'Publish (post to accounts)', icon: 'check', fn: () => { delete d.draft; DB.upsert(k, d, 'Published'); toast('Published'); redraw && redraw(); } });
  if (T.numbered !== false && !T.noDup) m.push({ label: 'Duplicate', icon: 'copy', fn: () => go(`#/${k}/new?dup=${d.id}`) });
  (T.extraMenu ? T.extraMenu(d, redraw) : []).forEach(x => m.push(x));
  m.push({ label: 'Download', icon: 'dl', fn: () => printDoc(k, d, true) }, { label: 'Print', icon: 'print', fn: () => printDoc(k, d) });
  if (!T.noDel) m.push({ hr: 1 }, { label: 'Delete', icon: 'trash', danger: true, fn: () => confirmBox(`Delete ${d.no || ''}? This cannot be undone.`, () => { if (isLocked(d.date)) return toast('Locked period', 'err'); DB.remove(k, d.id); toast('Deleted'); closeDrawer(true); redraw && redraw(); }, 'Delete') });
  return m;
}
function printDoc(k, d, asPdf) { printHtml(paperHtml(k, d), `${DOCS[k].one} ${d.no || ''}`); if (asPdf) toast('Choose "Save as PDF" in the print window to download'); }
function emailDoc(k, d) {
  const T = DOCS[k], p = T.party === 'C' ? cust(d.customerId) : T.party === 'S' ? supp(d.supplierId) : null;
  const subj = `${T.one} ${d.no} from ${S().org.name}`;
  const body = `Dear ${p?.name || 'Sir/Madam'},\n\nPlease find ${T.one.toLowerCase()} ${d.no} dated ${U.fdate(d.date)} for ${U.cur(docCalc(d).total, 2)}.\n\nRegards,\n${S().org.name}`;
  const m = modal('Send Email', `<div class="grid2"><div class="fld full"><label>To</label><input id="mTo" value="${esc(p?.email || '')}"></div><div class="fld full"><label>Subject</label><input id="mSub" value="${esc(subj)}"></div><div class="fld full"><label>Message</label><textarea id="mBody" rows="7">${esc(body)}</textarea></div></div><p class="muted sm">Your email app opens with this message. Attach the PDF from Download (Save as PDF).</p>`, `<button class="btn" data-close>Cancel</button><button class="btn" id="mPdf">Download PDF</button><button class="btn pri" id="mGo">Open email app</button>`);
  $('#mPdf', m).onclick = () => printDoc(k, d, true);
  $('#mGo', m).onclick = () => { location.href = `mailto:${encodeURIComponent($('#mTo', m).value)}?subject=${encodeURIComponent($('#mSub', m).value)}&body=${encodeURIComponent($('#mBody', m).value)}`; log(k, d, 'Emailed'); DB.save(); m.remove(); };
}

/* =========================================================
   PRINT TEMPLATES
   ========================================================= */
const TPL_DEFAULT = { color: '#3b3b3b', logo: true, sku: true, unit: false, tax: true, disc: true, words: true, notes: true, terms: true, sign: true, footer: '', layout: 'A4', orgBlock: true, title: '' };
function tplOf(k, variant) { const t = S().tpl[variant || k] || {}; const T = DOCS[k] || {}; return Object.assign({}, TPL_DEFAULT, T.tplDefaults || {}, t); }
function orgBlock(t) { const o = S().org; return `<div class="org">${t.logo && o.logo ? `<img src="${esc(o.logo)}">` : ''}<b>${esc(o.name)}</b>${o.address ? esc(o.address) + '<br>' : ''}${o.city ? esc(o.city) + (o.country ? ', ' + esc(o.country) : '') + '<br>' : ''}${o.phone ? 'Ph: ' + esc(o.phone) + '<br>' : ''}${o.email ? esc(o.email) + '<br>' : ''}${o.ntn ? 'NTN: ' + esc(o.ntn) + ' ' : ''}${o.strn ? 'STRN: ' + esc(o.strn) : ''}</div>`; }
function paperHtml(k, d, variant) {
  const T = DOCS[k], t = tplOf(k, variant), c = docCalc(d), cur = S().currency;
  if (T.paper) return T.paper(d, t);
  const title = t.title || (variant === 'packingSlip' ? 'PACKING SLIP' : variant === 'saleDN' ? 'DELIVERY NOTE' : T.tplTitle || T.one.toUpperCase());
  const p = T.party === 'C' ? cust(d.customerId) : T.party === 'S' ? supp(d.supplierId) : null;
  const addr = p ? [p.billing?.street, p.billing?.street2, p.billing?.city, p.billing?.state, p.billing?.country].filter(Boolean).join(', ') : '';
  const qtyOnly = T.qtyOnly || variant === 'packingSlip' || variant === 'saleDN';
  const meta = [['Date', U.fdate(d.date)], ...(d.dueDate && T.party && !qtyOnly ? [['Due Date', U.fdate(d.dueDate)]] : []), ...(d.termId && !qtyOnly ? [['Terms', DB.data.creditTerms.find(x => x.id === d.termId)?.name || '']] : []), ...(d.expiry ? [['Expiry Date', U.fdate(d.expiry)]] : []), ...(d.ref ? [['Ref#', d.ref]] : []), ...(d.salesmanId ? [['Salesman', nameOf('salesmen', d.salesmanId)]] : []), ...(d.projectId ? [['Project', nameOf('projects', d.projectId)]] : []), ...(T.metaExtra ? T.metaExtra(d) : [])];
  const lines = (d.cats || []).concat(d.lines || []).filter(l => l.itemId || l.accountId);
  const cols = [['#', l => '', ''], ['Item & Description', l => `<b>${esc(l.itemId ? itemOf(l.itemId)?.name || '' : accName(l.accountId))}</b>${l.desc ? `<br><small>${esc(l.desc)}</small>` : ''}`, '']];
  if (t.sku && lines.some(l => itemOf(l.itemId)?.sku)) cols.push(['Sku', l => esc(itemOf(l.itemId)?.sku || ''), '']);
  cols.push(['Qty', l => U.qty(l.qty ?? 1) + (t.unit && l.unit ? ' ' + esc(l.unit) : ''), 'n']);
  if (!qtyOnly) {
    cols.push(['Rate', l => U.money(l.itemId ? l.rate : (l.taxable ?? l.rate)), 'n']);
    if (t.disc && lines.some(l => U.num(l.disc))) cols.push(['Disc %', l => U.num(l.disc) ? U.num(l.disc) + '%' : '', 'n']);
    if (t.tax && c.tax) cols.push(['Tax', l => { const x = lineCalc(l, d); return x.tax ? U.money(x.tax) + `<br><small>${esc(taxOf(l.taxId)?.title || '')}</small>` : ''; }, 'n']);
    cols.push([d.amountsAre === 'Inclusive of Tax' ? 'Amount' : 'Exclusive Amount', l => U.money(lineCalc(l, d).net), 'n']);
  }
  const bal = T.party && ['invoice', 'bill'].includes(k) ? docBalance(k, d) : null;
  const sumRows = qtyOnly ? [] : [['Sub Total', U.money(c.sub)], ...(c.tax ? [['Tax', U.money(c.tax)]] : []), ...(c.discount ? [['Discount', '-' + U.money(c.discount)]] : []), ...(c.freight ? [['Freight', U.money(c.freight)]] : []), ['Total Amount', cur + ' ' + U.money(c.total), 'big'], ...(bal !== null && bal !== c.total ? [['Paid / Adjusted', cur + ' ' + U.money(c.total - bal)]] : []), ...(bal !== null ? [['Balance Due', cur + ' ' + U.money(bal), 'due']] : [])];
  const pk = d.packing || {};
  return `<div class="paper ${t.layout === '80mm' ? 'slim' : ''}" style="--tplc:${esc(t.color)}">
    <div class="dt">${t.orgBlock ? orgBlock(t) : '<div></div>'}<div class="tt"><h1>${esc(title)}</h1><div class="no">${esc(d.no || '')}</div>${d.void ? '<div class="chip bad">VOID</div>' : d.draft ? '<div class="chip grey">DRAFT</div>' : ''}</div></div>
    <div class="meta"><div>${p ? `<b>${T.party === 'C' ? (k === 'estimate' ? 'Estimate For' : 'Bill To') : 'Supplier'}:</b><br><b>${esc(p.name)}</b><br>${esc(addr)}${p.mobile ? '<br>' + esc(p.mobile) : ''}${p.ntn ? '<br>NTN: ' + esc(p.ntn) : ''}` : T.metaLeft ? T.metaLeft(d) : ''}</div>
      <table>${meta.map(m => `<tr><td>${esc(m[0])}:</td><td>${esc(m[1])}</td></tr>`).join('')}</table></div>
    ${variant === 'packingSlip' && (pk.lc || pk.loading) ? `<p>LC No: ${esc(pk.lc || '--')} | Date of Issue: ${esc(pk.issue || '')}<br>Loading Port: ${esc(pk.loading || '--')} | Discharge Port: ${esc(pk.discharge || '--')}</p>` : ''}
    <table class="it"><thead><tr>${cols.map(c => `<th class="${c[2]}">${c[0]}</th>`).join('')}</tr></thead><tbody>${lines.map((l, i) => `<tr>${cols.map((c, j) => `<td class="${c[2]}">${j === 0 ? i + 1 : c[1](l)}</td>`).join('')}</tr>`).join('')}</tbody>
    <tfoot><tr><td></td><td class="r"><b>${qtyOnly ? 'Total Quantity' : 'Sub total'}</b></td>${cols.slice(2).map(c => `<td class="n"><b>${c[0] === 'Qty' ? U.qty(c.qty || U.sum(lines, l => U.num(l.qty ?? 1))) : ''}</b></td>`).join('')}</tr></tfoot></table>
    ${sumRows.length ? `<div class="sum"><table>${sumRows.map(r => `<tr class="${r[2] || ''}"><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table></div>` : ''}
    ${T.paperExtra ? T.paperExtra(d) : ''}
    ${t.words && !qtyOnly && c.total ? `<div class="words"><b>Total In Words :</b> ${U.words(c.total)} ${esc(S().currencyName.split(' ').pop())} Only</div>` : ''}
    ${t.notes && d.notes ? `<div class="notes"><b>Notes:</b>${esc(d.notes).replace(/\n/g, '<br>')}</div>` : ''}
    ${t.terms && d.terms ? `<div class="notes"><b>Terms & Conditions:</b>${esc(d.terms).replace(/\n/g, '<br>')}</div>` : ''}
    ${t.sign ? `<div class="sig"><div>Prepared By</div><div>Checked By</div><div>${T.party === 'C' ? 'Received By' : 'Approved By'}</div></div>` : ''}
    ${t.footer ? `<div class="foot">${esc(t.footer)}</div>` : ''}
  </div>`;
}
/* simple voucher-style paper (payments, journals, funds) */
function voucherPaper(k, d, rows, extra = {}) {
  const T = DOCS[k], t = tplOf(k), tot = extra.total ?? U.sum(rows, r => r.amt || 0);
  return `<div class="paper" style="--tplc:${esc(t.color)}"><div class="dt">${orgBlock(t)}<div class="tt"><h1>${esc(t.title || T.tplTitle || T.one.toUpperCase())}</h1><div class="no">${esc(d.no || '')}</div></div></div>
    <div class="meta"><div>${extra.left || ''}</div><table><tr><td>Date:</td><td>${U.fdate(d.date)}</td></tr>${(extra.meta || []).map(m => `<tr><td>${esc(m[0])}:</td><td>${esc(m[1])}</td></tr>`).join('')}</table></div>
    <table class="it"><thead><tr>${extra.cols.map(c => `<th class="${c[2] || ''}">${c[0]}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${extra.cols.map(c => `<td class="${c[2] || ''}">${c[1](r)}</td>`).join('')}</tr>`).join('')}</tbody>${extra.foot ? `<tfoot><tr>${extra.foot.map(f => `<td class="n"><b>${f}</b></td>`).join('')}</tr></tfoot>` : ''}</table>
    ${extra.sum ? `<div class="sum"><table>${extra.sum.map(r => `<tr class="${r[2] || ''}"><td>${r[0]}</td><td>${r[1]}</td></tr>`).join('')}</table></div>` : ''}
    ${t.words && tot ? `<div class="words"><b>Amount In Words :</b> ${U.words(tot)} ${esc(S().currencyName.split(' ').pop())} Only</div>` : ''}
    ${d.notes || d.remarks ? `<div class="notes"><b>${extra.notesLabel || 'Remarks'}:</b>${esc(d.notes || d.remarks)}</div>` : ''}
    ${t.sign ? `<div class="sig"><div>Prepared By</div><div>Checked By</div><div>${extra.signLast || 'Approved By'}</div></div>` : ''}${t.footer ? `<div class="foot">${esc(t.footer)}</div>` : ''}</div>`;
}

/* =========================================================
   ALLOCATION BLOCK (payments received / made)
   ========================================================= */
function openDocsFor(kind, partyId, exceptId) {
  const k = kind === 'C' ? 'invoice' : 'bill', pk = kind === 'C' ? 'customerId' : 'supplierId';
  const src = kind === 'C' ? DB.list('invoice') : DB.list('bill').concat(DB.list('expense').filter(e => e.payType === 'Credit'));
  return src.filter(x => x[pk] === partyId && postable(k, x)).map(x => { let bal = docBalance(k, x); if (exceptId) { const self = DB.get(kind === 'C' ? 'receipt' : 'payment', exceptId); (self?.allocs || []).forEach(a => { if (a.docId === x.id) bal += U.num(a.amount) + U.num(a.wht); }); } return { x, bal: U.r2(bal) }; }).filter(o => o.bal > 0.004).sort((a, b) => a.x.date.localeCompare(b.x.date));
}
function allocBlock(st) {
  const { d, T } = st, kind = T.party, pid = d[kind === 'C' ? 'customerId' : 'supplierId'];
  if (!pid) return `<div class="sec-t">${kind === 'C' ? 'Invoices' : 'Bills'}</div><div class="empty" style="padding:24px">Select a ${kind === 'C' ? 'customer' : 'supplier'} to see unpaid ${kind === 'C' ? 'invoices' : 'bills'}.</div>`;
  const list = openDocsFor(kind, pid, d.id); d.allocs = d.allocs || [];
  if (d._payInv || d._payBill) { const tid = d._payInv || d._payBill; const o = list.find(o => o.x.id === tid); if (o && !d.allocs.length) { d.allocs = [{ docId: tid, amount: o.bal }]; d.amount = o.bal; } delete d._payInv; delete d._payBill; setTimeout(() => setHead(st, 'amount', d.amount), 0); }
  const al = id => d.allocs.find(a => a.docId === id) || {};
  const wht = kind === 'S';
  return `<div class="sec-t">Unpaid ${kind === 'C' ? 'Invoices' : 'Bills'}<span class="grow"></span><button class="btn sm" id="payAll">Pay in full (oldest first)</button><button class="btn sm ghost" id="payClr">Clear</button></div>
  ${list.length ? `<div class="grid-wrap"><table class="lines"><thead><tr><th>Date</th><th>${kind === 'C' ? 'Invoice#' : 'Bill#'}</th><th>Due Date</th><th class="num">Amount</th><th class="num">Balance Due</th><th class="num" style="width:150px">Payment</th>${wht ? '<th class="num" style="width:120px">WHT</th>' : ''}</tr></thead><tbody>${list.map(o => `<tr><td style="padding:8px">${U.fdate(o.x.date)}</td><td style="padding:8px">${esc(o.x.no)}</td><td style="padding:8px">${U.fdate(o.x.dueDate)}</td><td class="num" style="padding:8px">${U.money(docCalc(o.x).total)}</td><td class="num" style="padding:8px">${U.money(o.bal)}</td><td><input class="cell num" data-al="${o.x.id}" data-max="${o.bal}" value="${esc(al(o.x.id).amount ?? '')}" style="border-color:var(--line)"></td>${wht ? `<td><input class="cell num" data-wh="${o.x.id}" value="${esc(al(o.x.id).wht ?? '')}" style="border-color:var(--line)"></td>` : ''}</tr>`).join('')}</tbody></table></div>` : `<div class="empty" style="padding:24px">No unpaid ${kind === 'C' ? 'invoices' : 'bills'} — the amount will be kept as an advance.</div>`}`;
}
function wireAlloc(st) {
  const { d } = st;
  const sync = () => { d.allocs = $$('[data-al]').map(i => ({ docId: i.dataset.al, amount: U.num(i.value), wht: U.num($(`[data-wh="${i.dataset.al}"]`)?.value) })).filter(a => a.amount || a.wht); refreshCalc(st); };
  $$('[data-al],[data-wh]').forEach(i => i.oninput = sync);
  $('#payAll') && ($('#payAll').onclick = () => { collect(st); let left = U.num(d.amount) + U.num(d.bankCharges) + U.num(d.writeOff); const inputs = $$('[data-al]'); if (!left) { left = U.sum(inputs, i => U.num(i.dataset.max)); d.amount = left; setHead(st, 'amount', left); } inputs.forEach(i => { const v = Math.min(U.num(i.dataset.max), left); i.value = v ? U.r2(v) : ''; left = U.r2(left - v); }); sync(); });
  $('#payClr') && ($('#payClr').onclick = () => { $$('[data-al],[data-wh]').forEach(i => i.value = ''); sync(); });
}
function allocTotals(st) {
  const { d, T } = st, cur = S().currency;
  const alloc = U.sum(d.allocs, a => U.num(a.amount)), wht = U.sum(d.allocs, a => U.num(a.wht)), amt = U.num(d.amount), bc = U.num(d.bankCharges), wo = U.num(d.writeOff);
  const settle = T.party === 'C' ? amt + bc + wo : amt + wo;
  const row = (l, v, c = '') => `<div class="tr ${c}"><span>${l}</span><b>${v}</b></div>`;
  return `<div class="totals">${row(`${T.party === 'C' ? 'Received' : 'Paid'} Amount (${cur})`, U.money(amt))}${row(`${T.party === 'C' ? 'Invoice' : 'Bill'} Amount (${cur})`, U.money(alloc))}${row(`Bank Charges (${cur})`, U.money(bc))}${wo ? row(`Write Off (${cur})`, U.money(wo)) : ''}${wht ? row(`WHT (${cur})`, U.money(wht)) : ''}${row(`Exceed Amount (${cur})`, `<span class="${settle - alloc < -0.004 ? 'bad' : ''}">${U.money(settle - alloc)}</span>`, 'big')}</div>`;
}
