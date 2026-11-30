'use strict';
/* =========================================================
   Maju ERP — dashboards, settings, definitions, templates,
   import, subscription, support, search, boot
   ========================================================= */

/* ---------------- DASHBOARD: Home ---------------- */
function welcomeCard() { const o = S().org; return `<div class="card welcome"><div class="lg">${o.logo ? `<img src="${esc(o.logo)}">` : esc(initials(o.name))}</div><div class="grow"><h2>Welcome! ${esc(curUser())}</h2><div class="muted">${esc(o.name)}</div></div><div class="muted">Date: ${U.today()}</div></div>`; }
route('/dashboard', (q) => {
  const tab = q.tab || 'overview';
  const tabs = [['overview', 'Overview', 'ref'], ['ann', 'Announcements', 'bell'], ['logs', 'Activity Logs', 'log'], ['fav', 'Favorites', 'star']];
  let body = '';
  if (tab === 'overview') {
    const t = U.today(), ms = t.slice(0, 8) + '01';
    const salesM = U.sum(post('invoice').filter(d => d.date >= ms), d => docCalc(d).total), recv = U.sum(post('invoice'), d => Math.max(0, docBalance('invoice', d))), pay = U.sum(post('bill'), d => Math.max(0, docBalance('bill', d))), cash = U.sum(bankAccounts(), a => accBalance(a.id));
    const quick = [['invoice', 'New Invoice', 'sales'], ['receipt', 'Receive Payment', 'pay'], ['bill', 'New Bill', 'cart'], ['payment', 'Pay Supplier', 'pay'], ['expense', 'Record Expense', 'doc'], ['journal', 'Journal Entry', 'acc'], ['estimate', 'New Estimate', 'doc'], ['adjustment', 'Adjust Stock', 'box']];
    body = `<div class="dgrid mt"><div class="card stat"><span class="lab">Sales this month</span><b>${U.cur(salesM)}</b></div><div class="card stat"><span class="lab">Receivables</span><b>${U.cur(recv)}</b><a class="lnk sm" href="#/report/arAging">AR Aging</a></div><div class="card stat"><span class="lab">Payables</span><b>${U.cur(pay)}</b><a class="lnk sm" href="#/report/apAging">AP Aging</a></div><div class="card stat"><span class="lab">Cash & Bank</span><b>${U.cur(cash)}</b><a class="lnk sm" href="#/banks">Cash & Banks</a></div></div>
    <div class="card mt"><div class="card-h"><h4>Quick actions</h4></div><div class="pad row wrap">${quick.map(([k, l, ic]) => `<a class="btn" href="#/${k}/new">${icon(ic)} ${l}</a>`).join('')}</div></div>
    ${!DB.data.customers.length && !DB.data.items.length ? `<div class="card pad"><h4 class="mb">Getting started</h4><ol style="margin:0;padding-left:18px;line-height:2"><li><a class="lnk" href="#/settings">Settings → Organization Management</a>: company name, address, NTN and logo</li><li><a class="lnk" href="#/banks">Cash & Banks</a>: add your bank accounts with opening balances</li><li><a class="lnk" href="#/items">Items</a>: add products with opening stock (or <a class="lnk" href="#/import?type=items">import</a>)</li><li><a class="lnk" href="#/customers">Customers</a> and <a class="lnk" href="#/suppliers">Suppliers</a> with opening balances</li><li>Start invoicing, billing and receiving payments</li></ol></div>` : ''}`;
  }
  if (tab === 'ann') body = `<div class="card mt"><div class="card-h"><h4>Announcements</h4><span class="grow"></span><button class="btn sm pri" id="annAdd">${icon('plus')} New</button></div><ul class="feed">${DB.data.announcements.slice().reverse().map(a => `<li><span class="d"></span><div class="grow"><b>${esc(a.title)}</b><br>${esc(a.body)}<br><small>${U.fdate(a.date)}</small></div><button class="ib" data-anx="${a.id}">${icon('trash')}</button></li>`).join('') || '<li class="muted">No announcements.</li>'}</ul></div>`;
  if (tab === 'logs') body = `<div class="card mt"><div class="card-h"><h4>Activity Logs</h4></div><ul class="feed">${DB.data.logs.slice(0, 100).map(x => `<li><span class="d"></span><div><b>${esc(x.msg)}</b> · ${esc(DOCS[x.kind]?.one || x.kind)} ${DOCS[x.kind] && x.msg !== 'Deleted' ? `<a class="lnk" href="#/${x.kind}?view_id=${x.ref}">${esc(x.no)}</a>` : esc(x.no)}<br><small>${esc(x.by)} · ${new Date(x.at).toLocaleString()}</small></div></li>`).join('') || '<li class="muted">No activity yet.</li>'}</ul></div>`;
  if (tab === 'fav') { const fr = (S().favorites || []).filter(k => REPORTS[k]), fm = S().favMenus || []; body = `<div class="card mt pad" style="background:linear-gradient(135deg,var(--pri-soft),var(--card))"><div class="row"><div class="ic t-warn" style="width:42px;height:42px;border-radius:8px;display:grid;place-items:center">${icon('star')}</div><div><h3>Your Favorites</h3><div class="muted">Quick access to starred reports and navigation links</div></div></div><div class="row mt"><span class="chip warn">${fr.length + fm.length} Total</span><span class="chip warn">${fr.length} Reports</span><span class="chip pri">${fm.length} Menu</span></div></div>
    ${fr.length + fm.length ? `<div class="card pad row wrap">${fm.map(h => { const n = NAV.flatMap(x => x.ch || []).find(c => c[1] === h); return n ? `<a class="btn" href="${h}">${icon('star')} ${esc(n[0])}</a>` : ''; }).join('')}${fr.map(k => `<a class="btn" href="#/report/${k}">${icon('rep')} ${esc(REPORTS[k].title)}</a>`).join('')}</div>` : `<div class="card empty"><div style="font-size:40px;color:var(--warn)">☆</div><h3>No favorites yet</h3><p>Star reports from the Reports page or hover sidebar menu items and click the star to build your personal shortcuts.</p><a class="btn warn" href="#/reports">${icon('rep')} Browse Reports</a></div>`}`; }
  page('Home', `${welcomeCard()}<div class="htabs">${tabs.map(t => `<button data-tab="${t[0]}" class="${t[0] === tab ? 'on' : ''}">${icon(t[2])}${t[1]}</button>`).join('')}</div>${body}`);
  $$('.htabs [data-tab]').forEach(b => b.onclick = () => go('#/dashboard?tab=' + b.dataset.tab));
  $('#annAdd') && ($('#annAdd').onclick = () => promptBox('New Announcement', [{ k: 'title', l: 'Title', req: true, full: true }, { k: 'body', l: 'Message', t: 'textarea', full: true }], v => { DB.data.announcements.push({ id: U.uid(), date: U.today(), title: v.title, body: v.body }); DB.save(); navigate(); }));
  $$('[data-anx]').forEach(b => b.onclick = () => { DB.data.announcements = DB.data.announcements.filter(a => a.id !== b.dataset.anx); DB.save(); navigate(); });
});

