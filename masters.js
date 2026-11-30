'use strict';
/* =========================================================
   Maju ERP — master data: items, customers, suppliers,
   salesmen, cash & banks, chart of accounts, projects, BOM,
   price lists, budgets, transaction locking, FBR lists
   ========================================================= */

/* ---------------- ITEMS ---------------- */
route('/items', () => listPage({
  k: 'items', title: 'All Items', dateK: false, sortDefault: false,
  rows: () => DB.data.items,
  views: [{ l: 'All Items' }, { l: 'Active Items', f: r => r.active !== false }, { l: 'In-Active Items', f: r => r.active === false }, { l: 'Low Stock', f: r => r.type === 'Inventory' && U.num(r.reorder) > 0 && stockOf(r.id).qty <= U.num(r.reorder) }],
  kpis: rows => [['Inventory', 'pri', 'box'], ['Non-Inventory', 'warn', 'box'], ['Service', 'info', 'sales'], ['Bundle', 'ok', 'grid']].map(([t, tone, ic]) => ({ label: t === 'Service' ? 'Services' : t, value: String(rows.filter(r => r.type === t).length), tone, icon: ic, f: r => r.type === t })),
  cols: [{ h: 'Name', v: r => r.name, html: r => `<a class="lnk" data-open="${r.id}">${esc(r.name)}</a>${r.sku ? `<br><small class="muted">${esc(r.sku)}</small>` : ''}` }, { h: 'Type', v: r => r.type }, { h: 'Category', v: r => nameOf('categories', r.categoryId) || 'Default' }, { h: 'Sale Rate', num: 1, v: r => U.cur(r.saleRate, 2), sortV: r => U.num(r.saleRate) }, { h: 'Purchase Rate', num: 1, v: r => U.cur(r.purchaseRate, 2), sortV: r => U.num(r.purchaseRate) }, { h: 'Balance', num: 1, v: r => r.type === 'Inventory' ? U.qty(stockOf(r.id).qty) : '', sortV: r => stockOf(r.id).qty }],
  add: () => go('#/items/new'), edit: r => go('#/items/' + r.id), open: r => itemDetail(r.id),
  del: r => { if (usedItem(r.id)) return toast('This item is used in transactions — make it in-active instead', 'err'); DB.remove('items', r.id); },
  rowMenu: (r, redraw) => [{ label: 'Details', icon: 'doc', fn: () => itemDetail(r.id) }, { label: 'Item Ledger', icon: 'rep', fn: () => go('#/report/itemLedger?item=' + r.id) }, { label: r.active === false ? 'Make Active' : 'Make In-Active', icon: 'ban', fn: () => { r.active = r.active === false; DB.upsert('items', r); redraw(); } }, { label: 'Duplicate', icon: 'copy', fn: () => go('#/items/new?dup=' + r.id) }, { label: 'Adjust stock', icon: 'box', fn: () => go('#/adjustment/new') }],
  more: [{ label: 'Import Inventory', icon: 'imp', fn: () => go('#/import?type=items') }, { label: 'Export Inventory', icon: 'dl', fn: exportItems }, { label: 'Import opening stock', icon: 'imp', fn: () => go('#/import?type=openingStock') }],
  bulk: [{ l: 'Make In-Active', fn: (rs, done) => { rs.forEach(r => { r.active = false; }); DB.save(); done(); } }, { l: 'Make Active', fn: (rs, done) => { rs.forEach(r => { r.active = true; }); DB.save(); done(); } }],
}));
function usedItem(id) { for (const k in DOCS) if ((DB.data[k] || []).some(d => (d.lines || []).some(l => l.itemId === id))) return true; return false; }
function exportItems() { U.download('items.csv', U.csv([['Type', 'Name', 'SKU', 'Category', 'Sub Category', 'Brand', 'Unit', 'Sale Rate', 'Purchase Rate', 'Sales Tax', 'Purchase Tax', 'Stock Qty', 'Stock Value', 'Reorder Level']].concat(DB.data.items.map(i => [i.type, i.name, i.sku, nameOf('categories', i.categoryId), nameOf('subCategories', i.subCategoryId), nameOf('brands', i.brandId), i.unit, i.saleRate, i.purchaseRate, taxOf(i.saleTax)?.title || '', taxOf(i.purchaseTax)?.title || '', stockOf(i.id).qty, stockOf(i.id).value, i.reorder || ''])))); }
route('/items/:id', (id, q) => itemForm(id, q));
function itemForm(id, q = {}) {
  const isNew = id === 'new';
  let it = isNew ? (q.dup ? Object.assign(U.clone(DB.get('items', q.dup)), { id: undefined, name: DB.get('items', q.dup).name + ' (copy)', sku: '' }) : { type: 'Inventory', unit: S().stock.defaultUnit, categoryId: 'cat0', subCategoryId: 'sc0', sellable: true, buyable: true, saleRate: 0, purchaseRate: 0, salesAccount: sysAcc('SALES'), purchaseAccount: sysAcc('COGS'), active: true }) : U.clone(DB.get('items', id));
  if (!it) return go('#/items');
  delete it.id === undefined; if (isNew) delete it.id;
  let tab = 'init';
  const draw = () => {
    const inv = it.type === 'Inventory', bundle = it.type === 'Bundle';
    $('#main').innerHTML = `<div class="card" id="itf"><div class="fhead"><h3>${isNew ? 'New' : 'Edit'} Item</h3></div>
    <div class="fgrid" style="grid-template-columns:2fr 1fr"><div class="fgrid" style="padding:0;grid-template-columns:repeat(2,minmax(0,1fr))">
      ${fieldHtml({ k: 'type', l: 'Item Type', t: 'radio', opts: ['Inventory', 'Non-Inventory', 'Service', 'Bundle'], req: true, full: true }, it.type)}
      ${fieldHtml({ k: 'name', l: 'Item Name', req: true }, it.name)}${fieldHtml({ k: 'sku', l: 'SKU / Barcode' }, it.sku)}
      ${fieldHtml({ k: 'categoryId', l: 'Category', t: 'combo', src: 'categories' }, it.categoryId)}${fieldHtml({ k: 'subCategoryId', l: 'Sub Category', t: 'combo', src: 'subCategories' }, it.subCategoryId)}
      ${fieldHtml({ k: 'unit', l: 'Unit', t: 'select', src: 'units' }, it.unit)}${fieldHtml({ k: 'brandId', l: 'Brand', t: 'combo', src: 'brands' }, it.brandId)}
    </div><div>${fieldHtml({ k: 'image', l: 'Item image', t: 'file' }, it.image)}<span class="hint">Uploaded file size should be less than or equal to 800kb.</span></div></div>
    <div class="ftabs"><button data-tab="init" class="${tab === 'init' ? 'on' : ''}">Initial Information</button><button data-tab="other" class="${tab === 'other' ? 'on' : ''}">Other Information</button>${bundle ? `<button data-tab="bundle" class="${tab === 'bundle' ? 'on' : ''}">Bundle Items</button>` : ''}</div>
    <div id="itTab"></div>
    <div class="ffoot"><button class="btn" id="iCancel">Cancel</button><span class="grow"></span><button class="btn pri" id="iSave">Save & Close</button></div></div>`;
    const body = $('#itTab');
    if (tab === 'init') body.innerHTML = `<div class="grid-2" style="padding:16px 18px">
      <div><label class="cb b mb"><input type="checkbox" data-k="sellable" ${it.sellable !== false ? 'checked' : ''}> Sale Information</label><div class="fgrid c2" style="padding:8px 0">
        ${fieldHtml({ k: 'saleRate', l: 'Sale Rate (' + S().currency + ')', t: 'num' }, it.saleRate)}${fieldHtml({ k: 'p1', l: 'P1 Price', t: 'num' }, it.p1)}${fieldHtml({ k: 'p2', l: 'P2 Price', t: 'num' }, it.p2)}${fieldHtml({ k: 'p3', l: 'P3 Price', t: 'num' }, it.p3)}${fieldHtml({ k: 'p4', l: 'P4 Price', t: 'num' }, it.p4)}
        ${fieldHtml({ k: 'saleTax', l: 'Sales Tax', t: 'select', src: 'taxes' }, it.saleTax)}${fieldHtml({ k: 'salesAccount', l: 'Sales Account', t: 'combo', src: 'accounts' }, it.salesAccount)}${fieldHtml({ k: 'saleDesc', l: 'Description', t: 'textarea', full: true }, it.saleDesc)}</div></div>
      <div><label class="cb b mb"><input type="checkbox" data-k="buyable" ${it.buyable !== false ? 'checked' : ''}> Purchase Information</label><div class="fgrid c2" style="padding:8px 0">
        ${fieldHtml({ k: 'purchaseRate', l: 'Purchase Rate (' + S().currency + ')', t: 'num' }, it.purchaseRate)}${fieldHtml({ k: 'purchaseTax', l: 'Purchase Tax', t: 'select', src: 'taxes' }, it.purchaseTax)}
        ${fieldHtml({ k: 'purchaseAccount', l: inv ? 'Purchase Account (non-stock use)' : 'Purchase Account', t: 'combo', src: 'accounts' }, it.purchaseAccount)}${fieldHtml({ k: 'prefSupplier', l: 'Preferred Supplier', t: 'combo', src: 'suppliers' }, it.prefSupplier)}${fieldHtml({ k: 'purchaseDesc', l: 'Description', t: 'textarea', full: true }, it.purchaseDesc)}</div></div></div>`;
    if (tab === 'other') body.innerHTML = `<div class="fgrid">${inv ? fieldHtml({ k: 'invAccount', l: 'Inventory Account', t: 'combo', src: 'accounts' }, it.invAccount || sysAcc('INV')) + fieldHtml({ k: 'cogsAccount', l: 'Cost of Goods Sold Account', t: 'combo', src: 'accounts' }, it.cogsAccount || sysAcc('COGS')) + fieldHtml({ k: 'reorder', l: 'Re-order (danger) level', t: 'num' }, it.reorder) + fieldHtml({ k: 'openingQty', l: 'Opening Stock Qty', t: 'num', hint: 'Stock you had before using Maju ERP' }, it.openingQty) + fieldHtml({ k: 'openingRate', l: 'Opening Rate (cost per unit)', t: 'num' }, it.openingRate) + fieldHtml({ k: 'openingDate', l: 'Opening as of', t: 'date' }, it.openingDate) + fieldHtml({ k: 'openingLoc', l: 'Opening Location', t: 'combo', src: 'locations' }, it.openingLoc || defLoc()) : ''}
      ${fieldHtml({ k: 'size', l: 'Size' }, it.size)}${fieldHtml({ k: 'color', l: 'Color' }, it.color)}${fieldHtml({ k: 'hsCode', l: 'HS Code (FBR)' }, it.hsCode)}${fieldHtml({ k: 'weight', l: 'Weight' }, it.weight)}${fieldHtml({ k: 'notes', l: 'Notes', t: 'textarea', full: true }, it.notes)}</div>`;
    if (tab === 'bundle') { it.bundle = it.bundle || []; body.innerHTML = `<div class="pad"><table class="lines"><thead><tr><th>Item</th><th class="num">Quantity</th><th></th></tr></thead><tbody>${it.bundle.map((b, i) => `<tr><td><div class="combo"><input class="cell" data-bi="${i}" data-v="${b.itemId || ''}" value="${esc(itemOf(b.itemId)?.name || '')}"></div></td><td><input class="cell num" data-bq="${i}" value="${b.qty ?? 1}"></td><td><button class="ib" data-bd="${i}">${icon('x')}</button></td></tr>`).join('')}</tbody></table><button class="btn sm mt" id="bAdd">${icon('plus')} Add item</button></div>`; $$('[data-bi]', body).forEach(el => combo(el, SRC.stockItems, v => it.bundle[el.dataset.bi].itemId = v)); $$('[data-bq]', body).forEach(el => el.oninput = () => it.bundle[el.dataset.bq].qty = U.num(el.value)); $$('[data-bd]', body).forEach(b => b.onclick = () => { it.bundle.splice(+b.dataset.bd, 1); draw(); }); $('#bAdd', body).onclick = () => { it.bundle.push({ itemId: '', qty: 1 }); draw(); }; }
    const allF = allItemFields();
    wireFields($('#itf'), allF, (k, v) => { it[k] = v; if (k === 'type') draw(); });
    $$('[data-tab]').forEach(b => b.onclick = () => { Object.assign(it, readFields($('#itf'), allF)); readChecks(); tab = b.dataset.tab; draw(); });
    $('#iCancel').onclick = () => history.back();
    $('#iSave').onclick = () => { Object.assign(it, readFields($('#itf'), allF)); readChecks(); if (!it.name) return toast('Item name is required', 'err'); if (DB.data.items.some(x => x.name.toLowerCase() === it.name.toLowerCase() && x.id !== it.id)) return toast('An item with this name already exists', 'err'); if (it.sku && DB.data.items.some(x => x.sku === it.sku && x.id !== it.id)) return toast('SKU already used', 'err'); DB.upsert('items', it); toast('Item saved'); go('#/items'); };
  };
  const readChecks = () => $$('#itf input[type=checkbox][data-k]').forEach(c => it[c.dataset.k] = c.checked);
  draw();
}
function allItemFields() { return [{ k: 'type', t: 'radio' }, { k: 'name' }, { k: 'sku' }, { k: 'categoryId', t: 'combo', src: 'categories' }, { k: 'subCategoryId', t: 'combo', src: 'subCategories' }, { k: 'unit', t: 'select' }, { k: 'brandId', t: 'combo', src: 'brands' }, { k: 'image', t: 'file' }, { k: 'saleRate', t: 'num' }, { k: 'p1', t: 'num' }, { k: 'p2', t: 'num' }, { k: 'p3', t: 'num' }, { k: 'p4', t: 'num' }, { k: 'saleTax', t: 'select' }, { k: 'salesAccount', t: 'combo', src: 'accounts' }, { k: 'saleDesc', t: 'textarea' }, { k: 'purchaseRate', t: 'num' }, { k: 'purchaseTax', t: 'select' }, { k: 'purchaseAccount', t: 'combo', src: 'accounts' }, { k: 'prefSupplier', t: 'combo', src: 'suppliers' }, { k: 'purchaseDesc', t: 'textarea' }, { k: 'invAccount', t: 'combo', src: 'accounts' }, { k: 'cogsAccount', t: 'combo', src: 'accounts' }, { k: 'reorder', t: 'num' }, { k: 'openingQty', t: 'num' }, { k: 'openingRate', t: 'num' }, { k: 'openingDate', t: 'date' }, { k: 'openingLoc', t: 'combo', src: 'locations' }, { k: 'size' }, { k: 'color' }, { k: 'hsCode' }, { k: 'weight' }, { k: 'notes', t: 'textarea' }]; }
function itemDetail(id) {
  const it = DB.get('items', id); const st = stockOf(id);
  const byLoc = DB.data.locations.map(l => [l.name, stockOf(id, l.id).qty]).concat([['Stock in Transit', stockOf(id, 'transit').qty]]).filter(x => x[1]);
  const mv = Ledger.moves().filter(m => m.item === id && !m.transfer).slice(-15).reverse();
  const w = openDrawerEl(`<div class="dtabs"><button class="t on">${icon('box')} ${esc(it.name)}</button><span class="grow"></span><button class="ib" id="dClose">${icon('x')}</button></div>
   <div class="dtools"><button class="btn" id="iEdit">${icon('edit')} Edit</button><button class="btn" id="iLed">${icon('rep')} Item Ledger</button><button class="btn" id="iAdj">${icon('box')} Adjust Stock</button></div>
   <div class="dbody"><div class="card pad"><div class="grid-2"><div class="cl-kv" style="display:grid;grid-template-columns:150px 1fr;gap:6px">
   <span class="muted">Type</span><b>${esc(it.type)}</b><span class="muted">SKU</span><b>${esc(it.sku || '—')}</b><span class="muted">Category</span><b>${esc(nameOf('categories', it.categoryId) || 'Default')}</b><span class="muted">Unit</span><b>${esc(it.unit || '')}</b><span class="muted">Sale Rate</span><b>${U.cur(it.saleRate, 2)}</b><span class="muted">Purchase Rate</span><b>${U.cur(it.purchaseRate, 2)}</b><span class="muted">Sales Account</span><b>${esc(accName(it.salesAccount))}</b></div>
   <div>${it.image ? `<img src="${esc(it.image)}" style="max-width:100%;max-height:150px;border-radius:8px">` : ''}${it.type === 'Inventory' ? `<div class="stat"><span class="lab">Stock on hand</span><b>${U.qty(st.qty)} ${esc(it.unit || '')}</b><span class="lab">Value ${U.cur(st.value, 2)} · Avg cost ${U.money(st.avg)}</span></div>${byLoc.map(x => `<div class="opt"><span>${esc(x[0])}</span><b>${U.qty(x[1])}</b></div>`).join('')}` : ''}</div></div></div>
   ${mv.length ? `<div class="card"><div class="card-h"><h4>Recent movements</h4></div><table class="g"><thead><tr><th>Date</th><th>Document</th><th class="num">Qty</th><th class="num">Value</th></tr></thead><tbody>${mv.map(m => `<tr><td>${U.fdate(m.date)}</td><td>${esc((DOCS[m.k]?.one || 'Opening') + ' ' + (m.no || ''))}</td><td class="num">${U.qty(m.qty)}</td><td class="num">${U.money(m.value)}</td></tr>`).join('')}</tbody></table></div>` : ''}</div>`, 'narrow');
  $('#dClose', w).onclick = () => closeDrawer(); $('#iEdit', w).onclick = () => go('#/items/' + id); $('#iLed', w).onclick = () => go('#/report/itemLedger?item=' + id); $('#iAdj', w).onclick = () => go('#/adjustment/new');
}
function quickItem(cb) {
  promptBox('New Item', [{ k: 'type', l: 'Item Type', t: 'select', opts: ['Inventory', 'Non-Inventory', 'Service'] }, { k: 'name', l: 'Item Name', req: true }, { k: 'sku', l: 'SKU' }, { k: 'unit', l: 'Unit', t: 'select', src: 'units', value: S().stock.defaultUnit }, { k: 'saleRate', l: 'Sale Rate', t: 'num' }, { k: 'purchaseRate', l: 'Purchase Rate', t: 'num' }], v => {
    if (DB.data.items.some(x => x.name.toLowerCase() === v.name.toLowerCase())) { toast('Item already exists', 'err'); return false; }
    const it = DB.upsert('items', Object.assign(v, { categoryId: 'cat0', subCategoryId: 'sc0', sellable: true, buyable: true, salesAccount: sysAcc('SALES'), purchaseAccount: sysAcc('COGS'), active: true })); toast('Item added'); cb && cb(it);
  });
}

