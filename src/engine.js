/* Invoice engine: totals, amount in words, and one page layout that both the
   on-screen preview (SVG) and the PDF are drawn from. Units are millimetres on A4. */
var InvoiceEngine = (function () {
  'use strict';
  var PT = 0.352778; // mm per point
  var FONT = 'times'; // PDF font; registerFonts switches it to the embedded Calibri-compatible face

  function num(v) {
    var n = parseFloat(String(v == null ? '' : v).replace(/,/g, ''));
    return isFinite(n) ? n : 0;
  }
  function r2(x) { return Math.round((x + Number.EPSILON) * 100) / 100; }
  /* Indian accounting format: 1,23,456.78 */
  function f2(x) {
    var n = r2(x);
    var parts = Math.abs(n).toFixed(2).split('.');
    var int = parts[0], dec = parts[1];
    if (int.length > 3) {
      var last3 = int.slice(-3);
      var rest = int.slice(0, -3);
      rest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
      int = rest + ',' + last3;
    }
    return (n < 0 ? '-' : '') + int + '.' + dec;
  }
  function stateCode(gstin) {
    var m = /^\s*(\d{2})/.exec(gstin || '');
    return m ? m[1] : '';
  }
  // The embedded font is cut down to Latin text only.
  function clean(s) {
    return String(s == null ? '' : s)
      .replace(/₹/g, 'Rs.')
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/[–—]/g, '-')
      .replace(/[^\x20-\x7E\xA0-\xFF]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
  /* Proper case: first letter of each word capital, the rest small. Words typed in mixed case (IndusInd)
     and anything joined to a digit (25KG, 2nd, TN23BQ3193) stay as typed. */
  var KEEP = { APR: 1 }; // abbreviations that stay in capitals
  function proper(s) {
    return clean(s).replace(/[A-Za-z\xC0-\xD6\xD8-\xF6\xF8-\xFF]+/g, function (w, off, str) {
      var prev = off > 0 ? str.charAt(off - 1) : '', next = str.charAt(off + w.length);
      if (/[0-9]/.test(prev) || /[0-9]/.test(next)) return w;
      var up = w.toUpperCase(), lo = w.toLowerCase();
      if (KEEP[up]) return up;
      if (w !== up && w !== lo) return w;
      if (prev === "'" && off >= 2 && /[A-Za-z]/.test(str.charAt(off - 2)) && w.length <= 2) return lo;
      return up.charAt(0) + lo.slice(1);
    });
  }
  function lines(s) {
    return String(s == null ? '' : s).split(/\r?\n/).map(clean).filter(Boolean);
  }

  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dateLong(iso) { // 2026-11-05 -> 5-Nov-2026
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? (+m[3]) + '-' + MONTHS[+m[2] - 1] + '-' + m[1] : clean(iso);
  }
  function dateSlash(iso) { // 2026-11-03 -> 03/11/2026
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return m ? m[3] + '/' + m[2] + '/' + m[1] : clean(iso);
  }
  function rateText(v) {
    var n = num(v);
    return Math.abs(n - Math.round(n)) < 1e-9 ? String(Math.round(n)) : n.toFixed(2);
  }

  /* ---------- totals ---------- */
  function compute(inv, biz) {
    var sc = stateCode(biz.gstin), bc = stateCode(inv.buyer && inv.buyer.gstin);
    var mode = inv.taxMode;
    if (mode !== 'intra' && mode !== 'inter') mode = (sc && bc && sc !== bc) ? 'inter' : 'intra';
    var out = [], amount = 0, cgst = 0, sgst = 0, igst = 0;
    (inv.items || []).forEach(function (it) {
      var desc = clean(it.desc), qty = num(it.qty), rate = num(it.rate);
      if (!desc && !qty && !rate) return;
      var gst = num(it.gst), amt = r2(qty * rate);
      var cp = 0, sp = 0, ip = 0, ca = 0, sa = 0, ia = 0;
      if (mode === 'intra') { cp = sp = gst / 2; ca = r2(amt * cp / 100); sa = ca; }
      else { ip = gst; ia = r2(amt * ip / 100); }
      out.push({ hsn: clean(it.hsn), desc: desc, qty: qty, rate: rate, amt: amt, cp: cp, ca: ca, sp: sp, sa: sa, ip: ip, ia: ia });
      amount += amt; cgst += ca; sgst += sa; igst += ia;
    });
    amount = r2(amount); cgst = r2(cgst); sgst = r2(sgst); igst = r2(igst);
    var gross = r2(amount + cgst + sgst + igst);
    var sd = r2(num(inv.schemesDisc)), od = r2(num(inv.otherDisc));
    var pre = r2(gross - sd - od);
    var ro = inv.roundOff === false ? 0 : r2(Math.round(pre) - pre);
    return { mode: mode, lines: out, amount: amount, cgst: cgst, sgst: sgst, igst: igst, gross: gross, sd: sd, od: od, ro: ro, net: r2(pre + ro) };
  }

  /* ---------- amount in words (Indian numbering) ---------- */
  var ONES = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE',
    'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'];
  var TENS = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];
  function two(n) { return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''); }
  function three(n) {
    var h = Math.floor(n / 100), r = n % 100;
    return (h ? ONES[h] + ' HUNDRED' + (r ? ' AND ' : '') : '') + (r ? two(r) : '');
  }
  function intWords(n) {
    if (n === 0) return 'ZERO';
    var parts = [];
    var cr = Math.floor(n / 1e7); n %= 1e7;
    var lk = Math.floor(n / 1e5); n %= 1e5;
    var th = Math.floor(n / 1e3); n %= 1e3;
    if (cr) parts.push(intWords(cr) + ' CRORE');
    if (lk) parts.push(two(lk) + ' LAKH');
    if (th) parts.push(two(th) + ' THOUSAND');
    if (n) parts.push((n < 100 && parts.length ? 'AND ' : '') + three(n));
    return parts.join(' ');
  }
  function amountWords(x) {
    var paiseTotal = Math.round(Math.abs(x) * 100);
    var rupees = Math.floor(paiseTotal / 100), paise = paiseTotal % 100;
    return proper('RUPEES ' + intWords(rupees) + (paise ? ' AND PAISE ' + two(paise) : '') + ' ONLY');
  }

  /* ---------- layout ---------- */
  var COLS = [10, 17, 44, 15, 16, 22, 9, 15, 9, 15, 8, 14]; // S.No HSN Desc Rate Qty Amount C% CAmt S% SAmt I% IAmt
  var MIN_BODY = 62, LINE = 4.2, ROW_GAP = 3;

  function layout(inv, biz, images, measure) {
    var P = [];
    var isCN = inv.docType === 'creditnote';
    /* CN uses A4 landscape (297×210mm); invoice uses A4 portrait (210×297mm) */
    var Lx = 8, Rx = isCN ? 289 : 202, Ty = 10;
    var MID = (Lx + Rx) / 2; // 148.5 for CN landscape, 105 for invoice portrait
    /* CN adds a "Taxable Value" column between Amount and CGST%
       S.No HSN Desc Rate Qty Amount TaxVal CGST% CGSTAmt SGST% SGSTAmt IGST% IGSTAmt */
    var COLS_CN = [10, 17, 76, 17, 17, 24, 24, 10, 22, 10, 22, 10, 22];
    var COLS_ACTIVE = isCN ? COLS_CN : COLS;
    var xs = [Lx];
    COLS_ACTIVE.forEach(function (w) { xs.push(xs[xs.length - 1] + w); });
    var DIV = xs[5];   // Amount col start = split between "Details" and "Invoice To" sections
    var XS  = xs[7];   // left edge of amounts summary box
    var XV  = isCN ? xs[11] : xs[10]; // divider before summary values
    images = images || {};
    var c = compute(inv, biz);

    function rect(x, y, w, h, fill, rx) { P.push({ t: 'rect', x: x, y: y, w: w, h: h, fill: fill || '#f8f9fa', rx: rx || 0 }); }
    function line(x1, y1, x2, y2, w) { P.push({ t: 'line', x1: x1, y1: y1, x2: x2, y2: y2, w: w || 0.25 }); }
    function text(s, x, y, size, bold, align, maxW, color) {
      s = clean(s);
      if (!s) return 0;
      var w = measure(s, size, bold);
      if (maxW && w > maxW) { size = Math.max(size * maxW / w, size * 0.55); w = measure(s, size, bold); }
      P.push({ t: 'text', s: s, x: x, y: y, size: size, bold: !!bold, align: align || 'left', w: w, color: color || null });
      return w;
    }
    function wrap(s, size, bold, maxW) {
      var words = clean(s).split(' '), out = [], cur = '';
      words.forEach(function (wd) {
        var t = cur ? cur + ' ' + wd : wd;
        if (cur && measure(t, size, bold) > maxW) { out.push(cur); cur = wd; } else cur = t;
      });
      if (cur) out.push(cur);
      return out;
    }
    function image(img, bx, by, bw, bh, ha, va) {
      if (!img || !img.data || !img.w || !img.h) return;
      var k = Math.min(bw / img.w, bh / img.h), w = img.w * k, h = img.h * k;
      var x = ha === 'left' ? bx : ha === 'right' ? bx + bw - w : bx + (bw - w) / 2;
      var y = va === 'top' ? by : va === 'bottom' ? by + bh - h : by + (bh - h) / 2;
      P.push({ t: 'img', data: img.data, x: x, y: y, w: w, h: h });
    }

    /* centre-page watermark — use the logo (drawn first so it sits behind all content) */
    (function () {
      var wm = images.wm || images.logo;
      if (!wm || !wm.data || !wm.w || !wm.h) return;
      var maxW = 120, maxH = 120;
      var k = Math.min(maxW / wm.w, maxH / wm.h), w = wm.w * k, h = wm.h * k;
      var pgCY = isCN ? 105 : 148.5; // 210/2=105 for landscape, 297/2=148.5 for portrait
      P.unshift({ t: 'wm', data: wm.data, x: MID - w / 2, y: pgCY - h / 2, w: w, h: h });
    }());

    /* Google-inspired colour accents */
    var BLUE = '#1a73e8', RED = '#ea4335', YELLOW = '#fbbc04', GREEN = '#34a853';
    var CN_RED = '#c0392b', CN_LIGHT = '#fce8e6', CN_MID = '#e74c3c';

    /* letterhead — draw logo first so colour stripe renders on top */
    var logoX = images.agency === 'lakshmi' ? Lx - 8 : Lx - 2;
    image(images.logo, logoX, Ty - 3, 55, 54, 'center', 'center');

    /* Top accent bar — 4-colour for invoice, solid red for credit note */
    var barW = (Rx - Lx) / 4;
    if (isCN) {
      rect(Lx, Ty - 2, Rx - Lx, 2.8, CN_RED);
    } else {
      rect(Lx, Ty - 2, barW, 2.2, BLUE); rect(Lx + barW, Ty - 2, barW, 2.2, RED);
      rect(Lx + barW * 2, Ty - 2, barW, 2.2, YELLOW); rect(Lx + barW * 3, Ty - 2, barW, 2.2, GREEN);
    }

    /* Credit Note diagonal watermark stamp — centred in the page */
    if (isCN) {
      var pgCY2 = isCN ? 105 : 148.5;
      P.unshift({ t: 'stamp', text: 'CREDIT NOTE', x: MID, y: pgCY2, size: 36, color: '#ea4335', opacity: 0.08 });
    }
    var nm = proper(biz.name) || 'Business Name';
    var nameSize = 44, nw = measure(nm, nameSize, true);
    if (nw > 130) nameSize = nameSize * 130 / nw;
    var tag = proper(biz.tagline);
    var hdShift = images.agency === 'apr' ? 7 : 0;
    text(nm, MID + 4 + hdShift, tag ? Ty + 16.5 : Ty + 21, nameSize, true, 'center');
    if (tag) text(tag, MID + 4 + hdShift, Ty + 23, 12.5, false, 'center', 130);
    [biz.addr1, biz.addr2, biz.addr3].forEach(function (a, i) {
      if (tag) text(proper(a), MID + hdShift, Ty + 31.5 + i * 7.8, 17.5, false, 'center', 150);
      else text(proper(a), MID + hdShift, Ty + 30.5 + i * 8.5, 19, false, 'center', 150);
    });
    if (clean(biz.email)) text('Email: ' + biz.email, Lx + 6, Ty + 52, 9, true, 'left', 80);
    var ph = [];
    if (clean(biz.phone)) ph.push('Phone: ' + clean(biz.phone));
    if (clean(biz.cell)) ph.push('Cell: ' + clean(biz.cell));
    text(ph.join(',   '), Rx - 1.5, Ty + 53, 9, true, 'right', 95);

    var y = Ty + 55.5;
    /* Coloured section-header bands */
    rect(Lx, y, DIV - Lx, 8.5, isCN ? '#fce8e6' : '#e8f0fe'); rect(DIV, y, Rx - DIV, 8.5, '#fce8e6');
    line(Lx, y, Rx, y, 0.35);
    text(isCN ? 'GST Credit Note Details' : 'Tax Invoice Details', (Lx + DIV) / 2, y + 6.1, 15, false, 'center', null, isCN ? RED : BLUE);
    text(isCN ? 'Detail of Receiver (Billed To)' : 'Tax Invoice To', (DIV + Rx) / 2, y + 6.1, 15, false, 'center', null, RED);
    var yHead = y;
    y += 8.5;
    line(Lx, y, Rx, y, 0.3);

    /* invoice details (left) */
    var ly = y + 5.5, lx = Lx + 4, vx = Lx + 29, leftW = DIV - vx - 2;
    function field(label, value, always) {
      if (!clean(value) && !always) return;
      text(label, lx, ly, 9.5, true);
      text(': ' + clean(value), vx, ly, 9.5, true, 'left', leftW);
      ly += 4.25;
    }
    field(isCN ? 'Credit Note No' : 'Invoice No', inv.no, true);
    field(isCN ? 'Credit Note Date' : 'Invoice Date', dateLong(inv.date), true);
    if (isCN) { field('Against Invoice No', inv.origInvNo); field('Invoice Date', dateLong(inv.origInvDate)); field('Reason', inv.reason); }
    if (!isCN) field('DC No', inv.dcNo);
    field('GSTIN', biz.gstin, true);
    field('PAN', biz.pan);
    var st = [proper(biz.stateName), stateCode(biz.gstin) || clean(biz.stateCode)].filter(Boolean).join(' : ');
    field('State Code', st);
    if (clean(inv.poNo)) { text('Purchase Order No : ' + clean(inv.poNo), lx, ly, 8.5, true, 'left', DIV - lx - 2); ly += 4.25; }
    if (clean(inv.poDate)) { text('Purchase Order Dated : ' + dateSlash(inv.poDate), lx, ly, 8.5, true, 'left', DIV - lx - 2); ly += 4.25; }

    /* invoice to (right) */
    var b = inv.buyer || {}, ry = y + 5.5, rx = DIV + 2, rw = Rx - rx - 2;
    wrap(proper(b.name) || ' ', 10.5, true, rw).forEach(function (s) { text(s, rx, ry, 10.5, true); ry += 4.4; });
    lines(b.addr).forEach(function (a) {
      wrap(proper(a), 9.5, true, rw).forEach(function (s) { text(s, rx, ry, 9.5, true); ry += 4.25; });
    });
    ry += 1.4;
    function rfield(label, value) {
      if (!clean(value)) return;
      text(label, rx, ry, 9.5, true);
      text(': ' + clean(value), rx + 26, ry, 9.5, true, 'left', rw - 26);
      ry += 4.25;
    }
    rfield('PAN', b.pan);
    rfield('GSTIN', b.gstin);
    if (isCN) {
      var bst = [proper(b.stateName), stateCode(b.gstin) || clean(b.stateCode)].filter(Boolean).join(' : ');
      if (bst) rfield('State & Code', bst);
    }
    rfield('Vehicle No', inv.vehicleNo);

    /* CN landscape page (210mm) is shorter — reduce minimum header height */
    var yH = Math.max(Ty + (isCN ? 83 : 104), Math.max(ly, ry) - 4.25 + 4);
    line(DIV, yHead, DIV, yH, 0.3);
    line(Lx, yH, Rx, yH, 0.35);

    /* goods table header */
    var yS = yH + 6.3, yB = yH + 13.5;
    /* Blue (invoice) or Red (credit note) header band for goods table */
    rect(Lx, yH, Rx - Lx, yB - yH, isCN ? CN_RED : BLUE);
    if (isCN) {
      /* CN: S.No | HSN | Desc | Rate | Qty | Amount | Taxable Value | CGST% | CAmt | SGST% | SAmt | IGST% | IAmt */
      var cnHeads = ['S.No', 'HSN', 'Description', 'Rate', clean(biz.qtyLabel) || 'MT', 'Amount', 'Taxable Value'];
      cnHeads.forEach(function (hd, i) { text(hd, (xs[i] + xs[i + 1]) / 2, yB - 3.3, 9.5, true, 'center', COLS_CN[i] - 1.5, '#ffffff'); });
      [['CGST', 7], ['SGST', 9], ['IGST', 11]].forEach(function (g) {
        var i = g[1];
        text(g[0], (xs[i] + xs[i + 2]) / 2, yS - 1.9, 9.5, true, 'center', null, '#ffffff');
        text('%', (xs[i] + xs[i + 1]) / 2, yB - 3.3, 9.5, true, 'center', null, '#ffffff');
        text('Amt', (xs[i + 1] + xs[i + 2]) / 2, yB - 3.3, 9.5, true, 'center', null, '#ffffff');
      });
      line(xs[7], yS, Rx, yS, 0.25);
    } else {
      var heads = ['S.No', 'HSN Code', 'Description Of Goods', 'Rate', clean(biz.qtyLabel) || 'MT', 'Amount'];
      heads.forEach(function (hd, i) { text(hd, (xs[i] + xs[i + 1]) / 2, yB - 3.3, 9.5, true, 'center', COLS[i] - 1.5, '#ffffff'); });
      [['CGST', 6], ['SGST', 8], ['IGST', 10]].forEach(function (g) {
        var i = g[1];
        text(g[0], (xs[i] + xs[i + 2]) / 2, yS - 1.9, 9.5, true, 'center', null, '#ffffff');
        text('%', (xs[i] + xs[i + 1]) / 2, yB - 3.3, 9.5, true, 'center', null, '#ffffff');
        text('Amt', (xs[i + 1] + xs[i + 2]) / 2, yB - 3.3, 9.5, true, 'center', null, '#ffffff');
      });
      line(xs[6], yS, Rx, yS, 0.25);
    }
    line(Lx, yB, Rx, yB, 0.3);

    /* goods rows */
    var SZ = 9.5, descW = (isCN ? COLS_CN[2] : COLS[2]) - 3, ry2 = yB + 8.5, rows = [], contentH = 0;
    c.lines.forEach(function (it) {
      var dl = wrap(proper(it.desc) || ' ', SZ, true, descW);
      rows.push({ it: it, dl: dl, y: ry2 });
      contentH = ry2 + (dl.length - 1) * LINE - yB;
      ry2 += dl.length * LINE + ROW_GAP;
    });
    /* CN landscape page is 210mm tall — bottomH raised to 62 so seal/signature
       matches the invoice; MIN_BODY for CN reduced to 15 to stay within page */
    var bottomH = isCN ? 62 : 58.5, totalH = 5.4, stripH = 4.6;
    var maxBody = (isCN ? 198 : 282.5) - stripH - bottomH - totalH - yB;
    var bodyH = Math.max(isCN ? 15 : MIN_BODY, contentH + 4);
    var overflow = bodyH > maxBody + 0.01;
    if (overflow) bodyH = maxBody;
    var yBody = yB + bodyH;
    var COLS_ROW = isCN ? COLS_CN : COLS;
    rows.forEach(function (r, i) {
      if (r.y + (r.dl.length - 1) * LINE > yBody - 1.5) return;
      /* alternating row band */
      if (i % 2 === 0) rect(Lx, r.y - 7.5, Rx - Lx, r.dl.length * LINE + 1, isCN ? '#fff0f0' : '#f0f4ff');
      var it = r.it, yy = r.y;
      function right(s, col) { text(s, xs[col + 1] - 1.2, yy, SZ, true, 'right', COLS_ROW[col] - 1.8); }
      function mid(s, col) { text(s, (xs[col] + xs[col + 1]) / 2, yy, SZ, true, 'center', COLS_ROW[col] - 1); }
      mid(String(i + 1), 0);
      mid(it.hsn, 1);
      r.dl.forEach(function (s, k) { text(s, xs[2] + 1.5, yy + k * LINE, SZ, true, 'left', descW + 1); });
      right(rateText(it.rate), 3);
      right(it.qty.toFixed(3), 4);
      right(f2(it.amt), 5);
      if (isCN) {
        right(f2(it.amt), 6);  // Taxable Value = Amount (amount before tax)
        mid(it.cp ? rateText(it.cp) : '', 7); right(f2(it.ca), 8);
        mid(it.sp ? rateText(it.sp) : '', 9); right(f2(it.sa), 10);
        mid(it.ip ? rateText(it.ip) : '', 11); right(f2(it.ia), 12);
      } else {
        mid(f2(it.cp), 6); right(f2(it.ca), 7);
        mid(f2(it.sp), 8); right(f2(it.sa), 9);
        mid(f2(it.ip), 10); right(f2(it.ia), 11);
      }
    });

    /* total row — green accent (invoice) or red accent (credit note) */
    var yT = yBody + totalH;
    rect(Lx, yBody, Rx - Lx, totalH, isCN ? CN_LIGHT : '#e6f4ea');
    line(Lx, yBody, Rx, yBody, 0.3);
    line(Lx, yT, Rx, yT, 0.3);
    text('Total', xs[4] + 1.5, yT - 1.6, 9.5, true, null, null, isCN ? CN_RED : GREEN);
    function tot(v, col) { text(f2(v), xs[col + 1] - 1.2, yT - 1.6, 9.5, true, 'right', COLS_ROW[col] - 1.8); }
    if (isCN) {
      tot(c.amount, 5); tot(c.amount, 6); tot(c.cgst, 8); tot(c.sgst, 10); tot(c.igst, 12);
    } else {
      tot(c.amount, 5); tot(c.cgst, 7); tot(c.sgst, 9); tot(c.igst, 11);
    }
    for (var i = 1; i < xs.length - 1; i++) {
      var top = isCN ? ((i === 8 || i === 10 || i === 12) ? yS : yH)
                     : ((i === 7 || i === 9 || i === 11) ? yS : yH);
      line(xs[i], top, xs[i], i >= 5 ? yT : yBody, 0.25);
    }

    /* amount in words, bank, summary, signature */
    var wy = yT + 4.6;
    wrap('Total Value In Words: ' + amountWords(c.net), 9.5, false, XS - Lx - 7).forEach(function (s) {
      text(s, Lx + 2.5, wy, 9.5, false); wy += LINE;
    });
    var by = Math.max(wy + 6, yT + 24);
    [['Bank Name', proper(biz.bankName)], ['A/C No', clean(biz.bankAc)], ['IFSC', clean(biz.bankIfsc).toUpperCase()], ['Branch', proper(biz.bankBranch)]].forEach(function (r) {
      if (!r[1]) return;
      text(r[0], Lx + 2.5, by, 9.5, false);
      text(': ' + r[1], Lx + 24, by, 9.5, false, 'left', XS - Lx - 28);
      by += 4.3;
    });

    var sy = yT + 4.6;
    if (isCN) {
      /* CN summary: Taxable Amount → CGST → SGST → Total Tax → Net Amount → GST Reverse Charge */
      var cnSumRows = [
        ['Taxable Amount', f2(c.amount)],
        ['CGST', f2(c.cgst)],
        ['SGST', f2(c.sgst)],
        ['Total Tax Amount', f2(c.cgst + c.sgst + c.igst)]
      ];
      cnSumRows.forEach(function (r) {
        text(r[0], XS + 5, sy, 10, true);
        text(r[1], Rx - 1.5, sy, 10, true, 'right', Rx - XV - 2.5);
        sy += 4.3;
      });
      var yNetTop = sy - 4.3 + 1.5, yNet = yNetTop + 4.3;
      rect(XS, yNetTop, Rx - XS, yNet - yNetTop, CN_LIGHT);
      line(XS, yNetTop, Rx, yNetTop, 0.3);
      text('Net Amount', XS + 5, yNet, 10, true, null, null, CN_RED);
      text(f2(c.net), Rx - 1.5, yNet, 10, true, 'right', Rx - XV - 2.5, CN_RED);
      var yGST = yNet + 1.7;
      text('GST on Reverse Charge', XS + 5, yGST + 3.2, 9.5, false);
      text(': No', XS + 44, yGST + 3.2, 9.5, false);
      var ySum = yGST + 5.5;
      line(XS, ySum, Rx, ySum, 0.3);
      line(XS, yT, XS, ySum, 0.3);
      line(XV, yT, XV, ySum, 0.3);
    } else {
      [['Gross Amount', c.gross], ['Schemes Disc', c.sd], ['Other Disc', c.od], ['Round Off', c.ro]].forEach(function (r) {
        text(r[0], XS + 5, sy, 10, true);
        text(f2(r[1]), Rx - 1.5, sy, 10, true, 'right', Rx - XV - 2.5);
        sy += 4.3;
      });
      var yNetTop = sy - 4.3 + 1.5, yNet = yNetTop + 4.3, ySum = yNet + 1.7;
      rect(XS, yNetTop, Rx - XS, yNet - yNetTop, '#e6f4ea');
      line(XS, yNetTop, Rx, yNetTop, 0.3);
      text('Net Amount', XS + 5, yNet, 10, true, null, null, GREEN);
      text(f2(c.net), Rx - 1.5, yNet, 10, true, 'right', Rx - XV - 2.5, GREEN);
      line(XS, ySum, Rx, ySum, 0.3);
      line(XS, yT, XS, ySum, 0.3);
      line(XV, yT, XV, ySum, 0.3);
    }

    var yBlock = yT + bottomH;
    /* Seal + Signature overlapping (signature starts from seal's midpoint) */
    var authH = yBlock - ySum - 7;   /* available height above the "For" label */
    var sealSz = Math.min(authH, 26);
    var signW = Math.min((Rx - XS) * 0.52, 36), signH = Math.min(authH * 0.72, 22);
    /* Seal sits in left portion; signature starts at seal's horizontal centre */
    var midCol = (XS + Rx) / 2;
    var sealX = XS + 4;
    var imgY = ySum + (authH - sealSz) / 2 + 1;
    var signX = sealX + sealSz / 2;   /* signature begins at seal midpoint → overlaps right half of seal */
    var hasItems = inv.items && inv.items.length > 0;
    var hasDate  = !!clean(inv.date);
    if (hasItems && hasDate) {
      image(images.seal, sealX, imgY, sealSz, sealSz, 'center', 'center');
      image(images.sign, signX, imgY + (sealSz - signH) / 2, signW, signH, 'left', 'center');
    }
    text('For ' + nm, midCol, yBlock - 2.3, 9.5, true, 'center', Rx - XS - 4);

    /* copy strip and frame */
    var yBox = yBlock + stripH;
    line(Lx, yBlock, Rx, yBlock, 0.3);
    if (isCN) {
      /* Red copy strip background for CN */
      rect(Lx, yBlock, Rx - Lx, stripH, CN_LIGHT);
      text(proper(inv.copyLabel) || 'Original Credit Note', Rx - 2, yBlock + 3.3, 7.5, true, 'right', null, CN_RED);
      text('GST Credit Note', Lx + 2, yBlock + 3.3, 7.5, true, 'left', null, CN_RED);
    } else {
      text(proper(inv.copyLabel) || 'Original/Duplicate/Triplicate/Extra Copy', Rx - 2, yBlock + 3.3, 7.5, true, 'right');
    }
    line(Lx, Ty, Rx, Ty, isCN ? 0.6 : 0.4); line(Lx, yBox, Rx, yBox, isCN ? 0.6 : 0.4);
    line(Lx, Ty, Lx, yBox, isCN ? 0.6 : 0.4); line(Rx, Ty, Rx, yBox, isCN ? 0.6 : 0.4);
    text(proper(biz.footer), MID, yBox + 8, 13, false, 'center', 190);
    /* Bottom accent bar — solid red for CN, 4-colour for invoice */
    if (isCN) {
      rect(Lx, yBox + 13, Rx - Lx, 2, CN_RED);
    } else {
      rect(Lx, yBox + 13, barW, 2, BLUE); rect(Lx + barW, yBox + 13, barW, 2, RED);
      rect(Lx + barW * 2, yBox + 13, barW, 2, YELLOW); rect(Lx + barW * 3, yBox + 13, barW, 2, GREEN);
    }

    return { prims: P, totals: c, overflow: overflow, pageW: isCN ? 297 : 210, pageH: isCN ? 210 : 297 };
  }

  /* ---------- renderers ---------- */
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function toSVG(L) {
    var pw = L.pageW || 210, ph = L.pageH || 297;
    var o = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + pw + ' ' + ph + '" role="img" aria-label="Invoice preview">',
      '<rect width="' + pw + '" height="' + ph + '" fill="#ffffff"/>'];
    L.prims.forEach(function (p) {
      if (p.t === 'rect') {
        o.push('<rect x="' + p.x.toFixed(2) + '" y="' + p.y.toFixed(2) + '" width="' + p.w.toFixed(2) + '" height="' + p.h.toFixed(2) +
          '" fill="' + esc(p.fill) + '"' + (p.rx ? ' rx="' + p.rx + '"' : '') + '/>');
      } else if (p.t === 'line') {
        var stroke = p.color || '#111111';
        o.push('<line x1="' + p.x1.toFixed(2) + '" y1="' + p.y1.toFixed(2) + '" x2="' + p.x2.toFixed(2) + '" y2="' + p.y2.toFixed(2) +
          '" stroke="' + esc(stroke) + '" stroke-width="' + p.w + '" stroke-linecap="square"/>');
      } else if (p.t === 'text') {
        var anchor = p.align === 'center' ? 'middle' : p.align === 'right' ? 'end' : 'start';
        o.push('<text x="' + p.x.toFixed(2) + '" y="' + p.y.toFixed(2) + '" font-size="' + (p.size * PT).toFixed(3) + '"' +
          (p.bold ? ' font-weight="700"' : '') + ' text-anchor="' + anchor + '"' +
          (p.color ? ' fill="' + esc(p.color) + '"' : '') +
          (p.s.length > 1 ? ' textLength="' + p.w.toFixed(2) + '" lengthAdjust="spacingAndGlyphs"' : '') +
          ' xml:space="preserve">' + esc(p.s) + '</text>');
      } else if (p.t === 'img') {
        o.push('<image href="' + esc(p.data) + '" x="' + p.x.toFixed(2) + '" y="' + p.y.toFixed(2) + '" width="' + p.w.toFixed(2) +
          '" height="' + p.h.toFixed(2) + '" preserveAspectRatio="none"/>');
      } else if (p.t === 'wm') {
        o.push('<image href="' + esc(p.data) + '" x="' + p.x.toFixed(2) + '" y="' + p.y.toFixed(2) + '" width="' + p.w.toFixed(2) +
          '" height="' + p.h.toFixed(2) + '" preserveAspectRatio="xMidYMid meet" opacity="' + (p.opacity || 0.15) + '"/>');
      }
    });
    o.push('</svg>');
    return o.join('');
  }
  function hexToRgb(hex) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    return [r, g, b];
  }
  function toPDF(doc, L) {
    doc.setDrawColor(17, 17, 17);
    doc.setTextColor(0, 0, 0);
    L.prims.forEach(function (p) {
      if (p.t === 'rect') {
        var rgb = hexToRgb(p.fill);
        doc.setFillColor(rgb[0], rgb[1], rgb[2]);
        doc.setDrawColor(rgb[0], rgb[1], rgb[2]);
        doc.rect(p.x, p.y, p.w, p.h, 'F');
        doc.setDrawColor(17, 17, 17);
      } else if (p.t === 'line') {
        doc.setLineWidth(p.w);
        if (p.color && /^#/.test(p.color)) { var lc = hexToRgb(p.color); doc.setDrawColor(lc[0], lc[1], lc[2]); } else { doc.setDrawColor(17, 17, 17); }
        doc.line(p.x1, p.y1, p.x2, p.y2);
        doc.setDrawColor(17, 17, 17);
      }
      else if (p.t === 'text') {
        if (p.color) { var c = hexToRgb(p.color); doc.setTextColor(c[0], c[1], c[2]); } else doc.setTextColor(0, 0, 0);
        doc.setFont(FONT, p.bold ? 'bold' : 'normal');
        doc.setFontSize(p.size);
        doc.text(p.s, p.x, p.y, { align: p.align });
      } else if (p.t === 'img') {
        var fmt = /^data:image\/jpe?g/i.test(p.data) ? 'JPEG' : 'PNG';
        doc.addImage(p.data, fmt, p.x, p.y, p.w, p.h, undefined, 'FAST');
      } else if (p.t === 'wm') {
        try {
          doc.saveGraphicsState();
          doc.setGState(new doc.GState({ opacity: p.opacity || 0.15 }));
          /* skip SVG data URIs — PDF can only handle JPEG/PNG */
          if (/^data:image\/svg/i.test(p.data)) { doc.restoreGraphicsState(); return; }
          var fmt = /^data:image\/jpe?g/i.test(p.data) ? 'JPEG' : 'PNG';
          doc.addImage(p.data, fmt, p.x, p.y, p.w, p.h, undefined, 'FAST');
          doc.restoreGraphicsState();
        } catch (e) { /* graceful skip if GState unsupported */ }
      } else if (p.t === 'stamp') {
        /* Diagonal text watermark stamp — e.g. "CREDIT NOTE" */
        try {
          doc.saveGraphicsState();
          doc.setGState(new doc.GState({ opacity: p.opacity || 0.08 }));
          var sc = hexToRgb(p.color || '#ea4335');
          doc.setTextColor(sc[0], sc[1], sc[2]);
          doc.setFont(FONT, 'bold');
          doc.setFontSize(p.size || 36);
          doc.text(p.text, p.x, p.y, { align: 'center', angle: 45 });
          doc.restoreGraphicsState();
          doc.setTextColor(0, 0, 0);
        } catch (e) { /* graceful skip */ }
      }
    });
    return doc;
  }
  function registerFonts(doc, regularB64, boldB64) {
    try {
      doc.addFileToVFS('Carlito-Regular.ttf', regularB64);
      doc.addFont('Carlito-Regular.ttf', 'Carlito', 'normal');
      doc.addFileToVFS('Carlito-Bold.ttf', boldB64);
      doc.addFont('Carlito-Bold.ttf', 'Carlito', 'bold');
      doc.setFont('Carlito', 'normal');
      FONT = 'Carlito';
      return true;
    } catch (e) { FONT = 'times'; return false; }
  }
  function pdfMeasure(doc) {
    return function (s, size, bold) {
      doc.setFont(FONT, bold ? 'bold' : 'normal');
      doc.setFontSize(size);
      return doc.getTextWidth(s);
    };
  }

  /* ================================================================
     TEST CERTIFICATE LAYOUT
     Renders an A4 portrait test certificate for minerals/powders.
     cert = { agency, product, dc, date, truck, params[] }
     biz   = agency config object
     images= { logo, seal, sign, wm }
  ================================================================ */
  function layoutCert(cert, biz, images, measure) {
    var P = [];
    /* Match invoice margins exactly */
    var Lx = 8, Rx = 202, Ty = 10;
    var MID = (Lx + Rx) / 2; // 105mm

    function rect(x, y, w, h, fill, rx) { P.push({ t: 'rect', x: x, y: y, w: w, h: h, fill: fill || '#f8f9fa', rx: rx || 0 }); }
    function line(x1, y1, x2, y2, lw) { P.push({ t: 'line', x1: x1, y1: y1, x2: x2, y2: y2, w: lw || 0.3 }); }
    function text(s, x, y, size, bold, align, maxW, color) {
      s = clean(s);
      if (!s) return 0;
      var w = measure(s, size, bold);
      if (maxW && w > maxW) { size = Math.max(size * maxW / w, size * 0.55); w = measure(s, size, bold); }
      P.push({ t: 'text', s: s, x: x, y: y, size: size, bold: !!bold, align: align || 'left', w: w, color: color || null });
      return w;
    }
    function image(img, bx, by, bw, bh, ha, va) {
      if (!img || !img.data || !img.w || !img.h) return;
      var k = Math.min(bw / img.w, bh / img.h), w = img.w * k, h = img.h * k;
      var x = ha === 'left' ? bx : ha === 'right' ? bx + bw - w : bx + (bw - w) / 2;
      var y = va === 'top' ? by : va === 'bottom' ? by + bh - h : by + (bh - h) / 2;
      P.push({ t: 'img', data: img.data, x: x, y: y, w: w, h: h });
    }

    var BLUE = '#1a73e8', RED = '#ea4335', YELLOW = '#fbbc04', GREEN = '#34a853';

    /* 1. Watermark — same as invoice (120×120, default opacity 0.15) */
    (function () {
      var wm = (images && images.wm) || (images && images.logo);
      if (!wm || !wm.data || !wm.w || !wm.h) return;
      var maxW = 120, maxH = 120;
      var k = Math.min(maxW / wm.w, maxH / wm.h), w = wm.w * k, h = wm.h * k;
      P.unshift({ t: 'wm', data: wm.data, x: MID - w / 2, y: 148.5 - h / 2, w: w, h: h });
    }());

    /* 2. Page border — all 4 Google colours on each side (thin, certificate-only feature) */
    var bdr = 0.8;
    var pgW = 210, pgH = 297;
    var gColors = [BLUE, RED, YELLOW, GREEN];
    var segW = pgW / 4, segH = pgH / 4;
    gColors.forEach(function(c, i) {
      rect(i * segW, 0,          segW, bdr, c);
      rect(i * segW, pgH - bdr,  segW, bdr, c);
      rect(0,          i * segH, bdr, segH, c);
      rect(pgW - bdr,  i * segH, bdr, segH, c);
    });

    /* 3. Logo — same position/size as invoice */
    var logoX = (images && images.agency) === 'lakshmi' ? Lx - 8 : Lx - 2;
    image(images && images.logo, logoX, Ty - 3, 55, 54, 'center', 'center');

    /* 4. Top accent bar — 4-colour, same as invoice (inside content area, Ty - 2) */
    var barW = (Rx - Lx) / 4;
    rect(Lx, Ty - 2, barW, 2.2, BLUE); rect(Lx + barW, Ty - 2, barW, 2.2, RED);
    rect(Lx + barW * 2, Ty - 2, barW, 2.2, YELLOW); rect(Lx + barW * 3, Ty - 2, barW, 2.2, GREEN);

    /* 5. Agency name — same styling as invoice */
    var nm = proper(biz.name) || 'Agency';
    var nameSize = 44, nw = measure(nm, nameSize, true);
    if (nw > 130) nameSize = nameSize * 130 / nw;
    var tag = proper(biz.tagline);
    var hdShift = (images && images.agency) === 'apr' ? 7 : 0;
    text(nm, MID + 4 + hdShift, tag ? Ty + 16.5 : Ty + 21, nameSize, true, 'center');
    if (tag) text(tag, MID + 4 + hdShift, Ty + 23, 12.5, false, 'center', 130);
    [biz.addr1, biz.addr2, biz.addr3].forEach(function (a, i) {
      if (tag) text(proper(a), MID + hdShift, Ty + 31.5 + i * 7.8, 17.5, false, 'center', 150);
      else     text(proper(a), MID + hdShift, Ty + 30.5 + i * 8.5, 19,   false, 'center', 150);
    });
    if (clean(biz.email)) text('Email: ' + biz.email, Lx + 6, Ty + 52, 9, true, 'left', 80);
    var ph = [];
    if (clean(biz.phone)) ph.push('Phone: ' + clean(biz.phone));
    if (clean(biz.cell))  ph.push('Cell: '  + clean(biz.cell));
    if (ph.length) text(ph.join(',   '), Rx - 1.5, Ty + 53, 9, true, 'right', 95);

    /* 6. Header divider + "TEST CERTIFICATE" section band — transparent, blue text + border lines only */
    var y = Ty + 55.5;
    line(Lx, y, Rx, y, 0.35);
    text('TEST CERTIFICATE', MID, y + 6.1, 15, true, 'center', null, BLUE);
    y += 8.5;
    line(Lx, y, Rx, y, 0.3);

    /* 7. Product name + DC/Date/Truck info — matching invoice "details" section style */
    var infoY = y + 2;
    var lx = Lx + 4, vx = Lx + 32, leftW = MID - vx - 4;
    var rx2 = MID + 2, vx2 = MID + 34, rightW = Rx - vx2 - 2;
    function field2(label, val, lxF, vxF, wF) {
      text(label, lxF, infoY, 9.5, true);
      text(': ' + (clean(val) || '—'), vxF, infoY, 9.5, false, 'left', wF);
      infoY += 4.5;
    }
    if (clean(cert.product)) {
      text(proper(cert.product), MID, infoY + 3, 13, true, 'center', 180, BLUE);
      infoY += 9;
    }
    var col2Start = MID + 2;
    /* Row 1 */
    text('DC No',    lx,        infoY, 9.5, true);
    text(': ' + (clean(cert.dc)    || '—'), vx,         infoY, 9.5, false, 'left', leftW);
    text('Date',     col2Start, infoY, 9.5, true);
    text(': ' + (cert.date ? dateLong(cert.date) : '—'), col2Start + 20, infoY, 9.5, false, 'left', rightW);
    infoY += 5;
    /* Row 2 */
    text('Truck No', lx,        infoY, 9.5, true);
    text(': ' + (clean(cert.truck) || '—'), vx,         infoY, 9.5, false, 'left', leftW);
    text('GST No',   col2Start, infoY, 9.5, true);
    text(': ' + (clean(biz.gstin)  || '—'), col2Start + 20, infoY, 9.5, false, 'left', rightW);
    infoY += 5;

    /* Divider before table */
    line(Lx, infoY + 2, Rx, infoY + 2, 0.3);

    /* 8. Parameters table — 3 columns: Raw Material (merged) | Parameter | Result */
    var tblY = infoY + 7;
    var tblW = Rx - Lx;
    var tblX = Lx;
    /* Column widths: Raw Material ~22%, Parameter ~48%, Result ~30% */
    var rmW  = tblW * 0.22;           /* Raw Material — merged, centred */
    var prW  = tblW * 0.48;           /* Parameter — left-aligned */
    var rsW  = tblW - rmW - prW;      /* Result — left-aligned */
    var hdrH = 10;

    /* Blue header rect */
    rect(tblX, tblY, tblW, hdrH, BLUE);

    /* Header column dividers — light on dark */
    P.push({ t: 'line', x1: tblX + rmW,       y1: tblY + 1, x2: tblX + rmW,       y2: tblY + hdrH - 1, w: 0.4, color: '#6aaaf8' });
    P.push({ t: 'line', x1: tblX + rmW + prW,  y1: tblY + 1, x2: tblX + rmW + prW,  y2: tblY + hdrH - 1, w: 0.4, color: '#6aaaf8' });

    /* Header text — all centred in white */
    text('Raw Material', tblX + rmW / 2,              tblY + 7.2, 10.5, true, 'center', rmW - 2,       '#ffffff');
    text('Parameter',    tblX + rmW + prW / 2,         tblY + 7.2, 10.5, true, 'center', prW - 4,       '#ffffff');
    text('Result',       tblX + rmW + prW + rsW / 2,   tblY + 7.2, 10.5, true, 'center', rsW - 2,       '#ffffff');

    /* Data rows */
    var params = cert.params || [];
    var rowH = 10;
    var totalDataH = params.length * rowH;

    /* Raw Material merged cell — single vertical divider line spanning all rows */
    var dataTopY = tblY + hdrH;
    var dataBotY = dataTopY + totalDataH;
    /* Merged cell vertical right border */
    P.push({ t: 'line', x1: tblX + rmW, y1: dataTopY, x2: tblX + rmW, y2: dataBotY, w: 0.4, color: '#1a73e8' });
    /* Merged cell text — centred horizontally and vertically in the merged area */
    var rmLabel = proper(cert.product) || '';
    if (rmLabel && totalDataH > 0) {
      text(rmLabel, tblX + rmW / 2, dataTopY + totalDataH / 2 + 3.5, 10, true, 'center', rmW - 3);
    }

    params.forEach(function (row, i) {
      var ry = dataTopY + i * rowH;
      /* Parameter and Result cells — left-aligned */
      text(clean(row.name),   tblX + rmW + 3,              ry + 7, 10, false, 'left', prW - 5);
      text(clean(row.result), tblX + rmW + prW + 3,        ry + 7, 10, false, 'left', rsW - 4);
      /* Row separator */
      P.push({ t: 'line', x1: tblX, y1: ry + rowH, x2: tblX + tblW, y2: ry + rowH, w: 0.15, color: '#c8d8f0' });
      /* Parameter / Result divider */
      P.push({ t: 'line', x1: tblX + rmW + prW, y1: ry, x2: tblX + rmW + prW, y2: ry + rowH, w: 0.2, color: '#c0d4f0' });
    });

    /* Table outer frame */
    var tblBotY = tblY + hdrH + params.length * rowH;
    P.push({ t: 'line', x1: tblX,          y1: tblY,    x2: tblX,          y2: tblBotY, w: 0.5, color: '#1a73e8' });
    P.push({ t: 'line', x1: tblX + tblW,   y1: tblY,    x2: tblX + tblW,   y2: tblBotY, w: 0.5, color: '#1a73e8' });
    P.push({ t: 'line', x1: tblX,          y1: tblBotY, x2: tblX + tblW,   y2: tblBotY, w: 0.5, color: '#1a73e8' });

    /* 9. Declaration */
    var declY = tblBotY + 8;
    text('We hereby certify that the above product has been tested and found conforming to the specified parameters.',
      MID, declY, 9.5, false, 'center', 180);

    /* 10. Seal + Signature — on right side; seal anchored, signature overlaps right half of seal */
    (function () {
      var sigY = declY + 10;
      var sealSz = 30;
      var signW = Math.min((Rx - Lx) * 0.42, 40), signH = Math.min(sealSz * 0.72, 22);
      /* anchor seal so combined seal+sign ends at Rx - 8 */
      var sealX = Rx - 8 - signW - sealSz / 2;
      var signX = sealX + sealSz / 2;   /* signature starts at seal midpoint — overlaps right half */
      if (images && images.seal) image(images.seal, sealX, sigY, sealSz, sealSz, 'center', 'center');
      if (images && images.sign) image(images.sign, signX, sigY + (sealSz - signH) / 2, signW, signH, 'left', 'center');
      var sigLineY = sigY + sealSz + 2;
      var midCol = sealX + sealSz / 2 + signW / 2;
      line(sealX - 2, sigLineY, sealX + sealSz / 2 + signW + 2, sigLineY, 0.3);
      text('For ' + nm, midCol, sigLineY + 5, 9.5, true, 'center', sealSz / 2 + signW + 4);
    }());

    /* 11. Bottom content frame — complete box, no accent bar */
    var yBox = 285;
    line(Lx, yBox, Rx, yBox, 0.4);
    text('This is a computer generated test certificate.', Rx - 2, yBox + 3.5, 7.5, false, 'right');
    /* Outer border: complete rectangle enclosing entire content area.
       Top starts at Ty-2 so it sits above the top accent bar; bottom at yBox+7. */
    var yBoxBot = yBox + 7;
    var yTop    = Ty - 2;    /* flush with the top colour strip */
    line(Lx, yTop,    Rx, yTop,    0.4);
    line(Lx, yBoxBot, Rx, yBoxBot, 0.4);
    line(Lx, yTop,    Lx, yBoxBot, 0.4);
    line(Rx, yTop,    Rx, yBoxBot, 0.4);

    return { prims: P, pageW: 210, pageH: 297 };
  }

  return {
    num: num, r2: r2, f2: f2, clean: clean, proper: proper, stateCode: stateCode, dateLong: dateLong, dateSlash: dateSlash,
    compute: compute, amountWords: amountWords, layout: layout, layoutCert: layoutCert, toSVG: toSVG, toPDF: toPDF, pdfMeasure: pdfMeasure, registerFonts: registerFonts
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = InvoiceEngine;