/* ---------------- DASHBOARD: Analytics ---------------- */
function monthsBack(n) { const t = U.today().slice(0, 7) + '-01'; return Array.from({ length: n }, (_, i) => U.addMonths(t, i - n + 1).slice(0, 7)); }
function barChart(labels, series) { const max = Math.max(1, ...series.flatMap(s => s.data.map(Math.abs))); return `<div class="bars">${labels.map((l, i) => `<div class="bc"><div class="bp">${series.map(s => `<i style="height:${Math.abs(s.data[i]) / max * 100}%;background:${s.color}" title="${esc(s.name)} ${U.money(s.data[i], 0)}"></i>`).join('')}</div><small>${esc(l)}</small></div>`).join('')}</div><div class="legend">${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.name)}</span>`).join('')}</div>`; }
route('/analytics', q => {
  const tab = q.tab || 'business', t = U.today(), fy = U.fyStart(t), f = { from: fy, to: t };
  const ms = monthsBack(12), lab = ms.map(m => 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[+m.slice(5) - 1] + '-' + m.slice(2, 4));
  let body = '';
  if (tab === 'business') {
    const p = plData(f), py = plData({ from: U.addMonths(fy, -12), to: U.addMonths(t, -12) });
    const ch = (a, b) => b ? ((a - b) / Math.abs(b) * 100).toFixed(1) + '%' : '';
    const inv = U.sum(post('invoice'), d => Math.max(0, docBalance('invoice', d))), pend = U.sum(post('bill'), d => Math.max(0, docBalance('bill', d)));
    const banks = new Set(bankAccounts().map(a => a.id)), E = Ledger.entries().filter(e => banks.has(e.acct));
    const cin = ms.map(m => U.sum(E.filter(e => e.date.startsWith(m)), e => e.dr)), cout = ms.map(m => U.sum(E.filter(e => e.date.startsWith(m)), e => e.cr));
    const card = (l, v, c, sub) => `<div class="card stat"><span class="lab">${l}</span><b>${U.cur(v)}</b><span class="ch ${String(c).startsWith('-') ? 'bad' : 'ok'}">${c ? c + ' vs last year' : ''}</span><div class="lab">${sub}</div></div>`;
    body = `<div class="dgrid mt">${card('Total Revenue', p.s(p.inc), ch(p.s(p.inc), py.s(py.inc)), 'Year: ' + fy + ' - ' + t)}${card('Expenses', p.s(p.exp) + p.s(p.oe), ch(p.s(p.exp), py.s(py.exp)), 'Year: ' + fy + ' - ' + t)}${card('Gross Profit', p.gp, ch(p.gp, py.gp), 'Year: ' + fy + ' - ' + t)}${card('Net Profit', p.np, ch(p.np, py.np), 'Year: ' + fy + ' - ' + t)}
    <div class="card stat span2"><span class="lab">Invoices Due</span><b>${U.cur(inv)}</b><a class="lnk sm" href="#/invoice?view=Overdue Invoices">Until ${t}</a></div><div class="card stat span2"><span class="lab">Pending Payments</span><b>${U.cur(pend)}</b><a class="lnk sm" href="#/bill?view=Pending Bills">Until ${t}</a></div>
    <div class="card span4"><div class="card-h"><h4>Cashflow</h4><span class="grow"></span><span class="muted sm">Cash as on ${fy}: ${U.cur(U.sum(E.filter(e => e.date < fy), e => e.dr - e.cr))} · Incoming ${U.cur(U.sum(cin))} · Outgoing ${U.cur(U.sum(cout))} · Cash as on ${t}: ${U.cur(U.sum(E, e => e.dr - e.cr))}</span></div><div class="pad">${barChart(lab, [{ name: 'Incoming', color: '#28c76f', data: cin }, { name: 'Outgoing', color: '#ea5455', data: cout }])}</div></div></div>`;
  }
  if (tab === 'sales') {
    const S1 = ms.map(m => U.sum(post('invoice').filter(d => d.date.startsWith(m)), d => docCalc(d).total)), R1 = ms.map(m => U.sum(post('receipt').filter(d => d.date.startsWith(m)), d => U.num(d.amount)));
    const top = groupSum(salesLines(f).filter(r => r.l.itemId), r => r.l.itemId, r => r.it?.name, [r => r.net]).sort((a, b) => b.sums[0] - a.sums[0]).slice(0, 8);
    const topC = groupSum(salesLines(f), r => r.d.customerId, r => partyName('C', r.d.customerId), [r => r.net]).sort((a, b) => b.sums[0] - a.sums[0]).slice(0, 8);
    body = `<div class="dgrid mt"><div class="card span4"><div class="card-h"><h4>Sales vs Receipts (12 months)</h4></div><div class="pad">${barChart(lab, [{ name: 'Sales', color: '#1081cf', data: S1 }, { name: 'Received', color: '#28c76f', data: R1 }])}</div></div>
    <div class="card span2"><div class="card-h"><h4>Top items</h4></div>${table([{ label: 'Item', get: o => itemOf(o.k)?.name || '' }, { label: 'Sales', cls: 'num', get: o => U.money(o.sums[0]) }], top, { empty: 'No sales yet' })}</div><div class="card span2"><div class="card-h"><h4>Top customers</h4></div>${table([{ label: 'Customer', get: o => partyName('C', o.k) }, { label: 'Sales', cls: 'num', get: o => U.money(o.sums[0]) }], topC, { empty: 'No sales yet' })}</div></div>`;
  }
  if (tab === 'purchase') {
    const P1 = ms.map(m => U.sum(post('bill').filter(d => d.date.startsWith(m)), d => docCalc(d).total) + U.sum(post('expense').filter(d => d.date.startsWith(m)), d => docCalc(d).total));
    const topS = groupSum(purchLines(f), r => r.d.supplierId || '', r => partyName('S', r.d.supplierId), [r => r.net]).sort((a, b) => b.sums[0] - a.sums[0]).slice(0, 8);
    body = `<div class="dgrid mt"><div class="card span4"><div class="card-h"><h4>Purchases & expenses (12 months)</h4></div><div class="pad">${barChart(lab, [{ name: 'Purchases', color: '#ff9f43', data: P1 }])}</div></div><div class="card span4"><div class="card-h"><h4>Top suppliers</h4></div>${table([{ label: 'Supplier', get: o => partyName('S', o.k) || '(no supplier)' }, { label: 'Purchases', cls: 'num', get: o => U.money(o.sums[0]) }], topS, { empty: 'No purchases yet' })}</div></div>`;
  }
  if (tab === 'assets') {
    const b = bsData({ to: t }); const groups = b.A.map(([type, accs]) => [type, U.sum(accs, x => x[1])]);
    const inv = U.sum(DB.data.items.filter(i => i.type === 'Inventory'), i => stockOf(i.id).value);
    body = `<div class="dgrid mt">${groups.map(([n, v]) => `<div class="card stat"><span class="lab">${esc(n)}</span><b>${U.cur(v)}</b></div>`).join('')}<div class="card stat"><span class="lab">Inventory value</span><b>${U.cur(inv)}</b><a class="lnk sm" href="#/report/valuation">Valuation</a></div></div>`;
  }
  page('Analytics', `${welcomeCard()}<div class="htabs">${[['business', 'Business', 'chart'], ['sales', 'Sales', 'sales'], ['purchase', 'Purchase', 'cart'], ['assets', 'Assets', 'bank']].map(x => `<button data-tab="${x[0]}" class="${x[0] === tab ? 'on' : ''}">${icon(x[2])}${x[1]}</button>`).join('')}</div>${body}`);
  $$('.htabs [data-tab]').forEach(b => b.onclick = () => go('#/analytics?tab=' + b.dataset.tab));
});
route('/directors', q => {
  const tab = q.tab || 'profitLoss', t = U.today(), [a, b] = periodRange(q.period || 'This Year');
  const p = plData({ from: a, to: b });
  const res = REPORTS[tab].run({ from: a, to: b });
  page('Management Dashboard', `<div class="card pad row wrap"><div class="grow"><h3>${esc(S().org.name)}</h3><div class="muted">${esc(curUser())} · Consolidated · ${U.fdate(a)} - ${U.fdate(b)}</div></div><select class="in" id="dPer" style="width:160px">${PERIODS.slice(1).map(x => `<option ${x === (q.period || 'This Year') ? 'selected' : ''}>${x}</option>`).join('')}</select><span class="chip pri">${esc(S().currency)} Currency</span></div>
  <div class="dgrid mb"><div class="card stat"><span class="lab">Revenue</span><b>${U.cur(p.s(p.inc))}</b></div><div class="card stat"><span class="lab">Expenses</span><b>${U.cur(p.s(p.exp) + p.s(p.cos) + p.s(p.oe))}</b></div><div class="card stat"><span class="lab">Net Profit</span><b>${U.cur(p.np)}</b></div><div class="card stat"><span class="lab">Profit Margin</span><b>${p.s(p.inc) ? (p.np / p.s(p.inc) * 100).toFixed(1) + '%' : '—'}</b></div></div>
  <div class="htabs">${[['profitLoss', 'Profit & Loss'], ['balanceSheet', 'Balance Sheet'], ['trialBalance', 'Trial Balance'], ['cashFlow', 'Cash Flow']].map(x => `<button data-tab="${x[0]}" class="${x[0] === tab ? 'on' : ''}">${x[1]}</button>`).join('')}<span class="grow"></span><a class="btn sm" style="margin:8px" href="#/report/${tab}?from=${a}&to=${b}">Open full report (Excel / PDF / Print)</a></div>
  <div class="card" style="border-radius:0 0 8px 8px"><table class="g"><thead><tr>${res.cols.map(c => `<th class="${c.startsWith('~') ? 'num' : ''}">${esc(c.replace('~', ''))}</th>`).join('')}</tr></thead><tbody>${res.rows.map(r => `<tr class="${r.cls || ''}">${r.c.map((v, i) => `<td class="${res.cols[i]?.startsWith('~') ? 'num' : ''}">${r.html ? v : esc(v)}</td>`).join('')}</tr>`).join('')}</tbody>${res.foot ? `<tfoot><tr>${res.foot.map(v => `<td class="num">${esc(v)}</td>`).join('')}</tr></tfoot>` : ''}</table></div>`);
  $$('.htabs [data-tab]').forEach(x => x.onclick = () => go(`#/directors?tab=${x.dataset.tab}&period=${encodeURIComponent($('#dPer').value)}`));
  $('#dPer').onchange = e => go(`#/directors?tab=${tab}&period=${encodeURIComponent(e.target.value)}`);
});

