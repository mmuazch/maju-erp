'use strict';
/* =========================================================
   Maju ERP — UI framework: shell, router, components,
   list engine, form engine, detail drawer, print templates
   ========================================================= */

/* ---------------- icons ---------------- */
const IC = {
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>', bank: '<path d="M3 10l9-6 9 6"/><path d="M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18"/>',
  sales: '<path d="M3 17l6-6 4 4 8-8"/><path d="M14 7h7v7"/>', cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.5 12h12L22 7H6"/>',
  proj: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M8 4v5"/>', acc: '<path d="M6 3h12v18H6z"/><path d="M9 7h6M9 11h6M9 15h3"/>',
  stock: '<path d="M3 7h18v13H3z"/><path d="M8 7V4h8v3"/><path d="M3 12h18"/>', tax: '<path d="M7 17L17 7"/><circle cx="7.5" cy="7.5" r="2.5"/><circle cx="16.5" cy="16.5" r="2.5"/>',
  rep: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h8M9 17h5"/>', ticket: '<path d="M3 8a2 2 0 002-2h14a2 2 0 002 2v2a2 2 0 000 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 000-4z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 114 2c-1 .6-1.5 1.2-1.5 2.5M12 17h.01"/>', book: '<path d="M4 4h7a3 3 0 013 3v13a2 2 0 00-2-2H4z"/><path d="M20 4h-7a3 3 0 00-3 3v13a2 2 0 012-2h8z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>', moon: '<path d="M21 13A9 9 0 1111 3a7 7 0 0010 10z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  lang: '<path d="M4 5h8M8 3v2M5 9c1.5 3 4 5 7 6M11 5c-1 4-3 7-6 9"/><path d="M13 21l4-9 4 9M14.5 18h5"/>', grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M17.5 14v7M14 17.5h7"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  bell: '<path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 01-3.4 0"/>', spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', filter: '<path d="M3 5h18l-7 8v6l-4 2v-8z"/>', edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>', trash: '<path d="M4 7h16M10 11v6M14 11v6M5 7l1 13h12l1-13M9 7V4h6v3"/>',
  dots: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', chev: '<path d="M9 6l6 6-6 6"/>', down: '<path d="M6 9l6 6 6-6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>', dl: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>', print: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M6 14h12v7H6z"/>',
  conv: '<path d="M4 7h13l-3-3M20 17H7l3 3"/>', pay: '<rect x="2" y="6" width="20" height="13" rx="2"/><path d="M2 10h20M6 15h4"/>', link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
  log: '<circle cx="6" cy="6" r="2"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="12" r="2"/><path d="M8 6h4a4 4 0 014 4v0M8 18h4a4 4 0 004-4"/>', doc: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6"/>', clip: '<path d="M21 11l-9 9a5 5 0 01-7-7l9-9a3.5 3.5 0 015 5l-9 9a2 2 0 01-3-3l8-8"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', ref: '<path d="M4 6h16M4 12h10M4 18h6"/>', serial: '<path d="M4 6h2M4 12h2M4 18h2M9 6h11M9 12h11M9 18h11"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
  check: '<path d="M5 12l5 5 9-10"/>', up: '<path d="M12 19V5M5 12l7-7 7 7"/>', dn: '<path d="M12 5v14M5 12l7 7 7-7"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>', users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c1-3.5 3.5-5 7-5s6 1.5 7 5"/><path d="M16 4a3.5 3.5 0 010 7M18 15c2 .6 3.4 2.2 4 5"/>',
  pin: '<path d="M12 17v5M5 17h14l-2-4V5h1V3H6v2h1v8z"/>', menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', imp: '<path d="M12 15V3M7 8l5-5 5 5M5 21h14"/>', copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 8V5a2 2 0 00-2-2H5a2 2 0 00-2 2v9a2 2 0 002 2h3"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>', ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>', truck: '<path d="M2 6h12v10H2zM14 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>', repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 013-3h15M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 01-3 3H3"/>',
};
const icon = (n, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24">${IC[n] || IC.doc}</svg>`;

/* ---------------- navigation ---------------- */
const NAV = [
  { label: 'Dashboards', icon: 'home', ch: [['Home', '#/dashboard'], ['Analytics', '#/analytics'], ['Management', '#/directors']] },
  { sec: 'Financial Operations' },
  { label: 'Items', icon: 'box', ch: [['Items', '#/items'], ['Items Price List', '#/priceLists'], ['Inventory Adjustments', '#/adjustment'], ['Inventory Consumption', '#/consumption']] },
  { label: 'Cash & Banks', icon: 'bank', href: '#/banks' },
  { label: 'Sales', icon: 'sales', ch: [['Customers', '#/customers'], ['Estimates', '#/estimate'], ['Sales Order', '#/salesOrder'], ['Delivery Notes', '#/deliveryNote'], ['Delivery Note Return', '#/dnReturn'], ['Invoices', '#/invoice'], ['Payments Received', '#/receipt'], ['Recurring Invoices', '#/recurringInvoice'], ['Sales Returns', '#/salesReturn'], ['Salesman', '#/salesmen']] },
  { label: 'Purchases', icon: 'cart', ch: [['Suppliers', '#/suppliers'], ['Expenses', '#/expense'], ['Recurring Expenses', '#/recurringExpense'], ['Purchase Requests', '#/purchaseRequest'], ['Purchase Orders', '#/purchaseOrder'], ['GRN', '#/grn'], ['Bills', '#/bill'], ['Recurring Bills', '#/recurringBill'], ['Payments Made', '#/payment'], ['Purchase Returns', '#/purchaseReturn']] },
  { sec: 'Business Operations' },
  { label: 'Project Management', icon: 'proj', ch: [['Projects', '#/projects'], ['BOM', '#/bom']] },
  { label: 'Accounts', icon: 'acc', ch: [['Journals', '#/journal'], ['Recurring Journals', '#/recurringJournal'], ['Chart of Accounts', '#/coa'], ['Transaction Locking', '#/locking'], ['Budget', '#/budgets']] },
  { label: 'Stock', icon: 'stock', ch: [['Demand', '#/demand'], ['Issue to location', '#/itl'], ['Receipt in location', '#/ril']] },
  { label: 'Taxation', icon: 'tax', ch: [['FBR Invoices', '#/fbrInvoices'], ['FBR Returns', '#/fbrReturns'], ['Sales Tax Return', '#/vatReturn'], ['Tax Payments', '#/vatPayment']] },
  { label: 'Reports', icon: 'rep', href: '#/reports' },
  { sec: 'Support' },
  { label: 'Tickets', icon: 'ticket', href: '#/tickets' },
  { label: 'Customer Support', icon: 'help', href: '#/tickets?new=1' },
  { label: 'Knowledge Base', icon: 'book', href: '#/help' },
];
function renderShell() {
  const s = S();
  if (!$('#app')) document.body.innerHTML = '<div id="app"></div><div id="toasts"></div><div id="modals"></div>';
  document.body.className = '';
  document.body.classList.toggle('dark', !!s.dark);
  document.body.classList.toggle('mini', !!s.miniSide);
  applyColor();
  $('#app').innerHTML = `
  <aside id="side"><div class="logo"><span class="mk">${esc(APP.name.split(' ').map(w => w[0]).join(''))}</span><div><b>${esc(APP.name)}</b><small>Cloud Accounting</small></div><button class="pin" id="pinBtn" title="Collapse menu">${icon('pin')}</button></div><nav id="nav"></nav></aside>
  <div id="wrap">
    <header id="top">
      <button class="tb menuBtn" id="menuBtn">${icon('menu')}</button>
      <div class="tsearch" id="gSearch">${icon('search')}<span>Search (Ctrl+/)</span></div>
      <div class="tbranch" id="brBtn" title="Switch branch">${icon('bank')}<span id="brName"></span></div>
      <button class="tb" id="darkBtn" title="Dark mode">${icon(s.dark ? 'sun' : 'moon')}</button>
      <button class="tb" id="langBtn" title="Language">${icon('lang')}</button>
      <button class="tb" id="appsBtn" title="Shortcuts">${icon('grid')}</button>
      <button class="tb" id="setBtn" title="Settings">${icon('gear')}</button>
      <button class="tb" id="bellBtn" title="Notifications">${icon('bell')}<span class="dot hide" id="bellDot"></span></button>
      <button class="tb" id="aiBtn" title="Assistant">${icon('spark')}</button>
      ${CLOUD() ? Cloud.barHtml() : ''}
      <div class="av" id="avBtn" title="${esc(curUser())}">${esc((curUser()[0] || 'A').toUpperCase())}</div>
    </header>
    <main id="main"></main>
    <div id="banner" class="hide"></div>
  </div>`;
  renderNav();
  $('#brName').textContent = (DB.data.branches.find(b => b.id === curBranch()) || DB.data.branches[0]).name;
  $('#menuBtn').onclick = () => document.body.classList.toggle('navopen');
  $('#pinBtn').onclick = () => { s.miniSide = !s.miniSide; document.body.classList.toggle('mini', s.miniSide); DB.save(); };
  $('#darkBtn').onclick = () => { s.dark = !s.dark; DB.save(); renderShell(); navigate(); };
  $('#langBtn').onclick = e => menu(e.currentTarget, ['English', 'Urdu', 'Arabic'].map(l => ({ label: l, on: s.lang === l, fn: () => { s.lang = l; DB.save(); document.documentElement.dir = l === 'English' ? 'ltr' : 'rtl'; toast('Language: ' + l + (l === 'English' ? '' : ' (menus stay in English for now)')); } })));
  $('#setBtn').onclick = () => go('#/settings');
  $('#gSearch').onclick = globalSearch;
  $('#brBtn').onclick = switchBranch;
  $('#bellBtn').onclick = e => notifications(e.currentTarget);
  $('#appsBtn').onclick = e => menu(e.currentTarget, [{ hd: 'Quick create' }, ...[['invoice', 'Invoice'], ['receipt', 'Payment Received'], ['bill', 'Bill'], ['payment', 'Payment Made'], ['expense', 'Expense'], ['journal', 'Journal'], ['estimate', 'Estimate']].map(([k, l]) => ({ label: 'New ' + l, icon: 'plus', fn: () => go('#/' + k + '/new') })), { hr: 1 }, { label: 'Import data', icon: 'imp', fn: () => go('#/import') }, { label: 'Document templates', icon: 'doc', fn: () => go('#/templates') }]);
  $('#aiBtn').onclick = assistant;
  $('#avBtn').onclick = e => menu(e.currentTarget, [{ hd: curUser() }, { label: 'User Profile', icon: 'user', fn: () => settingsDialog('profile') }, { label: 'Settings', icon: 'gear', fn: () => go('#/settings') }, { label: 'Subscription', icon: 'pay', fn: () => go(CLOUD() ? '#/account' : '#/subscription') }, ...(CLOUD() ? [{ hr: 1 }, { label: 'Sign out', icon: 'x', fn: () => Cloud.signOut() }] : [])]);
  if (CLOUD()) Cloud.renderBar();
  updateBell();
  document.onkeydown = e => { if ((e.ctrlKey || e.metaKey) && e.key === '/') { e.preventDefault(); globalSearch(); } };
}
function applyColor() { const c = S().colors?.primary || '#1081cf'; document.documentElement.style.setProperty('--pri', c); document.documentElement.style.setProperty('--pri2', shade(c, -18)); }
function shade(hex, p) { const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = (n >> 8) & 255, b = n & 255; const f = x => Math.max(0, Math.min(255, Math.round(x + x * p / 100))); return '#' + ((1 << 24) + (f(r) << 16) + (f(g) << 8) + f(b)).toString(16).slice(1); }
function renderNav() {
  const cur = location.hash.split('?')[0] || '#/dashboard', favs = S().favMenus || [];
  const isOn = h => cur === h || cur.startsWith(h + '/');
  $('#nav').innerHTML = NAV.map((n, i) => {
    if (n.sec) return `<div class="nsec">${esc(n.sec)}</div>`;
    if (n.href) return `<a class="nl ${isOn(n.href.split('?')[0]) ? 'on' : ''}" href="${n.href}">${icon(n.icon)}<span>${esc(n.label)}</span></a>`;
    const open = n.ch.some(c => isOn(c[1]));
    return `<div class="ng ${open ? 'open' : ''}"><button class="nl" data-g="${i}">${icon(n.icon)}<span>${esc(n.label)}</span><svg class="i chev" viewBox="0 0 24 24">${IC.chev}</svg></button>
      <div class="nsub">${n.ch.map(c => `<a class="nl ${isOn(c[1]) ? 'on' : ''}" href="${c[1]}"><span>${esc(c[0])}</span><button class="star ${favs.includes(c[1]) ? 'on' : ''}" data-fav="${c[1]}" title="Add to favorites">★</button></a>`).join('')}</div></div>`;
  }).join('');
  $$('#nav [data-g]').forEach(b => b.onclick = () => { if (document.body.classList.contains('mini')) { const n = NAV[b.dataset.g]; return go(n.ch[0][1]); } b.parentElement.classList.toggle('open'); });
  $$('#nav [data-fav]').forEach(b => b.onclick = e => { e.preventDefault(); e.stopPropagation(); const f = S().favMenus = S().favMenus || []; const h = b.dataset.fav; const i = f.indexOf(h); i >= 0 ? f.splice(i, 1) : f.push(h); DB.save(); b.classList.toggle('on'); toast(i >= 0 ? 'Removed from favorites' : 'Added to favorites'); });
}
function switchBranch() {
  const D = DB.data;
  const m = modal('Switch Branch', `<div class="feed">${D.branches.map(b => `<label class="opt" style="cursor:pointer"><span><b>${esc(b.name)}</b><br><small class="muted">${esc(b.address || b.code || '')}</small></span><input type="radio" name="br" value="${b.id}" ${b.id === curBranch() ? 'checked' : ''}></label>`).join('')}</div>`,
    `<button class="btn" onclick="go('#/settings');closeModal()">Manage branches</button><button class="btn pri" id="brOk">Switch</button>`);
  $('#brOk', m).onclick = () => { const v = $('input[name=br]:checked', m)?.value; if (v) { S().branch = v; DB.save(); closeModal(); renderShell(); navigate(); toast('Branch switched'); } };
}
function updateBell() {
  const n = overdueCount(); const d = $('#bellDot'); if (d) d.classList.toggle('hide', !n);
  const days = CLOUD() && Cloud.acct ? Cloud.acct.days_left : null; const b = $('#banner');
  if (b && days !== null && days <= 5) { b.classList.remove('hide'); b.innerHTML = `Your Subscription is going to end in ${days} day${days === 1 ? '' : 's'}. <a href="#/account" style="text-decoration:underline">Renew</a>`; }
}
function overdueCount() { try { return DB.data.invoice.filter(d => dueStatus('invoice', d) === 'Overdue').length + DB.data.bill.filter(d => dueStatus('bill', d) === 'Overdue').length; } catch (e) { return 0; } }
function notifications(el) {
  const inv = DB.data.invoice.filter(d => dueStatus('invoice', d) === 'Overdue'), bills = DB.data.bill.filter(d => dueStatus('bill', d) === 'Overdue');
  const low = DB.data.items.filter(i => i.type === 'Inventory' && U.num(i.reorder) > 0 && stockOf(i.id).qty <= U.num(i.reorder));
  menu(el, [{ hd: 'Notifications' },
    ...(inv.length ? [{ label: `${inv.length} overdue invoice(s)`, icon: 'alert', fn: () => go('#/invoice?view=Overdue') }] : []),
    ...(bills.length ? [{ label: `${bills.length} overdue bill(s)`, icon: 'alert', fn: () => go('#/bill?view=Overdue') }] : []),
    ...(low.length ? [{ label: `${low.length} item(s) at reorder level`, icon: 'box', fn: () => go('#/report/dangerLevel') }] : []),
    ...(!inv.length && !bills.length && !low.length ? [{ label: 'You are all caught up', icon: 'check' }] : [])]);
}

/* ---------------- router ---------------- */
const ROUTES = [];
function route(path, fn) { const keys = []; const re = new RegExp('^' + path.replace(/:(\w+)/g, (_, k) => (keys.push(k), '([^/]+)')) + '$'); ROUTES.push({ re, fn }); }
function go(h) { if (location.hash === h) navigate(); else location.hash = h; }
function qs() { const q = location.hash.split('?')[1] || ''; return Object.fromEntries(new URLSearchParams(q)); }
function setQs(o) { const [p] = location.hash.split('?'); const q = Object.assign(qs(), o); for (const k in q) if (q[k] === '' || q[k] == null) delete q[k]; const s = new URLSearchParams(q).toString(); history.replaceState(null, '', p + (s ? '?' + s : '')); }
let LEAVE = null;
function navigate() {
  closeDrawer(true); closePops();
  const [p] = (location.hash.slice(1) || '/dashboard').split('?');
  document.body.classList.remove('navopen');
  renderNav();
  window.scrollTo(0, 0);
  for (const r of ROUTES) { const m = p.match(r.re); if (m) { try { r.fn(...m.slice(1).map(decodeURIComponent), qs()); } catch (e) { console.error(e); page('Something went wrong', `<div class="card pad"><p>${esc(e.message)}</p><pre class="sm muted" style="white-space:pre-wrap">${esc(e.stack || '')}</pre></div>`); } return; } }
  page('Page not found', `<div class="card pad empty">This page does not exist. <a class="lnk" href="#/dashboard">Go home</a></div>`);
}
function page(title, html, actions = '', crumbs) {
  $('#main').innerHTML = (actions || crumbs ? `<div class="row mb" style="justify-content:space-between;flex-wrap:wrap"><h3>${esc(title)}</h3><div class="row">${actions || ''}</div></div>` : '') + html;
  document.title = `${title} · ${APP.name}`;
}

/* ---------------- toast / modal / confirm / menu ---------------- */
function toast(msg, kind = 'ok') { const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg; $('#toasts').appendChild(t); setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3000); }
function modal(title, body, foot = '', size = '') {
  const w = document.createElement('div'); w.className = 'mscrim';
  w.innerHTML = `<div class="modal ${size === true ? 'wide' : size}"><div class="mh"><h3>${esc(title)}</h3><button class="ib" data-close>${icon('x')}</button></div><div class="mb">${body}</div>${foot ? `<div class="mf">${foot}</div>` : ''}</div>`;
  $('#modals').appendChild(w);
  w.addEventListener('click', e => { if (e.target.closest('[data-close]')) w.remove(); });
  w.addEventListener('mousedown', e => { if (e.target === w) w._down = true; });
  w.addEventListener('mouseup', e => { if (e.target === w && w._down) w.remove(); w._down = false; });
  setTimeout(() => $('input:not([type=hidden]),select,textarea', w)?.focus(), 30);
  return w;
}
function closeModal() { const a = $$('#modals .mscrim'); a.length && a[a.length - 1].remove(); }
function confirmBox(msg, fn, label = 'Yes', danger = true) { const m = modal('Please confirm', `<p>${esc(msg)}</p>`, `<button class="btn" data-close>Cancel</button><button class="btn ${danger ? 'danger' : 'pri'}" id="cfOk">${esc(label)}</button>`); $('#cfOk', m).onclick = () => { m.remove(); fn(); }; }
function promptBox(title, fields, fn, okLabel = 'Save') {
  const m = modal(title, `<form class="grid2" id="pf">${fields.map(f => fieldHtml(f, f.value)).join('')}</form>`, `<button class="btn" data-close>Cancel</button><button class="btn pri" id="pfOk">${esc(okLabel)}</button>`);
  wireFields(m, fields);
  $('#pfOk', m).onclick = () => { const f = $('#pf', m); if (!f.reportValidity()) return; const v = readFields(m, fields); if (fn(v, m) !== false) m.remove(); };
  return m;
}
let POP = null;
function closePops() { $$('.pop,.cbox').forEach(p => p.remove()); POP = null; }
function menu(anchor, items, align = 'right') {
  closePops();
  const p = document.createElement('div'); p.className = 'pop';
  p.innerHTML = items.map((it, i) => it.hr ? '<hr>' : it.hd ? `<div class="hd">${esc(it.hd)}</div>` : `<button class="mi ${it.on ? 'on' : ''} ${it.danger ? 'danger' : ''}" data-i="${i}" ${it.disabled ? 'disabled' : ''}>${it.icon ? icon(it.icon) : ''}${esc(it.label)}</button>`).join('');
  document.body.appendChild(p);
  const r = anchor.getBoundingClientRect(); const pw = p.offsetWidth, ph = p.offsetHeight;
  let x = align === 'right' ? r.right - pw : r.left; x = Math.max(8, Math.min(x, innerWidth - pw - 8));
  let y = r.bottom + 4; if (y + ph > innerHeight - 8) y = Math.max(8, r.top - ph - 4);
  p.style.left = x + 'px'; p.style.top = y + 'px';
  p.onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const it = items[b.dataset.i]; closePops(); it.fn && it.fn(); };
  setTimeout(() => POP = p, 0);
  return p;
}
document.addEventListener('mousedown', e => { if (POP && !e.target.closest('.pop')) closePops(); if (!e.target.closest('.cbox') && !e.target.closest('.combo')) $$('.cbox').forEach(c => c.remove()); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('.pop,.cbox')) closePops(); else if ($('#modals .mscrim')) closeModal(); else closeDrawer(); } });