/* ---------------- PRICE LISTS ---------------- */
route('/priceLists', () => listPage({ k: 'priceLists', title: 'Inventory Price List', dateK: false, rows: () => DB.data.priceLists, cols: [{ h: 'Title', v: r => r.title, html: r => `<a class="lnk" data-open="${r.id}">${esc(r.title)}</a>` }, { h: 'Type', v: r => r.mode === 'items' ? 'Individual Items' : 'All Items' }, { h: 'Transaction Type', v: r => r.txn || 'All' }, { h: 'Rule', v: r => r.mode === 'items' ? (r.rates || []).length + ' item rate(s)' : `${r.kind || 'Markup'} ${r.percent || 0}%` }], add: () => priceListDialog(), edit: r => priceListDialog(r), open: r => priceListDialog(r), del: r => DB.remove('priceLists', r.id) }));
function priceListDialog(r) {
  const p = r ? U.clone(r) : { mode: 'all', kind: 'Markup', percent: 0, txn: 'Sales', rates: [] };
  const m = modal(r ? 'Edit Price List' : 'New Price List', `<div class="grid2"><div class="fld full"><label>Title <span class="req">*</span></label><input id="plT" value="${esc(p.title || '')}"></div>
    <div class="fld"><label>Type</label><select id="plM"><option value="all" ${p.mode === 'all' ? 'selected' : ''}>All Items</option><option value="items" ${p.mode === 'items' ? 'selected' : ''}>Individual Items</option></select></div>
    <div class="fld"><label>Transaction Type</label><select id="plX">${['All', 'Sales', 'Purchases'].map(o => `<option ${p.txn === o ? 'selected' : ''}>${o}</option>`).join('')}</select></div>
    <div class="fld pa"><label>Markup / Markdown</label><select id="plK"><option ${p.kind === 'Markup' ? 'selected' : ''}>Markup</option><option ${p.kind === 'Markdown' ? 'selected' : ''}>Markdown</option></select></div><div class="fld pa"><label>Percentage %</label><input id="plP" value="${esc(p.percent || '')}"></div>
    <div class="fld full pi"><label>Item rates</label><div id="plR"></div><button class="btn sm mt" id="plAdd">${icon('plus')} Add item</button></div>
    <div class="fld full"><label>Remarks</label><textarea id="plRem">${esc(p.remarks || '')}</textarea></div></div><p class="muted sm">Give a customer this price list in the customer form (Payment & Billing tab).</p>`, `<button class="btn" data-close>Cancel</button><button class="btn pri" id="plOk">Save</button>`, true);
  const sync = () => { const items = p.mode === 'items'; $$('.pa', m).forEach(e => e.style.display = items ? 'none' : ''); $$('.pi', m).forEach(e => e.style.display = items ? '' : 'none'); $('#plR', m).innerHTML = `<table class="lines"><thead><tr><th>Item</th><th class="num">Standard rate</th><th class="num">Price-list rate</th><th></th></tr></thead><tbody>${p.rates.map((x, i) => `<tr><td><div class="combo"><input class="cell" data-pi="${i}" data-v="${x.itemId || ''}" value="${esc(itemOf(x.itemId)?.name || '')}"></div></td><td class="num" style="padding:8px">${U.money(itemOf(x.itemId)?.saleRate || 0)}</td><td><input class="cell num" data-pr="${i}" value="${esc(x.rate ?? '')}"></td><td><button class="ib" data-px="${i}">${icon('x')}</button></td></tr>`).join('')}</tbody></table>`; $$('[data-pi]', m).forEach(el => combo(el, SRC.items, v => { p.rates[el.dataset.pi].itemId = v; sync(); })); $$('[data-pr]', m).forEach(el => el.oninput = () => p.rates[el.dataset.pr].rate = U.num(el.value)); $$('[data-px]', m).forEach(b => b.onclick = () => { p.rates.splice(+b.dataset.px, 1); sync(); }); };
  $('#plM', m).onchange = e => { p.mode = e.target.value; sync(); }; $('#plAdd', m).onclick = () => { p.rates.push({ itemId: '', rate: '' }); sync(); }; sync();
  $('#plOk', m).onclick = () => { p.title = $('#plT', m).value.trim(); if (!p.title) return toast('Title is required', 'err'); p.txn = $('#plX', m).value; p.kind = $('#plK', m).value; p.percent = U.num($('#plP', m).value); p.remarks = $('#plRem', m).value; p.rates = p.rates.filter(x => x.itemId); DB.upsert('priceLists', p); m.remove(); toast('Price list saved'); navigate(); };
}