/* ---------------- SETTINGS ---------------- */
const SETTINGS_GROUPS = [
  ['General Settings', [['profile', 'User Profile', 'user'], ['password', 'Change Password', 'lock'], ['org', 'Organization Management', 'bank'], ['branches', 'Branches & Locations', 'stock'], ['banks', 'Bank Management', 'bank']]],
  ['Taxes', [['tax', 'Tax Settings', 'tax'], ['wht', 'WHT Settings', 'tax'], ['fbr', 'FBR Settings', 'tax']]],
  ['Forms Management', [['templates', 'Custom Form Styles (Templates)', 'doc'], ['tableCols', 'Custom Tables Columns', 'grid'], ['approvals', 'Approvals', 'check']]],
  ['Roles & Permissions', [['users', 'Users & Subscription', 'users'], ['policies', 'Policies', 'lock']]],
  ['System Settings', [['locale', 'Locale Settings', 'clock'], ['colors', 'Colors Settings', 'spark'], ['language', 'Language', 'lang'], ['currency', 'MultiCurrency', 'pay'], ['smtp', 'SMTP Configuration', 'mail']]],
  ['Advance Settings', [['project', 'Project Settings', 'proj'], ['billable', 'Billable & Sales Settings', 'sales'], ['serials', 'Serials Settings', 'serial'], ['stock', 'Item & Stock Settings', 'box'], ['other', 'Other Configurations', 'gear']]],
  ['Definitions', [['def:creditTerms', 'Credit Terms', 'clock'], ['def:currencies', 'Currencies', 'pay'], ['def:journalTypes', 'Journal Types', 'acc'], ['def:taxTypes', 'Tax Types', 'tax'], ['def:paymentMethods', 'Payment Methods', 'pay'], ['def:classes', 'Classes', 'grid'], ['def:categories', 'Item Categories', 'box'], ['def:subCategories', 'Item Sub Categories', 'box'], ['def:units', 'Units', 'box'], ['def:brands', 'Brands', 'box'], ['def:adjReasons', 'Adjustment Reasons', 'alert'], ['def:consReasons', 'Consumption Reasons', 'alert']]],
  ['Data', [['import', 'Import Data', 'imp'], ['backup', 'Backup & Restore', 'dl'], ['reset', 'Reset Company Data', 'trash']]],
];
route('/settings', () => {
  page('Settings', `<div class="sgrid">${SETTINGS_GROUPS.map(([g, items]) => `<div class="sgroup"><h4>${esc(g)}</h4>${items.map(([k, l, ic]) => `<a data-s="${k}">${icon(ic)} ${esc(l)}</a>`).join('')}</div>`).join('')}</div>`, `<a class="btn" href="#/tickets?new=1">Need Support?</a><a class="btn" href="#/dashboard">Close Settings</a>`);
  $$('[data-s]').forEach(a => a.onclick = () => settingsDialog(a.dataset.s));
});
function settingsDialog(k) {
  const s = S();
  if (k.startsWith('def:')) return go('#/def/' + k.slice(4));
  if (k === 'templates') return go('#/templates');
  if (k === 'import') return go('#/import');
  if (k === 'users') return go(CLOUD() ? '#/account' : '#/subscription');
  if (k === 'banks') return go('#/banks');
  if (k === 'branches') return go('#/def/branches');
  if (k === 'password') { if (CLOUD()) return Cloud.changePassword(); return toast('Passwords are used in the online (cloud) version only'); }
  const save = (fields, target, msg = 'Settings saved', after) => promptBox(SETTINGS_GROUPS.flatMap(g => g[1]).find(x => x[0] === k)?.[1] || 'Settings', fields.map(f => Object.assign(f, { value: target[f.k] })), v => { Object.assign(target, v); DB.save(); toast(msg); after && after(); renderShell(); navigate(); });
  switch (k) {
    case 'profile': return save([{ k: 'userName', l: 'Your name (offline mode)' }, { k: 'userMobile', l: 'Mobile' }, { k: 'userIdentity', l: 'Identity No' }], s);
    case 'org': return save([{ k: 'name', l: 'Organization Name', req: true }, { k: 'legalName', l: 'Legal Name' }, { k: 'industry', l: 'Industry' }, { k: 'ntn', l: 'NTN' }, { k: 'strn', l: 'STRN' }, { k: 'phone', l: 'Phone' }, { k: 'email', l: 'Email' }, { k: 'website', l: 'Website' }, { k: 'address', l: 'Address', full: true }, { k: 'city', l: 'City' }, { k: 'country', l: 'Country' }, { k: 'logo', l: 'Logo (max 800 KB)', t: 'file' }, { k: 'fyStartM', l: 'Financial year starts in month', t: 'select', opts: Array.from({ length: 12 }, (_, i) => [String(i + 1), 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[i]]) }].map(f => f.k === 'fyStartM' ? Object.assign(f, { value: String(s.fyStart) }) : f), s.org, 'Organization saved', () => { s.fyStart = +s.org.fyStartM || 1; });
    case 'tax': return save([{ k: 'enabled', l: 'Charge sales tax / VAT', t: 'check' }, { k: 'registered', l: 'Company is sales-tax registered', t: 'check' }, { k: 'placeOfSupply', l: 'Default Place of Supply', t: 'select', src: 'provinces' }, { k: 'defaultSalesTax', l: 'Default sales tax', t: 'select', src: 'taxes' }, { k: 'defaultPurchaseTax', l: 'Default purchase tax', t: 'select', src: 'taxes' }, { k: 'html', t: 'html', full: true, html: '<a class="lnk" href="#/def/taxTypes">Manage tax types and rates →</a>' }], s.tax);
    case 'wht': return go('#/def/wht');
    case 'fbr': return save([{ k: 'enabled', l: 'Use FBR digital invoicing', t: 'check' }, { k: 'sellerProvince', l: 'Seller Province', t: 'select', src: 'provinces' }, { k: 'scenario', l: 'Default scenario ID' }, { k: 'token', l: 'FBR / PRAL security token', hint: 'Stored with your company data. FBR numbers can also be entered by hand on each invoice.' }], s.fbr);
    case 'tableCols': return modal('Custom Tables Columns', `<p>Use <b>Columns Customization</b> on any document form to choose which optional columns (unit fraction, SU qty, project, class, branch…) are shown. Your choice is saved for everyone in the company.</p><button class="btn" id="tcR">Reset all column choices</button>`, `<button class="btn pri" data-close>OK</button>`) && ($('#tcR').onclick = () => { s.tableCols = {}; DB.save(); toast('Column choices reset'); closeModal(); });
    case 'approvals': return save(Object.keys(DOCS).filter(x => DOCS[x].draftable).map(x => ({ k: x, l: 'Require approval (save as draft first) — ' + DOCS[x].title, t: 'check' })), s.approvals);
    case 'policies': return save([{ k: 'lockAfterDays', l: 'Auto-lock documents older than (days, 0 = off)', t: 'num' }, { k: 'allowDelete', l: 'Allow deleting posted documents', t: 'check' }], s.other);
    case 'locale': return save([{ k: 'dateFormat', l: 'Date format', t: 'select', opts: ['YYYY-MM-DD', 'DD-MM-YYYY', 'DD-MMM-YYYY', 'MM/DD/YYYY'] }, { k: 'timeZone', l: 'Time zone' }, { k: 'decimals', l: 'Decimal places', t: 'select', opts: ['0', '2', '3'] }], s.locale);
    case 'colors': { const cs = ['#1081cf', '#7367f0', '#28c76f', '#ff9f43', '#ea5455', '#0f766e', '#2f2b3d', '#d946ef']; const m = modal('Colors Settings', `<p class="muted">Main color of the app</p><div class="swatches">${cs.map(c => `<button style="background:${c}" data-c="${c}" class="${s.colors.primary === c ? 'on' : ''}"></button>`).join('')}</div><div class="fld mt"><label>Custom color</label><input type="color" id="cc" value="${s.colors.primary}"></div><label class="cb mt"><input type="checkbox" id="dk" ${s.dark ? 'checked' : ''}> Dark mode</label>`, `<button class="btn pri" data-close>Done</button>`); $$('[data-c]', m).forEach(b => b.onclick = () => { s.colors.primary = b.dataset.c; DB.save(); applyColor(); $$('[data-c]', m).forEach(x => x.classList.toggle('on', x === b)); }); $('#cc', m).oninput = e => { s.colors.primary = e.target.value; DB.save(); applyColor(); }; $('#dk', m).onchange = e => { s.dark = e.target.checked; DB.save(); document.body.classList.toggle('dark', s.dark); }; return; }
    case 'language': return save([{ k: 'lang', l: 'Language', t: 'select', opts: ['English', 'Urdu', 'Arabic'] }], s);
    case 'currency': return go('#/def/currencies');
    case 'smtp': return save([{ k: 'host', l: 'SMTP Host' }, { k: 'port', l: 'Port' }, { k: 'user', l: 'Username' }, { k: 'from', l: 'From email' }, { k: 'html', t: 'html', full: true, html: '<p class="muted sm">Emails open in your own email app (Outlook / Gmail). These details are kept for future direct sending.</p>' }], s.smtp);
    case 'project': return save([{ k: 'codePrefix', l: 'Project number prefix' }, { k: 'trackActivities', l: 'Track activities / tasks on projects', t: 'check' }], s.project, 'Saved', () => { s.serials.project = s.project.codePrefix; });
    case 'billable': return save([{ k: 'defaultTerms', l: 'Default invoice terms', t: 'select', opts: () => DB.data.creditTerms.map(t => t.name) }, { k: 'invoiceNotes', l: 'Default invoice notes', t: 'textarea', full: true }, { k: 'invoiceTerms', l: 'Default invoice terms & conditions', t: 'textarea', full: true }, { k: 'estimateNotes', l: 'Default estimate notes', t: 'textarea', full: true }, { k: 'showLastRate', l: 'Show last sale rate to the customer', t: 'check' }, { k: 'salesmanRequired', l: 'Salesman required on invoices', t: 'check' }, { k: 'organizeSO', l: 'Organize all sales orders', t: 'check' }], s.sales);
    case 'serials': return save(Object.keys(s.serials).filter(x => DOCS[x] || x === 'project').map(x => ({ k: x, l: (DOCS[x]?.one || 'Project') + ' prefix' })), s.serials);
    case 'stock': return save([{ k: 'allowNegative', l: 'Allow negative stock (sell more than in stock)', t: 'check' }, { k: 'defaultUnit', l: 'Default unit', t: 'select', src: 'units' }, { k: 'mergeScan', l: 'Scanning the same item again adds to its quantity', t: 'check' }, { k: 'html', t: 'html', full: true, html: '<a class="lnk" href="#/def/branches">Manage locations / stores →</a>' }], s.stock);
    case 'other': return save([{ k: 'managementDashboard', l: 'Management Dashboard', t: 'check' }, { k: 'customTaxTypes', l: 'Custom Tax Types', t: 'check' }, { k: 'multiPricing', l: 'Multi-Pricing (P1–P4 prices)', t: 'check' }, { k: 'cgsOnDelivery', l: 'CGS On Delivery', t: 'check' }, { k: 'integratedLedgers', l: 'Integrated Ledgers', t: 'check' }, { k: 'disableNegative', l: 'Disable negative sales invoices', t: 'check' }], s.other);
    case 'backup': return backupDialog();
    case 'reset': return confirmBox('Delete ALL company data (customers, items, documents) and start fresh? Download a backup first.', () => confirmBox('This cannot be undone. Really reset?', () => { const keep = { org: s.org }; DB.data = defaultData(); Object.assign(DB.data.settings.org, keep.org); DB.save(); toast('Company data reset'); go('#/dashboard'); }, 'Reset'), 'Continue');
  }
}
function backupDialog() {
  const m = modal('Backup & Restore', `<p>Download a complete copy of your company data, or restore from a backup file.</p><div class="row"><button class="btn pri" id="bkD">${icon('dl')} Download backup</button><label class="btn">${icon('imp')} Restore from file<input type="file" id="bkU" accept=".json" class="hide"></label></div>${DB.data._v2backup ? `<p class="mt muted sm">Data from the old version of Maju ERP was kept. <a class="lnk" id="bkOld">Download old data</a></p>` : ''}`, `<button class="btn" data-close>Close</button>`);
  $('#bkD', m).onclick = () => { const d = U.clone(DB.data); delete d._v2backup; U.download(`maju-erp-backup-${U.today()}.json`, JSON.stringify(d), 'application/json'); };
  $('#bkOld', m) && ($('#bkOld', m).onclick = () => U.download('maju-erp-old-version-data.json', JSON.stringify(DB.data._v2backup), 'application/json'));
  $('#bkU', m).onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { try { const d = JSON.parse(r.result); if (d.schema !== APP.schema) return toast('This backup is from a different version', 'err'); confirmBox('Replace all current data with this backup?', () => { for (const k of Object.keys(DB.data)) delete DB.data[k]; Object.assign(DB.data, d); DB.save(); DB.load(); toast('Backup restored'); m.remove(); renderShell(); go('#/dashboard'); }, 'Restore'); } catch (x) { toast('Not a valid backup file', 'err'); } }; r.readAsText(f); };
}