/* cloud.js compatibility helpers */
function badge(s) { const t = { Active: 'ok', Paid: 'ok', Trial: 'info', 'Due soon': 'warn', Blocked: 'bad', 'Switched off': 'grey' }[s] || 'grey'; return `<span class="chip ${t}">${esc(s)}</span>`; }
function table(cols, rows, opts = {}) {
  if (!rows.length) return `<div class="empty">${esc(opts.empty || 'No rows')}</div>`;
  return `<div class="grid-wrap"><table class="g"><thead><tr>${cols.map(c => `<th class="${c.cls || ''}">${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${cols.map(c => `<td class="${c.cls || ''}">${c.html ? c.html(r) : esc(c.get(r))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

/* ---------------- fields ---------------- */
/* field: {k, l, t: text|num|date|select|combo|textarea|check|radio|color|file|email|tel, req, opts:[[v,l]]|fn, ph, full, ro, hint, src: 'customers'|'suppliers'|'accounts'|... } */
const SRC = {
  customers: () => DB.data.customers.filter(c => c.active !== false).map(c => ({ v: c.id, l: c.name, s: c.mobile || '' })),
  suppliers: () => DB.data.suppliers.filter(c => c.active !== false).map(c => ({ v: c.id, l: c.name, s: c.mobile || '' })),
  accounts: () => leafAccounts().map(a => ({ v: a.id, l: a.name, s: a.type })),
  banks: () => bankAccounts().map(a => ({ v: a.id, l: a.name, s: a.type === 'CREDIT CARD' ? 'Credit card' : '' })),
  items: () => DB.data.items.filter(i => i.active !== false).map(i => ({ v: i.id, l: i.name, s: (i.sku || '') + (i.type === 'Inventory' ? ' · ' + U.qty(stockOf(i.id).qty) + ' ' + (i.unit || '') : '') })),
  saleItems: () => DB.data.items.filter(i => i.active !== false && i.sellable !== false).map(i => ({ v: i.id, l: i.name, s: (i.sku || '') + (i.type === 'Inventory' ? ' · ' + U.qty(stockOf(i.id).qty) : '') })),
  stockItems: () => DB.data.items.filter(i => i.active !== false && i.type === 'Inventory').map(i => ({ v: i.id, l: i.name, s: (i.sku || '') + ' · ' + U.qty(stockOf(i.id).qty) })),
  salesmen: () => DB.data.salesmen.filter(c => c.active !== false).map(c => ({ v: c.id, l: c.name })),
  projects: () => DB.data.projects.map(c => ({ v: c.id, l: c.name, s: c.no })),
  locations: () => DB.data.locations.map(c => ({ v: c.id, l: c.name })),
  branches: () => DB.data.branches.map(c => ({ v: c.id, l: c.name })),
  terms: () => DB.data.creditTerms.filter(t => t.active !== false).map(c => ({ v: c.id, l: c.name })),
  taxes: () => [{ v: '', l: '— No tax —' }].concat(DB.data.taxTypes.map(c => ({ v: c.id, l: c.title, s: c.rate + '%' }))),
  units: () => DB.data.units.map(c => ({ v: c.name, l: c.name })),
  categories: () => DB.data.categories.map(c => ({ v: c.id, l: c.name })),
  subCategories: () => DB.data.subCategories.map(c => ({ v: c.id, l: c.name })),
  brands: () => DB.data.brands.map(c => ({ v: c.id, l: c.name })),
  classes: () => DB.data.classes.map(c => ({ v: c.id, l: c.name })),
  methods: () => DB.data.paymentMethods.map(c => ({ v: c.name, l: c.name })),
  jtypes: () => DB.data.journalTypes.map(c => ({ v: c.id, l: c.name })),
  currencies: () => DB.data.currencies.map(c => ({ v: c.code, l: `${c.name} (${c.code})` })),
  adjReasons: () => DB.data.adjReasons.map(c => ({ v: c.name, l: c.name })),
  consReasons: () => DB.data.consReasons.map(c => ({ v: c.name, l: c.name })),
  provinces: () => ['Punjab', 'Sindh', 'Khyber Pakhtunkhwa', 'Balochistan', 'Islamabad Capital Territory', 'Gilgit-Baltistan', 'Azad Jammu & Kashmir'].map(v => ({ v, l: v })),
  amounts: () => ['Exclusive of Tax', 'Inclusive of Tax', 'Out of Scope of Tax'].map(v => ({ v, l: v })),
  employees: () => DB.data.salesmen.map(c => ({ v: c.id, l: c.name })),
};
const ADDNEW = { customers: () => quickParty('C'), suppliers: () => quickParty('S'), items: () => quickItem(), saleItems: () => quickItem(), stockItems: () => quickItem(), accounts: () => accountDialog(), projects: () => projectDialog(), salesmen: () => salesmanDialog(), locations: () => locationDialog(), terms: () => termDialog(), taxes: () => taxDialog() };
function optList(f) { if (f.src) return SRC[f.src](); const o = typeof f.opts === 'function' ? f.opts() : f.opts || []; return o.map(x => Array.isArray(x) ? { v: x[0], l: x[1] } : typeof x === 'object' ? x : { v: x, l: x }); }
function fieldHtml(f, v) {
  if (f.t === 'hidden') return '';
  const id = 'f_' + f.k, req = f.req ? ' <span class="req">*</span>' : '', cls = `fld ${f.full ? 'full' : ''} ${f.cls || ''}`, ro = f.ro ? 'readonly' : '';
  v = v ?? '';
  let inp;
  switch (f.t) {
    case 'textarea': inp = `<textarea id="${id}" data-k="${f.k}" rows="${f.rows || 3}" placeholder="${esc(f.ph || '')}" ${ro}>${esc(v)}</textarea>`; break;
    case 'select': inp = `<select id="${id}" data-k="${f.k}" ${f.req ? 'required' : ''} ${f.ro ? 'disabled' : ''}>${optList(f).map(o => `<option value="${esc(o.v)}" ${String(o.v) === String(v) ? 'selected' : ''}>${esc(o.l)}</option>`).join('')}</select>`; break;
    case 'combo': { const o = optList(f).find(o => String(o.v) === String(v)); inp = `<div class="combo"><input id="${id}" data-k="${f.k}" data-combo="1" data-v="${esc(v)}" value="${esc(o ? o.l : '')}" placeholder="${esc(f.ph || 'Select ' + f.l.toLowerCase())}" autocomplete="off" ${f.req ? 'required' : ''} ${ro}></div>`; break; }
    case 'check': return `<div class="${cls}"><label class="cb" style="margin-top:22px"><input type="checkbox" id="${id}" data-k="${f.k}" ${v ? 'checked' : ''} ${f.ro ? 'disabled' : ''}> ${esc(f.l)}</label>${f.hint ? `<span class="hint">${esc(f.hint)}</span>` : ''}</div>`;
    case 'radio': inp = `<div class="radios">${optList(f).map(o => `<label><input type="radio" name="${id}" data-k="${f.k}" value="${esc(o.v)}" ${String(o.v) === String(v) ? 'checked' : ''}> ${esc(o.l)}</label>`).join('')}</div>`; break;
    case 'num': inp = `<input id="${id}" data-k="${f.k}" type="text" inputmode="decimal" value="${esc(v)}" placeholder="${esc(f.ph || '')}" ${f.req ? 'required' : ''} ${ro}>`; break;
    case 'file': inp = `<input id="${id}" data-k="${f.k}" type="file" accept="${f.accept || 'image/*'}">${v ? `<img src="${esc(v)}" style="max-height:60px;max-width:160px;margin-top:6px;border-radius:6px">` : ''}`; break;
    case 'html': return `<div class="${cls}">${f.html}</div>`;
    default: inp = `<input id="${id}" data-k="${f.k}" type="${f.t || 'text'}" value="${esc(v)}" placeholder="${esc(f.ph || '')}" ${f.req ? 'required' : ''} ${ro} ${f.min !== undefined ? `min="${f.min}"` : ''}>`;
  }
  return `<div class="${cls}" ${f.show === false ? 'style="display:none"' : ''}><label for="${id}">${esc(f.l)}${req}</label>${inp}${f.hint ? `<span class="hint">${esc(f.hint)}</span>` : ''}</div>`;
}
function wireFields(root, fields, onChange) {
  fields.forEach(f => {
    const el = $(`[data-k="${f.k}"]`, root); if (!el) return;
    if (f.t === 'combo') combo(el, () => optList(f), (v) => { onChange && onChange(f.k, v); f.on && f.on(v, root); }, ADDNEW[f.src]);
    else if (f.t === 'file') el.onchange = () => { const file = el.files[0]; if (!file) return; if (file.size > 800 * 1024) { toast('File must be 800 KB or smaller', 'err'); el.value = ''; return; } const r = new FileReader(); r.onload = () => { el.dataset.val = r.result; onChange && onChange(f.k, r.result); }; r.readAsDataURL(file); };
    else if (f.t === 'radio') $$(`[data-k="${f.k}"]`, root).forEach(r => r.onchange = () => { onChange && onChange(f.k, r.value); f.on && f.on(r.value, root); });
    else el.addEventListener('change', () => { const v = f.t === 'check' ? el.checked : el.value; onChange && onChange(f.k, v); f.on && f.on(v, root); });
  });
}
function readFields(root, fields) {
  const o = {};
  fields.forEach(f => {
    if (f.t === 'html') return;
    if (f.t === 'radio') { o[f.k] = $(`[data-k="${f.k}"]:checked`, root)?.value ?? ''; return; }
    const el = $(`[data-k="${f.k}"]`, root); if (!el) return;
    if (f.t === 'check') o[f.k] = el.checked;
    else if (f.t === 'combo') o[f.k] = el.dataset.v || '';
    else if (f.t === 'num') o[f.k] = el.value === '' ? '' : U.num(el.value);
    else if (f.t === 'file') { if (el.dataset.val) o[f.k] = el.dataset.val; }
    else o[f.k] = el.value;
  });
  return o;
}
/* searchable combo */
function combo(input, getOpts, onPick, addNew) {
  let box = null, hl = 0, list = [];
  const show = (all) => {
    $$('.cbox').forEach(c => c !== box && c.remove());
    const q = all ? '' : input.value.trim().toLowerCase();
    list = getOpts().filter(o => !q || (o.l + ' ' + (o.s || '')).toLowerCase().includes(q)).slice(0, 200);
    if (!box) { box = document.createElement('div'); box.className = 'cbox'; document.body.appendChild(box); }
    hl = Math.max(0, Math.min(hl, list.length - 1));
    box.innerHTML = (list.length ? list.map((o, i) => `<div class="o ${i === hl ? 'hl' : ''}" data-i="${i}"><span>${esc(o.l)}</span>${o.s ? `<small>${esc(o.s)}</small>` : ''}</div>`).join('') : `<div class="none">No matches</div>`) + (addNew ? `<div class="o add" data-add="1">+ Add new</div>` : '');
    const r = input.getBoundingClientRect(); box.style.left = r.left + 'px'; box.style.width = Math.max(r.width, 240) + 'px';
    const h = Math.min(280, box.scrollHeight); box.style.top = (r.bottom + h + 4 > innerHeight ? r.top - h - 2 : r.bottom + 2) + 'px';
    box.onmousedown = e => { e.preventDefault(); const o = e.target.closest('.o'); if (!o) return; if (o.dataset.add) { close(); addNew(rec => { if (rec) pick({ v: rec.id, l: rec.name }); }); return; } pick(list[o.dataset.i]); };
  };
  const close = () => { box && box.remove(); box = null; };
  const pick = o => { input.value = o.l; input.dataset.v = o.v; close(); onPick && onPick(o.v, o); input.dispatchEvent(new Event('picked')); };
  input.addEventListener('focus', () => { if (!input.readOnly) { input.select(); show(true); } });
  input.addEventListener('click', () => { if (!input.readOnly && !box) show(true); });
  input.addEventListener('input', () => { hl = 0; show(false); });
  input.addEventListener('keydown', e => {
    if (!box) { if (e.key === 'ArrowDown') show(true); return; }
    if (e.key === 'ArrowDown') { hl = Math.min(hl + 1, list.length - 1); show(false); e.preventDefault(); }
    else if (e.key === 'ArrowUp') { hl = Math.max(hl - 1, 0); show(false); e.preventDefault(); }
    else if (e.key === 'Enter') { if (list[hl]) { pick(list[hl]); e.preventDefault(); } }
    else if (e.key === 'Escape' || e.key === 'Tab') { if (e.key === 'Tab' && list[hl] && input.value.trim()) pick(list[hl]); close(); }
  });
  input.addEventListener('blur', () => setTimeout(() => {
    if (!input.value.trim()) { if (input.dataset.v) { input.dataset.v = ''; onPick && onPick('', null); } }
    else { const o = getOpts().find(o => String(o.v) === String(input.dataset.v)); input.value = o ? o.l : ''; if (!o && input.dataset.v) { input.dataset.v = ''; onPick && onPick('', null); } }
    close();
  }, 150));
}

/* ---------------- drawer ---------------- */
let DRAWER = null;
function openDrawerEl(html, cls = '') {
  closeDrawer(true);
  const w = document.createElement('div'); w.className = 'scrim'; w.innerHTML = `<div class="drawer ${cls}">${html}</div>`;
  document.body.appendChild(w); DRAWER = w;
  w.addEventListener('mousedown', e => { if (e.target === w) closeDrawer(); });
  return w;
}
function closeDrawer(silent) { if (DRAWER) { DRAWER.remove(); DRAWER = null; if (!silent) setQs({ view_id: '' }); } }

/* ---------------- printing ---------------- */
function printHtml(html, title) {
  let a = $('#printArea'); if (!a) { a = document.createElement('div'); a.id = 'printArea'; document.body.appendChild(a); }
  a.innerHTML = html; const t = document.title; if (title) document.title = title;
  setTimeout(() => { window.print(); document.title = t; setTimeout(() => a.innerHTML = '', 500); }, 60);
}

/* ---------------- period presets ---------------- */
function periodRange(p) {
  const t = U.today(), y = t.slice(0, 4), m = t.slice(0, 7);
  const q = Math.floor((+t.slice(5, 7) - 1) / 3), qs0 = `${y}-${String(q * 3 + 1).padStart(2, '0')}-01`;
  const fy = U.fyStart(t);
  switch (p) {
    case 'Today': return [t, t];
    case 'Yesterday': { const d = U.addDays(t, -1); return [d, d]; }
    case 'This Week': { const d = new Date(t + 'T00:00:00Z'); const s = U.addDays(t, -((d.getUTCDay() + 6) % 7)); return [s, U.addDays(s, 6)]; }
    case 'This Month': return [m + '-01', U.monthEnd(t)];
    case 'Last Month': { const s = U.addMonths(m + '-01', -1); return [s, U.monthEnd(s)]; }
    case 'This Quarter': return [qs0, U.monthEnd(U.addMonths(qs0, 2))];
    case 'Last Quarter': { const s = U.addMonths(qs0, -3); return [s, U.monthEnd(U.addMonths(s, 2))]; }
    case 'This Year': return [fy, U.addDays(U.addMonths(fy, 12), -1)];
    case 'Last Year': { const s = U.addMonths(fy, -12); return [s, U.addDays(fy, -1)]; }
    case 'Year to Date': return [fy, t];
    default: return ['', ''];
  }
}
const PERIODS = ['All', 'Today', 'Yesterday', 'This Week', 'This Month', 'Last Month', 'This Quarter', 'Last Quarter', 'This Year', 'Last Year', 'Year to Date'];

/* =========================================================
   LIST ENGINE
   cfg: {k, title, rows(), cols[{h, v(r), html(r), num, cls, w, sortV}], kpis(rows), views[{l, f}], party, search(r),
         add(), open(r), edit(r), del(r), rowMenu(r), more[], dateK }
   ========================================================= */
function listPage(cfg) {
  const st = Object.assign({ view: cfg.views ? cfg.views[0].l : '', period: 'All', from: '', to: '', party: '', q: '', page: 0, size: 10, sort: '', dir: 1, sel: new Set(), kpiF: '' }, cfg.state || {});
  const q0 = qs(); if (q0.view) st.view = q0.view; if (q0.party) st.party = q0.party; if (q0.period) st.period = q0.period;
  const draw = () => {
    let rows = cfg.rows();
    const all = rows;
    const view = (cfg.views || []).find(v => v.l === st.view); if (view && view.f) rows = rows.filter(view.f);
    if (st.kpiF) { const kf = (cfg.kpis ? cfg.kpis(all) : []).find(k => k.label === st.kpiF); if (kf && kf.f) rows = rows.filter(kf.f); }
    if (st.period !== 'All' && cfg.dateK !== false) { const [a, b] = st.period === 'Custom' ? [st.from, st.to] : periodRange(st.period); rows = rows.filter(r => (!a || (r[cfg.dateK || 'date'] || '') >= a) && (!b || (r[cfg.dateK || 'date'] || '') <= b)); }
    if (st.party && cfg.party) rows = rows.filter(r => r[cfg.party === 'C' ? 'customerId' : 'supplierId'] === st.party);
    if (cfg.extraFilter && st.extra) rows = rows.filter(r => cfg.extraFilter.f(r, st.extra));
    if (st.q) { const q = st.q.toLowerCase(); rows = rows.filter(r => cfg.cols.some(c => String(c.v ? c.v(r) : '').toLowerCase().includes(q))); }
    if (st.sort !== '') { const c = cfg.cols[st.sort]; const g = c.sortV || c.v; rows = rows.slice().sort((a, b) => { const x = g(a), y = g(b); return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * st.dir; }); }
    else if (cfg.sortDefault !== false) rows = rows.slice().sort((a, b) => String(b[cfg.dateK || 'date'] || '').localeCompare(String(a[cfg.dateK || 'date'] || '')) || (b.createdAt || 0) - (a.createdAt || 0));
    const total = rows.length, pages = Math.max(1, Math.ceil(total / st.size)); st.page = Math.min(st.page, pages - 1);
    const shown = rows.slice(st.page * st.size, st.page * st.size + st.size);
    const kp = cfg.kpis ? cfg.kpis(all) : [];
    const sel = [...st.sel].filter(id => all.some(r => r.id === id));
    $('#main').innerHTML = `
      ${kp.length ? `<div class="kpis ${S().kpiCollapsed?.[cfg.k] ? 'collapsed' : ''}">${kp.map(k => `<div class="kpi" data-kpi="${esc(k.label)}" style="${st.kpiF === k.label ? 'background:var(--line2)' : ''}"><div class="ic t-${k.tone || 'pri'}">${icon(k.icon || 'target')}</div><div><b>${esc(k.value)}</b><small>${esc(k.label)}</small></div></div>`).join('')}<button class="tog" id="kTog" title="Show / hide">${icon(S().kpiCollapsed?.[cfg.k] ? 'down' : 'up')}</button></div>` : ''}
      <div class="card">
        <div class="lbar">
          <div class="ttl" id="vSel">${esc(cfg.views ? st.view : cfg.title)}${cfg.views ? icon('down') : ''}</div>
          ${cfg.dateK !== false && cfg.period !== false ? `<select class="f" id="per">${PERIODS.concat('Custom').map(p => `<option ${p === st.period ? 'selected' : ''}>${p}</option>`).join('')}</select>${st.period === 'Custom' ? `<input class="f" type="date" id="pf" value="${st.from}" style="min-width:130px"><input class="f" type="date" id="pt" value="${st.to}" style="min-width:130px">` : ''}` : ''}
          ${cfg.party ? `<div class="combo" style="min-width:200px"><input class="f" id="pty" style="width:100%" placeholder="Select ${cfg.party === 'C' ? 'Customer' : 'Supplier'}" data-v="${st.party}" value="${esc(partyName(cfg.party, st.party))}"></div>` : ''}
          ${cfg.extraFilter ? `<div class="combo" style="min-width:180px"><input class="f" id="xf" style="width:100%" placeholder="${esc(cfg.extraFilter.l)}" data-v="${esc(st.extra || '')}" value="${esc((cfg.extraFilter.opts().find(o => o.v === st.extra) || {}).l || '')}"></div>` : ''}
          <input class="f" id="qq" placeholder="Search…" value="${esc(st.q)}" style="min-width:160px">
          ${cfg.add ? `<button class="btn pri ic" id="addB" title="New">${icon('plus')}</button>` : ''}
          ${cfg.buttons || ''}
          ${(cfg.more || []).length ? `<button class="btn grey" id="moreB">More</button>` : ''}
        </div>
        ${sel.length && cfg.bulk ? `<div class="sel-bar">${sel.length} selected ${cfg.bulk.map((b, i) => `<button class="btn sm" data-bulk="${i}">${esc(b.l)}</button>`).join('')}<button class="btn sm ghost" id="selClr">Clear</button></div>` : ''}
        <div class="grid-wrap"><table class="g"><thead><tr>${cfg.bulk ? `<th class="ck"><input type="checkbox" id="ckAll" ${shown.length && shown.every(r => st.sel.has(r.id)) ? 'checked' : ''}></th>` : ''}${cfg.cols.map((c, i) => `<th class="${c.num ? 'num' : ''}" data-sort="${i}" style="${c.w ? 'width:' + c.w : ''}">${esc(c.h)}${st.sort === i ? (st.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('')}${cfg.noActions ? '' : '<th class="act">Actions</th>'}</tr></thead>
        <tbody>${shown.map(r => `<tr data-id="${r.id}">${cfg.bulk ? `<td class="ck"><input type="checkbox" data-ck="${r.id}" ${st.sel.has(r.id) ? 'checked' : ''}></td>` : ''}${cfg.cols.map(c => `<td class="${c.num ? 'num' : ''} ${c.cls || ''}">${c.html ? c.html(r) : esc(c.v(r))}</td>`).join('')}${cfg.noActions ? '' : `<td class="act">${cfg.edit ? `<button class="ib" data-edit="${r.id}" title="Edit">${icon('edit')}</button>` : ''}${cfg.del ? `<button class="ib" data-del="${r.id}" title="Delete">${icon('trash')}</button>` : ''}${cfg.rowMenu ? `<button class="ib" data-menu="${r.id}" title="More">${icon('dots')}</button>` : ''}</td>`}</tr>`).join('')}</tbody>
        ${cfg.foot ? `<tfoot><tr>${cfg.bulk ? '<td></td>' : ''}${cfg.cols.map(c => `<td class="${c.num ? 'num' : ''}">${c.foot ? esc(c.foot(rows)) : ''}</td>`).join('')}${cfg.noActions ? '' : '<td></td>'}</tr></tfoot>` : ''}
        </table>${!shown.length ? `<div class="empty">No results found.</div>` : ''}</div>
        <div class="pager">Rows per page: <select id="psz">${[10, 25, 50, 100, 500].map(n => `<option ${n === st.size ? 'selected' : ''}>${n}</option>`).join('')}</select>
          <span>${total ? st.page * st.size + 1 : 0}–${Math.min(total, (st.page + 1) * st.size)} of ${total}</span>
          <button class="ib" id="pPrev" ${st.page ? '' : 'disabled'}>‹</button><button class="ib" id="pNext" ${st.page < pages - 1 ? '' : 'disabled'}>›</button></div>
      </div>`;
    document.title = `${cfg.title} · ${APP.name}`;
    const M = $('#main');
    $$('[data-kpi]', M).forEach(e => e.onclick = () => { st.kpiF = st.kpiF === e.dataset.kpi ? '' : e.dataset.kpi; st.page = 0; draw(); });
    $('#kTog', M) && ($('#kTog', M).onclick = () => { const c = S().kpiCollapsed = S().kpiCollapsed || {}; c[cfg.k] = !c[cfg.k]; DB.save(); draw(); });
    if (cfg.views) $('#vSel', M).onclick = e => menu(e.currentTarget, cfg.views.map(v => ({ label: v.l, on: v.l === st.view, fn: () => { st.view = v.l; st.page = 0; setQs({ view: v.l }); draw(); } })), 'left');
    $('#per', M) && ($('#per', M).onchange = e => { st.period = e.target.value; st.page = 0; draw(); });
    $('#pf', M) && ($('#pf', M).onchange = e => { st.from = e.target.value; draw(); });
    $('#pt', M) && ($('#pt', M).onchange = e => { st.to = e.target.value; draw(); });
    if (cfg.party) combo($('#pty', M), SRC[cfg.party === 'C' ? 'customers' : 'suppliers'], v => { st.party = v; st.page = 0; draw(); });
    if (cfg.extraFilter) combo($('#xf', M), cfg.extraFilter.opts, v => { st.extra = v; st.page = 0; draw(); });
    const qq = $('#qq', M); qq.onkeydown = e => { if (e.key === 'Enter') { st.q = qq.value; st.page = 0; draw(); setTimeout(() => { const n = $('#qq'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }); } };
    qq.onblur = () => { if (qq.value !== st.q) { st.q = qq.value; st.page = 0; draw(); } };
    $('#addB', M) && ($('#addB', M).onclick = cfg.add);
    $('#moreB', M) && ($('#moreB', M).onclick = e => menu(e.currentTarget, cfg.more));
    cfg.wire && cfg.wire(M, draw);
    $$('[data-sort]', M).forEach(th => th.onclick = () => { const i = +th.dataset.sort; if (st.sort === i) st.dir = -st.dir; else { st.sort = i; st.dir = 1; } draw(); });
    $('#psz', M).onchange = e => { st.size = +e.target.value; st.page = 0; draw(); };
    $('#pPrev', M).onclick = () => { st.page--; draw(); }; $('#pNext', M).onclick = () => { st.page++; draw(); };
    $$('[data-edit]', M).forEach(b => b.onclick = e => { e.stopPropagation(); cfg.edit(all.find(r => r.id === b.dataset.edit)); });
    $$('[data-del]', M).forEach(b => b.onclick = e => { e.stopPropagation(); const r = all.find(r => r.id === b.dataset.del); confirmBox(`Delete ${r.no || r.name || 'this record'}? This cannot be undone.`, () => { cfg.del(r); draw(); }, 'Delete'); });
    $$('[data-menu]', M).forEach(b => b.onclick = e => { e.stopPropagation(); menu(b, cfg.rowMenu(all.find(r => r.id === b.dataset.menu), draw)); });
    $$('a[data-open]', M).forEach(a => a.onclick = e => { e.preventDefault(); e.stopPropagation(); cfg.open(all.find(r => r.id === a.dataset.open)); });
    $$('tbody tr', M).forEach(tr => tr.ondblclick = () => { const r = all.find(x => x.id === tr.dataset.id); r && (cfg.open || cfg.edit) && (cfg.open || cfg.edit)(r); });
    if (cfg.bulk) {
      $('#ckAll', M) && ($('#ckAll', M).onchange = e => { shown.forEach(r => e.target.checked ? st.sel.add(r.id) : st.sel.delete(r.id)); draw(); });
      $$('[data-ck]', M).forEach(c => c.onchange = () => { c.checked ? st.sel.add(c.dataset.ck) : st.sel.delete(c.dataset.ck); draw(); });
      $$('[data-bulk]', M).forEach(b => b.onclick = () => cfg.bulk[b.dataset.bulk].fn(sel.map(id => all.find(r => r.id === id)), () => { st.sel.clear(); draw(); }));
      $('#selClr', M) && ($('#selClr', M).onclick = () => { st.sel.clear(); draw(); });
    }
  };
  draw();
  return draw;
}
const chip = (label, tone) => `<span class="chip ${tone || STATUS_TONE[label] || 'grey'}">${esc(label)}</span>`;
const STATUS_TONE = { Paid: 'ok', Received: 'ok', Invoiced: 'ok', Billed: 'ok', Ordered: 'ok', Published: 'ok', Active: 'ok', Adjusted: 'ok', Completed: 'ok', Filed: 'ok', Synced: 'ok', Issued: 'ok', Demanded: 'ok', Accepted: 'ok',
  Overdue: 'bad', Void: 'grey', Draft: 'grey', Drafted: 'grey', Stopped: 'grey', 'In-Active': 'grey', Expired: 'bad', Declined: 'bad', 'Un-Synced': 'warn', 'Un-Filed': 'warn', 'Un-Published': 'warn', 'Un-Adjusted': 'warn',
  Pending: 'warn', 'Partially Paid': 'info', 'Partially Invoiced': 'info', 'Partially Billed': 'info', 'Partially Ordered': 'info', 'Partially Received': 'info', 'Partially Demanded': 'info', 'In-Progress': 'info', 'On Hold': 'warn', Planned: 'pri', Open: 'pri', Sent: 'pri', Closed: 'grey' };