/* ---------------- CUSTOMERS & SUPPLIERS ---------------- */
function partyList(t) {
  const key = t === 'C' ? 'customers' : 'suppliers', noun = t === 'C' ? 'Customer' : 'Supplier';
  listPage({
    k: key, title: 'All ' + noun + 's', dateK: false, sortDefault: false, rows: () => DB.data[key],
    views: [{ l: 'All ' + noun + 's' }, { l: 'Active ' + noun + 's', f: r => r.active !== false }, { l: 'In-Active ' + noun + 's', f: r => r.active === false }, { l: 'With balance', f: r => Math.abs(partyBalance(t, r.id)) > 0.004 }],
    kpis: rows => [{ label: 'Active', value: String(rows.filter(r => r.active !== false).length), tone: 'ok', icon: 'users', f: r => r.active !== false }, { label: 'In-Active', value: String(rows.filter(r => r.active === false).length), tone: 'grey', icon: 'ban', f: r => r.active === false }, { label: t === 'C' ? 'Total Receivable' : 'Total Payable', value: U.cur(U.sum(rows, r => Math.max(0, partyBalance(t, r.id)))), tone: 'warn', icon: 'pay' }],
    cols: [{ h: 'Name', v: r => r.name, html: r => `<div class="row" style="gap:8px"><span class="chip pri" style="width:30px;text-align:center;padding:4px 0">${esc(initials(r.name))}</span><a class="lnk" data-open="${r.id}">${esc(r.name)}</a></div>` }, { h: 'Company', v: r => r.company || '' }, { h: 'Mobile', v: r => r.mobile || '' }, { h: 'Status', v: r => r.active === false ? 'In-Active' : 'Active', html: r => chip(r.active === false ? 'In-Active' : 'Active') }, { h: 'Balance', num: 1, v: r => U.money(partyBalance(t, r.id)), sortV: r => partyBalance(t, r.id) }],
    add: () => go(`#/${key}/new`), edit: r => go(`#/${key}/${r.id}`), open: r => partyDetail(t, r.id),
    del: r => { if (Ledger.entries().some(e => e.pt === t && e.party === r.id && e.k !== 'opening' + t) || DB.data.estimate.some(e => e.customerId === r.id) || DB.data.purchaseOrder.some(e => e.supplierId === r.id)) return toast('This ' + noun.toLowerCase() + ' has transactions — make it in-active instead', 'err'); DB.remove(key, r.id); },
    rowMenu: (r, redraw) => [{ label: 'Details', icon: 'doc', fn: () => partyDetail(t, r.id) }, { label: 'Statement', icon: 'rep', fn: () => go(`#/report/${t === 'C' ? 'customerLedger' : 'vendorLedger'}?party=${r.id}`) }, ...(t === 'C' ? [{ label: 'New Invoice', icon: 'plus', fn: () => go('#/invoice/new?party=' + r.id) }, { label: 'Receive Payment', icon: 'pay', fn: () => go('#/receipt/new?party=' + r.id) }] : [{ label: 'New Bill', icon: 'plus', fn: () => go('#/bill/new?party=' + r.id) }, { label: 'Make Payment', icon: 'pay', fn: () => go('#/payment/new?party=' + r.id) }]), { label: r.active === false ? 'Make Active' : 'Make In-Active', icon: 'ban', fn: () => { r.active = r.active === false; DB.upsert(key, r); redraw(); } }],
    more: [{ label: 'Import ' + noun + 's', icon: 'imp', fn: () => go('#/import?type=' + key) }, { label: 'Export ' + noun + 's', icon: 'dl', fn: () => U.download(key + '.csv', U.csv([['Name', 'Company', 'Mobile', 'Email', 'Phone', 'NTN', 'STRN', 'City', 'Address', 'Opening Balance', 'Balance']].concat(DB.data[key].map(p => [p.name, p.company, p.mobile, p.email, p.phone, p.ntn, p.strn, p.billing?.city, p.billing?.street, p.opening, partyBalance(t, p.id)])))) }],
    bulk: [{ l: 'Make In-Active', fn: (rs, done) => { rs.forEach(r => r.active = false); DB.save(); done(); } }],
  });
}
const initials = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 3).map(w => w[0]).join('').toUpperCase();
route('/customers', () => partyList('C'));
route('/suppliers', () => partyList('S'));
route('/customers/:id', id => partyForm('C', id));
route('/suppliers/:id', id => partyForm('S', id));
function partyForm(t, id) {
  const key = t === 'C' ? 'customers' : 'suppliers', noun = t === 'C' ? 'Customer' : 'Supplier', isNew = id === 'new';
  const p = isNew ? { kind: 'Business', active: true, taxTreatment: 'Unregistered', billing: {}, shipping: {}, contacts: [], [t === 'C' ? 'arAcct' : 'apAcct']: sysAcc(t === 'C' ? 'AR' : 'AP'), advAcct: sysAcc(t === 'C' ? 'ADV_CUST' : 'ADV_VEND'), country: 'Pakistan' } : U.clone(DB.get(key, id));
  if (!p) return go('#/' + key);
  let tab = 'tax';
  const head = [{ k: 'kind', l: noun + ' Type', t: 'radio', opts: ['Business', 'Individual'], req: true, full: true }, { k: 'name', l: 'Display Name', req: true }, { k: 'company', l: 'Company' }, { k: 'mobile', l: 'Mobile', req: true }, { k: 'email', l: 'Email', t: 'email' }, { k: t === 'C' ? 'arAcct' : 'apAcct', l: 'Chart of Account', t: 'combo', src: 'accounts', req: true }, { k: 'advAcct', l: 'Advance Chart of Account', t: 'combo', src: 'accounts', req: true }, { k: 'image', l: noun + ' image', t: 'file' }];
  const tabs = {
    tax: [{ k: 'taxTreatment', l: 'Tax Treatment', t: 'select', opts: ['Registered', 'Unregistered', 'Exempt', 'Non-Resident'], req: true }, { k: 'ntn', l: 'NTN' }, { k: 'strn', l: 'STRN (sales tax reg.)' }, { k: 'cnic', l: 'CNIC' }, { k: 'placeOfSupply', l: 'Place of Supply', t: 'select', src: 'provinces' }, { k: 'whtId', l: 'Withholding tax', t: 'select', opts: () => [{ v: '', l: 'None' }].concat(S().wht.map(w => ({ v: w.id, l: w.name }))) }],
    pay: [{ k: 'termId', l: 'Payment Terms', t: 'combo', src: 'terms' }, { k: 'creditLimit', l: 'Credit Limit', t: 'num' }, ...(t === 'C' ? [{ k: 'priceLevel', l: 'Price Level', t: 'select', opts: [['', 'Sale Rate'], ['1', 'P1 Price'], ['2', 'P2 Price'], ['3', 'P3 Price'], ['4', 'P4 Price']] }, { k: 'priceListId', l: 'Price List', t: 'select', opts: () => [{ v: '', l: 'None' }].concat(DB.data.priceLists.map(x => ({ v: x.id, l: x.title }))) }, { k: 'salesmanId', l: 'Salesman', t: 'combo', src: 'salesmen' }] : []), { k: 'opening', l: 'Opening Balance', t: 'num', hint: t === 'C' ? 'Amount the customer owed you on the opening date' : 'Amount you owed the supplier on the opening date' }, { k: 'openingDate', l: 'Opening as of', t: 'date' }],
  };
  const addr = (a, pre) => ['attention', 'country', 'street', 'street2', 'city', 'state', 'postal', 'phone'].map(f => ({ k: pre + f, l: { attention: 'Attention', country: 'Country', street: 'Street', street2: 'Street 2', city: 'City', state: 'State', postal: 'Postal Code', phone: 'Phone' }[f] }));
  const draw = () => {
    $('#main').innerHTML = `<div class="card" id="pf"><div class="fhead"><h3>${isNew ? 'New' : 'Edit'} ${noun}</h3></div><div class="fgrid">${head.map(f => fieldHtml(f, p[f.k])).join('')}</div>
    <div class="ftabs">${[['tax', 'Tax Details'], ['pay', 'Payment & Billing'], ['contact', 'Contact Person'], ['notes', 'Notes']].map(([k, l]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${l}</button>`).join('')}</div><div id="ptab"></div>
    <div class="ffoot"><button class="btn" id="pCancel">Cancel</button><span class="grow"></span><button class="btn pri" id="pSave">Save & Close</button></div></div>`;
    const b = $('#ptab');
    if (tab === 'tax') b.innerHTML = `<div class="fgrid">${tabs.tax.map(f => fieldHtml(f, p[f.k])).join('')}</div>`;
    if (tab === 'pay') b.innerHTML = `<div class="fgrid">${tabs.pay.map(f => fieldHtml(f, p[f.k])).join('')}</div><div class="grid-2" style="padding:0 18px 16px"><div><h4 class="mb">Billing Address</h4><div class="fgrid c2" style="padding:0">${addr(p.billing, 'b_').map(f => fieldHtml(f, p.billing[f.k.slice(2)])).join('')}</div></div><div><h4 class="mb row">Shipping Address <label class="cb sm" style="margin-left:auto;font-weight:400"><input type="checkbox" id="same" ${p.sameShip ? 'checked' : ''}> Same as Billing</label></h4><div class="fgrid c2" style="padding:0">${addr(p.shipping, 's_').map(f => fieldHtml(f, p.shipping[f.k.slice(2)])).join('')}</div></div></div>`;
    if (tab === 'contact') { p.contacts = p.contacts || []; b.innerHTML = `<div class="pad"><table class="lines"><thead><tr><th>Name</th><th>Designation</th><th>Mobile</th><th>Email</th><th></th></tr></thead><tbody>${p.contacts.map((c, i) => `<tr>${['name', 'designation', 'mobile', 'email'].map(f => `<td><input class="cell" data-cc="${i}:${f}" value="${esc(c[f] || '')}" style="border-color:var(--line)"></td>`).join('')}<td><button class="ib" data-cx="${i}">${icon('x')}</button></td></tr>`).join('')}</tbody></table><button class="btn sm mt" id="cAdd">${icon('plus')} Add contact person</button></div>`; $$('[data-cc]', b).forEach(el => el.oninput = () => { const [i, f] = el.dataset.cc.split(':'); p.contacts[i][f] = el.value; }); $$('[data-cx]', b).forEach(x => x.onclick = () => { p.contacts.splice(+x.dataset.cx, 1); draw(); }); $('#cAdd', b).onclick = () => { p.contacts.push({}); draw(); }; }
    if (tab === 'notes') b.innerHTML = `<div class="fgrid">${fieldHtml({ k: 'notes', l: 'Notes', t: 'textarea', full: true, rows: 5 }, p.notes)}${fieldHtml({ k: 'website', l: 'Website' }, p.website)}${fieldHtml({ k: 'phone', l: 'Phone' }, p.phone)}</div>`;
    wireFields($('#pf'), head.concat(tabs.tax, tabs.pay));
    $$('[data-tab]').forEach(x => x.onclick = () => { read(); tab = x.dataset.tab; draw(); });
    $('#pCancel').onclick = () => history.back();
    $('#pSave').onclick = () => { read(); if (!p.name || !p.mobile) return toast('Display Name and Mobile are required', 'err'); if (DB.data[key].some(x => x.name.toLowerCase() === p.name.toLowerCase() && x.id !== p.id)) return toast('A ' + noun.toLowerCase() + ' with this name already exists', 'err'); DB.upsert(key, p); toast(noun + ' saved'); go('#/' + key); };
  };
  const read = () => {
    const F0 = $('#pf');
    Object.assign(p, readFields(F0, head.concat(tabs.tax, tabs.pay, [{ k: 'notes' }, { k: 'website' }, { k: 'phone' }])));
    $$('[data-k^="b_"]', F0).forEach(e => p.billing[e.dataset.k.slice(2)] = e.value);
    $$('[data-k^="s_"]', F0).forEach(e => p.shipping[e.dataset.k.slice(2)] = e.value);
    const same = $('#same', F0); if (same) { p.sameShip = same.checked; if (same.checked) p.shipping = Object.assign({}, p.billing); }
  };
  draw();
}
function partyDetail(t, id) {
  const p = (t === 'C' ? cust : supp)(id); if (!p) return;
  const key = t === 'C' ? 'customers' : 'suppliers';
  const docs = t === 'C' ? [['invoice', 'customerId'], ['receipt', 'customerId'], ['salesReturn', 'customerId'], ['estimate', 'customerId'], ['salesOrder', 'customerId']] : [['bill', 'supplierId'], ['payment', 'supplierId'], ['purchaseReturn', 'supplierId'], ['purchaseOrder', 'supplierId'], ['expense', 'supplierId']];
  const rows = []; docs.forEach(([k, f]) => DB.list(k).filter(d => d[f] === id).forEach(d => rows.push([k, d])));
  rows.sort((a, b) => b[1].date.localeCompare(a[1].date));
  const bal = partyBalance(t, id), open = (t === 'C' ? DB.data.invoice : DB.data.bill).filter(d => d[t === 'C' ? 'customerId' : 'supplierId'] === id && postable(t === 'C' ? 'invoice' : 'bill', d) && docBalance(t === 'C' ? 'invoice' : 'bill', d) > 0);
  const w = openDrawerEl(`<div class="dtabs"><button class="t on">${icon('user')} ${esc(p.name)}</button><span class="grow"></span><button class="ib" id="dClose">${icon('x')}</button></div>
  <div class="dtools"><button class="btn" id="pE">${icon('edit')} Edit</button><button class="btn" id="pS">${icon('rep')} Statement</button><button class="btn" id="pN">${icon('plus')} New ${t === 'C' ? 'Invoice' : 'Bill'}</button><button class="btn" id="pP">${icon('pay')} ${t === 'C' ? 'Receive Payment' : 'Make Payment'}</button></div>
  <div class="dbody"><div class="dgrid" style="grid-template-columns:repeat(3,1fr);margin-bottom:16px"><div class="card stat"><span class="lab">${t === 'C' ? 'Receivable' : 'Payable'}</span><b class="${bal < 0 ? 'ok' : ''}">${U.cur(bal, 2)}</b><span class="lab">${bal < 0 ? 'Advance' : ''}</span></div><div class="card stat"><span class="lab">Open ${t === 'C' ? 'invoices' : 'bills'}</span><b>${open.length}</b></div><div class="card stat"><span class="lab">Overdue</span><b class="bad">${U.cur(U.sum(open.filter(d => (d.dueDate || d.date) < U.today()), d => docBalance(t === 'C' ? 'invoice' : 'bill', d)))}</b></div></div>
  <div class="card pad"><div style="display:grid;grid-template-columns:150px 1fr;gap:6px"><span class="muted">Mobile</span><b>${esc(p.mobile || '')}</b><span class="muted">Email</span><b>${esc(p.email || '')}</b><span class="muted">Company</span><b>${esc(p.company || '')}</b><span class="muted">NTN / STRN</span><b>${esc([p.ntn, p.strn].filter(Boolean).join(' / '))}</b><span class="muted">Address</span><b>${esc([p.billing?.street, p.billing?.city].filter(Boolean).join(', '))}</b><span class="muted">Terms</span><b>${esc(DB.data.creditTerms.find(x => x.id === p.termId)?.name || '')}</b></div></div>
  <div class="card"><div class="card-h"><h4>Transactions</h4></div>${rows.length ? `<table class="g"><thead><tr><th>Date</th><th>Type</th><th>Number</th><th>Status</th><th class="num">Amount</th></tr></thead><tbody>${rows.slice(0, 50).map(([k, d]) => `<tr><td>${U.fdate(d.date)}</td><td>${esc(DOCS[k].one)}</td><td><a class="lnk" data-go="${k}:${d.id}">${esc(d.no)}</a></td><td>${DOCS[k].status ? chip(DOCS[k].status(d)) : ''}</td><td class="num">${U.money(d.amount !== undefined && !d.lines?.length ? d.amount : docCalc(d).total)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">No transactions yet.</div>'}</div></div>`);
  $('#dClose', w).onclick = () => closeDrawer(); $('#pE', w).onclick = () => go(`#/${key}/${id}`); $('#pS', w).onclick = () => go(`#/report/${t === 'C' ? 'customerLedger' : 'vendorLedger'}?party=${id}`);
  $('#pN', w).onclick = () => go(`#/${t === 'C' ? 'invoice' : 'bill'}/new?party=${id}`); $('#pP', w).onclick = () => go(`#/${t === 'C' ? 'receipt' : 'payment'}/new?party=${id}`);
  $$('[data-go]', w).forEach(a => a.onclick = () => { const [k, i] = a.dataset.go.split(':'); closeDrawer(true); go(`#/${k}?view_id=${i}`); });
}
function quickParty(t, cb) {
  if (typeof t === 'function') { cb = t; t = 'C'; }
  promptBox('New ' + (t === 'C' ? 'Customer' : 'Supplier'), [{ k: 'name', l: 'Display Name', req: true }, { k: 'mobile', l: 'Mobile', req: true }, { k: 'company', l: 'Company' }, { k: 'email', l: 'Email', t: 'email' }, { k: 'city', l: 'City' }, { k: 'ntn', l: 'NTN' }], v => {
    const key = t === 'C' ? 'customers' : 'suppliers';
    if (DB.data[key].some(x => x.name.toLowerCase() === v.name.toLowerCase())) { toast('Already exists', 'err'); return false; }
    const p = DB.upsert(key, { kind: 'Business', name: v.name, mobile: v.mobile, company: v.company, email: v.email, ntn: v.ntn, billing: { city: v.city }, shipping: {}, active: true, [t === 'C' ? 'arAcct' : 'apAcct']: sysAcc(t === 'C' ? 'AR' : 'AP'), advAcct: sysAcc(t === 'C' ? 'ADV_CUST' : 'ADV_VEND'), taxTreatment: 'Unregistered' });
    toast('Saved'); cb && cb(p);
  });
}
ADDNEW.customers = cb => quickParty('C', cb); ADDNEW.suppliers = cb => quickParty('S', cb); ADDNEW.items = ADDNEW.saleItems = ADDNEW.stockItems = cb => quickItem(cb);

/* ---------------- SALESMEN ---------------- */
route('/salesmen', () => listPage({ k: 'salesmen', title: 'Active Salesman', dateK: false, sortDefault: false, rows: () => DB.data.salesmen, views: [{ l: 'Active Salesman', f: r => r.active !== false }, { l: 'In-Active Salesman', f: r => r.active === false }, { l: 'All Salesman' }],
  kpis: rows => [{ label: 'Active', value: String(rows.filter(r => r.active !== false).length), tone: 'ok', icon: 'users' }, { label: 'In-Active', value: String(rows.filter(r => r.active === false).length), tone: 'grey', icon: 'ban' }],
  cols: [{ h: 'Name', v: r => r.name, html: r => `<a class="lnk" data-open="${r.id}">${esc(r.name)}</a><br><small class="muted">Location: ${esc(nameOf('branches', r.branchId) || DB.data.branches[0].name)}</small>` }, { h: 'Designation', v: r => r.designation || '' }, { h: 'Department', v: r => r.department || '' }, { h: 'Mobile', v: r => r.contact || '' }, { h: 'Sales (this year)', num: 1, v: r => U.cur(U.sum(DB.data.invoice.filter(d => d.salesmanId === r.id && postable('invoice', d) && d.date >= U.fyStart(U.today())), d => docCalc(d).total)) }],
  add: () => salesmanDialog(), edit: r => salesmanDialog(null, r), open: r => go('#/report/salesmanSales?salesman=' + r.id), del: r => DB.remove('salesmen', r.id),
  rowMenu: (r, redraw) => [{ label: r.active === false ? 'Make Active' : 'Make In-Active', icon: 'ban', fn: () => { r.active = r.active === false; DB.upsert('salesmen', r); redraw(); } }, { label: 'Sales report', icon: 'rep', fn: () => go('#/report/salesmanSales?salesman=' + r.id) }] }));
function salesmanDialog(cb, r) {
  const f = [{ k: 'name', l: 'Name', req: true }, { k: 'identity', l: 'Identity No' }, { k: 'contact', l: 'Contact' }, { k: 'email', l: 'Email', t: 'email' }, { k: 'designation', l: 'Designation' }, { k: 'department', l: 'Department' }, { k: 'expenseAcct', l: 'Expense Account', t: 'combo', src: 'accounts' }, { k: 'advanceAcct', l: 'Advance Salary Account', t: 'combo', src: 'accounts' }, { k: 'commission', l: 'Commission %', t: 'num' }, { k: 'address', l: 'Address', t: 'textarea', full: true }].map(x => Object.assign(x, { value: r ? r[x.k] : x.k === 'advanceAcct' ? DB.data.accounts.find(a => a.name === 'ADVANCES TO EMPLOYEE')?.id : x.k === 'expenseAcct' ? DB.data.accounts.find(a => a.name === 'COMMISSIONS AND FEES')?.id : '' }));
  promptBox(r ? 'Edit Salesman' : 'New Salesman', f, v => { const s = DB.upsert('salesmen', Object.assign(r || { active: true, branchId: curBranch() }, v)); toast('Salesman saved'); if (cb) cb(s); else navigate(); });
}
ADDNEW.salesmen = cb => salesmanDialog(cb);

/* ---------------- CASH & BANKS ---------------- */
route('/banks', () => {
  const ent = Ledger.entries(), bankIds = new Set(DB.data.accounts.filter(a => BANK_TYPES.includes(a.type)).map(a => a.id));
  const fin = U.sum(ent.filter(e => bankIds.has(e.acct) && e.k !== 'opening'), e => e.dr), fout = U.sum(ent.filter(e => bankIds.has(e.acct)), e => e.cr);
  listPage({
    k: 'banks', title: 'Cash & Banks', dateK: false, sortDefault: false, noActions: false,
    rows: () => DB.data.accounts.filter(a => BANK_TYPES.includes(a.type)),
    views: [{ l: 'Cash & Banks', f: r => !r.discontinued }, { l: 'Discontinued', f: r => r.discontinued }, { l: 'All accounts' }],
    kpis: () => [{ label: 'Funds-In', value: S().currency + ' ' + U.short(fin), tone: 'ok', icon: 'dn' }, { label: 'Funds-Out', value: S().currency + ' ' + U.short(fout), tone: 'bad', icon: 'up' }, { label: 'Total balance', value: S().currency + ' ' + U.short(U.sum(bankAccounts(), a => accBalance(a.id))), tone: 'pri', icon: 'bank' }],
    cols: [{ h: 'Account Name', v: r => r.name, html: r => `<a class="lnk" data-open="${r.id}">${esc(r.name)}</a>${r.accNo ? `<br><small class="muted">${esc(r.bankName || '')} ${esc(r.accNo)}</small>` : ''}` }, { h: 'Type', v: r => r.type === 'CREDIT CARD' ? 'Credit Card' : /CASH|PETTY/.test(r.name) ? 'Cash' : 'Bank' }, { h: 'Currency', v: r => DB.data.currencies.find(c => c.code === (r.currency || S().currency))?.name || 'Pakistani Rupee' }, { h: 'Amount', num: 1, v: r => U.cur(accBalance(r.id)), sortV: r => accBalance(r.id) }],
    buttons: `<button class="btn" id="bRules">Manage Rules</button><button class="btn ok" id="bIn">Record Funds-In</button><button class="btn danger" id="bOut">Record Funds-Out</button><button class="btn" id="bTr">Transfer</button>`,
    wire: M => { $('#bIn', M).onclick = () => go('#/fundsIn/new'); $('#bOut', M).onclick = () => go('#/fundsOut/new'); $('#bTr', M).onclick = () => go('#/transfer/new'); $('#bRules', M).onclick = bankRules; },
    add: () => bankDialog(), edit: r => bankDialog(r), open: r => go('#/bankAccount/' + r.id),
    rowMenu: (r, redraw) => [{ label: 'Account details', icon: 'doc', fn: () => go('#/bankAccount/' + r.id) }, { label: 'Reconcile', icon: 'check', fn: () => go('#/reconcile/' + r.id) }, { label: 'Import statement', icon: 'imp', fn: () => go('#/import?type=statement&bank=' + r.id) }, { label: 'Record Funds-In', icon: 'dn', fn: () => go('#/fundsIn/new?bank=' + r.id) }, { label: 'Record Funds-Out', icon: 'up', fn: () => go('#/fundsOut/new?bank=' + r.id) }, { label: r.discontinued ? 'Make Active' : 'Make Discontinue', icon: 'ban', fn: () => { r.discontinued = !r.discontinued; DB.upsert('accounts', r); redraw(); } }],
    more: [{ label: 'Funds In vouchers', icon: 'doc', fn: () => go('#/fundsIn') }, { label: 'Funds Out vouchers', icon: 'doc', fn: () => go('#/fundsOut') }, { label: 'Fund transfers', icon: 'doc', fn: () => go('#/transfer') }, { label: 'Bank Ledger Summary', icon: 'rep', fn: () => go('#/report/bankSummary') }],
  });
});
function bankDialog(r) {
  promptBox(r ? 'Edit Bank / Cash Account' : 'New Bank / Cash Account', [{ k: 'kind', l: 'Account Type', t: 'select', opts: ['Bank', 'Cash', 'Credit Card'], value: r ? (r.type === 'CREDIT CARD' ? 'Credit Card' : /CASH|PETTY/.test(r.name) ? 'Cash' : 'Bank') : 'Bank' }, { k: 'name', l: 'Account Name', req: true, value: r?.name }, { k: 'bankName', l: 'Bank Name', value: r?.bankName }, { k: 'accNo', l: 'Account Number / IBAN', value: r?.accNo }, { k: 'code', l: 'Code', value: r?.code }, { k: 'currency', l: 'Currency', t: 'select', src: 'currencies', value: r?.currency || S().currency }, { k: 'opening', l: 'Opening Balance', t: 'num', value: r?.opening }, { k: 'openingDate', l: 'Opening as of', t: 'date', value: r?.openingDate }, { k: 'desc', l: 'Description', t: 'textarea', full: true, value: r?.desc }], v => {
    const a = r || { parentId: '', discontinued: false };
    Object.assign(a, { name: v.name.toUpperCase() === v.name ? v.name : v.name, bankName: v.bankName, accNo: v.accNo, code: v.code, currency: v.currency, opening: v.opening, openingDate: v.openingDate, desc: v.desc, type: v.kind === 'Credit Card' ? 'CREDIT CARD' : 'CASH AND CASH EQUIVALENTS', detailType: v.kind === 'Credit Card' ? 'CREDIT CARD' : v.kind === 'Cash' ? 'CASH ON HAND' : 'BANK' });
    DB.upsert('accounts', a); toast('Account saved'); navigate();
  });
}
function bankRules() {
  const R = DB.data.bankRules;
  const m = modal('Bank Rules', `<p class="muted sm">Rules suggest an account when you import a bank statement. If the description contains the text, the line is posted to the chosen account.</p><div id="rl"></div><button class="btn sm mt" id="rAdd">${icon('plus')} Add rule</button>`, `<button class="btn pri" data-close>Done</button>`, true);
  const draw = () => { $('#rl', m).innerHTML = `<table class="lines"><thead><tr><th>If description contains</th><th>Direction</th><th>Post to account</th><th></th></tr></thead><tbody>${R.map((r, i) => `<tr><td><input class="cell" data-rt="${i}" value="${esc(r.text || '')}" style="border-color:var(--line)"></td><td><select class="cell" data-rd="${i}"><option ${r.dir === 'Any' ? 'selected' : ''}>Any</option><option ${r.dir === 'In' ? 'selected' : ''}>In</option><option ${r.dir === 'Out' ? 'selected' : ''}>Out</option></select></td><td><div class="combo"><input class="cell" data-ra="${i}" data-v="${r.accountId || ''}" value="${esc(accName(r.accountId) === '—' ? '' : accName(r.accountId))}"></div></td><td><button class="ib" data-rx="${i}">${icon('x')}</button></td></tr>`).join('')}</tbody></table>`; $$('[data-rt]', m).forEach(e => e.oninput = () => { R[e.dataset.rt].text = e.value; DB.save(); }); $$('[data-rd]', m).forEach(e => e.onchange = () => { R[e.dataset.rd].dir = e.value; DB.save(); }); $$('[data-ra]', m).forEach(e => combo(e, SRC.accounts, v => { R[e.dataset.ra].accountId = v; DB.save(); })); $$('[data-rx]', m).forEach(b => b.onclick = () => { R.splice(+b.dataset.rx, 1); DB.save(); draw(); }); };
  $('#rAdd', m).onclick = () => { R.push({ id: U.uid(), text: '', dir: 'Any', accountId: '' }); DB.save(); draw(); }; draw();
}
route('/bankAccount/:id', id => {
  const a = acc(id); if (!a) return go('#/banks');
  const E = Ledger.entries().filter(e => e.acct === id); let run = 0;
  const rows = E.map(e => { run += e.dr - e.cr; return Object.assign({}, e, { run }); }).reverse();
  page(a.name, `<div class="dgrid mb"><div class="card stat"><span class="lab">Balance</span><b>${U.cur(accBalance(id), 2)}</b></div><div class="card stat"><span class="lab">Money in</span><b class="ok">${U.cur(U.sum(E, e => e.dr))}</b></div><div class="card stat"><span class="lab">Money out</span><b class="bad">${U.cur(U.sum(E, e => e.cr))}</b></div><div class="card stat"><span class="lab">Transactions</span><b>${E.length}</b></div></div>
  <div class="card"><div class="lbar"><div class="ttl">Transactions</div></div><div class="grid-wrap"><table class="g"><thead><tr><th>Date</th><th>Type</th><th>Number</th><th>Description</th><th class="num">Deposit</th><th class="num">Withdrawal</th><th class="num">Balance</th></tr></thead><tbody>${rows.map(e => `<tr><td>${U.fdate(e.date)}</td><td>${esc(DOCS[e.k]?.one || 'Opening')}</td><td>${DOCS[e.k] ? `<a class="lnk" href="#/${e.k}?view_id=${e.id}">${esc(e.no)}</a>` : esc(e.no)}</td><td>${esc(e.desc || '')}${e.party ? ' · ' + esc(partyName(e.pt, e.party)) : ''}</td><td class="num">${e.dr ? U.money(e.dr) : ''}</td><td class="num">${e.cr ? U.money(e.cr) : ''}</td><td class="num">${U.money(e.run)}</td></tr>`).join('') || '<tr><td colspan="7" class="empty">No transactions</td></tr>'}</tbody></table></div></div>`,
    `<button class="btn" onclick="go('#/banks')">Back</button><button class="btn" onclick="go('#/reconcile/${id}')">Reconcile</button><button class="btn ok" onclick="go('#/fundsIn/new?bank=${id}')">Funds-In</button><button class="btn danger" onclick="go('#/fundsOut/new?bank=${id}')">Funds-Out</button>`);
});
route('/reconcile/:id', id => {
  const a = acc(id); const R = DB.data.recon; let rec = R.find(r => r.acct === id && !r.done) || { id: U.uid(), acct: id, stmtDate: U.today(), stmtBal: '', cleared: [] };
  const E = Ledger.entries().filter(e => e.acct === id);
  const key = e => e.k + ':' + e.id + ':' + e.dr + ':' + e.cr;
  const prevCleared = new Set(R.filter(r => r.acct === id && r.done).flatMap(r => r.cleared));
  const draw = () => {
    const rows = E.filter(e => e.date <= rec.stmtDate && !prevCleared.has(key(e)));
    const cleared = U.sum(E.filter(e => prevCleared.has(key(e)) || rec.cleared.includes(key(e))), e => e.dr - e.cr);
    const diff = U.r2(U.num(rec.stmtBal) - cleared);
    page('Reconcile ' + a.name, `<div class="card"><div class="rfil"><div class="fld"><label>Statement date</label><input type="date" id="rD" value="${rec.stmtDate}"></div><div class="fld"><label>Statement closing balance</label><input id="rB" value="${esc(rec.stmtBal)}"></div><div class="grow"></div><div class="stat" style="padding:0 10px"><span class="lab">Cleared balance</span><b>${U.money(cleared)}</b></div><div class="stat" style="padding:0 10px"><span class="lab">Difference</span><b class="${Math.abs(diff) > 0.004 ? 'bad' : 'ok'}">${U.money(diff)}</b></div></div>
      <table class="g"><thead><tr><th class="ck"></th><th>Date</th><th>Number</th><th>Description</th><th class="num">Deposit</th><th class="num">Withdrawal</th></tr></thead><tbody>${rows.map(e => `<tr><td class="ck"><input type="checkbox" data-c="${esc(key(e))}" ${rec.cleared.includes(key(e)) ? 'checked' : ''}></td><td>${U.fdate(e.date)}</td><td>${esc(e.no)}</td><td>${esc(e.desc || '')}</td><td class="num">${e.dr ? U.money(e.dr) : ''}</td><td class="num">${e.cr ? U.money(e.cr) : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">Nothing to reconcile</td></tr>'}</tbody></table></div>`,
      `<button class="btn" onclick="go('#/banks')">Back</button><button class="btn" id="rSave">Save for later</button><button class="btn pri" id="rDone" ${Math.abs(diff) > 0.004 ? 'disabled title="Difference must be zero"' : ''}>Finish reconciliation</button>`);
    $('#rD').onchange = e => { rec.stmtDate = e.target.value; draw(); }; $('#rB').onchange = e => { rec.stmtBal = e.target.value; draw(); };
    $$('[data-c]').forEach(c => c.onchange = () => { const k = c.dataset.c; c.checked ? rec.cleared.push(k) : rec.cleared = rec.cleared.filter(x => x !== k); draw(); });
    const save = () => { if (!R.includes(rec)) R.push(rec); DB.save(); };
    $('#rSave').onclick = () => { save(); toast('Saved'); };
    $('#rDone').onclick = () => { rec.done = true; rec.at = Date.now(); save(); toast('Reconciliation complete'); go('#/banks'); };
  };
  draw();
});

/* ---------------- CHART OF ACCOUNTS ---------------- */
route('/coa', () => {
  const order = ACC_TYPES.map(t => t.name);
  listPage({
    k: 'coa', title: 'Chart of Accounts', dateK: false, sortDefault: false, state: { size: 50 },
    rows: () => DB.data.accounts.slice().sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type) || (a.detailType || '').localeCompare(b.detailType || '') || (a.parentId ? 1 : 0) - (b.parentId ? 1 : 0) || a.name.localeCompare(b.name)),
    views: [{ l: 'Chart of Accounts', f: r => !r.discontinued }, { l: 'Asset Accounts', f: r => accType(r.type).cls === 'Asset' }, { l: 'Liability Accounts', f: r => accType(r.type).cls === 'Liability' }, { l: 'Equity Accounts', f: r => accType(r.type).cls === 'Equity' }, { l: 'Income Accounts', f: r => accType(r.type).cls === 'Income' }, { l: 'Expense Accounts', f: r => accType(r.type).cls === 'Expense' }, { l: 'Discontinued Accounts', f: r => r.discontinued }, { l: 'All Accounts' }],
    cols: [{ h: 'Name', v: r => r.name, html: r => `${r.parentId ? '<span class="muted" style="margin-left:14px">↳ </span>' : ''}<a class="lnk" data-open="${r.id}">${esc(r.name)}</a>${r.code ? ` <small class="muted">${esc(r.code)}</small>` : ''}${r.sys ? ' <span class="chip grey" title="Used by the system">system</span>' : ''}` }, { h: 'Type', v: r => r.type }, { h: 'Detail Type', v: r => r.detailType || '' }, { h: 'Balance', num: 1, v: r => U.cur(accBalance(r.id)), sortV: r => accBalance(r.id) }],
    add: () => accountDialog(), edit: r => accountDialog(null, r), open: r => go('#/report/accountLedger?acct=' + r.id),
    del: r => { if (r.sys) return toast('System accounts cannot be deleted', 'err'); if (Ledger.entries().some(e => e.acct === r.id) || DB.data.accounts.some(a => a.parentId === r.id)) return toast('This account has transactions or sub-accounts — make it discontinued instead', 'err'); DB.remove('accounts', r.id); },
    rowMenu: (r, redraw) => [{ label: 'Account ledger', icon: 'rep', fn: () => go('#/report/accountLedger?acct=' + r.id) }, { label: 'New sub-account', icon: 'plus', fn: () => accountDialog(null, null, r) }, { label: r.discontinued ? 'Make Active' : 'Make Discontinue', icon: 'ban', fn: () => { if (r.sys && !r.discontinued) return toast('System accounts cannot be discontinued', 'err'); r.discontinued = !r.discontinued; DB.upsert('accounts', r); redraw(); } }],
    more: [{ label: 'Import Chart of Accounts', icon: 'imp', fn: () => go('#/import?type=accounts') }, { label: 'Export Chart of Accounts', icon: 'dl', fn: () => U.download('chart-of-accounts.csv', U.csv([['Name', 'Code', 'Type', 'Detail Type', 'Parent', 'Balance']].concat(DB.data.accounts.map(a => [a.name, a.code, a.type, a.detailType, accName(a.parentId) === '—' ? '' : accName(a.parentId), accBalance(a.id)])))) }, { label: 'Trial Balance', icon: 'rep', fn: () => go('#/report/trialBalance') }],
  });
});
function accountDialog(cb, r, parent) {
  const detailOpts = t => [...new Set(DB.data.accounts.filter(a => a.type === t).map(a => a.detailType))].concat(['(new detail type)']).map(v => ({ v, l: v }));
  const a = r ? U.clone(r) : { type: parent?.type || 'EXPENSES', detailType: parent?.detailType || '', parentId: parent?.id || '' };
  const m = modal(r ? 'Edit Account' : 'New Account', `<div class="grid2"><div class="fld"><label>Account Type <span class="req">*</span></label><select id="aT" ${r?.sys ? 'disabled' : ''}>${ACC_TYPES.map(t => `<option ${t.name === a.type ? 'selected' : ''}>${esc(t.name)}</option>`).join('')}</select><span class="hint" id="aCls"></span></div>
    <div class="fld"><label>Detail Type <span class="req">*</span></label><select id="aD"></select><input id="aDN" placeholder="New detail type" style="margin-top:6px;display:none"></div>
    <div class="fld"><label>Name <span class="req">*</span></label><input id="aN" value="${esc(a.name || '')}"></div><div class="fld"><label>Code</label><input id="aC" value="${esc(a.code || '')}"></div>
    <div class="fld"><label class="cb"><input type="checkbox" id="aSub" ${a.parentId ? 'checked' : ''}> Is sub-account of</label><div class="combo"><input id="aP" data-v="${a.parentId || ''}" value="${esc(a.parentId ? accName(a.parentId) : '')}"></div></div>
    <div class="fld"><label>Opening Balance</label><input id="aO" value="${esc(a.opening || '')}"></div><div class="fld"><label>Opening as of</label><input type="date" id="aOD" value="${esc(a.openingDate || '')}"></div>
    <div class="fld full"><label>Description</label><textarea id="aDesc">${esc(a.desc || '')}</textarea></div></div>`, `<button class="btn" data-close>Cancel</button><button class="btn pri" id="aOk">Save</button>`, true);
  const syncD = () => { const t = $('#aT', m).value; $('#aCls', m).textContent = 'Class: ' + accType(t).cls + ' · ' + accType(t).grp; const o = detailOpts(t); $('#aD', m).innerHTML = o.map(x => `<option ${x.v === a.detailType ? 'selected' : ''}>${esc(x.l)}</option>`).join(''); $('#aDN', m).style.display = $('#aD', m).value === '(new detail type)' ? '' : 'none'; };
  $('#aT', m).onchange = () => { a.detailType = ''; syncD(); }; $('#aD', m).onchange = () => $('#aDN', m).style.display = $('#aD', m).value === '(new detail type)' ? '' : 'none'; syncD();
  combo($('#aP', m), () => SRC.accounts().filter(x => !r || x.v !== r.id), v => { $('#aSub', m).checked = !!v; });
  $('#aOk', m).onclick = () => {
    const name = $('#aN', m).value.trim(); if (!name) return toast('Name is required', 'err');
    let dt = $('#aD', m).value; if (dt === '(new detail type)') dt = $('#aDN', m).value.trim().toUpperCase(); if (!dt) return toast('Detail type is required', 'err');
    if (DB.data.accounts.some(x => x.name.toLowerCase() === name.toLowerCase() && x.id !== a.id)) return toast('An account with this name already exists', 'err');
    Object.assign(a, { name, code: $('#aC', m).value.trim(), type: r?.sys ? a.type : $('#aT', m).value, detailType: dt, parentId: $('#aSub', m).checked ? $('#aP', m).dataset.v : '', opening: U.num($('#aO', m).value) || '', openingDate: $('#aOD', m).value, desc: $('#aDesc', m).value });
    const saved = DB.upsert('accounts', a); m.remove(); toast('Account saved'); if (cb) cb(saved); else navigate();
  };
}
ADDNEW.accounts = cb => accountDialog(cb);