/* ---------------- DEFINITIONS ---------------- */
const DEFS = {
  creditTerms: { t: 'Credit Terms', cols: [['name', 'Name'], ['days', 'No of Days', 'num']], f: [{ k: 'name', l: 'Name', req: true }, { k: 'days', l: 'No of Days (-1 = end of month, -2 = end of next month)', t: 'num', req: true }], st: r => r.sys ? 'Default' : 'Active' },
  currencies: { t: 'Currencies', cols: [['name', 'Name'], ['code', 'Code'], ['symbol', 'Symbol'], ['rate', 'Rate', 'num']], f: [{ k: 'name', l: 'Name', req: true }, { k: 'code', l: 'Code', req: true }, { k: 'symbol', l: 'Symbol' }, { k: 'rate', l: 'Exchange rate to ' + 'base', t: 'num', req: true }], st: r => r.isDefault ? 'Default' : 'Active' },
  journalTypes: { t: 'Journal Types', cols: [['code', 'JV Type'], ['name', 'Name'], ['color', 'Color']], f: [{ k: 'code', l: 'Code', req: true }, { k: 'name', l: 'Name', req: true }, { k: 'color', l: 'Color', t: 'color' }] },
  taxTypes: { t: 'Tax Types', cols: [['title', 'Title'], ['description', 'Description'], ['rate', 'Percentage', 'num']], dialog: r => taxDialog(null, r) },
  paymentMethods: { t: 'Payment Methods', cols: [['name', 'Name']], f: [{ k: 'name', l: 'Name', req: true }] },
  classes: { t: 'Classes', cols: [['name', 'Name'], ['code', 'Code']], f: [{ k: 'name', l: 'Name', req: true }, { k: 'code', l: 'Code' }] },
  categories: { t: 'Item Categories', cols: [['name', 'Name'], ['code', 'Code']], f: [{ k: 'name', l: 'Name', req: true }, { k: 'code', l: 'Code' }] },
  subCategories: { t: 'Item Sub Categories', cols: [['name', 'Name'], ['categoryId', 'Category']], f: [{ k: 'name', l: 'Name', req: true }, { k: 'categoryId', l: 'Category', t: 'select', src: 'categories' }] },
  units: { t: 'Units', cols: [['name', 'Name']], f: [{ k: 'name', l: 'Unit name', req: true }] },
  brands: { t: 'Brands', cols: [['name', 'Name']], f: [{ k: 'name', l: 'Name', req: true }] },
  adjReasons: { t: 'Adjustment Reasons', cols: [['name', 'Name']], f: [{ k: 'name', l: 'Reason', req: true }] },
  consReasons: { t: 'Consumption Reasons', cols: [['name', 'Name']], f: [{ k: 'name', l: 'Reason', req: true }] },
  branches: { t: 'Branches', cols: [['name', 'Name'], ['code', 'Code'], ['address', 'Address']], f: [{ k: 'name', l: 'Branch name', req: true }, { k: 'code', l: 'Code' }, { k: 'address', l: 'Address' }] },
  wht: { t: 'Withholding Tax (WHT) Rates', cols: [['name', 'Name'], ['rate', 'Rate %', 'num']], f: [{ k: 'name', l: 'Name', req: true }, { k: 'rate', l: 'Rate %', t: 'num', req: true }], list: () => S().wht },
};
route('/def/:k', k => {
  const D = DEFS[k]; if (!D) return go('#/settings');
  const list = () => D.list ? D.list() : DB.list(k);
  const edit = r => D.dialog ? D.dialog(r) : promptBox((r ? 'Edit ' : 'New ') + D.t.replace(/s$/, ''), D.f.map(f => Object.assign({}, f, { value: r ? r[f.k] : f.t === 'color' ? '#1081cf' : '' })), v => { if (D.list) { const L = list(); if (r) Object.assign(r, v); else L.push(Object.assign({ id: U.uid() }, v)); DB.save(); } else DB.upsert(k, Object.assign(r || {}, v)); toast('Saved'); navigate(); });
  page(D.t, `<div class="card">${table([...D.cols.map(([f, l, n]) => ({ label: l, cls: n === 'num' ? 'num' : '', html: r => f === 'color' ? `<span class="chip" style="background:${esc(r.color)};color:#fff">${esc(r.color)}</span>` : f === 'categoryId' ? esc(nameOf('categories', r.categoryId)) : esc(r[f] ?? '') })), ...(D.st ? [{ label: 'Status', html: r => chip(D.st(r), D.st(r) === 'Default' ? 'pri' : 'ok') }] : []), { label: '', cls: 'num', html: r => `<button class="ib" data-e="${r.id}">${icon('edit')}</button>${r.sys || r.isDefault ? '' : `<button class="ib" data-x="${r.id}">${icon('trash')}</button>`}` }], list())}</div>
  ${k === 'branches' ? `<div class="row mt mb"><h3>Locations / Stores</h3><span class="grow"></span><button class="btn pri" id="locAdd">${icon('plus')} New Location</button></div><div class="card">${table([{ label: 'Location', get: r => r.name }, { label: 'Branch', get: r => nameOf('branches', r.branchId) }, { label: 'Address', get: r => r.address || '' }, { label: 'Default', html: r => r.isDefault ? chip('Default', 'pri') : '' }, { label: 'Stock value', cls: 'num', get: r => U.money(U.sum(Ledger.moves().filter(m => m.loc === r.id), m => m.value)) }, { label: '', cls: 'num', html: r => `<button class="ib" data-le="${r.id}">${icon('edit')}</button>` }], DB.data.locations)}</div>` : ''}`, `<a class="btn" href="#/settings">Back</a><button class="btn pri" id="defNew">${icon('plus')} New</button>`);
  $('#defNew').onclick = () => edit(null);
  $$('[data-e]').forEach(b => b.onclick = () => edit(list().find(x => x.id === b.dataset.e)));
  $$('[data-x]').forEach(b => b.onclick = () => confirmBox('Delete this entry?', () => { if (D.list) { const L = list(); L.splice(L.findIndex(x => x.id === b.dataset.x), 1); DB.save(); } else DB.remove(k, b.dataset.x); navigate(); }, 'Delete'));
  $('#locAdd') && ($('#locAdd').onclick = () => locationDialog());
  $$('[data-le]').forEach(b => b.onclick = () => locationDialog(null, DB.get('locations', b.dataset.le)));
});

