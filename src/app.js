(function () {
  'use strict';
  var E = InvoiceEngine;
  function $(id) { return document.getElementById(id); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------- suppliers, read from their own invoices ---------- */
  var AGENCIES = {
    lakshmi: { name: 'Lakshmi Agency', tagline: '', addr1: '59/29,Arunachalam 2nd Street', addr2: 'Nandeeswaran Temple, Arakkonam-631001',
      addr3: 'Ranipet Dist, Tamil Nadu', email: 'senthil.ajj@gmail.com', phone: '04177-233374', cell: '9442200277',
      gstin: '33JWBPS5979A1Z7', pan: 'JWBPS5979A', stateName: 'Tamil Nadu', qtyLabel: 'MT', startNo: '3017',
      bankName: 'IndusInd Bank', bankAc: '652000011731', bankIfsc: 'INDB0001340', bankBranch: 'Arakkonam',
      footer: 'Suppliers Of : Fly Ash & Raw Materials And Transport' },
    garuda: { name: 'Garuda Agency', tagline: '', addr1: 'No.59/29,Arunachalam 2nd Street', addr2: 'Arakkonam-631001',
      addr3: 'Ranipet Dist, Tamil Nadu', email: 'garudaagency.ajj@gmail.com', phone: '', cell: '9443263374',
      gstin: '33ABOHS5203A1ZI', pan: 'ABOHS5203A', stateName: 'Tamil Nadu', qtyLabel: 'MT', startNo: '239',
      bankName: 'IndusInd Bank', bankAc: '259499002299', bankIfsc: 'INDB0001340', bankBranch: 'Arakkonam', footer: '' },
    apr: { name: 'APR Fly Ash Bricks', tagline: '& Hollow Blocks Manufacturers', addr1: '21,Arunachalam 2nd Street', addr2: 'Sivan Koil Arakkonam-631001',
      addr3: 'Ranipet Dist, Tamil Nadu', email: 'apr.flyash@gmail.com', phone: '', cell: '9443263374',
      gstin: '33JYPPS2450J1ZU', pan: 'JYPPS2450J', stateName: 'Tamil Nadu', qtyLabel: 'MT', startNo: '2741',
      bankName: 'IndusInd Bank', bankAc: '250000200577', bankIfsc: 'INDB0001340', bankBranch: 'Arakkonam', footer: '' }
  };
  var AG_IDS = ['lakshmi', 'garuda', 'apr'];
  var BIZ_KEYS = Object.keys(AGENCIES.lakshmi);
  var SCAN_LOGOS = /*LOGOS*/{};
  var SCAN_SEALS = /*SEALS*/{};

  var DEFAULT_CUSTOMERS = [
    { name: 'Ramco Industries Limited', addr: 'Survey No 409,410,\nWinterpet, Ammanur Village,\nArakkonam, Ranipet-631005', pan: 'AAACR5284J', gstin: '33AAACR5284J1Z9' },
    { name: 'Lakshmi Agency', addr: '59/29, Arunachalam 2nd Street,\nArakkonam-631001', pan: 'JWBPS5979A', gstin: '33JWBPS5979A1Z7' },
    { name: 'Licon Building Solutions Private Limited', addr: '150/2A1, Gundalpatty Medu,\nNallanahalli Village, Dharmapuri,\nTamil Nadu-635205', pan: '', gstin: '33AAECL6923G1ZM' },
    { name: 'Aar Vee Traders', addr: 'Plot No 128, 4th Main Road,\n10th Cross Street,\nChennai-600037', pan: '', gstin: '33AHMPR1654E1ZD' },
    { name: 'Sree Sai Enterprises', addr: 'No 317, Kamban Street,\nArakonam, Ranipet District-631002', pan: '', gstin: '33BSWPS1625N1Z0' },
    { name: 'Renaatus Products Private Limited', addr: 'Sy No 51, Naidupeta,\nPalachuru Village, Pellakur Mandal,\nTirupati District, Andhra Pradesh-524421', pan: 'AAMCR9651F', gstin: '37AAMCR9651F1ZV' }
  ];
  /* Starting goods list. A blank gst means the source did not give a rate, so the page asks for it. */
  var DEFAULT_PRODUCTS = [
    { desc: 'Fine Fly Ash In Nellore', hsn: '26219000', rate: '1250', gst: '5' },
    { desc: 'Lime Stone Powder CaCO3 300 Mesh In Jumbo Bag', hsn: '25210090', rate: '4500', gst: '5' },
    { desc: 'Quartz Silica Powder 300 Mesh B-Grade In Bulker', hsn: '25061020', rate: '5100', gst: '5' },
    { desc: 'Quartz Silica Powder 300 Mesh B-Grade In Jumbo Bag', hsn: '25061020', rate: '5100', gst: '5' },
    { desc: 'Mineral Gypsum In Jumbo Bag', hsn: '25201010', rate: '6100', gst: '18' },
    { desc: 'Micro Silica Powder 400 Mesh In Jumbo Bag', hsn: '25061020', rate: '5000', gst: '5' },
    { desc: 'Bauxite Powder 300 Mesh In Bulker', hsn: '26060090', rate: '9500', gst: '18' },
    { desc: 'Bauxite Powder 300 Mesh In Jumbo Bag', hsn: '26060090', rate: '9500', gst: '18' },
    { desc: 'Acrylic Putty Paste 25KG Bag', hsn: '32149010', rate: '765', gst: '18' }
  ];
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  /* Carlito, the open font drawn to Calibri's letter widths, cut down to Latin text. The same data feeds the screen and the PDF. */
  var FONT_REG = '__FONT_REG__', FONT_BOLD = '__FONT_BOLD__';
  function newDoc(orient) {
    var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true, orientation: orient || 'portrait' });
    E.registerFonts(doc, FONT_REG, FONT_BOLD);
    return doc;
  }
  function loadScreenFonts() {
    if (!(window.FontFace && document.fonts)) return;
    [[FONT_REG, '400'], [FONT_BOLD, '700']].forEach(function (f) {
      try {
        new FontFace('Carlito', 'url(data:font/ttf;base64,' + f[0] + ')', { weight: f[1], style: 'normal' }).load()
          .then(function (face) { document.fonts.add(face); }, function () { /* falls back to Calibri or the system font */ });
      } catch (e) { /* same fallback */ }
    });
  }

  /* ---------- storage: this device first, the viewer's own Claude data when it can be written ---------- */
  var KEY = 'lakshmi-billing:', DRAFT = 'lakshmi-billing-draft', AGKEY = 'lakshmi-billing-agency';
  var docs = {}, remote = null, chains = {};
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) { /* storage off */ } }
  function loadLocal() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (k && k.indexOf(KEY) === 0) {
          try { var v = JSON.parse(localStorage.getItem(k)); if (v && typeof v === 'object') docs[k.slice(KEY.length)] = v; } catch (e) { /* skip bad entry */ }
        }
      }
    } catch (e) { /* storage off */ }
  }
  function putDoc(id, obj) {
    obj.updatedAt = Date.now();
    docs[id] = obj;
    var ok = lsSet(KEY + id, JSON.stringify(obj));
    pushRemote(id);
    return ok || !!remote;
  }
  function pushRemote(id) {
    gScheduleSync();
    if (!remote) return;
    chains[id] = (chains[id] || Promise.resolve()).then(function () {
      if (!remote || !docs[id]) return;
      return remote.doc(id).set(clone(docs[id]));
    }).then(function () { if (remote) setSync('synced'); }, function (e) {
      if (e && (e.code === 'invalid_argument' || e.code === 'revoked' || e.code === 'not_granted')) { remote = null; setSync('local'); }
      else setSync('retry');
    });
  }
  function withTimeout(p, ms) {
    return new Promise(function (res, rej) {
      var t = setTimeout(function () { rej(new Error('timeout')); }, ms);
      p.then(function (v) { clearTimeout(t); res(v); }, function (e) { clearTimeout(t); rej(e); });
    });
  }
  function setSync(s) {
    var msg = s === 'synced' ? 'Invoices and settings are saved to your Claude account and on this device.'
      : s === 'syncing' ? 'Checking your Claude account for saved invoices.'
      : s === 'retry' ? 'Saved on this device. The copy in your Claude account could not be updated just now.'
      : 'Invoices and settings are saved on this device only. Download a backup file to keep a copy or to move them to another device.';
    $('syncNote').textContent = msg;
    $('storeNote').textContent = msg;
  }
  async function initSync() {
    if (!(window.claude && typeof window.claude.use === 'function')) return;
    var db = null, user = null, uid = null, col = null, snap = null;
    try { var got = await Promise.all([window.claude.use('db'), window.claude.use('user')]); db = got[0]; user = got[1]; } catch (e) { return; }
    if (!db || !user) return;
    try { uid = await user.id(); } catch (e) { uid = null; }
    if (!uid) return;
    try { col = db.collection('data/users/' + uid); } catch (e) { return; }
    setSync('syncing');
    try { snap = await withTimeout(col.limit(1000).get(), 10000); } catch (e) { setSync('local'); return; }
    remote = col;
    var seen = {}, changed = false;
    snap.docs.forEach(function (d) {
      var data = d.data();
      if (!data) return;
      seen[d.id] = true;
      var loc = docs[d.id];
      if (!loc || (data.updatedAt || 0) > (loc.updatedAt || 0)) {
        docs[d.id] = clone(data); lsSet(KEY + d.id, JSON.stringify(docs[d.id])); changed = true;
      } else if ((loc.updatedAt || 0) > (data.updatedAt || 0)) pushRemote(d.id);
    });
    Object.keys(docs).forEach(function (id) { if (!seen[id] && docs[id].updatedAt) pushRemote(id); });
    setSync('synced');
    if (changed) afterDocsChanged();
  }

  /* ---------- data accessors ---------- */
  function agOf(inv) { return inv && AGENCIES[inv.agency] ? inv.agency : 'lakshmi'; }
  function bizOf(ag) {
    var d = AGENCIES[ag] || AGENCIES.lakshmi, saved = docs['biz-' + ag], b = {};
    if (!saved && ag === 'lakshmi' && docs.biz) { saved = clone(docs.biz); if (saved.startNo === '3009' || saved.startNo === '3016') delete saved.startNo; }
    saved = saved || {};
    var BANK_KEYS = ['bankName', 'bankAc', 'bankIfsc', 'bankBranch'];
    BIZ_KEYS.forEach(function (k) {
      var sv = saved[k];
      if (typeof sv === 'string' && (sv !== '' || BANK_KEYS.indexOf(k) === -1)) { b[k] = sv; } else { b[k] = d[k]; }
    });
    return b;
  }
  function imgDoc(kind, ag) { return docs['img-' + kind + '-' + ag] || (ag === 'lakshmi' ? docs['img-' + kind] : null) || null; }
  function imagesOf(ag) {
    var lg = imgDoc('logo', ag), se = imgDoc('seal', ag), si = imgDoc('sign', ag);
    var defSeal = SCAN_SEALS[ag] ? { data: SCAN_SEALS[ag].seal, w: SCAN_SEALS[ag].seal_w, h: SCAN_SEALS[ag].seal_h } : null;
    var defSign = SCAN_SEALS[ag] ? { data: SCAN_SEALS[ag].sign, w: SCAN_SEALS[ag].sign_w, h: SCAN_SEALS[ag].sign_h } : null;
    return { agency: ag, logo: lg && lg.custom ? (lg.data ? lg : null) : (SCAN_LOGOS[ag] || null), seal: (se && se.data) ? se : defSeal, sign: (si && si.data) ? si : defSign };
  }
  function invoices(ag) {
    return Object.keys(docs).filter(function (k) { return k.indexOf('inv-') === 0 && !docs[k].deleted && (!ag || agOf(docs[k]) === ag); })
      .map(function (k) { return docs[k]; });
  }
  function trailingNumber(s) { var m = /(\d+)\s*$/.exec(s || ''); return m ? parseInt(m[1], 10) : 0; }
  function nextNo(ag) {
    var mx = 0;
    invoices(ag).forEach(function (v) { mx = Math.max(mx, trailingNumber(v.no)); });
    return String(Math.max(mx + 1, parseInt(bizOf(ag).startNo, 10) || 1));
  }
  function today() {
    var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }
  function buyerOnly(b) { b = b || {}; return { name: b.name || '', addr: b.addr || '', gstin: b.gstin || '', pan: b.pan || '' }; }
  function buyerKey(b) { b = buyerOnly(b); return [E.proper(b.name), properLines(b.addr), b.gstin, b.pan].join('|').toUpperCase(); }
  function customers() {
    var map = {};
    DEFAULT_CUSTOMERS.forEach(function (c) { map[c.name.toUpperCase()] = c; });
    invoices().sort(function (a, b) { return (a.updatedAt || 0) - (b.updatedAt || 0); }).forEach(function (v) {
      if (v.buyer && v.buyer.name) map[v.buyer.name.trim().toUpperCase()] = v.buyer;
    });
    return map;
  }
  function lastBuyer(ag) {
    var list = invoices(ag).sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
    if (list.length && list[0].buyer) return buyerOnly(list[0].buyer);
    return buyerOnly(DEFAULT_CUSTOMERS[ag === 'apr' ? 1 : 0]);
  }
  function goods() { return docs.goods && Array.isArray(docs.goods.items) && docs.goods.items.length ? docs.goods.items : DEFAULT_PRODUCTS; }
  function products() {
    var map = {};
    goods().forEach(function (g) { if (g && g.desc) map[String(g.desc).trim().toUpperCase()] = g; });
    return map;
  }
  function listed(desc) { return products()[String(desc || '').trim().toUpperCase()] || null; }
  function blankItem() { return { desc: '', hsn: '', qty: '', rate: '', gst: '18' }; }
  function newInvoice(ag) {
    ag = AGENCIES[ag] ? ag : 'lakshmi';
    return { id: '', agency: ag, no: nextNo(ag), date: '', dcNo: '', poNo: '', poDate: '', vehicleNo: '', buyer: lastBuyer(ag),
      items: [blankItem()], taxMode: 'auto', schemesDisc: '', otherDisc: '', roundOff: true, copyLabel: '' };
  }
  function properLines(s) { return String(s || '').split(/\r?\n/).map(E.proper).filter(Boolean).join('\n'); }

  /* ---------- the invoice being edited ---------- */
  var cur, savedJson = '', touched = false, lastLayout = null, measure = null;
  function comparable(inv) {
    var c = clone(inv); delete c.updatedAt; delete c.copyLabel;
    c.agency = agOf(c);
    if (c.buyer) c.buyer = buyerOnly(c.buyer);
    return JSON.stringify(c);
  }
  function isDirty() { return comparable(cur) !== savedJson; }

  function v(id) { return $(id).value; }
  function readBuyer() {
    return { name: v('b-name').trim(), addr: v('b-addr'), gstin: v('b-gstin').trim().toUpperCase(), pan: v('b-pan').trim().toUpperCase() };
  }
  function writeBuyer(b) {
    b = b || {};
    $('b-name').value = E.proper(b.name || ''); $('b-addr').value = properLines(b.addr); $('b-gstin').value = b.gstin || ''; $('b-pan').value = b.pan || '';
  }
  function readForm() {
    cur.no = v('f-no').trim(); cur.date = v('f-date'); cur.dcNo = v('f-dc').trim();
    cur.vehicleNo = v('f-vehicle').trim().toUpperCase(); cur.poNo = v('f-po').trim(); cur.poDate = v('f-podate');
    cur.buyer = readBuyer();
    cur.items = Array.prototype.map.call(document.querySelectorAll('#items .item'), function (row) {
      var it = {};
      ['desc', 'hsn', 'qty', 'rate', 'gst'].forEach(function (k) { it[k] = row.querySelector('[data-k="' + k + '"]').value.trim(); });
      return it;
    });
    if (!cur.items.length) cur.items = [blankItem()];
    cur.taxMode = v('t-mode'); cur.schemesDisc = v('t-sd').trim(); cur.otherDisc = v('t-od').trim();
    cur.roundOff = $('t-ro').checked; cur.copyLabel = v('f-copy');
  }
  function fillForm() {
    cur.agency = agOf(cur);
    $('f-agency').value = cur.agency;
    $('f-no').value = cur.no || ''; $('f-date').value = cur.date || ''; $('f-dc').value = cur.dcNo || '';
    $('f-vehicle').value = cur.vehicleNo || ''; $('f-po').value = cur.poNo || ''; $('f-podate').value = cur.poDate || '';
    var b = cur.buyer || {};
    $('b-name').value = b.name || ''; $('b-addr').value = b.addr || ''; $('b-gstin').value = b.gstin || ''; $('b-pan').value = b.pan || '';
    $('t-mode').value = cur.taxMode || 'auto'; $('t-sd').value = cur.schemesDisc || ''; $('t-od').value = cur.otherDisc || '';
    $('t-ro').checked = cur.roundOff !== false; $('f-copy').value = cur.copyLabel || '';
    renderItems();
  }
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') n.textContent = attrs[k]; else if (k === 'class') n.className = attrs[k]; else n.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { n.appendChild(c); });
    return n;
  }
  function inputField(prefix, attr, label, k, i, value, extra) {
    var a = { id: prefix + k + '-' + i };
    a[attr] = k;
    Object.keys(extra || {}).forEach(function (x) { a[x] = extra[x]; });
    var inp = el('input', a);
    inp.value = value == null ? '' : value;
    return el('label', { class: 'f' }, [document.createTextNode(label + ' '), inp]);
  }
  function field(label, k, i, value, extra) { return inputField('it-', 'data-k', label, k, i, value, extra); }
  function renderItems() {
    var box = $('items');
    box.textContent = '';
    var qtyLabel = bizOf(cur.agency).qtyLabel || 'MT', ps = products();
    cur.items.forEach(function (it, i) {
      var rm = el('button', { type: 'button', class: 'btn small danger', 'data-rm': String(i), 'aria-label': 'Remove item ' + (i + 1), text: 'Remove' });
      if (cur.items.length === 1) rm.hidden = true;
      box.appendChild(el('div', { class: 'item' }, [
        el('div', { class: 'item-top' }, [field('Description of goods', 'desc', i, it.desc, { list: 'productList' }), rm]),
        el('div', { class: 'item-nums' }, [
          field('HSN code', 'hsn', i, it.hsn, { inputmode: 'numeric' }),
          field('Qty (' + qtyLabel + ')', 'qty', i, it.qty, { inputmode: 'decimal', pattern: '[0-9]*\\.?[0-9]*' }),
          field('Rate', 'rate', i, it.rate, { inputmode: 'decimal', pattern: '[0-9]*\\.?[0-9]*' }),
          field('GST %', 'gst', i, it.gst, { inputmode: 'decimal', list: 'gstList', pattern: '[0-9]*\\.?[0-9]*' })
        ]),
        el('div', { class: 'item-sum', id: 'it-sum-' + i })
      ]));
    });
  }
  function applyProduct(rowEl, p, all) { // listed goods always take the list rate; all = chosen from the dropdown
    if (!rowEl || !p) return;
    function inp(k) { return rowEl.querySelector('[data-k="' + k + '"]'); }
    if (all) inp('desc').value = E.proper(p.desc);
    if (p.hsn && (all || !inp('hsn').value.trim())) inp('hsn').value = p.hsn;
    if (p.rate) inp('rate').value = p.rate;
    var g = inp('gst');
    if (all || !g.value.trim() || g.value.trim() === '18') g.value = p.gst || '';
  }
  /* ---- custom customer dropdown helpers ---- */
  function custDropNames() {
    var cs = customers();
    return Object.keys(cs).map(function (k) { return E.proper(cs[k].name); });
  }
  function renderDrop(ul, names, filter) {
    ul.textContent = '';
    var q = (filter || '').toLowerCase();
    var list = q ? names.filter(function (n) { return n.toLowerCase().indexOf(q) !== -1; }) : names;
    if (!list.length) {
      var li = document.createElement('li');
      li.className = 'no-match'; li.textContent = 'No match'; ul.appendChild(li); return;
    }
    list.forEach(function (name) {
      var li = document.createElement('li');
      li.textContent = name;
      ul.appendChild(li);
    });
  }
  function wireCustDrop(inputId, btnId, dropId, onSelect) {
    var inp = $(inputId), btn = $(btnId), drop = $(dropId);
    if (!inp || !btn || !drop) return;
    var wrap = inp.closest('.cust-wrap');
    /* ▼ button always shows full list; typing filters */
    function openAll() { renderDrop(drop, custDropNames(), ''); drop.classList.add('open'); }
    function openFiltered() { renderDrop(drop, custDropNames(), inp.value); drop.classList.add('open'); }
    function close() { drop.classList.remove('open'); }

    btn.addEventListener('mousedown', function (e) {
      e.preventDefault(); /* keep focus on input */
      if (drop.classList.contains('open')) { close(); } else { openAll(); }
    });
    inp.addEventListener('input', function () { openFiltered(); });
    drop.addEventListener('mousedown', function (e) {
      var li = e.target.closest('li');
      if (!li || li.classList.contains('no-match')) return;
      e.preventDefault();
      inp.value = li.textContent;
      close();
      onSelect(li.textContent);
    });
    document.addEventListener('click', function (e) {
      if (!wrap.contains(e.target)) close();
    });
  }

  function fillLists() {
    var pl = $('productList'), ps = products();
    pl.textContent = '';
    Object.keys(ps).forEach(function (k) { pl.appendChild(el('option', { value: E.proper(ps[k].desc) })); });
  }
  function fillAgencySelects() {
    [['f-agency', ''], ['z-agency', ''], ['savedFilter', 'All Suppliers']].forEach(function (pair) {
      var sel = $(pair[0]), keep = sel.value;
      sel.textContent = '';
      if (pair[1]) sel.appendChild(el('option', { value: '', text: pair[1] }));
      AG_IDS.forEach(function (id) { sel.appendChild(el('option', { value: id, text: E.proper(bizOf(id).name) || id })); });
      if (keep && AGENCIES[keep]) sel.value = keep;
    });
    updateFilterColour();
  }
  function updateFilterColour() {
    var sel = $('savedFilter');
    if (!sel) return;
    sel.className = 'supplier-select ag-' + (sel.value || 'all');
  }

  /* ---------- preview and totals ---------- */
  function getMeasure() {
    if (measure) return measure;
    if (window.jspdf && window.jspdf.jsPDF) {
      measure = E.pdfMeasure(newDoc());
    } else {
      var cx = document.createElement('canvas').getContext('2d');
      measure = function (s, size, bold) {
        cx.font = (bold ? 'bold ' : '') + size + 'pt Carlito, Calibri, Arial, sans-serif';
        return cx.measureText(s).width * 25.4 / 96;
      };
    }
    return measure;
  }
  function row(dl, k, val, cls) {
    dl.appendChild(el('dt', { text: k, class: cls || '' }));
    dl.appendChild(el('dd', { text: val, class: cls || '' }));
  }
  function brand() {
    var b = bizOf(cur.agency), im = imagesOf(cur.agency);
    $('brandName').textContent = E.proper(b.name) || 'Billing';
    $('brandLogo').hidden = !im.logo;
    if (im.logo) $('brandLogo').src = im.logo.data;
  }
  function refresh() {
    readForm();
    var b = bizOf(cur.agency), im = imagesOf(cur.agency), ps = products();
    lastLayout = E.layout(cur, b, im, getMeasure());
    $('paper').innerHTML = E.toSVG(lastLayout);
    var c = lastLayout.totals, dl = $('totals');
    dl.textContent = '';
    row(dl, 'Amount', E.f2(c.amount));
    if (c.mode === 'intra') { row(dl, 'CGST', E.f2(c.cgst)); row(dl, 'SGST', E.f2(c.sgst)); } else row(dl, 'IGST', E.f2(c.igst));
    row(dl, 'Gross amount', E.f2(c.gross));
    if (c.sd) row(dl, 'Schemes disc', '-' + E.f2(c.sd));
    if (c.od) row(dl, 'Other disc', '-' + E.f2(c.od));
    if (c.ro) row(dl, 'Round off', E.f2(c.ro));
    row(dl, 'Net amount', 'Rs. ' + E.f2(c.net), 'net');
    cur.items.forEach(function (it, i) {
      var s = $('it-sum-' + i), r = $('it-rate-' + i);
      if (r) {
        var isListed = !!ps[it.desc.toUpperCase()];
        r.readOnly = isListed;
        r.title = isListed ? 'This rate comes from the goods list in Settings' : '';
      }
      if (!s) return;
      var amt = E.r2(E.num(it.qty) * E.num(it.rate)), tax = E.r2(amt * E.num(it.gst) / 100);
      s.textContent = amt ? 'Amount ' + E.f2(amt) + '  +  GST ' + E.f2(tax) + '  =  ' + E.f2(amt + tax) : '';
    });
    $('billTitle').textContent = 'Invoice ' + (cur.no || '');
    var st = $('billState'), dirty = isDirty();
    st.textContent = !cur.id ? 'Not saved yet' : dirty ? 'Unsaved changes' : 'Saved';
    st.className = 'pill' + (!cur.id || dirty ? ' dirty' : '');
    $('f-agency').disabled = !!cur.id;
    $('btnInvCN').style.display = cur.id ? '' : 'none';
    $('agencyHint').textContent = cur.id ? 'The supplier is fixed once an invoice is saved. Start a new invoice to bill from another supplier.'
      : 'Each supplier has its own letterhead, GSTIN and invoice numbers.';
    $('sealHint').textContent = (im.seal && im.sign) ? '' :
      'The seal and signature space above "For ' + E.proper(b.name) + '" is empty. Add them once under Settings and every invoice from this supplier carries them.';
    brand();
    updateLinks(c, b);
    if (touched) lsSet(DRAFT, JSON.stringify(cur));
  }
  var timer = null;
  function refreshSoon() { clearTimeout(timer); timer = setTimeout(refresh, 140); }

  function updateLinks(c, b) {
    var msg = 'Dear Sir/Madam,\n\nPlease find attached our invoice.\n\nInvoice No: ' + cur.no + '\nInvoice Date: ' + E.dateLong(cur.date) +
      '\nNet Amount: Rs. ' + E.f2(c.net) + '\n\nThank you,\n' + E.proper(b.name) + (b.cell ? '\nCell: ' + b.cell : '');
    $('aWa').href = 'https://api.whatsapp.com/send?text=' + encodeURIComponent(msg);
    $('aMail').href = 'mailto:?subject=' + encodeURIComponent('Invoice ' + cur.no + ' - ' + E.proper(b.name)) + '&body=' + encodeURIComponent(msg);
  }

  /* ---------- saving ---------- */
  function validate() {
    readForm();
    var errs = [], b = bizOf(cur.agency), c = E.compute(cur, b);
    if (!cur.no) errs.push('Enter the invoice number.');
    if (!cur.date) errs.push('Choose the invoice date.');
    if (!cur.buyer.name) errs.push('Enter the customer name.');
    if (!c.lines.length) errs.push('Add at least one item with a quantity and a rate.');
    else if (c.lines.some(function (l) { return !l.qty || !l.rate; })) errs.push('Every item needs a quantity and a rate.');
    if (cur.no && invoices(cur.agency).some(function (x) { return x.id !== cur.id && String(x.no).trim() === cur.no; }))
      errs.push('Invoice ' + cur.no + ' is already saved for ' + E.proper(b.name) + '. Use another number, or open that invoice from Saved Invoices.');
    cur.items.forEach(function (it, i) {
      if ((it.desc || it.qty || it.rate) && it.gst === '') errs.push('Enter the GST % for item ' + (i + 1) + (it.desc ? ' (' + E.proper(it.desc) + ').' : '.'));
    });
    if (lastLayout && lastLayout.overflow) errs.push('There are too many items to fit on one page. Remove some lines or move them to a second invoice.');
    return errs;
  }
  function showErrors(errs) {
    var box = $('errors');
    box.textContent = '';
    box.hidden = !errs.length;
    if (errs.length) { box.appendChild(el('ul', {}, errs.map(function (e) { return el('li', { text: e }); }))); box.scrollIntoView({ block: 'nearest' }); }
  }
  function saveCurrent(quiet) {
    var errs = validate();
    showErrors(errs);
    if (errs.length) return false;
    if (!cur.id) cur.id = Date.now().toString(36);
    var ok = putDoc('inv-' + cur.id, clone(cur));
    savedJson = comparable(cur);
    touched = false; lsDel(DRAFT);
    renderSaved(); fillLists(); refresh();
    if (!ok) toast('This browser would not store the invoice. Download the PDF now so you have a copy.');
    else if (!quiet) toast('Invoice ' + cur.no + ' saved.');
    return true;
  }
  function openInvoice(inv, asCopy) {
    cur = clone(inv);
    delete cur.updatedAt; delete cur.deleted;
    cur.agency = agOf(cur);
    if (asCopy) {
      cur.id = ''; cur.no = nextNo(cur.agency); cur.date = today(); cur.dcNo = ''; cur.vehicleNo = ''; savedJson = '';
      cur.items.forEach(function (it) { var p = listed(it.desc); if (p && p.rate) it.rate = p.rate; }); // a new invoice bills at today's rates
    } else savedJson = comparable(cur);
    touched = !!asCopy; lsDel(DRAFT);
    fillForm(); showErrors([]); refresh(); showView('bill');
  }
  function startNew() {
    cur = newInvoice(cur ? cur.agency : lsGet(AGKEY)); savedJson = ''; touched = false; lsDel(DRAFT);
    fillForm(); showErrors([]); refresh(); showView('bill');
  }
  function agencyChanged() {
    var old = cur.agency, nu = v('f-agency');
    if (cur.id || !AGENCIES[nu] || nu === old) { $('f-agency').value = old; return; }
    var untouchedBuyer = buyerKey(readBuyer()) === buyerKey(lastBuyer(old));
    cur.agency = nu;
    cur.no = nextNo(nu); $('f-no').value = cur.no;
    cur.date = ''; $('f-date').value = '';
    if (untouchedBuyer) writeBuyer(lastBuyer(nu));
    lsSet(AGKEY, nu);
    readForm(); renderItems();
  }

  /* ---------- PDF ---------- */
  function slug(s, n) { return String(s || '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, n); }
  function triggerDownload(filename, blob) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1000);
  }
  function buildPdfBlob() {
    var b = bizOf(cur.agency), doc = newDoc();
    var L = E.layout(cur, b, imagesOf(cur.agency), E.pdfMeasure(doc));
    E.toPDF(doc, L);
    doc.setProperties({ title: 'Invoice ' + cur.no, author: E.proper(b.name) });
    var mark = cur.copyLabel ? '-' + slug(cur.copyLabel, 20) : '';
    var filename = 'Invoice-' + slug(E.proper(b.name), 24) + '-' + slug(cur.no, 20) + '-' + slug(cur.buyer.name, 40) + mark + '.pdf';
    return { blob: doc.output('blob'), filename: filename };
  }
  async function downloadPdf() {
    if (!(window.jspdf && window.jspdf.jsPDF)) { toast('The PDF maker did not load. Check the internet connection and reload the page.'); return; }
    if (!saveCurrent(true)) return;
    var pf = buildPdfBlob();
    triggerDownload(pf.filename, pf.blob);
    toast('PDF ready. Print it, or attach it in WhatsApp or email.');
  }

  /* ---------- Google Drive + Gmail ---------- */
  var G_CLIENT_ID = '183776959919-hpm7gqgrcdn82o49qvhn94l2meiaq2ea.apps.googleusercontent.com';
  var G_SCOPES = 'https://www.googleapis.com/auth/drive.file https://www.googleapis.com/auth/gmail.compose';
  var gToken = null, gTokenClient = null, gDriveFileId = null, gSyncTimer = null;

  function gUpdateUI() {
    var on = !!gToken;
    if ($('btnGSignIn')) $('btnGSignIn').hidden = on;
    if ($('btnGReload')) $('btnGReload').hidden = !on;
    if ($('btnGSignOut')) $('btnGSignOut').hidden = !on;
    if (!on && $('gNote')) $('gNote').textContent = 'Sign in with Google to automatically sync all invoices across all your devices and send invoices via Gmail with PDF attached.';
  }
  function gSignIn() {
    if (!gTokenClient) { toast('Google services are loading, please try again in a moment.'); return; }
    gTokenClient.requestAccessToken({ prompt: gToken ? '' : 'consent' });
  }
  function gSignOut() {
    if (gToken && window.google && window.google.accounts) google.accounts.oauth2.revoke(gToken);
    gToken = null; gDriveFileId = null;
    lsDel('lakshmi-g-signin');
    gUpdateUI();
    toast('Signed out of Google.');
  }
  async function gApi(method, url, body, ctype) {
    if (!gToken) return null;
    var r = await fetch(url, {
      method: method,
      headers: Object.assign({ Authorization: 'Bearer ' + gToken }, ctype ? { 'Content-Type': ctype } : {}),
      body: body || undefined
    });
    if (r.status === 401) { gToken = null; lsDel('lakshmi-g-signin'); gUpdateUI(); toast('Google session expired. Please sign in again.'); return null; }
    return r;
  }
  async function gDriveFind() {
    var r = await gApi('GET', 'https://www.googleapis.com/drive/v3/files?q=name%3D%27lakshmi-billing-data.json%27+and+trashed%3Dfalse&fields=files(id)&spaces=drive');
    if (!r || !r.ok) return null;
    var d = await r.json();
    return d.files && d.files[0] ? d.files[0].id : null;
  }
  async function gDriveLoad() {
    if (!gToken) return;
    if ($('gNote')) $('gNote').textContent = 'Loading invoices from Google Drive…';
    try {
      var fid = gDriveFileId || await gDriveFind();
      if (!fid) {
        gDriveFileId = null;
        var localCount = Object.keys(docs).filter(function(k){ return k.indexOf('inv-')===0 && !docs[k].deleted; }).length;
        if (localCount > 0) {
          if ($('gNote')) $('gNote').textContent = '✓ Signed in. Uploading ' + localCount + ' local invoice(s) to Google Drive…';
        } else {
          if ($('gNote')) $('gNote').textContent = '✓ Signed in. No invoices found in Drive yet. To see invoices from another device, sign in with Google on that device first, then tap "Reload from Drive" here.';
        }
        gScheduleSync(); return;
      }
      gDriveFileId = fid;
      var r = await gApi('GET', 'https://www.googleapis.com/drive/v3/files/' + fid + '?alt=media');
      if (!r || !r.ok) { if ($('gNote')) $('gNote').textContent = '✓ Signed in. Could not read Drive file.'; return; }
      var data = await r.json();
      var changed = false, localOnly = false;
      Object.keys(data).forEach(function (k) {
        var rem = data[k], loc = docs[k];
        if (!loc || (rem.updatedAt || 0) > (loc.updatedAt || 0)) {
          docs[k] = rem; lsSet(KEY + k, JSON.stringify(rem)); changed = true;
        }
      });
      /* Push any local-only items back to Drive (bidirectional sync) */
      Object.keys(docs).forEach(function (k) {
        if (!data[k] && docs[k] && docs[k].updatedAt) localOnly = true;
      });
      if (localOnly) gScheduleSync();
      if ($('gNote')) $('gNote').textContent = '✓ Synced with Google Drive — ' + new Date().toLocaleTimeString();
      if (changed) { afterDocsChanged(); toast('Invoices updated from Google Drive.'); }
      else toast('Google Drive is up to date.');
    } catch (e) {
      console.error('gDriveLoad:', e);
      if ($('gNote')) $('gNote').textContent = '✓ Signed in. Drive load error — will retry on next save.';
    }
  }
  function gScheduleSync() {
    if (!gToken) return;
    clearTimeout(gSyncTimer);
    gSyncTimer = setTimeout(gDriveSave, 2500);
  }
  async function gDriveSave() {
    if (!gToken) return;
    var allDocs = {};
    Object.keys(docs).forEach(function (k) { allDocs[k] = docs[k]; });
    var body = JSON.stringify(allDocs);
    var bd = 'lk_bnd_' + Date.now();
    var meta = JSON.stringify({ name: 'lakshmi-billing-data.json', mimeType: 'application/json' });
    var mp = '--' + bd + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' + meta +
      '\r\n--' + bd + '\r\nContent-Type: application/json\r\n\r\n' + body + '\r\n--' + bd + '--';
    try {
      if (!gDriveFileId) gDriveFileId = await gDriveFind();
      var r;
      if (gDriveFileId) {
        r = await fetch('https://www.googleapis.com/upload/drive/v3/files/' + gDriveFileId + '?uploadType=multipart', {
          method: 'PATCH',
          headers: { Authorization: 'Bearer ' + gToken, 'Content-Type': 'multipart/related; boundary=' + bd },
          body: mp
        });
      } else {
        r = await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + gToken, 'Content-Type': 'multipart/related; boundary=' + bd },
          body: mp
        });
        if (r && r.ok) { var fd = await r.json(); gDriveFileId = fd.id; }
      }
      if (r && r.ok) {
        if ($('gNote')) $('gNote').textContent = '✓ Synced to Google Drive — ' + new Date().toLocaleTimeString();
      } else if (r && r.status === 401) { gToken = null; lsDel('lakshmi-g-signin'); gUpdateUI(); }
    } catch (e) { console.error('gDriveSave:', e); }
  }

  async function gmailCompose() {
    if (!saveCurrent(true)) return;
    if (!(window.jspdf && window.jspdf.jsPDF)) { toast('PDF maker not loaded. Try refreshing the page.'); return; }
    toast('Creating Gmail draft with PDF…');
    var pf = buildPdfBlob();
    var b64pdf = await new Promise(function (res) {
      var fr = new FileReader();
      fr.onload = function (e) { res(e.target.result.split(',')[1]); };
      fr.readAsDataURL(pf.blob);
    });
    var c = lastLayout ? lastLayout.totals : {};
    var b = bizOf(cur.agency);
    var msg = 'Dear Sir/Madam,\n\nPlease find attached our invoice.\n\nInvoice No: ' + cur.no +
      '\nInvoice Date: ' + E.dateLong(cur.date) + '\nNet Amount: Rs. ' + E.f2(c.net) +
      '\n\nThank you,\n' + E.proper(b.name) + (b.cell ? '\nCell: ' + b.cell : '');
    var subj = 'Invoice ' + cur.no + ' - ' + E.proper(b.name);
    var to = (cur.buyer && cur.buyer.email) || '';
    var bd2 = 'lk_mail_' + Date.now();
    var encSubj;
    try { encSubj = '=?UTF-8?B?' + btoa(unescape(encodeURIComponent(subj))) + '?='; } catch (e) { encSubj = subj; }
    var emailRaw = [
      'MIME-Version: 1.0',
      to ? 'To: ' + to : '',
      'Subject: ' + encSubj,
      'Content-Type: multipart/mixed; boundary="' + bd2 + '"',
      '',
      '--' + bd2,
      'Content-Type: text/plain; charset=UTF-8',
      '',
      msg,
      '',
      '--' + bd2,
      'Content-Type: application/pdf',
      'Content-Transfer-Encoding: base64',
      'Content-Disposition: attachment; filename="' + pf.filename + '"',
      '',
      b64pdf,
      '--' + bd2 + '--'
    ].filter(function (l) { return l !== null; }).join('\r\n');
    var raw;
    try { raw = btoa(unescape(encodeURIComponent(emailRaw))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
    catch (e) { toast('Could not encode email. Try the Email link.'); return; }
    try {
      var r = await fetch('https://gmail.googleapis.com/gmail/v1/users/me/drafts', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + gToken, 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: { raw: raw } })
      });
      if (r && r.ok) {
        window.open('https://mail.google.com/mail/#drafts', '_blank');
        toast('Gmail draft created with PDF. Open Gmail Drafts to review and send.');
      } else if (r && r.status === 401) {
        gToken = null; lsDel('lakshmi-g-signin'); gUpdateUI();
        toast('Google session expired. Please sign in again.');
      } else {
        toast('Could not create Gmail draft. Using email link instead.');
        window.open($('aMail').href, '_blank');
      }
    } catch (e) {
      console.error('gmailCompose:', e);
      toast('Gmail error. Using email link instead.');
      window.open($('aMail').href, '_blank');
    }
  }

  function showGSignInModal() {
    var m = $('gSignInModal');
    if (!m) return;
    m.style.display = 'flex';
    var btnSign = $('btnGSignInModal');
    var btnSkip = $('btnGSignInSkip');
    function closeModal() { m.style.display = 'none'; }
    if (btnSign) btnSign.onclick = function () { closeModal(); gSignIn(); };
    if (btnSkip) btnSkip.onclick = function () {
      lsSet('lakshmi-g-skip', '1');
      closeModal();
    };
    m.onclick = function (e) { if (e.target === m) closeModal(); };
  }

  function initGoogle() {
    if (!(window.google && window.google.accounts && window.google.accounts.oauth2)) {
      setTimeout(initGoogle, 800); return;
    }
    gTokenClient = google.accounts.oauth2.initTokenClient({
      client_id: G_CLIENT_ID,
      scope: G_SCOPES,
      callback: function (resp) {
        if (resp.error) { toast('Google sign-in failed: ' + resp.error); return; }
        gToken = resp.access_token;
        lsDel('lakshmi-g-skip');
        lsSet('lakshmi-g-signin', '1');
        gUpdateUI();
        gDriveLoad();
      }
    });
    gUpdateUI();
    if (lsGet('lakshmi-g-signin') === '1') {
      gTokenClient.requestAccessToken({ prompt: '' });
    } else if (!lsGet('lakshmi-g-skip')) {
      /* First open — show sign-in prompt after a short delay */
      setTimeout(showGSignInModal, 1200);
    }
  }
  initGoogle();

  /* ---------- saved list ---------- */
  function confirmClick(btn, question, fn) {
    if (btn.dataset.armed === '1') { fn(); return; }
    var old = btn.textContent;
    btn.dataset.armed = '1'; btn.textContent = question;
    setTimeout(function () { btn.dataset.armed = ''; btn.textContent = old; }, 4000);
  }
  function renderSaved() {
    var all = invoices(), filter = $('savedFilter').value;
    var list = (filter ? invoices(filter) : all).sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
    var box = $('savedList');
    box.textContent = '';
    $('savedCount').textContent = all.length ? '(' + all.length + ')' : '';
    if (!list.length) {
      box.appendChild(el('div', { class: 'empty', text: all.length ? 'No saved invoices for this supplier yet.'
        : 'No invoices saved yet. Fill in the Invoice tab and choose Save Invoice or Download PDF.' }));
      return;
    }
    list.forEach(function (inv) {
      var b = bizOf(agOf(inv)), c = E.compute(inv, b);
      var open = el('button', { type: 'button', class: 'btn small', text: 'Open' });
      var copy = el('button', { type: 'button', class: 'btn small', text: 'Copy to new' });
      var cn = el('button', { type: 'button', class: 'btn small cn-btn', text: '+ Credit Note' });
      var del = el('button', { type: 'button', class: 'btn small danger', text: 'Delete' });
      open.addEventListener('click', function () { openInvoice(inv, false); });
      copy.addEventListener('click', function () { openInvoice(inv, true); });
      cn.addEventListener('click', function () {
        /* Pre-fill a new credit note from this invoice */
        curCN = newCN(inv.agency || agOf(inv));
        curCN.origInvNo = String(inv.no);
        curCN.origInvDate = inv.date || '';
        curCN.buyer = inv.buyer ? JSON.parse(JSON.stringify(inv.buyer)) : {};
        curCN.items = (inv.items || [blankItem()]).map(function (it) {
          return { desc: it.desc || '', hsn: it.hsn || '', qty: it.qty || '', rate: it.rate || '', gst: it.gst || '' };
        });
        if (!curCN.items.length) curCN.items = [blankItem()];
        curCN.taxMode = inv.taxMode || 'auto';
        curCN.roundOff = inv.roundOff !== false;
        savedCNJson = '';
        fillCNForm();
        showView('cn');
        window.scrollTo(0, 0);
        toast('Credit note started for Invoice #' + inv.no + '.');
      });
      del.addEventListener('click', function () {
        confirmClick(del, 'Delete for good?', function () {
          putDoc('inv-' + inv.id, { id: inv.id, deleted: true });
          if (cur.id === inv.id) { cur.id = ''; savedJson = ''; refresh(); }
          renderSaved(); toast('Invoice ' + inv.no + ' deleted.');
        });
      });
      box.appendChild(el('div', { class: 'saved-row' }, [
        el('div', {}, [
          el('div', { class: 't', text: E.proper(b.name) + '  ·  No. ' + inv.no + '  ·  ' + E.dateLong(inv.date) }),
          el('div', { class: 's', text: 'To ' + E.proper((inv.buyer && inv.buyer.name) || '') })
        ]),
        el('div', { class: 'amt', text: 'Rs. ' + E.f2(c.net) }),
        el('div', { class: 'ops full' }, [open, copy, cn, del])
      ]));
    });
  }

  /* ---------- supplier details ---------- */
  var settingsAg = 'lakshmi';
  function fillBiz() {
    var b = bizOf(settingsAg), im = imagesOf(settingsAg), lg = imgDoc('logo', settingsAg);
    $('z-agency').value = settingsAg;
    BIZ_KEYS.forEach(function (k) { var i = $('z-' + k); if (i && document.activeElement !== i) i.value = b[k]; });
    ['logo', 'seal', 'sign'].forEach(function (k) {
      var th = $('th-' + k); th.textContent = '';
      if (im[k]) th.appendChild(el('img', { src: im[k].data, alt: k + ' preview' })); else th.textContent = 'Not added';
    });
    $('rm-seal').hidden = !im.seal; $('rm-sign').hidden = !im.sign;
    $('rs-logo').hidden = !(lg && lg.custom && SCAN_LOGOS[settingsAg]);
    brand();
  }
  var bizTimer = null;
  function saveBizNow() {
    if (!bizTimer) return;
    clearTimeout(bizTimer); bizTimer = null;
    var b = {};
    BIZ_KEYS.forEach(function (k) { var i = $('z-' + k); b[k] = i ? i.value.trim() : AGENCIES[settingsAg][k]; });
    b.gstin = b.gstin.toUpperCase(); b.pan = b.pan.toUpperCase(); b.bankIfsc = b.bankIfsc.toUpperCase();
    var ok = putDoc('biz-' + settingsAg, b);
    $('bizState').textContent = ok ? 'Saved' : 'Not stored'; $('bizState').className = 'pill' + (ok ? '' : ' dirty');
    if (!cur.id && !touched && cur.agency === settingsAg) { cur.no = nextNo(cur.agency); $('f-no').value = cur.no; }
    fillAgencySelects(); $('f-agency').value = cur.agency; $('z-agency').value = settingsAg;
    readForm(); renderItems(); refresh(); renderSaved();
  }
  function bizChanged() {
    $('bizState').textContent = 'Saving'; $('bizState').className = 'pill dirty';
    clearTimeout(bizTimer);
    bizTimer = setTimeout(saveBizNow, 450);
  }

  function knock(cv) { // make the paper transparent and trim to the ink
    var w = cv.width, h = cv.height, cx = cv.getContext('2d'), id = cx.getImageData(0, 0, w, h), d = id.data;
    var sum = 0, n = 0;
    function samp(x, y) { var i = (y * w + x) * 4; if (d[i + 3] < 10) return; sum += Math.min(d[i], d[i + 1], d[i + 2]); n++; }
    for (var x = 0; x < w; x += 2) { samp(x, 0); samp(x, h - 1); }
    for (var y = 0; y < h; y += 2) { samp(0, y); samp(w - 1, y); }
    var bg = n ? sum / n : 255, keep = !n || bg < 120; // already transparent, or a dark background: leave pixels alone
    var hi = bg - 22, lo = bg - 75, x0 = w, y0 = h, x1 = -1, y1 = -1;
    for (var p = 0; p < w * h; p++) {
      var i = p * 4, a = d[i + 3];
      if (!keep) {
        var m = Math.min(d[i], d[i + 1], d[i + 2]);
        if (m >= hi) a = 0; else if (m > lo) a = Math.round(a * (hi - m) / (hi - lo));
        d[i + 3] = a;
      }
      if (a > 40) { var px = p % w, py = (p - px) / w; if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py; }
    }
    cx.putImageData(id, 0, 0);
    if (x1 < 0) return cv;
    x0 = Math.max(0, x0 - 4); y0 = Math.max(0, y0 - 4); x1 = Math.min(w - 1, x1 + 4); y1 = Math.min(h - 1, y1 + 4);
    var out = document.createElement('canvas');
    out.width = x1 - x0 + 1; out.height = y1 - y0 + 1;
    out.getContext('2d').drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  }
  function shrink(img, doKnock) {
    var max = 700, out = null;
    for (var t = 0; t < 5; t++) {
      var k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      var cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.naturalWidth * k)); cv.height = Math.max(1, Math.round(img.naturalHeight * k));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      if (doKnock) cv = knock(cv);
      out = { data: cv.toDataURL('image/png'), w: cv.width, h: cv.height };
      if (out.data.length < 170000) return out;
      max = Math.round(max * 0.72);
    }
    return out;
  }
  function loadImage(file, doKnock) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onerror = function () { rej(new Error('read')); };
      fr.onload = function () {
        var img = new Image();
        img.onerror = function () { rej(new Error('decode')); };
        img.onload = function () { try { res(shrink(img, doKnock)); } catch (e) { rej(e); } };
        img.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function bindUpload(kind) {
    $('up-' + kind).addEventListener('change', function (ev) {
      var file = ev.target.files && ev.target.files[0], ag = settingsAg;
      ev.target.value = '';
      if (!file) return;
      loadImage(file, kind !== 'logo' && $('knock').checked).then(function (im) {
        im.custom = true;
        var ok = putDoc('img-' + kind + '-' + ag, im);
        fillBiz(); refresh();
        toast(ok ? 'Added. It now appears on every invoice from ' + E.proper(bizOf(ag).name) + '.' : 'Added for now, but this browser would not store it.');
      }, function () { toast('That file could not be read as a picture. Try a JPG or PNG photo.'); });
    });
  }

  /* ---------- goods and rates, behind a password ---------- */
  var unlocked = false, editList = null;
  function hasPw() { return !!(docs.lock && docs.lock.hash); }
  function toHex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function weakHash(s) {
    var h1 = 0x811c9dc5, h2 = 5381;
    for (var i = 0; i < s.length; i++) { var c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 16777619); h2 = (Math.imul(h2, 33) + c) | 0; }
    return 'w' + (h1 >>> 0).toString(16) + (h2 >>> 0).toString(16);
  }
  function hashPw(pw, salt) {
    var s = salt + ':' + pw;
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      try {
        return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)).then(function (b) { return 's' + toHex(b); }, function () { return weakHash(s); });
      } catch (e) { /* fall through */ }
    }
    return Promise.resolve(weakHash(s));
  }
  function checkPw(pw) {
    var L = docs.lock;
    if (!L || !L.hash) return Promise.resolve(false);
    if (L.hash.charAt(0) === 'w') return Promise.resolve(weakHash(L.salt + ':' + pw) === L.hash);
    return hashPw(pw, L.salt).then(function (h) { return h === L.hash; });
  }
  function randomSalt() {
    try { var a = new Uint8Array(8); window.crypto.getRandomValues(a); return toHex(a); } catch (e) { return Math.random().toString(16).slice(2) + Date.now().toString(16); }
  }
  function pwField(id, label) {
    return el('label', { class: 'f' }, [document.createTextNode(label + ' '), el('input', { id: id, type: 'password', autocomplete: 'off' })]);
  }
  function newPwValue() {
    var a = $('pw-new').value, b = $('pw-new2').value;
    if (a.length < 4) { toast('Use at least 4 characters for the password.'); return null; }
    if (a !== b) { toast('The two passwords do not match.'); return null; }
    return a;
  }
  function storePw(pw) {
    var salt = randomSalt();
    return hashPw(pw, salt).then(function (h) { return putDoc('lock', { salt: salt, hash: h }); });
  }
  function openEditor() { unlocked = true; editList = clone(goods()); renderGoods(); }
  function setPassword() {
    var pw = newPwValue(); if (!pw) return;
    storePw(pw).then(function () { openEditor(); toast('Password set. You can change the rates now.'); });
  }
  function changePassword() {
    var pw = newPwValue(); if (!pw) return;
    readEditor();
    storePw(pw).then(function () { renderGoods(); toast('Password changed.'); });
  }
  function unlock() {
    checkPw($('pw-cur').value).then(function (ok) {
      if (!ok) { toast('Wrong password.'); $('pw-cur').value = ''; return; }
      openEditor();
    });
  }
  function gfield(label, k, i, value, extra) { return inputField('g-', 'data-g', label, k, i, value, extra); }
  function readEditor() {
    if (!unlocked) return;
    editList = Array.prototype.map.call(document.querySelectorAll('#goodsBox .item'), function (rowEl) {
      var g = {};
      ['desc', 'hsn', 'rate', 'gst'].forEach(function (k) { g[k] = rowEl.querySelector('[data-g="' + k + '"]').value.trim(); });
      return g;
    });
  }
  function renderGoods() {
    var box = $('goodsBox'), lock = $('lockBox');
    box.textContent = ''; lock.textContent = '';
    if (!unlocked) {
      var body = el('tbody', {}, goods().map(function (g) {
        return el('tr', {}, [el('td', { text: E.proper(g.desc) }), el('td', { text: g.hsn || '' }),
          el('td', { class: 'r', text: g.rate || '' }), el('td', { class: 'r', text: g.gst === '' || g.gst == null ? 'Not set' : String(g.gst) })]);
      }));
      box.appendChild(el('div', { class: 'gwrap' }, [el('table', { class: 'gtable' }, [
        el('thead', {}, [el('tr', {}, [el('th', { text: 'Goods' }), el('th', { text: 'HSN' }), el('th', { class: 'r', text: 'Rate' }), el('th', { class: 'r', text: 'GST %' })])]), body])]));
      if (!hasPw()) {
        var bSet = el('button', { type: 'button', class: 'btn primary', id: 'pwSet', text: 'Set password' });
        bSet.addEventListener('click', setPassword);
        lock.appendChild(el('div', { class: 'lockrow' }, [pwField('pw-new', 'New password'), pwField('pw-new2', 'Type it again'), bSet]));
        lock.appendChild(el('p', { class: 'hint', text: 'Set a password before the first rate change. It is asked every time after that, and it cannot be recovered if forgotten.' }));
      } else {
        var bUn = el('button', { type: 'button', class: 'btn primary', id: 'pwUnlock', text: 'Unlock to change rates' });
        bUn.addEventListener('click', unlock);
        var f = pwField('pw-cur', 'Password');
        f.querySelector('input').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); unlock(); } });
        lock.appendChild(el('div', { class: 'lockrow' }, [f, bUn]));
      }
      return;
    }
    editList.forEach(function (g, i) {
      var rm = el('button', { type: 'button', class: 'btn small danger', 'aria-label': 'Remove goods ' + (i + 1), text: 'Remove' });
      rm.addEventListener('click', function () { readEditor(); editList.splice(i, 1); renderGoods(); });
      box.appendChild(el('div', { class: 'item' }, [
        el('div', { class: 'item-top' }, [gfield('Description of goods', 'desc', i, g.desc), rm]),
        el('div', { class: 'item-nums', style: 'grid-template-columns: 1.3fr 1fr .8fr' }, [
          gfield('HSN code', 'hsn', i, g.hsn, { inputmode: 'numeric' }),
          gfield('Rate', 'rate', i, g.rate, { inputmode: 'decimal' }),
          gfield('GST %', 'gst', i, g.gst, { inputmode: 'decimal', list: 'gstList' })
        ])
      ]));
    });
    var bAdd = el('button', { type: 'button', class: 'btn small', id: 'gAdd', text: 'Add goods' });
    var bSave = el('button', { type: 'button', class: 'btn primary', id: 'gSave', text: 'Save changes' });
    var bLock = el('button', { type: 'button', class: 'btn', id: 'gLock', text: 'Lock' });
    bAdd.addEventListener('click', function () { readEditor(); editList.push({ desc: '', hsn: '', rate: '', gst: '' }); renderGoods(); var n = $('g-desc-' + (editList.length - 1)); if (n) n.focus(); });
    bSave.addEventListener('click', saveGoods);
    bLock.addEventListener('click', function () { unlocked = false; editList = null; renderGoods(); });
    lock.appendChild(el('div', { class: 'lockrow' }, [bAdd, bSave, bLock]));
    var bCh = el('button', { type: 'button', class: 'btn small', id: 'pwChange', text: 'Change password' });
    bCh.addEventListener('click', changePassword);
    lock.appendChild(el('div', { class: 'lockrow' }, [pwField('pw-new', 'New password'), pwField('pw-new2', 'Type it again'), bCh]));
  }
  function saveGoods() {
    readEditor();
    var list = [], seen = {}, bad = '';
    editList.forEach(function (g, i) {
      var d = E.proper(g.desc), key = d.toUpperCase();
      if (!d && !g.hsn && !g.rate && !g.gst) return;
      if (!d) bad = bad || 'Row ' + (i + 1) + ' needs a description.';
      else if (seen[key]) bad = bad || d + ' is on the list twice.';
      else if (!(E.num(g.rate) > 0)) bad = bad || 'Enter the rate for ' + d + '.';
      seen[key] = 1;
      list.push({ desc: d, hsn: E.clean(g.hsn), rate: E.clean(g.rate).replace(/,/g, ''), gst: E.clean(g.gst).replace(/%/g, '') });
    });
    if (bad) { toast(bad); return; }
    if (!list.length) { toast('Keep at least one item on the list.'); return; }
    var old = {}, now = Date.now(), entries = [];
    goods().forEach(function (g) { old[String(g.desc).trim().toUpperCase()] = g; });
    list.forEach(function (g) {
      var key = g.desc.toUpperCase(), o = old[key];
      if (!o) { entries.push({ t: now, desc: g.desc, what: 'added', to: g.rate }); return; }
      if (E.num(o.rate) !== E.num(g.rate)) entries.push({ t: now, desc: g.desc, what: 'rate', from: String(o.rate), to: g.rate });
      if (String(o.gst == null ? '' : o.gst) !== g.gst) entries.push({ t: now, desc: g.desc, what: 'gst', from: String(o.gst == null ? '' : o.gst), to: g.gst });
      if (String(o.hsn || '') !== g.hsn) entries.push({ t: now, desc: g.desc, what: 'hsn', from: String(o.hsn || ''), to: g.hsn });
      delete old[key];
    });
    Object.keys(old).forEach(function (k) { entries.push({ t: now, desc: E.proper(old[k].desc), what: 'removed', from: String(old[k].rate || '') }); });
    if (!entries.length) { toast('Nothing was changed.'); return; }
    var prev = docs.ratelog && Array.isArray(docs.ratelog.entries) ? docs.ratelog.entries : [];
    putDoc('goods', { items: list });
    putDoc('ratelog', { entries: entries.concat(prev).slice(0, 300) });
    editList = clone(list);
    readForm();
    if (!cur.id) cur.items.forEach(function (it) { var p = listed(it.desc); if (p && p.rate) it.rate = p.rate; }); // an invoice not yet saved follows the new rates
    renderGoods(); renderLog(); fillLists(); renderItems(); refresh();
    toast(entries.length === 1 ? 'Saved. 1 change written to the log.' : 'Saved. ' + entries.length + ' changes written to the log.');
  }
  function when(t) {
    var d = new Date(t), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getDate() + '-' + MONTHS[d.getMonth()] + '-' + d.getFullYear() + ', ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function logText(e) {
    var ns = function (x) { return x === '' || x == null ? 'not set' : x; };
    return e.what === 'rate' ? 'Rate changed from ' + ns(e.from) + ' to ' + ns(e.to)
      : e.what === 'gst' ? 'GST % changed from ' + ns(e.from) + ' to ' + ns(e.to)
      : e.what === 'hsn' ? 'HSN code changed from ' + ns(e.from) + ' to ' + ns(e.to)
      : e.what === 'added' ? 'Added to the list at rate ' + ns(e.to)
      : 'Removed from the list (rate was ' + ns(e.from) + ')';
  }
  function renderLog() {
    var box = $('rateLog'), entries = docs.ratelog && Array.isArray(docs.ratelog.entries) ? docs.ratelog.entries : [];
    box.textContent = '';
    if (!entries.length) { box.appendChild(el('p', { class: 'hint', style: 'margin:0', text: 'No rate changes yet. Each change will be listed here with its date and time.' })); return; }
    box.appendChild(el('ul', { class: 'log' }, entries.map(function (e) {
      return el('li', {}, [el('div', { class: 'when', text: when(e.t) }), el('div', {}, [el('b', { text: E.proper(e.desc) })]), el('div', { text: logText(e) })]);
    })));
  }

  /* ---------- backup ---------- */
  function backup() {
    saveFile('billing-backup-' + today() + '.json', JSON.stringify({ app: 'lakshmi-billing', version: 2, docs: docs }),
      'Backup file saved. Keep it somewhere safe.');
  }
  function restore(ev) {
    var file = ev.target.files && ev.target.files[0];
    ev.target.value = '';
    if (!file) return;
    var fr = new FileReader();
    fr.onload = function () {
      var data = null;
      try { data = JSON.parse(fr.result); } catch (e) { data = null; }
      if (!data || data.app !== 'lakshmi-billing' || !data.docs || typeof data.docs !== 'object') { toast('That is not a backup file from this page.'); return; }
      var n = 0;
      Object.keys(data.docs).forEach(function (id) {
        var d = data.docs[id];
        if (!d || typeof d !== 'object' || !/^(biz(-[a-z]+)?|img-(logo|seal|sign)(-[a-z]+)?|inv-[A-Za-z0-9]+|cn-[A-Za-z0-9]+-[A-Za-z0-9]+|goods|ratelog|lock)$/.test(id)) return;
        if (!docs[id] || (d.updatedAt || 0) > (docs[id].updatedAt || 0)) { docs[id] = d; lsSet(KEY + id, JSON.stringify(d)); pushRemote(id); n++; }
      });
      afterDocsChanged();
      toast(n ? 'Restored ' + n + ' saved item' + (n === 1 ? '' : 's') + ' from the backup.' : 'Everything in that backup is already here.');
    };
    fr.readAsText(file);
  }
  function afterDocsChanged() {
    fillAgencySelects(); fillBiz(); fillLists(); renderSaved(); renderLog(); renderCNList(); fillCNAgencySelects();
    if (unlocked) { unlocked = false; editList = null; }
    renderGoods();
    if (!cur.id && !touched) { cur = newInvoice(cur.agency); savedJson = ''; fillForm(); }
    else { $('f-agency').value = cur.agency; readForm(); renderItems(); }
    refresh();
  }

  /* ---------- views, toast, wiring ---------- */
  function showView(name) {
    ['bill', 'saved', 'cn', 'saved-cn', 'tc', 'biz'].forEach(function (vw) {
      var el = $('view-' + vw);
      if (el) el.hidden = vw !== name;
      var tab = $('tab-' + vw);
      if (tab) tab.setAttribute('aria-selected', vw === name ? 'true' : 'false');
    });
    if (name !== 'biz') saveBizNow();
    if (name === 'saved-cn') refreshCNList();
    if (name === 'tc') renderTcSaved();
    window.scrollTo(0, 0);
  }

  /* ================================================================
     CREDIT NOTES
     Stored as  cn-{agency}-{id}  in docs
  ================================================================ */
  var CN_PREFIX = 'cn-';
  var curCN = null, savedCNJson = '';

  function creditNotes(ag) {
    return Object.keys(docs).filter(function (k) {
      return k.indexOf(CN_PREFIX) === 0 && !docs[k].deleted && (!ag || docs[k].agency === ag);
    }).map(function (k) { return docs[k]; })
      .sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); });
  }

  function nextCNNo(ag) {
    var max = 0;
    Object.keys(docs).forEach(function (k) {
      if (k.indexOf(CN_PREFIX) !== 0 || docs[k].agency !== ag || docs[k].deleted) return;
      var n = parseInt(docs[k].no, 10);
      if (n > max) max = n;
    });
    return String(max + 1);
  }

  function newCN(ag) {
    ag = AGENCIES[ag] ? ag : (curCN ? curCN.agency : lsGet(AGKEY) || 'lakshmi');
    return { id: '', agency: ag, docType: 'creditnote',
      no: nextCNNo(ag), date: todayStr(),
      origInvNo: '', origInvDate: '', reason: '',
      buyer: lastBuyer(ag),
      items: [blankItem()], taxMode: 'auto', roundOff: true };
  }

  function todayStr() {
    var d = new Date(), mm = String(d.getMonth() + 1).padStart(2, '0'), dd = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + mm + '-' + dd;
  }

  function readCNForm() {
    curCN.agency = $('cn-agency').value;
    curCN.no = $('cn-no').value.trim();
    curCN.date = $('cn-date').value;
    curCN.origInvNo = $('cn-orig-no').value.trim();
    curCN.origInvDate = $('cn-orig-date').value;
    curCN.reason = $('cn-reason').value.trim();
    curCN.buyer = {
      name: $('cn-b-name').value.trim(),
      addr: $('cn-b-addr').value,
      gstin: $('cn-b-gstin').value.trim().toUpperCase(),
      pan: $('cn-b-pan').value.trim().toUpperCase()
    };
    curCN.items = Array.prototype.map.call(document.querySelectorAll('#cn-items .item'), function (row) {
      var it = {};
      ['desc', 'hsn', 'qty', 'rate', 'gst'].forEach(function (k) { it[k] = row.querySelector('[data-k="' + k + '"]').value.trim(); });
      return it;
    });
    if (!curCN.items.length) curCN.items = [blankItem()];
    curCN.taxMode = $('cn-t-mode').value;
    curCN.roundOff = $('cn-t-ro').checked;
  }

  function fillCNForm() {
    if (!curCN) return;
    $('cn-agency').value = curCN.agency || 'lakshmi';
    $('cn-no').value = curCN.no || '';
    $('cn-date').value = curCN.date || '';
    $('cn-orig-no').value = curCN.origInvNo || '';
    $('cn-orig-date').value = curCN.origInvDate || '';
    $('cn-reason').value = curCN.reason || '';
    $('cn-b-name').value = E.proper(curCN.buyer ? curCN.buyer.name : '');
    $('cn-b-addr').value = curCN.buyer ? curCN.buyer.addr || '' : '';
    $('cn-b-gstin').value = curCN.buyer ? curCN.buyer.gstin || '' : '';
    $('cn-b-pan').value = curCN.buyer ? curCN.buyer.pan || '' : '';
    $('cn-t-mode').value = curCN.taxMode || 'auto';
    $('cn-t-ro').checked = curCN.roundOff !== false;
    renderCNItems();
    refreshCNPreview();
    updateCNState();
  }

  function renderCNItems() {
    var wrap = $('cn-items'); wrap.innerHTML = '';
    (curCN.items || [blankItem()]).forEach(function (it, i) {
      var row = document.createElement('div'); row.className = 'item';
      row.innerHTML = '<div class="item-grid">' +
        '<label class="f i-desc">Description <input data-k="desc" value="' + esc(it.desc || '') + '" list="productList"></label>' +
        '<label class="f i-hsn">HSN <input data-k="hsn" value="' + esc(it.hsn || '') + '" inputmode="numeric" maxlength="8"></label>' +
        '<label class="f i-qty">Qty <input data-k="qty" value="' + esc(it.qty || '') + '" inputmode="decimal"></label>' +
        '<label class="f i-rate">Rate <input data-k="rate" value="' + esc(it.rate || '') + '" inputmode="decimal"></label>' +
        '<label class="f i-gst">GST% <input data-k="gst" value="' + esc(it.gst || '') + '" inputmode="decimal" placeholder="auto"></label>' +
        '<button type="button" class="btn small danger rm-item" data-i="' + i + '">✕</button></div>';
      wrap.appendChild(row);
    });
    wrap.querySelectorAll('.rm-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        readCNForm();
        curCN.items.splice(parseInt(btn.dataset.i, 10), 1);
        if (!curCN.items.length) curCN.items = [blankItem()];
        renderCNItems(); refreshCNPreview();
      });
    });
    wrap.querySelectorAll('input').forEach(function (inp) {
      inp.addEventListener('input', refreshCNPreview);
    });
  }

  function esc(s) { return String(s).replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

  function refreshCNPreview() {
    readCNForm();
    scheduleCNPreview();
    var b = bizOf(curCN.agency), c = E.compute(curCN, b);
    var cnMsg = 'Credit Note CN #' + (curCN.no || '') + ' from ' + E.proper(b.name) + '. Net amount: Rs.' + E.f2(c.net || 0) + '. Please find the PDF attached.';
    var aCnWa = $('aCnWa'), aCnMail = $('aCnMail');
    if (aCnWa) aCnWa.href = 'https://api.whatsapp.com/send?text=' + encodeURIComponent(cnMsg);
    if (aCnMail) aCnMail.href = 'mailto:?subject=' + encodeURIComponent('Credit Note CN #' + (curCN.no || '') + ' - ' + E.proper(b.name)) + '&body=' + encodeURIComponent(cnMsg);
    var box = $('cnPreview');
    if (!box) return;
    var rows = c.lines.map(function (it) {
      return '<tr><td>' + (E.proper(it.desc) || '—') + '</td><td style="text-align:right">' + fmt(it.taxable) + '</td>' +
        '<td style="text-align:right">' + fmt(it.cgst || 0) + '</td><td style="text-align:right">' + fmt(it.sgst || 0) + '</td>' +
        '<td style="text-align:right">' + fmt(it.total) + '</td></tr>';
    }).join('');
    box.innerHTML = '<table class="preview-tbl" style="width:100%;font-size:12px;border-collapse:collapse">' +
      '<thead><tr><th style="text-align:left">Item</th><th style="text-align:right">Taxable</th>' +
      '<th style="text-align:right">CGST</th><th style="text-align:right">SGST</th><th style="text-align:right">Total</th></tr></thead>' +
      '<tbody>' + rows + '</tbody>' +
      '<tfoot><tr><td><b>Total</b></td><td style="text-align:right"><b>' + fmt(c.taxable) + '</b></td>' +
      '<td style="text-align:right"><b>' + fmt(c.cgst || 0) + '</b></td><td style="text-align:right"><b>' + fmt(c.sgst || 0) + '</b></td>' +
      '<td style="text-align:right"><b>' + fmt(c.total) + '</b></td></tr></tfoot></table>';
  }
  function fmt(n) { return Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  function updateCNState() {
    var saved = curCN && curCN.id && docs[CN_PREFIX + curCN.agency + '-' + curCN.id] && !docs[CN_PREFIX + curCN.agency + '-' + curCN.id].deleted;
    $('cnState').textContent = saved ? 'Saved' : 'New';
    $('cnTitle').textContent = curCN && curCN.id ? 'Credit Note #' + curCN.no : 'New Credit Note';
  }

  function validateCN() {
    var errs = [];
    if (!curCN.no) errs.push('Credit Note number is required.');
    if (!curCN.date) errs.push('Credit Note date is required.');
    if (!curCN.buyer || !curCN.buyer.name) errs.push('Customer name is required.');
    if (!curCN.items.length || !curCN.items[0].desc) errs.push('At least one item is required.');
    var box = $('cnErrors');
    box.innerHTML = errs.map(function (e) { return '<p>' + e + '</p>'; }).join('');
    box.hidden = !errs.length;
    return errs.length === 0;
  }

  function saveCN(silent) {
    readCNForm();
    if (!validateCN()) return false;
    if (!curCN.id) curCN.id = curCN.no;
    curCN.updatedAt = Date.now();
    var key = CN_PREFIX + curCN.agency + '-' + curCN.id;
    putDoc(key, clone(curCN));
    savedCNJson = JSON.stringify(curCN);
    renderCNList();
    updateCNState();
    if (!silent) toast('Credit note saved.');
    return true;
  }

  function buildCNPdfBlob() {
    var b = bizOf(curCN.agency), doc = newDoc('landscape');
    var L = E.layout(curCN, b, imagesOf(curCN.agency), E.pdfMeasure(doc));
    E.toPDF(doc, L);
    doc.setProperties({ title: 'Credit Note ' + curCN.no, author: E.proper(b.name) });
    var filename = 'CreditNote-' + slug(E.proper(b.name), 24) + '-CN' + slug(curCN.no, 10) + '-' + slug(curCN.buyer ? curCN.buyer.name : '', 30) + '.pdf';
    return { blob: doc.output('blob'), filename: filename };
  }

  async function downloadCNPdf() {
    if (!(window.jspdf && window.jspdf.jsPDF)) { toast('PDF maker not loaded. Try refreshing.'); return; }
    if (!saveCN(true)) return;
    var pf = buildCNPdfBlob();
    triggerDownload(pf.filename, pf.blob);
    toast('Credit note PDF ready.');
  }

  function renderCNList() {
    var ag = $('cnFilter') ? $('cnFilter').value : 'all';
    /* Build list with keys so delete can use the exact storage key */
    var entries = Object.keys(docs).filter(function (k) {
      return k.indexOf(CN_PREFIX) === 0 && !docs[k].deleted &&
        (ag === 'all' || docs[k].agency === ag);
    }).map(function (k) { return { key: k, cn: docs[k] }; })
      .sort(function (a, b) { return (b.cn.updatedAt || 0) - (a.cn.updatedAt || 0); });
    var wrap = $('cnList'); wrap.innerHTML = '';
    var cnTotal = Object.keys(docs).filter(function (k) {
      return k.indexOf(CN_PREFIX) === 0 && !docs[k].deleted;
    }).length;
    if ($('cnCount')) $('cnCount').textContent = cnTotal || '';
    if ($('savedCnCount')) $('savedCnCount').textContent = cnTotal ? '(' + cnTotal + ')' : '';
    if (!entries.length) {
      wrap.appendChild(Object.assign(document.createElement('p'), { className: 'hint', textContent: 'No credit notes saved yet.' }));
      return;
    }
    entries.forEach(function (entry) {
      var cn = entry.cn, key = entry.key;
      var div = document.createElement('div'); div.className = 'saved-item';
      var ag2 = AGENCIES[cn.agency] || AGENCIES.lakshmi;
      div.innerHTML = '<div class="si-top"><span class="si-no">CN #' + (cn.no || '—') + '</span>' +
        '<span class="si-date">' + (cn.date || '') + '</span></div>' +
        '<div class="si-buyer">' + E.proper((cn.buyer || {}).name || '') + '</div>' +
        '<div class="si-ag">' + E.proper(ag2.name) + '</div>' +
        (cn.origInvNo ? '<div class="si-ref">Against Invoice #' + cn.origInvNo + '</div>' : '') +
        '<div class="si-actions"><button class="btn small" data-open>Open</button>' +
        '<button class="btn small danger" data-del>Delete</button></div>';
      div.querySelector('[data-open]').addEventListener('click', function () {
        curCN = clone(cn); savedCNJson = JSON.stringify(curCN);
        fillCNForm(); showView('cn');
      });
      div.querySelector('[data-del]').addEventListener('click', function () {
        if (!confirm('Delete credit note CN #' + cn.no + '?')) return;
        /* Use the exact key from docs, not a reconstructed one */
        putDoc(key, Object.assign(clone(cn), { deleted: true }));
        if (curCN && curCN.id === cn.id && curCN.agency === cn.agency) { curCN = newCN(); savedCNJson = ''; fillCNForm(); }
        renderCNList();
        toast('Credit note CN #' + cn.no + ' deleted.');
      });
      wrap.appendChild(div);
    });
  }

  /* Populate agency selects for CN */
  function fillCNAgencySelects() {
    var selects = [$('cn-agency'), $('cnFilter')];
    selects.forEach(function (sel) {
      if (!sel) return;
      sel.innerHTML = '';
      if (sel.id === 'cnFilter') {
        var opt = document.createElement('option'); opt.value = 'all'; opt.textContent = 'All suppliers'; sel.appendChild(opt);
      }
      Object.keys(AGENCIES).forEach(function (k) {
        var opt = document.createElement('option'); opt.value = k; opt.textContent = E.proper(AGENCIES[k].name); sel.appendChild(opt);
      });
    });
  }

  fillCNAgencySelects();
  curCN = newCN();
  fillCNForm();
  renderCNList();
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 4500);
  }

  /* =====================================================================
     PIN LOCK MODULE
     ===================================================================== */
  (function () {
    var PIN_KEY = 'lb-pin-hash';
    var EJS_KEY = 'lb-ejs';
    var OTP_KEY = 'lb-otp';
    var pinBuf = '';
    var lockEl = document.getElementById('lockScreen');
    var mode = 'unlock'; // 'unlock' | 'setup' | 'otp' | 'newpin'

    /* Simple hash (djb2) — not cryptographic but sufficient for a local PIN */
    function hashPin(p) {
      var h = 5381;
      for (var i = 0; i < p.length; i++) h = (h * 33) ^ p.charCodeAt(i);
      return (h >>> 0).toString(36);
    }

    /* Default EmailJS keys — used if Settings → Security hasn't been filled yet */
    var EJS_DEFAULTS = {
      service:  'service_zycvtjp',
      template: 'template_wsuy428',
      pubkey:   'RKQbBX0SGhQHiT9xd',
      email:    'd.hemakumarr@gmail.com'
    };
    function getEJS() {
      try {
        var stored = JSON.parse(localStorage.getItem(EJS_KEY) || 'null') || {};
        return {
          service:  stored.service  || EJS_DEFAULTS.service,
          template: stored.template || EJS_DEFAULTS.template,
          pubkey:   stored.pubkey   || EJS_DEFAULTS.pubkey,
          email:    stored.email    || EJS_DEFAULTS.email
        };
      } catch (e) { return EJS_DEFAULTS; }
    }

    function showLock(m) {
      mode = m || 'unlock';
      lockEl.style.display = 'flex';
      document.getElementById('otpPanel').style.display = 'none';
      document.getElementById('newPinPanel').style.display = 'none';
      document.getElementById('pinGrid').style.display = 'grid';
      document.getElementById('pinDots').style.display = 'flex';
      document.getElementById('lockForgot').style.display = 'none';
      document.getElementById('lockErr').textContent = '';
      pinBuf = '';
      updateDots();
      if (m === 'setup') {
        document.getElementById('lockTitle').textContent = 'Set Up Your PIN';
        document.getElementById('lockSub').textContent = 'Choose a 4–6 digit PIN to protect this app';
        document.getElementById('pinGrid').style.display = 'none';
        document.getElementById('pinDots').style.display = 'none';
        document.getElementById('newPinPanel').style.display = 'block';
        document.getElementById('newPinInp').value = '';
        document.getElementById('newPinConf').value = '';
        setTimeout(function () { document.getElementById('newPinInp').focus(); }, 100);
      } else {
        document.getElementById('lockTitle').textContent = 'Lakshmi Agency';
        document.getElementById('lockSub').textContent = 'Enter your PIN to continue';
        document.getElementById('lockForgot').style.display = '';
      }
    }

    function hideLock() {
      lockEl.style.display = 'none';
    }

    var eyeOn = false;
    function updateDots() {
      var dots = document.querySelectorAll('#pinDots .pd');
      dots.forEach(function (d, i) { d.classList.toggle('filled', i < pinBuf.length); });
      var plain = document.getElementById('pinPlain');
      if (plain) plain.textContent = pinBuf;
    }

    /* ---- eye toggle ---- */
    document.getElementById('pinEye').addEventListener('click', function () {
      eyeOn = !eyeOn;
      var dotsEl = document.getElementById('pinDots');
      var plainEl = document.getElementById('pinPlain');
      var eyeEl = document.getElementById('pinEye');
      if (eyeOn) {
        dotsEl.style.display = 'none';
        plainEl.style.display = 'block';
        eyeEl.textContent = '🙈';
        eyeEl.style.color = '#fff';
      } else {
        dotsEl.style.display = 'flex';
        plainEl.style.display = 'none';
        eyeEl.textContent = '👁';
        eyeEl.style.color = 'rgba(255,255,255,.6)';
      }
      updateDots();
    });

    function tryUnlock() {
      var stored = localStorage.getItem(PIN_KEY);
      if (hashPin(pinBuf) === stored) {
        hideLock();
      } else {
        document.getElementById('lockErr').textContent = 'Wrong PIN. Try again.';
        pinBuf = '';
        updateDots();
        setTimeout(function () { document.getElementById('lockErr').textContent = ''; }, 1500);
      }
    }

    /* ---- keypad ---- */
    document.getElementById('pinGrid').addEventListener('click', function (e) {
      var btn = e.target.closest('[data-d]');
      if (!btn) return;
      var d = btn.dataset.d;
      if (d === 'del') { pinBuf = pinBuf.slice(0, -1); updateDots(); return; }
      if (d === 'ok') { if (pinBuf.length >= 4) tryUnlock(); return; }
      if (pinBuf.length < 6) { pinBuf += d; updateDots(); }
      if (pinBuf.length === 6) tryUnlock(); // auto-submit at 6 digits
    });

    /* ---- forgot PIN ---- */
    document.getElementById('lockForgot').addEventListener('click', function () {
      var ejs = getEJS();
      if (!ejs.service || !ejs.template || !ejs.pubkey) {
        document.getElementById('lockErr').textContent = 'EmailJS not configured. Contact the app admin.';
        return;
      }
      var code = Math.floor(100000 + Math.random() * 900000).toString();
      var exp = Date.now() + 15 * 60 * 1000;
      localStorage.setItem(OTP_KEY, JSON.stringify({ code: code, exp: exp }));
      document.getElementById('lockErr').textContent = 'Sending…';
      emailjs.init(ejs.pubkey);
      emailjs.send(ejs.service, ejs.template, {
        to_email: 'd.hemakumarr@gmail.com',
        reset_code: code,
        app_name: 'Lakshmi Agency Billing'
      }).then(function () {
        document.getElementById('lockErr').textContent = '';
        document.getElementById('pinGrid').style.display = 'none';
        document.getElementById('pinDots').style.display = 'none';
        document.getElementById('lockForgot').style.display = 'none';
        document.getElementById('lockSub').textContent = 'Check d.hemakumarr@gmail.com for the reset code (valid 15 min)';
        document.getElementById('otpPanel').style.display = 'block';
        document.getElementById('otpInp').value = '';
        setTimeout(function () { document.getElementById('otpInp').focus(); }, 100);
      }, function () {
        document.getElementById('lockErr').textContent = 'Email failed. Check EmailJS keys in Settings.';
      });
    });

    /* ---- OTP verify ---- */
    document.getElementById('otpVerify').addEventListener('click', function () {
      var entered = document.getElementById('otpInp').value.trim();
      var stored = null;
      try { stored = JSON.parse(localStorage.getItem(OTP_KEY)); } catch (e) {}
      if (!stored || Date.now() > stored.exp) {
        document.getElementById('lockErr').textContent = 'Code expired. Request a new one.';
        return;
      }
      if (entered !== stored.code) {
        document.getElementById('lockErr').textContent = 'Wrong code. Try again.';
        return;
      }
      localStorage.removeItem(OTP_KEY);
      /* Show new-PIN panel */
      document.getElementById('otpPanel').style.display = 'none';
      document.getElementById('lockSub').textContent = 'Set your new PIN';
      document.getElementById('newPinPanel').style.display = 'block';
      document.getElementById('newPinInp').value = '';
      document.getElementById('newPinConf').value = '';
      setTimeout(function () { document.getElementById('newPinInp').focus(); }, 100);
    });

    document.getElementById('otpBack').addEventListener('click', function () { showLock('unlock'); });

    /* ---- save new PIN ---- */
    function saveNewPin() {
      var p1 = document.getElementById('newPinInp').value.trim();
      var p2 = document.getElementById('newPinConf').value.trim();
      if (!/^\d{4,6}$/.test(p1)) { document.getElementById('lockErr').textContent = 'PIN must be 4–6 digits.'; return; }
      if (p1 !== p2) { document.getElementById('lockErr').textContent = 'PINs do not match.'; return; }
      localStorage.setItem(PIN_KEY, hashPin(p1));
      hideLock();
    }
    document.getElementById('newPinSave').addEventListener('click', saveNewPin);
    document.getElementById('newPinConf').addEventListener('keydown', function (e) { if (e.key === 'Enter') saveNewPin(); });

    /* ---- Settings: Change PIN button ---- */
    document.addEventListener('click', function (e) {
      if (e.target && e.target.id === 'btnChangePIN') { showLock('setup'); }
    });

    /* ---- Settings: Save EmailJS keys ---- */
    document.addEventListener('click', function (e) {
      if (e.target && e.target.id === 'btnSaveEJS') {
        var s = (document.getElementById('ejs-service') || {}).value || '';
        var t2 = (document.getElementById('ejs-template') || {}).value || '';
        var p = (document.getElementById('ejs-pubkey') || {}).value || '';
        if (!s || !t2 || !p) { toast('Fill in all three EmailJS fields first.'); return; }
        localStorage.setItem(EJS_KEY, JSON.stringify({ service: s.trim(), template: t2.trim(), pubkey: p.trim() }));
        toast('EmailJS keys saved ✓');
      }
    });

    /* ---- Populate EmailJS fields from storage on Settings load ---- */
    function fillEJSFields() {
      var ejs = getEJS();
      var si = document.getElementById('ejs-service');
      var ti = document.getElementById('ejs-template');
      var pi = document.getElementById('ejs-pubkey');
      if (si) si.value = ejs.service || '';
      if (ti) ti.value = ejs.template || '';
      if (pi) pi.value = ejs.pubkey || '';
    }
    document.querySelectorAll('[data-view="biz"],.tab[data-view="biz"]').forEach(function (el) {
      el.addEventListener('click', function () { setTimeout(fillEJSFields, 50); });
    });

    /* ---- Keyboard support on lock screen ---- */
    document.addEventListener('keydown', function (e) {
      if (lockEl.style.display === 'none') return;
      if (mode === 'setup' || mode === 'otp' || mode === 'newpin') return;
      if (/^[0-9]$/.test(e.key) && pinBuf.length < 6) {
        pinBuf += e.key; updateDots();
        if (pinBuf.length === 6) tryUnlock();
      } else if (e.key === 'Backspace') {
        pinBuf = pinBuf.slice(0, -1); updateDots();
      } else if (e.key === 'Enter' && pinBuf.length >= 4) {
        tryUnlock();
      }
    });

    /* ---- Init: show lock or setup ---- */
    var stored = localStorage.getItem(PIN_KEY);
    if (!stored) {
      showLock('setup');
    } else {
      showLock('unlock');
    }
  })();

  loadScreenFonts();
  loadLocal();
  fillAgencySelects();
  var draft = null;
  try { draft = JSON.parse(lsGet(DRAFT) || 'null'); } catch (e) { draft = null; }
  if (draft && typeof draft === 'object' && draft.buyer && Array.isArray(draft.items)) {
    cur = draft; touched = true; cur.agency = agOf(cur);
    savedJson = cur.id && docs['inv-' + cur.id] && !docs['inv-' + cur.id].deleted ? comparable(docs['inv-' + cur.id]) : '';
    if (cur.id && !savedJson) cur.id = '';
  } else cur = newInvoice(lsGet(AGKEY));
  settingsAg = cur.agency;
  fillBiz(); fillLists(); fillForm(); renderSaved(); renderGoods(); renderLog(); setSync('local'); refresh();

  /* wire invoice customer dropdown */
  wireCustDrop('b-name', 'b-name-btn', 'b-name-drop', function (name) {
    var c = customers()[name.trim().toUpperCase()];
    if (c) writeBuyer(c);
    touched = true; refreshSoon();
  });
  /* wire credit note customer dropdown */
  wireCustDrop('cn-b-name', 'cn-b-name-btn', 'cn-b-name-drop', function (name) {
    var c = customers()[name.trim().toUpperCase()];
    if (c) {
      if ($('cn-b-addr')) $('cn-b-addr').value = c.addr || '';
      if ($('cn-b-gstin')) $('cn-b-gstin').value = c.gstin || '';
      if ($('cn-b-pan')) $('cn-b-pan').value = c.pan || '';
    }
    refreshCNPreview();
  });

  Array.prototype.forEach.call(document.querySelectorAll('.tab'), function (t) {
    t.addEventListener('click', function () { showView(t.dataset.view); });
  });
  $('f-agency').addEventListener('change', agencyChanged);
  $('billForm').addEventListener('submit', function (e) { e.preventDefault(); });
  $('billForm').addEventListener('input', function (e) {
    var t = e.target;
    /* Autofill customer when name matches (handles datalist selection on all browsers) */
    if (t.id === 'b-name') {
      var c = customers()[t.value.trim().toUpperCase()];
      if (c) writeBuyer(c);
    }
    /* Autofill HSN/rate/GST when desc matches a product exactly (handles datalist selection on all browsers) */
    if (t.dataset && t.dataset.k === 'desc') {
      var p = listed(t.value);
      if (p) { applyProduct(t.closest('.item'), p, false); }
    }
    touched = true; refreshSoon();
  });
  /* Block non-numeric keys in qty / rate / gst / hsn fields */
  $('billForm').addEventListener('keydown', function (e) {
    var k = e.dataset && e.dataset.k;
    var t = e.target;
    if (!t.dataset) return;
    var dk = t.dataset.k;
    if (dk === 'qty' || dk === 'rate' || dk === 'gst' || dk === 'hsn') {
      /* Allow: digits, dot (for qty/rate/gst), Backspace, Delete, Tab, arrows, Home, End */
      var allowed = ['Backspace','Delete','Tab','ArrowLeft','ArrowRight','Home','End','Enter'];
      if (allowed.indexOf(e.key) !== -1) return;
      if (e.ctrlKey || e.metaKey) return; /* allow copy/paste/select-all */
      if (/^[0-9]$/.test(e.key)) return;
      if ((dk === 'qty' || dk === 'rate' || dk === 'gst') && e.key === '.') return;
      e.preventDefault(); /* block everything else */
    }
  });

  $('f-copy').addEventListener('change', refresh);
  $('billForm').addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'b-name') {
      var c = customers()[t.value.trim().toUpperCase()];
      if (c) writeBuyer(c);
    } else if (t.dataset && t.dataset.pick !== undefined) {
      if (t.value) applyProduct(t.closest('.item'), products()[t.value], true);
      t.value = '';
    } else if (t.dataset && t.dataset.k === 'desc') {
      applyProduct(t.closest('.item'), listed(t.value), false);
    }
    if (t.id === 'b-name' || (t.dataset && t.dataset.k === 'desc')) t.value = E.proper(t.value);
    else if (t.id === 'b-addr') t.value = properLines(t.value);
    touched = true; refresh();
  });
  $('items').addEventListener('click', function (e) {
    var b = e.target.closest('[data-rm]');
    if (!b) return;
    readForm(); cur.items.splice(parseInt(b.dataset.rm, 10), 1);
    if (!cur.items.length) cur.items = [blankItem()];
    touched = true; renderItems(); refresh();
  });
  $('addItem').addEventListener('click', function () {
    readForm(); cur.items.push(blankItem()); touched = true; renderItems(); refresh();
    var last = $('it-desc-' + (cur.items.length - 1)); if (last) last.focus();
  });
  $('btnSave').addEventListener('click', function () { saveCurrent(false); });
  $('btnPdf').addEventListener('click', function () { downloadPdf(); });
  $('btnInvCN').addEventListener('click', function () {
    /* Create a credit note from the currently open saved invoice */
    if (!cur.id) return;
    curCN = newCN(cur.agency || agOf(cur));
    curCN.origInvNo = String(cur.no);
    curCN.origInvDate = cur.date || '';
    curCN.buyer = cur.buyer ? JSON.parse(JSON.stringify(cur.buyer)) : {};
    curCN.items = (cur.items || [blankItem()]).map(function (it) {
      return { desc: it.desc || '', hsn: it.hsn || '', qty: it.qty || '', rate: it.rate || '', gst: it.gst || '' };
    });
    if (!curCN.items.length) curCN.items = [blankItem()];
    curCN.taxMode = cur.taxMode || 'auto';
    curCN.roundOff = cur.roundOff !== false;
    savedCNJson = '';
    fillCNForm();
    showView('cn');
    window.scrollTo(0, 0);
    toast('Credit note started for Invoice #' + cur.no + '.');
  });
  $('btnNew').addEventListener('click', function () {
    if (touched && isDirty()) confirmClick($('btnNew'), 'Discard changes?', startNew); else startNew();
  });
  $('btnClear').addEventListener('click', function () {
    if (touched && isDirty()) confirmClick($('btnClear'), 'Clear all fields?', startNew); else startNew();
  });
  $('savedFilter').addEventListener('change', function () { updateFilterColour(); renderSaved(); });
  updateFilterColour();

  /* Credit Note event listeners */
  $('cnAddItem').addEventListener('click', function () {
    readCNForm(); curCN.items.push(blankItem()); renderCNItems(); refreshCNPreview();
  });
  $('btnCnSave').addEventListener('click', function () { saveCN(false); });
  $('btnCnPdf').addEventListener('click', function () { downloadCNPdf(); });

  var _cnPreviewTimer = null;
  function refreshCNRender() {
    readCNForm();
    var b = bizOf(curCN.agency || 'lakshmi');
    var L = E.layout(curCN, b, imagesOf(curCN.agency), getMeasure());
    var paper = $('cnPaper');
    if (paper) paper.innerHTML = E.toSVG(L);
  }
  function scheduleCNPreview() {
    if (_cnPreviewTimer) clearTimeout(_cnPreviewTimer);
    _cnPreviewTimer = setTimeout(refreshCNRender, 140);
  }
  $('btnCnNew').addEventListener('click', function () {
    curCN = newCN(); savedCNJson = ''; fillCNForm();
  });
  $('aCnWa').addEventListener('click', async function (e) {
    if (!(window.jspdf && window.jspdf.jsPDF)) return;
    if (!saveCN(true)) { e.preventDefault(); return; }
    var pf = buildCNPdfBlob();
    if (navigator.share && navigator.canShare) {
      var file = new File([pf.blob], pf.filename, { type: 'application/pdf' });
      if (navigator.canShare({ files: [file] })) {
        e.preventDefault();
        try { await navigator.share({ files: [file] }); }
        catch (err) { if (err.name !== 'AbortError') window.open($('aCnWa').href, '_blank'); }
        return;
      }
    }
    // fallback: auto-download PDF, then open WhatsApp Web so user can attach it
    triggerDownload(pf.filename, pf.blob);
    toast('PDF downloaded — attach it in WhatsApp');
  });
  $('aCnMail').addEventListener('click', async function (e) {
    if (!(window.jspdf && window.jspdf.jsPDF)) return;
    if (!saveCN(true)) { e.preventDefault(); return; }
    var pf = buildCNPdfBlob();
    if (navigator.share && navigator.canShare) {
      var file = new File([pf.blob], pf.filename, { type: 'application/pdf' });
      if (navigator.canShare({ files: [file] })) {
        e.preventDefault();
        try { await navigator.share({ files: [file] }); }
        catch (err) { if (err.name !== 'AbortError') window.open($('aCnMail').href, '_blank'); }
        return;
      }
    }
    // fallback: auto-download PDF, then open mailto so user can attach it
    triggerDownload(pf.filename, pf.blob);
    toast('PDF downloaded — attach it to your email');
  });
  $('cn-agency').addEventListener('change', function () {
    readCNForm(); curCN.no = nextCNNo(curCN.agency); $('cn-no').value = curCN.no; refreshCNPreview();
  });
  $('cn-b-name').addEventListener('input', function () {
    var name = $('cn-b-name').value.trim();
    if (!name) return;
    /* Check DEFAULT_CUSTOMERS first, then saved invoices */
    var c = customers()[name.toUpperCase()];
    if (c && $('cn-b-addr') !== null) {
      $('cn-b-addr').value = c.addr || '';
      $('cn-b-gstin').value = c.gstin || '';
      $('cn-b-pan').value = c.pan || '';
    } else {
      var all = Object.values(docs).filter(function (d) { return d.buyer && E.proper(d.buyer.name).toLowerCase() === name.toLowerCase() && d.agency === curCN.agency; });
      if (all.length && $('cn-b-addr') && !$('cn-b-addr').value) {
        $('cn-b-addr').value = all[0].buyer.addr || '';
        $('cn-b-gstin').value = all[0].buyer.gstin || '';
        $('cn-b-pan').value = all[0].buyer.pan || '';
      }
    }
    refreshCNPreview();
  });
  ['cn-no','cn-date','cn-orig-date','cn-reason','cn-b-addr','cn-b-gstin','cn-b-pan'].forEach(function (id) {
    var el = $(id); if (el) el.addEventListener('input', refreshCNPreview);
  });
  $('cn-t-mode').addEventListener('change', refreshCNPreview);
  $('cn-t-ro').addEventListener('change', refreshCNPreview);
  $('cnFilter').addEventListener('change', function () { renderCNList(); });
  /* Autofill HSN/rate/GST when CN desc matches a product exactly */
  $('cn-items').addEventListener('input', function (e) {
    var t = e.target;
    if (t.dataset && t.dataset.k === 'desc') {
      var p = listed(t.value);
      if (p) { applyProduct(t.closest('.item'), p, false); }
    }
  });
  /* Block non-numeric keys in CN qty / rate / gst / hsn fields */
  $('cn-items').addEventListener('keydown', function (e) {
    var t = e.target, dk = t.dataset && t.dataset.k;
    if (dk === 'qty' || dk === 'rate' || dk === 'gst' || dk === 'hsn') {
      var allowed = ['Backspace','Delete','Tab','ArrowLeft','ArrowRight','Home','End','Enter'];
      if (allowed.indexOf(e.key) !== -1) return;
      if (e.ctrlKey || e.metaKey) return;
      if (/^[0-9]$/.test(e.key)) return;
      if ((dk === 'qty' || dk === 'rate' || dk === 'gst') && e.key === '.') return;
      e.preventDefault();
    }
  });

  /* When "Against Invoice No" is filled, copy items + buyer from that invoice */
  $('cn-orig-no').addEventListener('change', function () {
    var origNo = $('cn-orig-no').value.trim();
    if (!origNo) return;
    var ag = $('cn-agency').value || curCN.agency;
    /* Search saved invoices for matching invoice number within the same agency */
    var match = null;
    Object.keys(docs).forEach(function (k) {
      var d = docs[k];
      if (d.deleted || d.docType === 'creditnote') return;
      if (d.agency === ag && String(d.no).trim() === origNo) match = d;
    });
    if (!match) {
      /* Also try across all agencies if not found in current agency */
      Object.keys(docs).forEach(function (k) {
        var d = docs[k];
        if (!match && !d.deleted && d.docType !== 'creditnote' && String(d.no).trim() === origNo) match = d;
      });
    }
    if (!match) return;
    /* Fill original invoice date */
    if (match.date && !$('cn-orig-date').value) $('cn-orig-date').value = match.date;
    /* Copy buyer details if not already filled */
    if (match.buyer) {
      if (!$('cn-b-name').value) $('cn-b-name').value = E.proper(match.buyer.name || '');
      if (!$('cn-b-addr').value) $('cn-b-addr').value = match.buyer.addr || '';
      if (!$('cn-b-gstin').value) $('cn-b-gstin').value = match.buyer.gstin || '';
      if (!$('cn-b-pan').value) $('cn-b-pan').value = match.buyer.pan || '';
    }
    /* Copy items (desc + HSN + qty + rate + gst) */
    curCN.items = (match.items || [blankItem()]).map(function (it) {
      return { desc: it.desc || '', hsn: it.hsn || '', qty: it.qty || '', rate: it.rate || '', gst: it.gst || '' };
    });
    if (!curCN.items.length) curCN.items = [blankItem()];
    /* Copy tax mode */
    if (match.taxMode) { curCN.taxMode = match.taxMode; $('cn-t-mode').value = match.taxMode; }
    renderCNItems();
    refreshCNPreview();
    toast('Items copied from Invoice #' + origNo + '.');
  });

  async function exportXlsx() {
    if (!window.XLSX) { toast('Excel library not loaded yet. Please wait a moment and try again.'); return; }
    var filter = $('savedFilter').value;
    var list = (filter ? invoices(filter) : invoices()).sort(function (a, b) {
      var da = a.date || '', db = b.date || '';
      return da < db ? -1 : da > db ? 1 : (a.no || '').localeCompare(b.no || '');
    });
    if (!list.length) { toast('No invoices to export.'); return; }

    var rows = [];
    list.forEach(function (inv) {
      var b = bizOf(agOf(inv)), c = E.compute(inv, b);
      var base = {
        Supplier: E.proper(b.name),
        'Invoice No': inv.no || '',
        Date: inv.date || '',
        'Buyer Name': E.proper((inv.buyer && inv.buyer.name) || ''),
        'Buyer Address': ((inv.buyer && inv.buyer.addr) || '').replace(/\n/g, ', '),
        'Buyer GSTIN': (inv.buyer && inv.buyer.gstin) || '',
        'DC No': inv.dcNo || '',
        'Vehicle No': inv.vehicleNo || '',
        'PO No': inv.poNo || '',
        'PO Date': inv.poDate || ''
      };
      (inv.items || []).forEach(function (it, idx) {
        if (!it || !it.desc) return;
        var row = Object.assign({}, base);
        row['Item #'] = idx + 1;
        row['Description'] = E.proper(it.desc || '');
        row['HSN'] = it.hsn || '';
        row['Qty'] = parseFloat(it.qty) || 0;
        row['Rate'] = parseFloat(it.rate) || 0;
        row['Taxable Value'] = parseFloat(it.qty) * parseFloat(it.rate) || 0;
        row['GST %'] = it.gst || '';
        var itc = c.items && c.items[idx];
        row['GST Amount'] = itc ? (itc.tax || 0) : 0;
        row['Item Total'] = itc ? (itc.total || 0) : 0;
        row['Gross Amount'] = '';
        row['Schemes Disc'] = '';
        row['Other Disc'] = '';
        row['Round Off'] = '';
        row['Net Amount'] = '';
        rows.push(row);
      });
      // summary row
      var sum = Object.assign({}, base);
      sum['Item #'] = ''; sum['Description'] = ''; sum['HSN'] = ''; sum['Qty'] = ''; sum['Rate'] = '';
      sum['Taxable Value'] = c.taxable || 0;
      sum['GST %'] = ''; sum['GST Amount'] = c.tax || 0; sum['Item Total'] = '';
      sum['Gross Amount'] = c.gross || 0;
      sum['Schemes Disc'] = c.sd || 0;
      sum['Other Disc'] = c.od || 0;
      sum['Round Off'] = c.ro || 0;
      sum['Net Amount'] = c.net || 0;
      rows.push(sum);
      rows.push({}); // blank spacer between invoices
    });

    var ws = XLSX.utils.json_to_sheet(rows);
    // column widths
    var cols = [18,14,12,24,32,18,12,14,12,12,8,28,10,8,10,12,10,12,10,10,10,10,12];
    ws['!cols'] = cols.map(function (w) { return { wch: w }; });
    var wb = XLSX.utils.book_new();
    var sheetName = filter ? (E.proper(filter) + ' Statement') : 'All Invoices';
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    var wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    var blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var label = filter ? slug(filter, 20) : 'all';
    a.href = url;
    a.download = 'invoices-' + label + '-' + today() + '.xlsx';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1000);
    toast('Excel statement downloaded.');
  }

  $('btnExportXlsx').addEventListener('click', exportXlsx);

  function exportCNXlsx() {
    if (!window.XLSX) { toast('Excel library not loaded yet. Please wait a moment and try again.'); return; }
    var filter = $('cnFilter').value;
    var list = (filter && filter !== 'all' ? creditNotes(filter) : creditNotes()).sort(function (a, b) {
      var da = a.date || '', db = b.date || '';
      return da < db ? -1 : da > db ? 1 : (a.no || '').localeCompare(b.no || '');
    });
    if (!list.length) { toast('No credit notes to export.'); return; }

    var rows = [];
    list.forEach(function (cn) {
      var b = bizOf(cn.agency || 'lakshmi'), c = E.compute(cn, b);
      var base = {
        Supplier: E.proper(b.name),
        'CN No': cn.no || '',
        Date: cn.date || '',
        'Orig Invoice No': cn.origInvNo || '',
        'Orig Invoice Date': cn.origInvDate || '',
        Reason: cn.reason || '',
        'Buyer Name': E.proper((cn.buyer && cn.buyer.name) || ''),
        'Buyer Address': ((cn.buyer && cn.buyer.addr) || '').replace(/\n/g, ', '),
        'Buyer GSTIN': (cn.buyer && cn.buyer.gstin) || ''
      };
      (cn.items || []).forEach(function (it, idx) {
        if (!it || !it.desc) return;
        var row = Object.assign({}, base);
        row['Item #'] = idx + 1;
        row['Description'] = E.proper(it.desc || '');
        row['HSN'] = it.hsn || '';
        row['Qty'] = parseFloat(it.qty) || 0;
        row['Rate'] = parseFloat(it.rate) || 0;
        row['Taxable Value'] = parseFloat(it.qty) * parseFloat(it.rate) || 0;
        row['GST %'] = it.gst || '';
        var itc = c.items && c.items[idx];
        row['GST Amount'] = itc ? (itc.tax || 0) : 0;
        row['Item Total'] = itc ? (itc.total || 0) : 0;
        row['Taxable Total'] = '';
        row['Total Tax'] = '';
        row['Net Amount'] = '';
        rows.push(row);
      });
      // summary row
      var sum = Object.assign({}, base);
      sum['Item #'] = ''; sum['Description'] = ''; sum['HSN'] = ''; sum['Qty'] = ''; sum['Rate'] = '';
      sum['Taxable Value'] = c.taxable || 0;
      sum['GST %'] = ''; sum['GST Amount'] = c.tax || 0; sum['Item Total'] = '';
      sum['Taxable Total'] = c.taxable || 0;
      sum['Total Tax'] = c.tax || 0;
      sum['Net Amount'] = c.net || 0;
      rows.push(sum);
      rows.push({});
    });

    var ws = XLSX.utils.json_to_sheet(rows);
    var cols = [18,14,12,16,16,22,24,32,18,8,28,10,8,10,12,10,12,12,12,12];
    ws['!cols'] = cols.map(function (w) { return { wch: w }; });
    var wb = XLSX.utils.book_new();
    var hasFilter = filter && filter !== 'all';
    var sheetName = hasFilter ? (E.proper(AGENCIES[filter] ? AGENCIES[filter].name : filter) + ' CNs') : 'All Credit Notes';
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
    var wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    var blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    var label = hasFilter ? slug(filter, 20) : 'all';
    a.href = url;
    a.download = 'credit-notes-' + label + '-' + today() + '.xlsx';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 1000);
    toast('Excel statement downloaded.');
  }

  $('btnCnExportXlsx').addEventListener('click', exportCNXlsx);

  $('z-agency').addEventListener('change', function () {
    saveBizNow();
    settingsAg = AGENCIES[v('z-agency')] ? v('z-agency') : 'lakshmi';
    $('bizState').textContent = 'Saved'; $('bizState').className = 'pill';
    fillBiz();
  });
  BIZ_KEYS.forEach(function (k) { var i = $('z-' + k); if (i) i.addEventListener('input', bizChanged); });
  ['logo', 'seal', 'sign'].forEach(bindUpload);
  $('rm-seal').addEventListener('click', function () { putDoc('img-seal-' + settingsAg, { data: '' }); fillBiz(); refresh(); });
  $('rm-sign').addEventListener('click', function () { putDoc('img-sign-' + settingsAg, { data: '' }); fillBiz(); refresh(); });
  $('rs-logo').addEventListener('click', function () { putDoc('img-logo-' + settingsAg, { data: '', custom: false }); fillBiz(); refresh(); });
  $('btnBackup').addEventListener('click', backup);
  $('up-backup').addEventListener('change', restore);

  // Google Drive + Gmail buttons
  $('btnGSignIn').addEventListener('click', gSignIn);
  $('btnGReload').addEventListener('click', function () { gDriveLoad(); });
  $('btnGSignOut').addEventListener('click', gSignOut);

  // WhatsApp: share PDF via Web Share API (native share sheet with PDF) if available, else text link
  $('aWa').addEventListener('click', async function (e) {
    if (!(window.jspdf && window.jspdf.jsPDF)) return; // PDF lib not loaded yet, let href open
    if (!saveCurrent(true)) { e.preventDefault(); return; }
    var pf = buildPdfBlob();
    if (navigator.share && navigator.canShare) {
      var file = new File([pf.blob], pf.filename, { type: 'application/pdf' });
      if (navigator.canShare({ files: [file] })) {
        e.preventDefault();
        try { await navigator.share({ files: [file] }); }
        catch (err) { if (err.name !== 'AbortError') window.open($('aWa').href, '_blank'); }
        return;
      }
    }
    // fallback: let the href open WhatsApp with text message
  });

  // Email: use Gmail API when signed in; Web Share API (native share with PDF) or mailto: otherwise
  $('aMail').addEventListener('click', async function (e) {
    if (gToken) { e.preventDefault(); gmailCompose(); return; }
    if (!(window.jspdf && window.jspdf.jsPDF)) return; // PDF lib not loaded yet, let mailto open
    if (!saveCurrent(true)) { e.preventDefault(); return; }
    var pf = buildPdfBlob();
    if (navigator.share && navigator.canShare) {
      var file = new File([pf.blob], pf.filename, { type: 'application/pdf' });
      if (navigator.canShare({ files: [file] })) {
        e.preventDefault();
        try { await navigator.share({ files: [file] }); }
        catch (err) { if (err.name !== 'AbortError') window.open($('aMail').href, '_blank'); }
        return;
      }
    }
    // fallback: default <a href="mailto:..."> opens the system email client
  });

  // initSync() disabled — invoices saved to localStorage + Google Drive when signed in
  // initSync();

  /* ================================================================
     TEST CERTIFICATE MODULE
  ================================================================ */
  (function () {
    /* Product data for each agency — extracted from the Excel test reports */
    /* isSSA flag: SSA (Blaine) result is a plain number (cm²/gm), no % symbol */
    var TC_PRODUCTS = {
      lakshmi: [
        {
          name: 'Quartz Silica Powder 300 Mesh',
          params: [
            { name: 'Moisture Content (%)',         isSSA: false },
            { name: 'SSA (Blaine) cm²/gm',    isSSA: true  },
            { name: 'Retained on 45 Micron (%)',    isSSA: false },
            { name: 'Purity (SiO₂) (%)',       isSSA: false }
          ]
        },
        {
          name: 'Fly Ash',
          params: [
            { name: 'Moisture Content (%)',         isSSA: false },
            { name: 'SSA (Blaine) cm²/gm',    isSSA: true  },
            { name: 'Retained on 45 Micron (%)',    isSSA: false }
          ]
        },
        {
          name: 'Mineral Gypsum Powder 300 Mesh',
          params: [
            { name: 'Moisture Content (%)',         isSSA: false },
            { name: 'Purity (CaSO₄·2H₂O) (%)', isSSA: false }
          ]
        }
      ],
      garuda: [
        {
          name: 'Lime Stone Powder 300 Mesh',
          params: [
            { name: 'Moisture Content (%)',         isSSA: false },
            { name: 'SSA (Blaine) cm²/gm',    isSSA: true  },
            { name: 'Retained on 45 Micron (%)',    isSSA: false },
            { name: 'Purity (CaCO₃) (%)',      isSSA: false }
          ]
        },
        {
          name: 'Quartz Silica Powder 300 Mesh',
          params: [
            { name: 'Moisture Content (%)',         isSSA: false },
            { name: 'SSA (Blaine) cm²/gm',    isSSA: true  },
            { name: 'Retained on 45 Micron (%)',    isSSA: false },
            { name: 'Purity (SiO₂) (%)',       isSSA: false }
          ]
        },
        {
          name: 'Micro Silica Powder 400 Mesh',
          params: [
            { name: 'Moisture Content (%)',         isSSA: false },
            { name: 'SSA (Blaine) cm²/gm',    isSSA: true  },
            { name: 'Retained on 45 Micron (%)',    isSSA: false },
            { name: 'Purity (SiO₂) (%)',       isSSA: false }
          ]
        }
      ]
    };

    function tcAgency() { return $('tc-agency').value; }

    function renderParamInputs() {
      var ag = tcAgency();
      var pidx = parseInt($('tc-product').value, 10);
      var prod = (TC_PRODUCTS[ag] || [])[pidx] || {};
      var params = prod.params || [];
      var tbody = $('tc-params-tbody');
      tbody.innerHTML = '';
      params.forEach(function (p, i) {
        var tr = document.createElement('tr');
        tr.style.borderBottom = '1px solid #eee';
        tr.innerHTML =
          '<td style="padding:5px 4px;vertical-align:middle;font-size:12px">' + p.name + '</td>' +
          '<td style="padding:3px 4px"><input type="text" id="tc-res-' + i + '" placeholder="Result" autocomplete="new-password" ' +
          'style="width:100%;font-size:12px;border:1px solid #ccc;border-radius:4px;padding:3px 5px">' +
          (p.isSSA ? '' : '<span style="font-size:10px;color:#888;display:block;margin-top:1px">enter value only (% added auto)</span>') +
          '</td>';
        tbody.appendChild(tr);
        /* auto-preview on result input */
        var inp = tr.querySelector('input');
        if (inp) inp.addEventListener('input', renderTcPreview);
      });
      $('tc-params-inputs').style.display = '';
    }

    function populateTcProducts() {
      var ag = tcAgency();
      var sel = $('tc-product');
      sel.innerHTML = '';
      (TC_PRODUCTS[ag] || []).forEach(function (p, i) {
        var opt = document.createElement('option');
        opt.value = i;
        opt.textContent = p.name;
        sel.appendChild(opt);
      });
      renderParamInputs();
    }

    function buildCertData() {
      var ag = tcAgency();
      var pidx = parseInt($('tc-product').value, 10);
      var prod = (TC_PRODUCTS[ag] || [])[pidx] || {};
      var params = (prod.params || []).map(function (p, i) {
        var reqVal = ($('tc-req-' + i) ? $('tc-req-' + i).value.trim() : '');
        var resVal = ($('tc-res-' + i) ? $('tc-res-' + i).value.trim() : '');
        /* Auto-append % for non-SSA params if user typed a bare number */
        if (!p.isSSA && resVal && !/[%a-zA-Z]/.test(resVal)) {
          resVal = resVal + '%';
        }
        return { name: p.name, required: reqVal, result: resVal, isSSA: !!p.isSSA };
      });
      return {
        agency: ag,
        product: prod.name || '',
        params: params,
        dc: $('tc-dc').value.trim(),
        date: $('tc-date').value,
        truck: $('tc-truck').value.trim()
      };
    }

    function getImagesForTC(ag) { return imagesOf(ag); }
    function tcBiz(ag) { return bizOf(ag); }

    function renderTcPreview() {
      var cert = buildCertData();
      var ag = cert.agency;
      var biz = tcBiz(ag);
      var images = getImagesForTC(ag);
      /* Use a jsPDF doc for accurate text measurement (same as invoice preview) */
      if (!(window.jspdf && window.jspdf.jsPDF)) { toast('PDF maker not loaded. Try refreshing.'); return; }
      var doc = newDoc('portrait');
      var L = E.layoutCert(cert, biz, images, E.pdfMeasure(doc));
      var svg = E.toSVG(L);
      var pane = $('tc-preview-pane');
      pane.style.display = '';
      pane.innerHTML = '';
      var wrapper = document.createElement('div');
      wrapper.style.cssText = 'max-width:794px;margin:0 auto;box-shadow:0 2px 8px rgba(0,0,0,.18);background:#fff';
      wrapper.innerHTML = svg;
      pane.appendChild(wrapper);
    }

    function downloadTcPdf() {
      if (!(window.jspdf && window.jspdf.jsPDF)) { toast('PDF maker not loaded. Try refreshing.'); return; }
      var cert = buildCertData();
      var ag = cert.agency;
      var biz = tcBiz(ag);
      var images = getImagesForTC(ag);
      var doc = newDoc('portrait');
      var L = E.layoutCert(cert, biz, images, E.pdfMeasure(doc));
      E.toPDF(doc, L);
      var date = cert.date || new Date().toISOString().slice(0, 10);
      var fname = 'TestCert_' + (ag === 'lakshmi' ? 'LAK' : 'GAR') + '_' + date.replace(/-/g, '') + '.pdf';
      var blob = doc.output('blob');
      if (navigator.share && navigator.canShare) {
        var file = new File([blob], fname, { type: 'application/pdf' });
        if (navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file] }).catch(function () { doc.save(fname); });
          return;
        }
      }
      doc.save(fname);
    }

    /* ── Saved Test Certificates ──────────────────────────── */
    var TC_SAVED_KEY = 'tc-saved-certs';

    function tcSavedList() {
      try { return JSON.parse(lsGet(TC_SAVED_KEY) || '[]'); } catch(e) { return []; }
    }

    function saveTcCert() {
      var d = buildCertData();
      if (!d.product) { alert('⚠️ Please select a Product first (from the dropdown), then click Save TC.'); return; }
      var list = tcSavedList();
      var entry = {
        id: Date.now(),
        agency: d.agency,
        product: d.product,
        dc: d.dc || '',
        date: d.date || '',
        truck: d.truck || '',
        params: d.params,
        savedAt: new Date().toISOString()
      };
      list.unshift(entry);                    /* newest first */
      lsSet(TC_SAVED_KEY, JSON.stringify(list));
      renderTcSaved();
      updateTcBadge();
      var btn = $('tc-save-btn');
      btn.textContent = 'Saved ✓';
      btn.style.background = '#34a853';
      setTimeout(function () {
        btn.textContent = 'Save TC';
        btn.style.background = '';
      }, 1800);
    }

    function deleteTcCert(id) {
      var list = tcSavedList().filter(function(e){ return e.id !== id; });
      lsSet(TC_SAVED_KEY, JSON.stringify(list));
      renderTcSaved();
      updateTcBadge();
    }

    function updateTcBadge() {
      var n = tcSavedList().length;
      var el = $('tcSavedCount');
      if (el) el.textContent = n ? '(' + n + ')' : '';
    }

    function loadTcCert(entry) {
      /* Silently populate form fields then immediately download PDF */
      /* 1. Set agency */
      var agSel = $('tc-agency');
      if (agSel) {
        for (var i = 0; i < agSel.options.length; i++) {
          if (agSel.options[i].value === entry.agency || agSel.options[i].text === entry.agency) {
            agSel.selectedIndex = i; break;
          }
        }
        populateTcProducts();
      }
      /* 2. Set product */
      var prSel = $('tc-product');
      if (prSel) {
        for (var j = 0; j < prSel.options.length; j++) {
          if (prSel.options[j].text === entry.product || prSel.options[j].value === entry.product) {
            prSel.selectedIndex = j; break;
          }
        }
        renderParamInputs();
      }
      /* 3. Restore header fields */
      if ($('tc-dc'))    $('tc-dc').value    = entry.dc    || '';
      if ($('tc-date'))  $('tc-date').value  = entry.date  || '';
      if ($('tc-truck')) $('tc-truck').value = entry.truck || '';
      /* 4. Restore param results */
      if (entry.params) {
        entry.params.forEach(function(p, idx) {
          var el = $('tc-res-' + idx);
          if (el) el.value = p.result || '';
        });
      }
      /* 5. Build cert data directly from entry (avoids relying on DOM timing) */
      var cert = {
        agency:  entry.agency  || '',
        product: entry.product || '',
        params:  entry.params  || [],
        dc:      entry.dc      || '',
        date:    entry.date    || '',
        truck:   entry.truck   || ''
      };
      /* 6. Generate and download PDF immediately */
      if (!(window.jspdf && window.jspdf.jsPDF)) { toast('PDF maker not loaded. Try refreshing.'); return; }
      var ag  = cert.agency;
      var biz = tcBiz(ag);
      var images = getImagesForTC(ag);
      var doc = newDoc('portrait');
      var L = E.layoutCert(cert, biz, images, E.pdfMeasure(doc));
      E.toPDF(doc, L);
      var date = cert.date || new Date().toISOString().slice(0, 10);
      var fname = 'TestCert_' + (ag === 'lakshmi' ? 'LAK' : 'GAR') + '_' + date.replace(/-/g, '') + '.pdf';
      var blob = doc.output('blob');
      var isMobile = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
      if (isMobile && navigator.share && navigator.canShare) {
        var file = new File([blob], fname, { type: 'application/pdf' });
        if (navigator.canShare({ files: [file] })) {
          navigator.share({ files: [file] }).catch(function () { doc.save(fname); });
          return;
        }
      }
      doc.save(fname);
    }

    /* ── Tree collapse state ── */
    var tcTreeOpen = true;
    window.tcToggleTree = function() {
      tcTreeOpen = !tcTreeOpen;
      var wrap  = $('tc-saved-list');
      var arrow = $('tc-tree-arrow');
      if (wrap)  wrap.style.display  = tcTreeOpen ? '' : 'none';
      if (arrow) arrow.style.transform = tcTreeOpen ? 'rotate(90deg)' : 'rotate(0deg)';
    };

    /* Track which product groups are collapsed: key = product name */
    var tcGroupCollapsed = {};
    window.tcToggleGroup = function(prod) {
      tcGroupCollapsed[prod] = !tcGroupCollapsed[prod];
      renderTcSaved();
    };

    function renderTcSaved() {
      var list   = tcSavedList();
      var filter = ($('tc-saved-filter') || {}).value || '';
      var cnt    = $('tc-saved-count');
      var wrap   = $('tc-saved-list');
      if (!wrap) return;

      if (filter) list = list.filter(function(e){ return e.agency === filter; });
      if (cnt) cnt.textContent = list.length ? '(' + list.length + ')' : '';

      if (!list.length) {
        wrap.innerHTML = '<div style="color:#aaa;font-size:12px;text-align:center;padding:14px 0">'
                       + 'No saved certificates yet. Fill the form and tap <b>💾 Save TC</b>.</div>';
        return;
      }

      /* Group by product */
      var groups = {}, order = [];
      list.forEach(function(e) {
        var key = e.product || 'Unknown';
        if (!groups[key]) { groups[key] = []; order.push(key); }
        groups[key].push(e);
      });

      var html = '<div style="border:1px solid #e0e0e0;border-radius:8px;overflow:hidden">';
      order.forEach(function(prod, gi) {
        var entries  = groups[prod];
        var collapsed = tcGroupCollapsed[prod];
        var isLast   = gi === order.length - 1;
        /* Product group header — Power BI style arrow on left */
        html += '<div onclick="tcToggleGroup(\'' + prod.replace(/'/g, "\\'") + '\')" '
              +      'style="display:flex;align-items:center;gap:6px;'
              +             'padding:8px 12px;background:#f1f3f4;cursor:pointer;user-select:none;'
              +             (gi > 0 ? 'border-top:1px solid #e0e0e0;' : '') + '">'
              +   '<span style="font-size:11px;color:#1a73e8;display:inline-block;width:14px;text-align:center;'
              +         'transition:transform .15s;transform:' + (collapsed ? 'rotate(0deg)' : 'rotate(90deg)') + '">▶</span>'
              +   '<span style="font-size:12px;font-weight:700;color:#1a73e8;letter-spacing:.3px;flex:1">'
              +     prod.toUpperCase()
              +     ' <span style="font-weight:400;color:#5f6368;font-size:11px">(' + entries.length + ')</span>'
              +   '</span>'
              + '</div>';

        /* Entries (hidden when collapsed) */
        if (!collapsed) {
          entries.forEach(function(e, ei) {
            var dt    = e.date ? new Date(e.date + 'T00:00:00').toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }) : '—';
            var dc    = e.dc   ? 'DC ' + e.dc : '—';
            var truck = e.truck || '';
            var saved = e.savedAt ? new Date(e.savedAt).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'2-digit' }) : '';
            var agLabel = e.agency === 'garuda' ? 'Garuda' : 'Lakshmi';
            var isLastEntry = ei === entries.length - 1;
            html += '<div style="display:flex;align-items:center;justify-content:space-between;'
                  +            'padding:7px 12px 7px 20px;background:#fff;'
                  +            (!isLastEntry || !isLast ? 'border-bottom:1px solid #f0f0f0;' : '') + '">'
                  +   '<div style="display:flex;align-items:center;gap:6px;flex:1;min-width:0">'
                  +     '<span style="font-size:9px;color:#bbb;display:inline-block;width:14px;text-align:center">▶</span>'
                  +     '<div style="min-width:0">'
                  +       '<div style="font-size:12px;color:#202124;font-weight:500">'
                  +         dc + (truck ? ' &nbsp;·&nbsp; ' + truck : '')
                  +       '</div>'
                  +       '<div style="font-size:10.5px;color:#80868b;margin-top:1px">'
                  +         agLabel + ' &nbsp;·&nbsp; ' + dt
                  +         (saved ? ' &nbsp;·&nbsp; Saved ' + saved : '')
                  +       '</div>'
                  +     '</div>'
                  +   '</div>'
                  +   '<div style="display:flex;gap:5px;flex-shrink:0;margin-left:8px">'
                  +     '<button onclick="tcLoadEntry(' + e.id + ')" '
                  +             'title="Download PDF" '
                  +             'style="font-size:12px;padding:3px 10px;background:#1a73e8;color:#fff;'
                  +                    'border:none;border-radius:5px;cursor:pointer;white-space:nowrap">⬇ PDF</button>'
                  +     '<button onclick="tcDeleteEntry(' + e.id + ')" '
                  +             'title="Delete" '
                  +             'style="font-size:12px;padding:3px 8px;background:#fff;color:#ea4335;'
                  +                    'border:1px solid #ea4335;border-radius:5px;cursor:pointer">✕</button>'
                  +   '</div>'
                  + '</div>';
          });
        }
      });
      html += '</div>';
      wrap.innerHTML = html;
    }

    function exportTcToExcel() {
      var list = tcSavedList();
      var filter = ($('tc-saved-filter') || {}).value || '';
      if (filter) list = list.filter(function(e){ return e.agency === filter; });
      if (!list.length) { alert('No saved certificates to export.'); return; }

      /* Collect all unique param names across all entries */
      var allParams = [];
      list.forEach(function(e) {
        (e.params || []).forEach(function(p) {
          if (p.name && allParams.indexOf(p.name) === -1) allParams.push(p.name);
        });
      });

      /* Build CSV rows */
      var esc = function(v) {
        var s = String(v == null ? '' : v);
        if (s.indexOf(',') > -1 || s.indexOf('"') > -1 || s.indexOf('\n') > -1)
          return '"' + s.replace(/"/g, '""') + '"';
        return s;
      };

      var headers = ['Agency', 'Product', 'DC Number', 'Date', 'Truck Number'].concat(allParams).concat(['Saved On']);
      var rows = [headers.map(esc).join(',')];

      list.forEach(function(e) {
        var row = [
          e.agency || '',
          e.product || '',
          e.dc || '',
          e.date || '',
          e.truck || ''
        ];
        allParams.forEach(function(pname) {
          var found = (e.params || []).find(function(p){ return p.name === pname; });
          row.push(found ? (found.result || '') : '');
        });
        row.push(e.savedAt ? new Date(e.savedAt).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }) : '');
        rows.push(row.map(esc).join(','));
      });

      var csv = rows.join('\r\n');
      var label = filter ? filter.charAt(0).toUpperCase() + filter.slice(1) + '-' : '';
      var filename = 'TC-' + label + new Date().toISOString().slice(0,10) + '.csv';
      try {
        /* Try Blob download first (desktop Chrome) */
        var blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function(){ URL.revokeObjectURL(url); }, 1000);
      } catch(e) {
        /* Fallback: open data URI in new tab (mobile) */
        window.open('data:text/csv;charset=utf-8,' + encodeURIComponent('﻿' + csv));
      }
    }

    /* Expose load/delete globally so inline onclick can reach them */
    window.tcLoadEntry = function(id) {
      var entry = tcSavedList().find(function(e){ return e.id === id; });
      if (entry) loadTcCert(entry);
    };
    window.tcDeleteEntry = function(id) {
      if (confirm('Delete this saved certificate?')) deleteTcCert(id);
    };

    /* Init */
    populateTcProducts();
    renderTcSaved();
    updateTcBadge();

    $('tc-agency').addEventListener('change', function () {
      populateTcProducts();   /* repopulates products then auto-renders via product change */
      renderTcPreview();
    });
    $('tc-product').addEventListener('change', function () {
      renderParamInputs();
      renderTcPreview();   /* always auto-render when product changes */
    });
    if ($('tc-preview-btn')) $('tc-preview-btn').addEventListener('click', renderTcPreview);
    if ($('tc-save-btn')) $('tc-save-btn').addEventListener('click', saveTcCert);
    if ($('tc-pdf-btn')) $('tc-pdf-btn').addEventListener('click', downloadTcPdf);

    /* auto-preview on header field changes */
    ['tc-dc', 'tc-truck'].forEach(function (id) {
      $( id ).addEventListener('input', renderTcPreview);
    });
    $('tc-date').addEventListener('change', renderTcPreview);

    if ($('tc-saved-filter')) $('tc-saved-filter').addEventListener('change', renderTcSaved);
    if ($('tc-export-btn')) $('tc-export-btn').addEventListener('click', exportTcToExcel);
  }());

})();