/* ---------------- TRANSACTION LOCKING ---------------- */
route('/locking', () => {
  const l = S().lockDate;
  page('Transaction Locking', `<div class="card pad" style="max-width:760px"><div class="row mb"><div class="kpi" style="border:0;padding:0"><div class="ic t-${l ? 'bad' : 'ok'}">${icon('lock')}</div><div><b>${l ? 'Locked up to ' + U.fdate(l) : 'No period is locked'}</b><small>${l ? 'Transactions dated on or before this date cannot be created, changed or deleted.' : 'All dates are open for changes.'}</small></div></div></div>
  <p>Transactional locking is helpful when your business accounting period closes and you wish to freeze your transactions in that period from being modified or deleted. Once Transaction locking is enabled, no user can add, edit or delete transactions dated on or before the lock date.</p>
  <div class="row mt" style="align-items:flex-end"><div class="fld"><label>Lock date</label><input type="date" id="lk" value="${esc(l || U.addDays(U.today().slice(0, 8) + '01', -1))}"></div><div class="fld grow"><label>Reason</label><input id="lkR" value="${esc(S().lockReason || '')}" placeholder="e.g. Month closed and audited"></div>
  <button class="btn pri" id="lkB">${icon('lock')} Lock</button>${l ? `<button class="btn danger" id="ulB">Unlock</button>` : ''}</div>
  ${(S().lockHistory || []).length ? `<h4 class="mt mb">History</h4><ul class="feed">${S().lockHistory.slice(-8).reverse().map(h => `<li><span class="d"></span><div>${esc(h.msg)}<br><small>${esc(h.by)} · ${new Date(h.at).toLocaleString()}</small></div></li>`).join('')}</ul>` : ''}</div>`);
  const hist = msg => (S().lockHistory = S().lockHistory || []).push({ msg, by: curUser(), at: Date.now() });
  $('#lkB').onclick = () => { const d = $('#lk').value; if (!d) return; confirmBox(`Lock all transactions up to ${U.fdate(d)}?`, () => { S().lockDate = d; S().lockReason = $('#lkR').value; hist('Locked up to ' + U.fdate(d) + ($('#lkR').value ? ' — ' + $('#lkR').value : '')); DB.save(); toast('Transactions locked'); navigate(); }, 'Lock', false); };
  $('#ulB') && ($('#ulB').onclick = () => confirmBox('Unlock all periods?', () => { S().lockDate = ''; hist('Unlocked'); DB.save(); toast('Unlocked'); navigate(); }, 'Unlock'));
});