/* ---------------- DOCUMENT TEMPLATES ---------------- */
const TPL_TYPES = [['estimate', 'Estimates'], ['salesOrder', 'Sales Order'], ['deliveryNote', 'Delivery Notes'], ['packingSlip', 'Packing Slips', 'invoice'], ['saleDN', 'Sale Delivery Notes', 'invoice'], ['invoice', 'Invoices'], ['salesReturn', 'Sales Returns'], ['receipt', 'Payments Received'], ['purchaseOrder', 'Purchase Orders'], ['bill', 'Bills'], ['purchaseReturn', 'Purchase Returns'], ['expense', 'Expenses'], ['payment', 'Payments Made'], ['journal', 'Journals'], ['grn', 'GRN'], ['purchaseRequest', 'Purchase Request'], ['itl', 'Issue to Location'], ['ril', 'Receipt In Location'], ['demand', 'Demand'], ['consumption', 'Inventory Consumption'], ['adjustment', 'Inventory Adjustment'], ['fundsIn', 'Funds In'], ['fundsOut', 'Funds Out']];
route('/templates', q => {
  const sel = q.t || 'invoice', T0 = TPL_TYPES.find(x => x[0] === sel) || TPL_TYPES[5], k = T0[2] || T0[0], variant = T0[2] ? T0[0] : undefined;
  const t = tplOf(k, variant);
  const sample = DB.list(k).slice(-1)[0] || sampleDoc(k);
  page('Documents Templates', `<div class="tpls"><div class="card lst pad"><div class="muted sm mb">Document Types</div>${TPL_TYPES.map(x => `<a data-t="${x[0]}" class="${x[0] === sel ? 'on' : ''}">${esc(x[1])}</a>`).join('')}</div>
    <div><div class="card"><div class="card-h"><h4>${esc(T0[1])} template</h4><span class="grow"></span><span class="chip ok">Using</span></div><div class="fgrid c4">
      <div class="fld"><label>Title on document</label><input data-o="title" value="${esc(t.title)}" placeholder="${esc(DOCS[k].tplTitle || '')}"></div><div class="fld"><label>Header color</label><input type="color" data-o="color" value="${esc(t.color)}"></div><div class="fld"><label>Paper</label><select data-o="layout"><option ${t.layout === 'A4' ? 'selected' : ''}>A4</option><option ${t.layout === '80mm' ? 'selected' : ''}>80mm</option></select></div><div class="fld"><label>Footer text</label><input data-o="footer" value="${esc(t.footer)}"></div>
      ${[['logo', 'Show logo'], ['orgBlock', 'Show company details'], ['sku', 'Show SKU'], ['unit', 'Show unit'], ['disc', 'Show discount'], ['tax', 'Show tax'], ['words', 'Amount in words'], ['notes', 'Show notes'], ['terms', 'Show terms'], ['sign', 'Signature lines']].map(([o, l]) => `<label class="cb"><input type="checkbox" data-o="${o}" ${t[o] ? 'checked' : ''}> ${l}</label>`).join('')}
    </div></div><div class="card" style="background:var(--line2);padding:16px" id="tplPrev">${paperHtml(k, sample, variant)}</div></div></div>`, `<a class="btn" href="#/settings">Close Templates</a><button class="btn" id="tplReset">Reset to default</button>`);
  $$('[data-t]').forEach(a => a.onclick = () => go('#/templates?t=' + a.dataset.t));
  const key = variant || k;
  $$('[data-o]').forEach(el => el.oninput = el.onchange = () => { const tp = S().tpl[key] = S().tpl[key] || {}; tp[el.dataset.o] = el.type === 'checkbox' ? el.checked : el.value; DB.save(); $('#tplPrev').innerHTML = paperHtml(k, sample, variant); });
  $('#tplReset').onclick = () => { delete S().tpl[key]; DB.save(); navigate(); };
});
function sampleDoc(k) {
  const it = DB.data.items[0], c = DB.data.customers[0], s = DB.data.suppliers[0];
  return { no: DB.peekNo(DOCS[k].serial || k, U.today()), date: U.today(), dueDate: U.addDays(U.today(), 30), customerId: c?.id, supplierId: s?.id, termId: 'ct1', amountsAre: 'Exclusive of Tax', notes: 'Sample notes', lines: [{ itemId: it?.id || '', accountId: it ? '' : sysAcc('SALES'), desc: it ? '' : 'Sample line', qty: 2, rate: 1500, frac: 1, taxId: '', dr: 1000, cr: 0, amt: 1000 }, { accountId: sysAcc('CASH'), dr: 0, cr: 1000 }], cats: [], allocs: [], amount: 3000, bankId: sysAcc('CASH') };
}

/* ---------------- IMPORT (3 steps) ---------------- */
const IMPORTS = {
  customers: { t: 'Customers', f: ['Name*', 'Mobile*', 'Company', 'Email', 'Phone', 'NTN', 'STRN', 'City', 'Address', 'Opening Balance'], save: r => { if (DB.data.customers.some(x => x.name.toLowerCase() === r['Name*'].toLowerCase())) return 'exists'; DB.data.customers.push({ id: U.uid(), createdAt: Date.now(), kind: 'Business', name: r['Name*'], mobile: r['Mobile*'], company: r.Company, email: r.Email, phone: r.Phone, ntn: r.NTN, strn: r.STRN, billing: { city: r.City, street: r.Address }, shipping: {}, opening: U.num(r['Opening Balance']), active: true, arAcct: sysAcc('AR'), advAcct: sysAcc('ADV_CUST'), taxTreatment: r.STRN ? 'Registered' : 'Unregistered' }); } },
  suppliers: { t: 'Suppliers', f: ['Name*', 'Mobile*', 'Company', 'Email', 'Phone', 'NTN', 'STRN', 'City', 'Address', 'Opening Balance'], save: r => { if (DB.data.suppliers.some(x => x.name.toLowerCase() === r['Name*'].toLowerCase())) return 'exists'; DB.data.suppliers.push({ id: U.uid(), createdAt: Date.now(), kind: 'Business', name: r['Name*'], mobile: r['Mobile*'], company: r.Company, email: r.Email, phone: r.Phone, ntn: r.NTN, strn: r.STRN, billing: { city: r.City, street: r.Address }, shipping: {}, opening: U.num(r['Opening Balance']), active: true, apAcct: sysAcc('AP'), advAcct: sysAcc('ADV_VEND'), taxTreatment: r.STRN ? 'Registered' : 'Unregistered' }); } },
  items: { t: 'Items', f: ['Name*', 'Type', 'SKU', 'Category', 'Unit', 'Sale Rate', 'Purchase Rate', 'Opening Qty', 'Opening Rate', 'Re-order Level'], save: r => { if (DB.data.items.some(x => x.name.toLowerCase() === r['Name*'].toLowerCase())) return 'exists'; let cat = DB.data.categories.find(c => c.name.toLowerCase() === (r.Category || 'Default').toLowerCase()); if (!cat) { cat = { id: U.uid(), name: r.Category }; DB.data.categories.push(cat); } if (r.Unit && !DB.data.units.some(u => u.name === r.Unit)) DB.data.units.push({ id: U.uid(), name: r.Unit }); const type = ['Inventory', 'Non-Inventory', 'Service'].find(t => t.toLowerCase() === String(r.Type || 'Inventory').toLowerCase()) || 'Inventory'; DB.data.items.push({ id: U.uid(), createdAt: Date.now(), type, name: r['Name*'], sku: r.SKU, categoryId: cat.id, subCategoryId: 'sc0', unit: r.Unit || S().stock.defaultUnit, saleRate: U.num(r['Sale Rate']), purchaseRate: U.num(r['Purchase Rate']), openingQty: U.num(r['Opening Qty']), openingRate: U.num(r['Opening Rate']) || U.num(r['Purchase Rate']), reorder: U.num(r['Re-order Level']), salesAccount: sysAcc('SALES'), purchaseAccount: sysAcc('COGS'), sellable: true, buyable: true, active: true }); } },
  accounts: { t: 'Chart of Accounts', f: ['Name*', 'Type*', 'Detail Type', 'Code', 'Opening Balance'], save: r => { if (DB.data.accounts.some(x => x.name.toLowerCase() === r['Name*'].toLowerCase())) return 'exists'; const t = ACC_TYPES.find(x => x.name.toLowerCase() === String(r['Type*']).toLowerCase()); if (!t) return 'bad type'; DB.data.accounts.push({ id: U.uid(), name: r['Name*'], type: t.name, detailType: (r['Detail Type'] || t.name).toUpperCase(), code: r.Code, opening: U.num(r['Opening Balance']), parentId: '' }); } },
  invoice: { t: 'Invoices', f: ['Invoice#', 'Date*', 'Customer*', 'Item*', 'Qty*', 'Rate*', 'Tax %'], group: 'Invoice#', saveGroup: (rows) => importDocs('invoice', rows) },
  bill: { t: 'Bills', f: ['Bill#', 'Date*', 'Supplier*', 'Item*', 'Qty*', 'Rate*', 'Tax %'], group: 'Bill#', saveGroup: rows => importDocs('bill', rows) },
  estimate: { t: 'Estimates', f: ['Estimate#', 'Date*', 'Customer*', 'Item*', 'Qty*', 'Rate*', 'Tax %'], group: 'Estimate#', saveGroup: rows => importDocs('estimate', rows) },
  journal: { t: 'Journals', f: ['Journal#', 'Date*', 'Account*', 'Debit', 'Credit', 'Description'], group: 'Journal#', saveGroup: rows => importJournals(rows) },
  openingStock: { t: 'Opening Stock', f: ['Item*', 'Qty*', 'Rate*', 'Location'], save: r => { const it = DB.data.items.find(i => i.name.toLowerCase() === String(r['Item*']).toLowerCase() || i.sku === r['Item*']); if (!it) return 'item not found'; it.openingQty = U.num(r['Qty*']); it.openingRate = U.num(r['Rate*']); const l = DB.data.locations.find(x => x.name.toLowerCase() === String(r.Location || '').toLowerCase()); if (l) it.openingLoc = l.id; } },
  statement: { t: 'Bank Statement', f: ['Date*', 'Description', 'Deposit', 'Withdrawal', 'Account'], save: (r, ctx) => { const amt = U.num(r.Deposit) || -U.num(r.Withdrawal); if (!amt) return 'no amount'; const rule = DB.data.bankRules.find(x => x.text && String(r.Description || '').toLowerCase().includes(x.text.toLowerCase()) && (x.dir === 'Any' || (x.dir === 'In') === (amt > 0))); const a = DB.data.accounts.find(x => x.name.toLowerCase() === String(r.Account || '').toLowerCase())?.id || rule?.accountId || DB.data.accounts.find(x => x.name === 'UNCATEGORISED EXPENSE')?.id; const k = amt > 0 ? 'fundsIn' : 'fundsOut'; DB.data[k].push({ id: U.uid(), createdAt: Date.now(), branchId: curBranch(), no: DB.takeNo(k, toIso(r['Date*'])), date: toIso(r['Date*']), bankId: ctx.bank, method: 'Bank Transfer', notes: r.Description || '', lines: [{ accountId: a, desc: r.Description || '', amt: Math.abs(amt) }] }); } },
};
function toIso(d) { d = String(d || '').trim(); if (/^\d{4}-\d{2}-\d{2}/.test(d)) return d.slice(0, 10); const m = d.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})$/); if (m) { const y = m[3].length === 2 ? '20' + m[3] : m[3]; return `${y}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`; } const t = new Date(d); return isNaN(t) ? U.today() : t.toISOString().slice(0, 10); }
function importDocs(k, rows) {
  const T = DOCS[k], pk = T.party === 'C' ? 'customers' : 'suppliers', pf = T.party === 'C' ? 'Customer*' : 'Supplier*', nk = T.noLabel.replace(/#$/, '') + '#';
  const pname = String(rows[0][pf] || '').trim(); let p = DB.data[pk].find(x => x.name.toLowerCase() === pname.toLowerCase());
  if (!p) { p = { id: U.uid(), name: pname, mobile: '', kind: 'Business', billing: {}, shipping: {}, active: true, [T.party === 'C' ? 'arAcct' : 'apAcct']: sysAcc(T.party === 'C' ? 'AR' : 'AP') }; DB.data[pk].push(p); }
  const date = toIso(rows[0]['Date*']);
  const d = newDoc(k); Object.assign(d, { id: U.uid(), createdAt: Date.now(), date, dueDate: date, [T.party === 'C' ? 'customerId' : 'supplierId']: p.id, lines: [] });
  d.no = rows[0][Object.keys(rows[0]).find(x => x.endsWith('#'))] || DB.takeNo(k, date);
  rows.forEach(r => { const nm = String(r['Item*']).trim(); let it = DB.data.items.find(i => i.name.toLowerCase() === nm.toLowerCase() || (i.sku && i.sku === nm)); if (!it) { it = { id: U.uid(), type: 'Service', name: nm, unit: 'NOS', categoryId: 'cat0', subCategoryId: 'sc0', salesAccount: sysAcc('SALES'), purchaseAccount: sysAcc('COGS'), saleRate: U.num(r['Rate*']), purchaseRate: U.num(r['Rate*']), active: true }; DB.data.items.push(it); } let taxId = ''; const tr = U.num(r['Tax %']); if (tr) { let tt = DB.data.taxTypes.find(x => U.num(x.rate) === tr); if (!tt) { tt = { id: U.uid(), title: 'Tax ' + tr + '%', rate: tr }; DB.data.taxTypes.push(tt); } taxId = tt.id; } d.lines.push({ itemId: it.id, qty: U.num(r['Qty*']), rate: U.num(r['Rate*']), frac: 1, unit: it.unit, taxId }); });
  DB.data[k].push(d);
}
function importJournals(rows) { const date = toIso(rows[0]['Date*']); const d = { id: U.uid(), createdAt: Date.now(), branchId: curBranch(), no: rows[0]['Journal#'] || DB.takeNo('journal', date), date, jtype: DB.data.journalTypes[0]?.id, currency: S().currency, lines: [] }; for (const r of rows) { const a = DB.data.accounts.find(x => x.name.toLowerCase() === String(r['Account*']).toLowerCase() || x.code === r['Account*']); if (!a) return 'account not found: ' + r['Account*']; d.lines.push({ accountId: a.id, dr: U.num(r.Debit), cr: U.num(r.Credit), desc: r.Description || '' }); } const dr = U.sum(d.lines, l => U.num(l.dr)), cr = U.sum(d.lines, l => U.num(l.cr)); if (Math.abs(dr - cr) > 0.01) return 'not balanced'; DB.data.journal.push(d); }
route('/import', q => {
  const type = q.type || 'customers', I = IMPORTS[type] || IMPORTS.customers;
  let step = 1, rows = [], head = [], map = {};
  const draw = () => {
    page('Import ' + I.t, `<div class="card"><div class="steps">${['Import File|Please import your file.', 'Map Fields|Map your file fields.', 'Preview|Preview your import.'].map((s, i) => `<div class="${step === i + 1 ? 'on' : ''}"><b>${i + 1}</b><span><span class="b">${s.split('|')[0]}</span><br><small class="muted">${s.split('|')[1]}</small></span></div>`).join('')}</div>
    <div class="pad" id="impB"></div><div class="ffoot"><select class="in" id="impT" style="width:220px">${Object.entries(IMPORTS).map(([k, v]) => `<option value="${k}" ${k === type ? 'selected' : ''}>${esc(v.t)}</option>`).join('')}</select><span class="grow"></span><button class="btn" id="impBack">Back</button><button class="btn pri" id="impNext">${step === 3 ? 'Import' : 'Next'}</button></div></div>`);
    const B = $('#impB');
    if (step === 1) { B.innerHTML = `<p>Import file below:</p><label class="drop" id="dz">${icon('imp')}<br>Drop files here or click to upload.<br><small>CSV files (save Excel files as “CSV UTF-8”). Maximum 1 MB.</small><input type="file" id="impF" accept=".csv,text/csv" class="hide"></label><div class="mt"><b>Note</b><p class="muted">Ensure that the import file is in the correct format by comparing it with our sample file.</p><button class="btn sm" id="impS">${icon('dl')} Download Sample File</button></div>${rows.length ? `<p class="ok mt">${rows.length} row(s) loaded.</p>` : ''}`; $('#impS').onclick = () => U.download(`sample-${type}.csv`, U.csv([I.f.map(x => x)])); const load = file => { const r = new FileReader(); r.onload = () => { const all = U.parseCsv(String(r.result).replace(/^﻿/, '')); head = all[0] || []; rows = all.slice(1); I.f.forEach(fl => { const plain = fl.replace('*', '').toLowerCase(); const i = head.findIndex(h => h.trim().toLowerCase() === plain || h.trim().toLowerCase() === fl.toLowerCase()); map[fl] = i; }); toast(rows.length + ' rows read'); step = 2; draw(); }; r.readAsText(file); }; $('#impF').onchange = e => e.target.files[0] && load(e.target.files[0]); const dz = $('#dz'); dz.ondragover = e => e.preventDefault(); dz.ondrop = e => { e.preventDefault(); e.dataTransfer.files[0] && load(e.dataTransfer.files[0]); }; }
    if (step === 2) B.innerHTML = `<table class="g"><thead><tr><th>Maju ERP field</th><th>Column in your file</th></tr></thead><tbody>${I.f.map(fl => `<tr><td>${esc(fl.replace('*', ''))}${fl.includes('*') ? ' <span class="bad">*</span>' : ''}</td><td><select class="in" data-m="${esc(fl)}"><option value="-1">— skip —</option>${head.map((h, i) => `<option value="${i}" ${map[fl] === i ? 'selected' : ''}>${esc(h)}</option>`).join('')}</select></td></tr>`).join('')}</tbody></table>`;
    if (step === 3) { const recs = rows.map(r => Object.fromEntries(I.f.map(fl => [fl, map[fl] >= 0 ? (r[map[fl]] || '').trim() : '']))); const bad = recs.filter(r => I.f.some(fl => fl.includes('*') && !r[fl])); B.innerHTML = `<p>${recs.length} row(s) ready${bad.length ? `, <span class="bad">${bad.length} missing required fields (will be skipped)</span>` : ''}.</p>${table(I.f.map(fl => ({ label: fl.replace('*', ''), get: r => r[fl] })), recs.slice(0, 50))}`; }
    $('#impT').onchange = e => go('#/import?type=' + e.target.value + (q.bank ? '&bank=' + q.bank : ''));
    $('#impBack').onclick = () => { if (step > 1) { step--; draw(); } else history.back(); };
    $('#impNext').onclick = () => {
      if (step === 1) { if (!rows.length) return toast('Choose a file first', 'err'); step = 2; return draw(); }
      if (step === 2) { $$('[data-m]').forEach(s => map[s.dataset.m] = +s.value); if (I.f.some(fl => fl.includes('*') && map[fl] < 0)) return toast('Map all required (*) fields', 'err'); step = 3; return draw(); }
      if (type === 'statement' && !q.bank) return toast('Open the import from a bank account (Cash & Banks → ⋯ → Import statement)', 'err');
      const recs = rows.map(r => Object.fromEntries(I.f.map(fl => [fl, map[fl] >= 0 ? (r[map[fl]] || '').trim() : '']))).filter(r => I.f.every(fl => !fl.includes('*') || r[fl]));
      let ok = 0, skip = 0;
      if (I.group) { const g = U.by(recs, r => r[I.group] || U.uid()); Object.values(g).forEach(rs => { const e = I.saveGroup(rs); e ? skip++ : ok++; }); }
      else recs.forEach(r => { const e = I.save(r, { bank: q.bank }); e ? skip++ : ok++; });
      DB.save(); toast(`Imported ${ok}${skip ? `, skipped ${skip}` : ''}`); history.back();
    };
  };
  draw();
});

/* ---------------- SUBSCRIPTION (offline) / TICKETS / HELP ---------------- */
route('/subscription', () => page('Subscriptions', `<div class="card pad"><h3>Subscription Details</h3><p class="muted mt">You are using Maju ERP in this browser only (offline mode). Data is saved on this computer. For online use with several users and monthly subscription, the administrator signs in at the online address.</p></div>`, `<a class="btn" href="#/settings">Close</a>`));
route('/tickets', q => {
  const T = DB.data.tickets;
  page('Tickets', `<div class="card">${table([{ label: 'Date', get: t => U.fdate(t.date) }, { label: 'Ticket#', get: t => t.no }, { label: 'Subject', get: t => t.subject }, { label: 'Priority', html: t => chip(t.priority, t.priority === 'High' ? 'bad' : 'warn') }, { label: 'Status', html: t => chip(t.status) }, { label: '', cls: 'num', html: t => `<button class="btn sm" data-tk="${t.id}">${t.status === 'Open' ? 'Close' : 'Re-open'}</button>` }], T.slice().reverse(), { empty: 'No support tickets yet.' })}</div><p class="muted sm">Tickets are saved with your company. For urgent help contact your Maju ERP provider.</p>`, `<button class="btn pri" id="tkNew">${icon('plus')} New Ticket</button>`);
  const nt = () => promptBox('Customer Support — New Ticket', [{ k: 'subject', l: 'Subject', req: true, full: true }, { k: 'priority', l: 'Priority', t: 'select', opts: ['Normal', 'High', 'Low'] }, { k: 'module', l: 'Module', t: 'select', opts: ['Sales', 'Purchases', 'Items', 'Accounts', 'Reports', 'Other'] }, { k: 'body', l: 'Describe the problem', t: 'textarea', full: true, rows: 5 }], v => { T.push(Object.assign({ id: U.uid(), no: 'TKT' + String(T.length + 1).padStart(4, '0'), date: U.today(), status: 'Open', by: curUser() }, v)); DB.save(); toast('Ticket created'); go('#/tickets'); });
  $('#tkNew').onclick = nt; if (q.new) nt();
  $$('[data-tk]').forEach(b => b.onclick = () => { const t = T.find(x => x.id === b.dataset.tk); t.status = t.status === 'Open' ? 'Closed' : 'Open'; DB.save(); navigate(); });
});
route('/help', () => page('Knowledge Base', `<div class="sgrid">${[
  ['Getting started', ['Set up your organization in Settings → Organization Management.', 'Add bank and cash accounts with opening balances in Cash & Banks.', 'Add items with opening stock, customers and suppliers with opening balances.']],
  ['Selling', ['Estimate → Sales Order → Delivery Note → Invoice. Use Convert on any document.', 'Receive payments in Payments Received and allocate them to invoices.', 'Sales returns reduce the invoice balance when linked to it.']],
  ['Buying', ['Purchase Request → Purchase Order → GRN → Bill → Payment.', 'Expenses can be paid in cash/bank or on credit.', 'Purchase returns reduce the bill balance when linked.']],
  ['Stock', ['Stock uses weighted-average cost.', 'Move stock between stores with Issue to Location and Receipt in Location.', 'Count stock with Inventory Adjustments; use Consumption for internal use.']],
  ['Accounts', ['Every document posts its own journal — see the Journal tab in the details panel.', 'Lock closed months in Transaction Locking.', 'Trial Balance, P&L and Balance Sheet are under Reports → Business Overview.']],
  ['Data', ['Import customers, suppliers, items, invoices, bills and journals from CSV.', 'Download a full backup from Settings → Backup & Restore.']],
].map(([h, ps]) => `<div class="sgroup"><h4>${h}</h4><ul style="margin:0;padding:10px 16px 14px 32px;line-height:1.8">${ps.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>`).join('')}</div>`));

/* ---------------- global search & assistant ---------------- */
function globalSearch() {
  const m = modal('Search', `<input class="in" id="gs" placeholder="Search documents, customers, items, accounts, reports, menus…"><div class="res mt" id="gsr" style="max-height:60vh;overflow:auto"></div>`, '', 'gsearch');
  const run = () => {
    const q = $('#gs', m).value.trim().toLowerCase(); if (!q) return $('#gsr', m).innerHTML = '<p class="muted sm">Type to search</p>';
    const out = [];
    NAV.flatMap(n => n.ch ? n.ch : n.href ? [[n.label, n.href]] : []).forEach(c => { if (c[0].toLowerCase().includes(q)) out.push([icon('chev'), c[0], 'Menu', c[1]]); });
    Object.values(REPORTS).forEach(r => { if (r.title.toLowerCase().includes(q)) out.push([icon('rep'), r.title, 'Report', '#/report/' + r.key]); });
    DB.data.customers.forEach(c => { if ((c.name + ' ' + (c.mobile || '')).toLowerCase().includes(q)) out.push([icon('user'), c.name, 'Customer', '#/customers/' + c.id]); });
    DB.data.suppliers.forEach(c => { if ((c.name + ' ' + (c.mobile || '')).toLowerCase().includes(q)) out.push([icon('user'), c.name, 'Supplier', '#/suppliers/' + c.id]); });
    DB.data.items.forEach(c => { if ((c.name + ' ' + (c.sku || '')).toLowerCase().includes(q)) out.push([icon('box'), c.name, 'Item', '#/items/' + c.id]); });
    DB.data.accounts.forEach(a => { if (a.name.toLowerCase().includes(q)) out.push([icon('acc'), a.name, 'Account', '#/report/accountLedger?acct=' + a.id]); });
    for (const k in DOCS) (DB.data[k] || []).forEach(d => { if (String(d.no || '').toLowerCase().includes(q) || String(d.ref || '').toLowerCase().includes(q)) out.push([icon('doc'), d.no, DOCS[k].one + ' · ' + U.fdate(d.date), `#/${k}?view_id=${d.id}`]); });
    $('#gsr', m).innerHTML = out.slice(0, 60).map(o => `<a href="${o[3]}" data-close>${o[0]}<span class="grow">${esc(o[1])}</span><small class="muted">${esc(o[2])}</small></a>`).join('') || '<p class="muted sm">No results</p>';
  };
  $('#gs', m).oninput = run; run();
  $('#gs', m).onkeydown = e => { if (e.key === 'Enter') { const a = $('#gsr a', m); if (a) { location.hash = a.getAttribute('href'); m.remove(); } } };
}
function assistant() {
  const facts = () => { const t = U.today(), p = plData({ from: U.fyStart(t), to: t }); return [['Net profit this year', U.cur(p.np)], ['Revenue this year', U.cur(p.s(p.inc))], ['Receivables', U.cur(U.sum(post('invoice'), d => Math.max(0, docBalance('invoice', d))))], ['Payables', U.cur(U.sum(post('bill'), d => Math.max(0, docBalance('bill', d))))], ['Cash & bank', U.cur(U.sum(bankAccounts(), a => accBalance(a.id)))], ['Overdue invoices', String(DB.data.invoice.filter(d => dueStatus('invoice', d) === 'Overdue').length)], ['Items below re-order level', String(DB.data.items.filter(i => i.type === 'Inventory' && U.num(i.reorder) > 0 && stockOf(i.id).qty <= U.num(i.reorder)).length)]]; };
  modal('Business snapshot', `<table class="g">${facts().map(f => `<tr><td>${esc(f[0])}</td><td class="num b">${esc(f[1])}</td></tr>`).join('')}</table><div class="row wrap mt"><a class="btn sm" data-close href="#/report/profitLoss">Profit & Loss</a><a class="btn sm" data-close href="#/report/arAging">AR Aging</a><a class="btn sm" data-close href="#/report/apAging">AP Aging</a><a class="btn sm" data-close href="#/report/valuation">Stock value</a></div>`);
}

/* ---------------- boot ---------------- */
(async function boot() {
  if (CLOUD()) await Cloud.start();
  DB.load();
  if (CLOUD()) { Cloud.afterLoad(); const cn = Cloud.acct?.company?.name; if (cn && S().org.name === 'My Company') S().org.name = cn; }
  document.documentElement.dir = S().lang && S().lang !== 'English' ? 'rtl' : 'ltr';
  if (S().lang !== 'English') document.documentElement.dir = 'ltr';
  let n = 0; try { n = runRecurring(); } catch (e) { console.error(e); }
  renderShell();
  window.addEventListener('hashchange', navigate);
  navigate();
  if (n) toast(n + ' recurring document(s) created');
})();