/* ---------------- BUDGETS ---------------- */
route('/budgets', () => listPage({ k: 'budgets', title: 'All Budgets', rows: () => DB.data.budgets, kpis: rows => [{ label: 'Monthly Budgets', value: String(rows.filter(r => r.period === 'Monthly').length), tone: 'pri', icon: 'chart' }, { label: 'Yearly Budgets', value: String(rows.filter(r => r.period !== 'Monthly').length), tone: 'info', icon: 'chart' }],
  cols: [{ h: 'Date', v: r => U.fdate(r.date) }, { h: 'Name', v: r => r.name, html: r => `<a class="lnk" data-open="${r.id}">${esc(r.name)}</a>` }, { h: 'Fiscal Year', v: r => r.fy }, { h: 'Period', v: r => r.period }, { h: 'Branch', v: r => nameOf('branches', r.branchId) }],
  add: () => go('#/budgets/new'), edit: r => go('#/budgets/' + r.id), open: r => go('#/report/budgetVsActual?budget=' + r.id), del: r => DB.remove('budgets', r.id) }));
route('/budgets/:id', id => {
  const isNew = id === 'new', fy0 = U.fyStart(U.today());
  const b = isNew ? { name: '', fy: fy0.slice(0, 4), period: 'Monthly', branchId: curBranch(), date: U.today(), lines: {} } : U.clone(DB.get('budgets', id));
  const months = () => Array.from({ length: 12 }, (_, i) => U.addMonths(`${b.fy}-${String(S().fyStart).padStart(2, '0')}-01`, i).slice(0, 7));
  const accs = DB.data.accounts.filter(a => ['Income', 'Expense'].includes(accType(a.type).cls) && !a.discontinued);
  const draw = () => {
    const ms = b.period === 'Monthly' ? months() : ['Year'];
    page(isNew ? 'New Budget' : 'Edit Budget', `<div class="card"><div class="fgrid c4"><div class="fld"><label>Name <span class="req">*</span></label><input id="bN" value="${esc(b.name)}"></div><div class="fld"><label>Fiscal Year <span class="req">*</span></label><select id="bY">${[0, 1, 2, -1].map(o => +fy0.slice(0, 4) + o).map(y => `<option ${String(y) === String(b.fy) ? 'selected' : ''}>${y}</option>`).join('')}</select></div><div class="fld"><label>Period <span class="req">*</span></label><select id="bP"><option ${b.period === 'Monthly' ? 'selected' : ''}>Monthly</option><option ${b.period === 'Yearly' ? 'selected' : ''}>Yearly</option></select></div><div class="fld"><label>Branch</label><select id="bB">${DB.data.branches.map(x => `<option value="${x.id}" ${x.id === b.branchId ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div></div>
    <div class="grid-wrap"><table class="lines"><thead><tr><th style="min-width:240px">Account</th>${ms.map(m => `<th class="num">${m === 'Year' ? 'Annual' : m}</th>`).join('')}<th class="num">Total</th></tr></thead><tbody>${['Income', 'Expense'].map(cls => `<tr><td colspan="${ms.length + 2}" class="b" style="padding:8px;background:var(--line2)">${cls}</td></tr>` + accs.filter(a => accType(a.type).cls === cls).map(a => `<tr><td style="padding:6px 8px">${esc(a.name)}</td>${ms.map(m => `<td><input class="cell num" data-b="${a.id}|${m}" value="${esc(b.lines[a.id]?.[m] ?? '')}" style="min-width:80px"></td>`).join('')}<td class="num b" style="padding:6px 8px" data-bt="${a.id}">${U.money(U.sum(Object.values(b.lines[a.id] || {})))}</td></tr>`).join('')).join('')}</tbody></table></div>
    <div class="ffoot"><button class="btn" onclick="history.back()">Cancel</button><span class="grow"></span><button class="btn" id="bFill">Copy first month to all</button><button class="btn pri" id="bSave">${isNew ? 'Create Budget' : 'Save'}</button></div></div>`);
    $('#bP').onchange = e => { b.period = e.target.value; draw(); }; $('#bY').onchange = e => { b.fy = e.target.value; draw(); };
    $$('[data-b]').forEach(i => i.oninput = () => { const [a, m] = i.dataset.b.split('|'); (b.lines[a] = b.lines[a] || {})[m] = U.num(i.value); $(`[data-bt="${a}"]`).textContent = U.money(U.sum(Object.values(b.lines[a]))); });
    $('#bFill').onclick = () => { const ms2 = months(); Object.keys(b.lines).forEach(a => { const v = b.lines[a][ms2[0]]; if (v) ms2.forEach(m => b.lines[a][m] = v); }); draw(); };
    $('#bSave').onclick = () => { b.name = $('#bN').value.trim(); b.branchId = $('#bB').value; if (!b.name) return toast('Name is required', 'err'); DB.upsert('budgets', b); toast('Budget saved'); go('#/budgets'); };
  };
  draw();
});

/* ---------------- PROJECTS & BOM ---------------- */
function projectFin(id) { let inc = 0, cost = 0; Ledger.entries().forEach(e => { if (e.project !== id) return; const c = accCls(e.acct); if (c === 'Income') inc += e.cr - e.dr; if (c === 'Expense') cost += e.dr - e.cr; }); return { inc: U.r2(inc), cost: U.r2(cost), profit: U.r2(inc - cost) }; }
route('/projects', () => listPage({ k: 'projects', title: 'All Projects', dateK: 'start', rows: () => DB.data.projects,
  kpis: rows => [['Planned', 'pri', 'proj'], ['On Hold', 'warn', 'clock'], ['In-Progress', 'info', 'sales'], ['Completed', 'ok', 'check']].map(([s, tone, ic]) => ({ label: s, value: String(rows.filter(r => r.status === s).length), tone, icon: ic, f: r => r.status === s })),
  cols: [{ h: 'Project Group', v: r => r.group || '-' }, { h: 'Project Name', v: r => r.name, html: r => `<a class="lnk" data-open="${r.id}">${esc(r.name)}</a>` }, { h: 'Project#', v: r => r.no }, { h: 'Customer', v: r => partyName('C', r.customerId) }, { h: 'Start Date', v: r => U.fdate(r.start) }, { h: 'End Date', v: r => U.fdate(r.end) }, { h: 'Status', v: r => r.status, html: r => chip(r.status) }, { h: 'Profit', num: 1, v: r => U.money(projectFin(r.id).profit) }],
  add: () => projectDialog(), edit: r => projectDialog(null, r), open: r => go('#/project/' + r.id), del: r => { if (Ledger.entries().some(e => e.project === r.id)) return toast('Project has transactions', 'err'); DB.remove('projects', r.id); },
  rowMenu: r => [{ label: 'Project dashboard', icon: 'chart', fn: () => go('#/project/' + r.id) }, { label: 'Profit & Loss', icon: 'rep', fn: () => go('#/report/projectPL?project=' + r.id) }, { label: 'New Invoice', icon: 'plus', fn: () => go('#/invoice/new') }] }));
function projectDialog(cb, r) {
  promptBox(r ? 'Edit Project' : 'New Project', [{ k: 'name', l: 'Project Name', req: true, value: r?.name }, { k: 'no', l: 'Project#', value: r?.no || DB.peekNo('project', U.today()) }, { k: 'group', l: 'Project Group', value: r?.group }, { k: 'customerId', l: 'Customer', t: 'combo', src: 'customers', value: r?.customerId }, { k: 'start', l: 'Start Date', t: 'date', value: r?.start || U.today() }, { k: 'end', l: 'End Date', t: 'date', value: r?.end }, { k: 'status', l: 'Status', t: 'select', opts: ['Planned', 'In-Progress', 'On Hold', 'Completed'], value: r?.status || 'In-Progress' }, { k: 'budget', l: 'Budget / Contract value', t: 'num', value: r?.budget }, { k: 'desc', l: 'Description', t: 'textarea', full: true, value: r?.desc }], v => {
    if (!r && v.no === DB.peekNo('project', U.today())) DB.takeNo('project', U.today());
    const p = DB.upsert('projects', Object.assign(r || {}, v)); toast('Project saved'); if (cb) cb(p); else navigate();
  });
}
ADDNEW.projects = cb => projectDialog(cb);
route('/project/:id', id => {
  const p = DB.get('projects', id); if (!p) return go('#/projects');
  const f = projectFin(id), E = Ledger.entries().filter(e => e.project === id);
  page(p.name, `<div class="dgrid mb"><div class="card stat"><span class="lab">Income</span><b class="ok">${U.cur(f.inc)}</b></div><div class="card stat"><span class="lab">Cost</span><b class="bad">${U.cur(f.cost)}</b></div><div class="card stat"><span class="lab">Profit</span><b>${U.cur(f.profit)}</b><span class="lab">${f.inc ? (f.profit / f.inc * 100).toFixed(1) + '% margin' : ''}</span></div><div class="card stat"><span class="lab">Budget used</span><b>${p.budget ? (f.cost / p.budget * 100).toFixed(1) + '%' : '—'}</b><span class="lab">${p.budget ? 'of ' + U.cur(p.budget) : 'No budget set'}</span></div></div>
  <div class="card"><div class="card-h"><h4>Project transactions</h4><span class="grow"></span>${chip(p.status)}</div><table class="g"><thead><tr><th>Date</th><th>Document</th><th>Account</th><th>Description</th><th class="num">Debit</th><th class="num">Credit</th></tr></thead><tbody>${E.map(e => `<tr><td>${U.fdate(e.date)}</td><td>${DOCS[e.k] ? `<a class="lnk" href="#/${e.k}?view_id=${e.id}">${esc(DOCS[e.k].one + ' ' + e.no)}</a>` : ''}</td><td>${esc(accName(e.acct))}</td><td>${esc(e.desc || '')}</td><td class="num">${e.dr ? U.money(e.dr) : ''}</td><td class="num">${e.cr ? U.money(e.cr) : ''}</td></tr>`).join('') || '<tr><td colspan="6" class="empty">No transactions tagged with this project yet.</td></tr>'}</tbody></table></div>`, `<button class="btn" onclick="go('#/projects')">Back</button><button class="btn" onclick="go('#/report/projectPL?project=${id}')">Profit & Loss</button>`);
});
route('/bom', () => listPage({ k: 'bom', title: 'Bill of Materials', rows: () => DB.data.bom,
  cols: [{ h: 'Date', v: r => U.fdate(r.date) }, { h: 'BOM Name', v: r => r.name, html: r => `<a class="lnk" data-open="${r.id}">${esc(r.name)}</a>` }, { h: 'Project Group', v: r => DB.get('projects', r.projectId)?.group || '' }, { h: 'Project', v: r => nameOf('projects', r.projectId) }, { h: 'Finished Item', v: r => itemOf(r.itemId)?.name || '' }, { h: 'Task / Process', v: r => r.task || '' }, { h: 'Material Cost', num: 1, v: r => U.money(U.sum(r.lines, l => U.num(l.qty) * stockOf(l.itemId).avg)) }],
  add: () => bomForm(), edit: r => bomForm(r), open: r => bomForm(r), del: r => DB.remove('bom', r.id),
  rowMenu: r => [{ label: 'Issue materials (consumption)', icon: 'box', fn: () => bomIssue(r) }, { label: 'Produce finished item', icon: 'plus', fn: () => bomProduce(r) }] }));
function bomForm(r) {
  const b = r ? U.clone(r) : { date: U.today(), name: '', lines: [{ itemId: '', qty: 1 }], outQty: 1 };
  const m = modal(r ? 'Edit BOM' : 'New BOM', `<div class="grid2"><div class="fld"><label>BOM Name <span class="req">*</span></label><input id="bmN" value="${esc(b.name)}"></div><div class="fld"><label>Date</label><input type="date" id="bmD" value="${b.date}"></div><div class="fld"><label>Project</label><div class="combo"><input id="bmP" data-v="${b.projectId || ''}" value="${esc(nameOf('projects', b.projectId))}"></div></div><div class="fld"><label>Task / Process</label><input id="bmT" value="${esc(b.task || '')}"></div><div class="fld"><label>Finished Item (optional)</label><div class="combo"><input id="bmI" data-v="${b.itemId || ''}" value="${esc(itemOf(b.itemId)?.name || '')}"></div></div><div class="fld"><label>Output Qty</label><input id="bmQ" value="${b.outQty || 1}"></div></div><h4 class="mt mb">Materials</h4><div id="bmL"></div><button class="btn sm mt" id="bmA">${icon('plus')} Add material</button>`, `<button class="btn" data-close>Cancel</button><button class="btn pri" id="bmOk">Save</button>`, true);
  const draw = () => { $('#bmL', m).innerHTML = `<table class="lines"><thead><tr><th>Item</th><th class="num">Qty</th><th class="num">Avg cost</th><th></th></tr></thead><tbody>${b.lines.map((l, i) => `<tr><td><div class="combo"><input class="cell" data-mi="${i}" data-v="${l.itemId || ''}" value="${esc(itemOf(l.itemId)?.name || '')}"></div></td><td><input class="cell num" data-mq="${i}" value="${l.qty}"></td><td class="num" style="padding:8px">${l.itemId ? U.money(stockOf(l.itemId).avg) : ''}</td><td><button class="ib" data-mx="${i}">${icon('x')}</button></td></tr>`).join('')}</tbody></table>`; $$('[data-mi]', m).forEach(e => combo(e, SRC.stockItems, v => { b.lines[e.dataset.mi].itemId = v; draw(); })); $$('[data-mq]', m).forEach(e => e.oninput = () => b.lines[e.dataset.mq].qty = U.num(e.value)); $$('[data-mx]', m).forEach(x => x.onclick = () => { b.lines.splice(+x.dataset.mx, 1); draw(); }); };
  combo($('#bmP', m), SRC.projects, v => b.projectId = v); combo($('#bmI', m), SRC.stockItems, v => b.itemId = v);
  $('#bmA', m).onclick = () => { b.lines.push({ itemId: '', qty: 1 }); draw(); }; draw();
  $('#bmOk', m).onclick = () => { b.name = $('#bmN', m).value.trim(); if (!b.name) return toast('Name is required', 'err'); b.date = $('#bmD', m).value; b.task = $('#bmT', m).value; b.outQty = U.num($('#bmQ', m).value) || 1; b.lines = b.lines.filter(l => l.itemId); DB.upsert('bom', b); m.remove(); toast('BOM saved'); navigate(); };
}
function bomIssue(b) { const d = newDoc('consumption'); d.projectId = b.projectId; d.ref = b.name; d.reason = 'Production'; d.lines = b.lines.map(l => ({ itemId: l.itemId, qty: l.qty, frac: 1, unit: itemOf(l.itemId)?.unit })); sessionStorage.setItem('prefill', JSON.stringify(d)); go('#/consumption/new?prefill=1'); }
function bomProduce(b) {
  if (!b.itemId) return toast('Set a finished item on this BOM first', 'err');
  promptBox('Produce ' + itemOf(b.itemId).name, [{ k: 'runs', l: 'Number of batches', t: 'num', value: 1, req: true }, { k: 'date', l: 'Date', t: 'date', value: U.today() }], v => {
    const runs = U.num(v.runs) || 1, cost = U.r2(U.sum(b.lines, l => U.num(l.qty) * stockOf(l.itemId).avg) * runs);
    for (const l of b.lines) if (!S().stock.allowNegative && stockOf(l.itemId).qty < U.num(l.qty) * runs) { toast('Not enough stock of ' + itemOf(l.itemId).name, 'err'); return false; }
    const c = DB.upsert('consumption', { date: v.date, no: DB.takeNo('consumption', v.date), accountId: sysAcc('INV'), reason: 'Production', ref: b.name, projectId: b.projectId, locationId: defLoc(), lines: b.lines.map(l => ({ itemId: l.itemId, qty: U.num(l.qty) * runs, frac: 1 })), notes: 'Materials for production of ' + itemOf(b.itemId).name });
    DB.upsert('adjustment', { date: v.date, no: DB.takeNo('adjustment', v.date), adjType: 'qty', accountId: sysAcc('INV'), reason: 'Production output', locationId: defLoc(), ref: c.no, lines: [{ itemId: b.itemId, inHand: stockOf(b.itemId, defLoc()).qty + U.num(b.outQty) * runs, sysQty: stockOf(b.itemId, defLoc()).qty, adjQty: U.num(b.outQty) * runs, rate: U.r2(cost / (U.num(b.outQty) * runs)), frac: 1 }], notes: 'Production output from BOM ' + b.name });
    if (!DB.data.adjReasons.some(r => r.name === 'Production output')) DB.data.adjReasons.push({ id: U.uid(), name: 'Production output' });
    DB.save(); toast('Produced ' + U.qty(U.num(b.outQty) * runs) + ' ' + itemOf(b.itemId).name);
  }, 'Produce');
}

/* ---------------- FBR invoice lists ---------------- */
function fbrList(k) {
  const isRet = k === 'salesReturn';
  listPage({ k: 'fbr' + k, title: isRet ? 'This Month Returns' : 'This Month Invoices', state: { period: 'This Month' }, rows: () => DB.list(k).filter(d => postable(k, d)),
    kpis: rows => [{ label: isRet ? 'All Returns' : 'All Invoices', value: U.cur(U.sum(rows, r => docCalc(r).total)), tone: 'pri', icon: 'doc' }, { label: isRet ? 'Synced Returns' : 'Synced Invoices', value: U.cur(U.sum(rows.filter(r => r.fbrNo), r => docCalc(r).total)), tone: 'ok', icon: 'check', f: r => !!r.fbrNo }, { label: isRet ? 'Un-Synced Returns' : 'Un-Synced Invoices', value: U.cur(U.sum(rows.filter(r => !r.fbrNo), r => docCalc(r).total)), tone: 'warn', icon: 'clock', f: r => !r.fbrNo }],
    cols: [{ h: 'Date', v: r => U.fdate(r.date) }, { h: 'Invoice#', v: r => r.no, html: r => `<a class="lnk" data-open="${r.id}">${esc(r.no)}</a>` }, { h: 'Customer', v: r => partyName('C', r.customerId) }, { h: 'Status', v: r => r.fbrNo ? 'Synced' : 'Un-Synced', html: r => chip(r.fbrNo ? 'Synced' : 'Un-Synced') }, { h: 'FBR No', v: r => r.fbrNo || '' }, { h: 'Buyer Province', v: r => cust(r.customerId)?.placeOfSupply || r.placeOfSupply || '' }, { h: 'Seller Province', v: r => S().fbr.sellerProvince }, { h: 'Scenario', v: r => r.fbrScenario || S().fbr.scenario }, { h: 'Amount', num: 1, v: r => U.cur(docCalc(r).total) }],
    open: r => openDetail(k, r.id), rowMenu: r => [{ label: 'Record FBR invoice number', icon: 'edit', fn: () => fbrSync(r, k) }, { label: 'Export FBR JSON', icon: 'dl', fn: () => U.download(r.no + '-fbr.json', JSON.stringify(fbrPayload(r, k), null, 2), 'application/json') }],
    more: [{ label: 'Export all un-synced (JSON)', icon: 'dl', fn: () => U.download('fbr-unsynced.json', JSON.stringify(DB.list(k).filter(d => postable(k, d) && !d.fbrNo).map(d => fbrPayload(d, k)), null, 2), 'application/json') }, { label: 'FBR Settings', icon: 'gear', fn: () => settingsDialog('fbr') }] });
}
function fbrPayload(d, k = 'invoice') { const c = cust(d.customerId) || {}, o = S().org; return { invoiceType: k === 'salesReturn' ? 'Debit Note' : 'Sale Invoice', invoiceDate: d.date, sellerNTNCNIC: o.ntn, sellerBusinessName: o.name, sellerProvince: S().fbr.sellerProvince, sellerAddress: o.address, buyerNTNCNIC: c.ntn || c.cnic || '', buyerBusinessName: c.name, buyerProvince: c.placeOfSupply || d.placeOfSupply, buyerAddress: c.billing?.street || '', buyerRegistrationType: c.taxTreatment === 'Registered' ? 'Registered' : 'Unregistered', invoiceRefNo: d.no, scenarioId: d.fbrScenario || S().fbr.scenario, items: (d.lines || []).filter(l => l.itemId).map(l => { const x = lineCalc(l, d), it = itemOf(l.itemId); return { hsCode: it?.hsCode || '', productDescription: it?.name, rate: (taxOf(l.taxId)?.rate || 0) + '%', uoM: l.unit || it?.unit, quantity: U.num(l.qty), totalValues: x.amount, valueSalesExcludingST: x.net, salesTaxApplicable: x.tax, discount: x.disc }; }) }; }
function fbrSync(d, k = 'invoice') { promptBox('FBR Digital Invoice', [{ k: 'fbrNo', l: 'FBR Invoice Number', value: d.fbrNo, req: true, hint: 'Enter the number returned by FBR (IRIS / PRAL). Direct API sending needs your FBR token in Settings → FBR Settings.' }, { k: 'fbrScenario', l: 'Scenario', value: d.fbrScenario || S().fbr.scenario }], v => { Object.assign(d, v); DB.upsert(k, d, 'FBR number recorded'); toast('Saved'); navigate(); }); }
route('/fbrInvoices', () => fbrList('invoice'));
route('/fbrReturns', () => fbrList('salesReturn'));

/* ---------------- small definition dialogs ---------------- */
function locationDialog(cb, r) { promptBox(r ? 'Edit Location' : 'New Location', [{ k: 'name', l: 'Location / Store Name', req: true, value: r?.name }, { k: 'branchId', l: 'Branch', t: 'select', src: 'branches', value: r?.branchId || curBranch() }, { k: 'address', l: 'Address', value: r?.address }, { k: 'isDefault', l: 'Default location', t: 'check', value: r?.isDefault }], v => { if (v.isDefault) DB.data.locations.forEach(l => l.isDefault = false); const l = DB.upsert('locations', Object.assign(r || {}, v)); toast('Location saved'); cb ? cb(l) : navigate(); }); }
ADDNEW.locations = cb => locationDialog(cb);
function termDialog(cb, r) { promptBox(r ? 'Edit Credit Term' : 'New Credit Term', [{ k: 'name', l: 'Name', req: true, value: r?.name }, { k: 'days', l: 'No of Days', t: 'num', req: true, value: r?.days ?? 30 }], v => { const t = DB.upsert('creditTerms', Object.assign(r || {}, v)); cb ? cb(t) : navigate(); }); }
ADDNEW.terms = cb => termDialog(cb);
function taxDialog(cb, r) { promptBox(r ? 'Edit Tax Type' : 'New Tax Type', [{ k: 'title', l: 'Title', req: true, value: r?.title }, { k: 'rate', l: 'Percentage', t: 'num', req: true, value: r?.rate }, { k: 'description', l: 'Description', value: r?.description }, { k: 'outAcct', l: 'Output tax account (sales)', t: 'combo', src: 'accounts', value: r?.outAcct || sysAcc('TAX_OUT') }, { k: 'inAcct', l: 'Input tax account (purchases)', t: 'combo', src: 'accounts', value: r?.inAcct || sysAcc('TAX_IN') }], v => { const t = DB.upsert('taxTypes', Object.assign(r || {}, v)); t.name = t.title; cb ? cb(t) : navigate(); }); }
ADDNEW.taxes = cb => taxDialog(cb);

/* prefill support (used by BOM → consumption) */
const _docForm = docForm;
docForm = function (k, id, q = {}) { if (q.prefill && id === 'new') { try { const d = JSON.parse(sessionStorage.getItem('prefill') || 'null'); sessionStorage.removeItem('prefill'); if (d) { const st = { d, T: DOCS[k], k, isNew: true }; if (!d.lines.length) addLine(st, 'lines'); return renderForm(st); } } catch (e) {} } return _docForm(k, id, q); };
