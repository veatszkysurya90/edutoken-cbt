(window.EDU_BERKAS = window.EDU_BERKAS || {})['word'] = '1.8.0';
/* word.js — Naskah soal → berkas Word (.docx), dibuat sepenuhnya di browser (dimuat hanya saat guru menekan "Unduh Word").
 *  • Rumus LaTeX → persamaan Word asli (OMML): tampil sebagai rumus jadi dan tetap bisa diedit di Word, bukan teks LaTeX.
 *    Jalurnya: KaTeX (LaTeX → MathML) lalu konversi MathML → OMML di berkas ini.
 *  • Tabel, tebal/miring, daftar, dan gambar soal (dikirim server sebagai base64) ikut masuk.
 *  • ZIP ditulis sendiri (metode simpan, tanpa kompresi) → tanpa pustaka tambahan. */
(function () {
  'use strict';
  var EW = window.EduWord = {};
  var HURUF = ['A', 'B', 'C', 'D', 'E'];
  function x(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }

  // ───────── ZIP (store) ─────────
  var CRC = (function () { var t = [], c; for (var n = 0; n < 256; n++) { c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function zip(files) {
    var enc = new TextEncoder(), parts = [], central = [], off = 0;
    function u16(v) { return [v & 255, (v >>> 8) & 255]; }
    function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
    files.forEach(function (f) {
      var name = enc.encode(f.name), data = typeof f.data === 'string' ? enc.encode(f.data) : f.data, crc = crc32(data);
      var head = [].concat([0x50, 0x4B, 3, 4], u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0));
      parts.push(new Uint8Array(head), name, data);
      central.push(new Uint8Array([].concat([0x50, 0x4B, 1, 2], u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), name);
      off += head.length + name.length + data.length;
    });
    var cSize = central.reduce(function (a, b) { return a + b.length; }, 0);
    var end = new Uint8Array([].concat([0x50, 0x4B, 5, 6], u16(0), u16(0), u16(files.length), u16(files.length), u32(cSize), u32(off), u16(0)));
    return new Blob(parts.concat(central, [end]), { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }

  // ───────── LaTeX → MathML (KaTeX) → OMML ─────────
  function el(n) { return [].filter.call(n.childNodes, function (c) { return c.nodeType === 1; }); }
  function teks(n) { return (n.textContent || '').replace(/⁡|⁢|⁣/g, ''); }
  function mr(t, sty) { if (!t) return ''; return '<m:r>' + (sty ? '<m:rPr><m:sty m:val="' + sty + '"/></m:rPr>' : '') + '<w:rPr><w:rFonts w:ascii="Cambria Math" w:hAnsi="Cambria Math"/></w:rPr><m:t xml:space="preserve">' + x(t) + '</m:t></m:r>'; }
  // Rangkaian anak: operator besar (∑, ∫, ∏, …) menyerap ekspresi sesudahnya sebagai badannya (m:e), seperti Word.
  function semua(n) { return urut(el(n)); }
  function urut(k) {
    var out = '';
    for (var i = 0; i < k.length; i++) {
      var c = k[i], nx = k[i + 1];
      if (adalahNary(c) && nx && !(nx.localName === 'mo' && /^[=+\-−<>≤≥,;)\]}|]$/.test(teks(nx)))) { out += om(c, om(nx)); i++; }
      else out += om(c);
    }
    return out;
  }
  function adalahNary(c) { var t = c.localName, k = el(c); return (t === 'msubsup' || t === 'munderover' || t === 'munder' || t === 'msub' || t === 'msup') && k[0] && NARY.indexOf(teks(k[0])) >= 0; }
  function bungkus(tag, isi) { return '<m:' + tag + '>' + isi + '</m:' + tag + '>'; }
  var NARY = '∑∏∐∫∬∭∮⋃⋂⋁⋀⨁⨂';
  function om(n, badan) {
    var t = n.localName, k = el(n), v, E = '<m:e>' + (badan || '') + '</m:e>';
    switch (t) {
      case 'semantics': return k.length ? om(k[0]) : '';
      case 'annotation': case 'annotation-xml': return '';
      case 'mi': v = teks(n); return mr(v, n.getAttribute('mathvariant') === 'bold' ? 'b' : n.getAttribute('mathvariant') === 'normal' || v.length > 1 ? 'p' : '');
      case 'mn': case 'mo': return mr(teks(n), 'p');
      case 'mtext': case 'ms': return mr(teks(n).replace(/ /g, ' '), 'p');
      case 'mspace': return Number(String(n.getAttribute('width') || '').replace('em', '')) >= 0.5 ? mr(' ', 'p') : '';
      case 'msup': if (NARY.indexOf(teks(k[0])) >= 0) return '<m:nary><m:naryPr><m:chr m:val="' + x(teks(k[0])) + '"/><m:limLoc m:val="subSup"/><m:subHide m:val="1"/></m:naryPr><m:sub/>' + bungkus('sup', om(k[1])) + E + '</m:nary>';
        return bungkus('sSup', bungkus('e', om(k[0])) + bungkus('sup', om(k[1] || n)));
      case 'msub': if (NARY.indexOf(teks(k[0])) >= 0) return '<m:nary><m:naryPr><m:chr m:val="' + x(teks(k[0])) + '"/><m:limLoc m:val="subSup"/><m:supHide m:val="1"/></m:naryPr>' + bungkus('sub', om(k[1])) + '<m:sup/>' + E + '</m:nary>';
        return bungkus('sSub', bungkus('e', om(k[0])) + bungkus('sub', om(k[1] || n)));
      case 'msubsup':
        if (NARY.indexOf(teks(k[0])) >= 0) return '<m:nary><m:naryPr><m:chr m:val="' + x(teks(k[0])) + '"/><m:limLoc m:val="subSup"/></m:naryPr>' + bungkus('sub', om(k[1])) + bungkus('sup', om(k[2])) + E + '</m:nary>';
        return bungkus('sSubSup', bungkus('e', om(k[0])) + bungkus('sub', om(k[1])) + bungkus('sup', om(k[2])));
      case 'mfrac': var lt = String(n.getAttribute('linethickness') || ''); return '<m:f>' + (/^0(\.0+)?(px|em|pt)?$/.test(lt) ? '<m:fPr><m:type m:val="noBar"/></m:fPr>' : '') + bungkus('num', om(k[0])) + bungkus('den', om(k[1])) + '</m:f>';
      case 'msqrt': return '<m:rad><m:radPr><m:degHide m:val="1"/></m:radPr><m:deg/>' + bungkus('e', semua(n)) + '</m:rad>';
      case 'mroot': return '<m:rad><m:deg>' + om(k[1]) + '</m:deg>' + bungkus('e', om(k[0])) + '</m:rad>';
      case 'mover':
        v = teks(k[1] || n);
        if (/^[‾¯_̅‾]$/.test(v)) return '<m:bar><m:barPr><m:pos m:val="top"/></m:barPr>' + bungkus('e', om(k[0])) + '</m:bar>';
        if (n.getAttribute('accent') === 'true' || (k[1] && k[1].getAttribute('accent') === 'true')) return '<m:acc><m:accPr><m:chr m:val="' + x(v) + '"/></m:accPr>' + bungkus('e', om(k[0])) + '</m:acc>';
        return bungkus('limUpp', bungkus('e', om(k[0])) + bungkus('lim', om(k[1])));
      case 'munder':
        v = teks(k[1] || n);
        if (/^[_̲‾]$/.test(v)) return '<m:bar><m:barPr><m:pos m:val="bot"/></m:barPr>' + bungkus('e', om(k[0])) + '</m:bar>';
        if (NARY.indexOf(teks(k[0])) >= 0) return '<m:nary><m:naryPr><m:chr m:val="' + x(teks(k[0])) + '"/><m:limLoc m:val="undOvr"/><m:supHide m:val="1"/></m:naryPr>' + bungkus('sub', om(k[1])) + '<m:sup/>' + E + '</m:nary>';
        return bungkus('limLow', bungkus('e', om(k[0])) + bungkus('lim', om(k[1])));
      case 'munderover':
        if (NARY.indexOf(teks(k[0])) >= 0) return '<m:nary><m:naryPr><m:chr m:val="' + x(teks(k[0])) + '"/><m:limLoc m:val="undOvr"/></m:naryPr>' + bungkus('sub', om(k[1])) + bungkus('sup', om(k[2])) + E + '</m:nary>';
        return bungkus('limUpp', bungkus('e', bungkus('limLow', bungkus('e', om(k[0])) + bungkus('lim', om(k[1])))) + bungkus('lim', om(k[2])));
      case 'mtable':
        var baris = k.filter(function (r) { return r.localName === 'mtr' || r.localName === 'mlabeledtr'; }), kol = Math.max.apply(null, baris.map(function (r) { return el(r).length; }).concat([1]));
        return '<m:m><m:mPr><m:mcs><m:mc><m:mcPr><m:count m:val="' + kol + '"/><m:mcJc m:val="center"/></m:mcPr></m:mc></m:mcs></m:mPr>' + baris.map(function (r) { var c = el(r); while (c.length < kol) c.push(null); return '<m:mr>' + c.map(function (d) { return bungkus('e', d ? semua(d) : ''); }).join('') + '</m:mr>'; }).join('') + '</m:m>';
      case 'mrow': case 'math': case 'mstyle': case 'mpadded': case 'menclose': case 'merror':
        // \left( … \right) dan matriks berkurung → pembatas (m:d) agar kurung ikut membesar
        if (k.length >= 2 && k[0].localName === 'mo' && k[k.length - 1].localName === 'mo' && k[0].getAttribute('fence') === 'true' && k[k.length - 1].getAttribute('fence') === 'true') {
          var b = teks(k[0]), e = teks(k[k.length - 1]), isi = urut(k.slice(1, -1));
          return '<m:d><m:dPr><m:begChr m:val="' + x(b) + '"/><m:endChr m:val="' + x(e) + '"/></m:dPr>' + bungkus('e', isi) + '</m:d>';
        }
        return semua(n);
      case 'mphantom': return '';
      default: return k.length ? semua(n) : mr(teks(n), 'p');
    }
  }
  var cacheMath = {};
  function lateksKeOmml(tex) {
    if (cacheMath[tex] !== undefined) return cacheMath[tex];
    var hasil = '';
    try {
      var html = window.katex.renderToString(tex, { output: 'mathml', throwOnError: false, strict: 'ignore', trust: false, maxExpand: 500 });
      var doc = new DOMParser().parseFromString(html, 'text/html'), m = doc.querySelector('math');
      hasil = m ? om(m) : '';
    } catch (e) { hasil = ''; }
    if (!hasil) hasil = mr(tex, 'p');           // cadangan: tampilkan teks apa adanya jika rumus tidak dapat dibaca
    return (cacheMath[tex] = hasil);
  }

  // ───────── EduMark → blok Word ─────────
  var A = '', B = '';
  function blokDari(src) {
    var hold = [];
    function tanda(o) { hold.push(o); return A + (hold.length - 1) + B; }
    var s = String(src == null ? '' : src).replace(/\r\n?/g, '\n');
    s = s.replace(/\\\$/g, function () { return tanda({ t: 'txt', v: '$' }); });
    s = s.replace(/\$\$([\s\S]+?)\$\$/g, function (m, t) { return '\n' + tanda({ t: 'dmath', v: t.trim() }) + '\n'; });
    s = s.replace(/\$([^\s$](?:[^$\n]*?[^\s$])?)\$/g, function (m, t) { return tanda({ t: 'math', v: t }); });
    s = s.replace(/!\[([^\]\n]{0,80})\]\(([A-Za-z0-9_-]{10,80})\)/g, function (m, a, id) { return tanda({ t: 'img', id: id }); });
    function inline(line, gaya) {
      var out = [], re = /\*\*([^*\n]+?)\*\*|(^|[^*])\*([^*\s][^*\n]*?)\*(?!\*)/g, last = 0, m;
      function potong(str, g) {
        str.split(new RegExp('(' + A + '\\d+' + B + ')')).forEach(function (bag) {
          var mm = bag.match(new RegExp('^' + A + '(\\d+)' + B + '$'));
          if (mm) { var o = hold[+mm[1]]; out.push(o.t === 'txt' ? { t: 'txt', v: o.v, b: g.b, i: g.i } : o.t === 'dmath' ? { t: 'math', v: o.v } : o); }
          else if (bag) out.push({ t: 'txt', v: bag, b: g.b, i: g.i });
        });
      }
      while ((m = re.exec(line))) {
        if (m[1] !== undefined) { potong(line.slice(last, m.index), gaya); potong(m[1], { b: true, i: gaya.i }); }
        else { potong(line.slice(last, m.index) + m[2], gaya); potong(m[3], { b: gaya.b, i: true }); }
        last = re.lastIndex;
      }
      potong(line.slice(last), gaya);
      return out;
    }
    var baris = s.split('\n'), out = [], i = 0;
    while (baris.length && !baris[0].trim()) baris.shift();
    while (baris.length && !baris[baris.length - 1].trim()) baris.pop();
    while (i < baris.length) {
      var l = baris[i], md = l.trim().match(new RegExp('^' + A + '(\\d+)' + B + '$'));
      if (/^\s*\|/.test(l)) {
        var tb = []; while (i < baris.length && /^\s*\|/.test(baris[i])) tb.push(baris[i++]);
        var rows = tb.map(function (r) { return r.trim().replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); }); });
        var kepala = rows.length > 1 && rows[1].every(function (c) { return /^:?-{2,}:?$/.test(c); });
        if (kepala) rows.splice(1, 1);
        out.push({ t: 'tbl', kepala: kepala, rows: rows.map(function (r) { return r.map(function (c) { return inline(c, {}); }); }) });
      } else if (/^\s*-\s+/.test(l)) { out.push({ t: 'li', runs: inline(l.replace(/^\s*-\s+/, ''), {}) }); i++; }
      else if (md && hold[+md[1]].t === 'dmath') { out.push({ t: 'dmath', v: hold[+md[1]].v }); i++; }
      else if (md && hold[+md[1]].t === 'img') { out.push({ t: 'p', runs: [hold[+md[1]]], tengah: true }); i++; }
      else { out.push({ t: 'p', runs: l.trim() ? inline(l, {}) : [] }); i++; }
    }
    return out;
  }

  // ───────── Penulis dokumen ─────────
  function Penulis(gambar) {
    this.gambar = gambar || {}; this.rel = []; this.media = []; this.idGbr = {}; this.nDoc = 1;
  }
  Penulis.prototype.run = function (r, ukuran) {
    var self = this;
    if (r.t === 'math') return '<m:oMath>' + lateksKeOmml(r.v) + '</m:oMath>';
    if (r.t === 'img') return self.img(r.id);
    if (r.t === 'tab') return '<w:r><w:tab/></w:r>';
    var pr = (r.b ? '<w:b/>' : '') + (r.i ? '<w:i/>' : '') + (r.warna ? '<w:color w:val="' + r.warna + '"/>' : '') + (r.sz || ukuran ? '<w:sz w:val="' + (r.sz || ukuran) + '"/><w:szCs w:val="' + (r.sz || ukuran) + '"/>' : '');
    return '<w:r>' + (pr ? '<w:rPr>' + pr + '</w:rPr>' : '') + '<w:t xml:space="preserve">' + x(r.v) + '</w:t></w:r>';
  };
  Penulis.prototype.img = function (id) {
    var g = this.gambar[id];
    if (!g || !g.w) return this.run({ t: 'txt', v: '[gambar tidak dapat dimuat]', i: true, warna: '9B1C1C' });
    if (!this.idGbr[id]) {
      var n = this.media.length + 1, ext = g.mime === 'image/png' ? 'png' : g.mime === 'image/gif' ? 'gif' : 'jpeg';
      this.media.push({ name: 'word/media/gambar' + n + '.' + ext, data: g.bytes });
      this.rel.push('<Relationship Id="rIdG' + n + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/gambar' + n + '.' + ext + '"/>');
      this.idGbr[id] = 'rIdG' + n;
    }
    var maxW = 4680000, maxH = 3600000, cx = g.w * 9525, cy = g.h * 9525, sk = Math.min(1, maxW / cx, maxH / cy); cx = Math.round(cx * sk); cy = Math.round(cy * sk);
    var d = this.nDoc++;
    return '<w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + cx + '" cy="' + cy + '"/><wp:docPr id="' + d + '" name="Gambar ' + d + '"/><wp:cNvGraphicFramePr><a:graphicFrameLocks noChangeAspect="1"/></wp:cNvGraphicFramePr>' +
      '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="' + d + '" name="Gambar ' + d + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + this.idGbr[id] + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + cx + '" cy="' + cy + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  };
  // paragraf: o = { kiri, gantung, jc, sebelum, sesudah, simpan (keepNext), garisBawah, ukuran }
  Penulis.prototype.p = function (runs, o) {
    o = o || {}; var self = this;
    var ppr = (o.simpan ? '<w:keepNext/>' : '') + (o.pecah ? '<w:pageBreakBefore/>' : '') + (o.garisBawah ? '<w:pBdr><w:bottom w:val="single" w:sz="12" w:space="4" w:color="1F2430"/></w:pBdr>' : '') +
      (o.tab ? '<w:tabs><w:tab w:val="left" w:pos="' + o.tab + '"/></w:tabs>' : '') +
      '<w:spacing w:before="' + (o.sebelum || 0) + '" w:after="' + (o.sesudah == null ? 60 : o.sesudah) + '"/>' +
      (o.kiri || o.gantung ? '<w:ind w:left="' + (o.kiri || 0) + '"' + (o.gantung ? ' w:hanging="' + o.gantung + '"' : '') + '/>' : '') + (o.jc ? '<w:jc w:val="' + o.jc + '"/>' : '');
    return '<w:p><w:pPr>' + ppr + '</w:pPr>' + runs.map(function (r) { return self.run(r, o.ukuran); }).join('') + '</w:p>';
  };
  Penulis.prototype.tbl = function (rows, o) {
    o = o || {}; var self = this, kol = Math.max.apply(null, rows.map(function (r) { return r.length; })), lebar = o.lebar || 8000, w = o.kolom || rows[0].map(function () { return Math.floor(lebar / kol); });
    var brd = o.tanpaGaris ? '<w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders>' : '<w:tblBorders>' + ['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(function (s) { return '<w:' + s + ' w:val="single" w:sz="4" w:space="0" w:color="' + (o.warnaGaris || '808080') + '"/>'; }).join('') + '</w:tblBorders>';
    var h = '<w:tbl><w:tblPr><w:tblW w:w="' + w.reduce(function (a, b) { return a + b; }, 0) + '" w:type="dxa"/>' + (o.kiri ? '<w:tblInd w:w="' + o.kiri + '" w:type="dxa"/>' : '') + brd + '<w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="' + (o.padding || 40) + '" w:type="dxa"/><w:left w:w="' + (o.padding ? o.padding + 40 : 90) + '" w:type="dxa"/><w:bottom w:w="' + (o.padding || 40) + '" w:type="dxa"/><w:right w:w="' + (o.padding ? o.padding + 40 : 90) + '" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>' + w.map(function (c) { return '<w:gridCol w:w="' + c + '"/>'; }).join('') + '</w:tblGrid>';
    rows.forEach(function (r, ri) {
      h += '<w:tr>' + (ri === 0 && o.kepala ? '<w:trPr><w:tblHeader/></w:trPr>' : '');
      for (var c = 0; c < kol; c++) {
        var isi = r[c], kepala = ri === 0 && o.kepala;
        var xml = isi && isi.xml !== undefined ? isi.xml : self.p((isi || []).map(function (q) { return kepala && q.t === 'txt' ? Object.assign({}, q, { b: true }) : q; }), { sesudah: 0, jc: kepala ? 'center' : (o.jc ? o.jc[c] : '') });
        h += '<w:tc><w:tcPr><w:tcW w:w="' + w[c] + '" w:type="dxa"/>' + (kepala ? '<w:shd w:val="clear" w:color="auto" w:fill="' + (o.isiKepala || 'EDEDED') + '"/>' : o.isi ? '<w:shd w:val="clear" w:color="auto" w:fill="' + o.isi + '"/>' : '') + '</w:tcPr>' + xml + '</w:tc>';
      }
      h += '</w:tr>';
    });
    return h + '</w:tbl>';
  };
  // Tulis blok EduMark. label = "1." / "A." di baris pertama (gantung), kiri = indentasi teks.
  Penulis.prototype.edumark = function (src, kiri, label, lebar) {
    var self = this, bl = blokDari(src), xml = '', pertama = true, gantung = label ? 425 : 0;
    function lbl() { if (!label || !pertama) return []; pertama = false; return [{ t: 'txt', v: label }, { t: 'tab' }]; }
    if (!bl.length) bl = [{ t: 'p', runs: [] }];
    bl = bl.filter(function (b, i) { var sb = bl[i - 1]; return !(b.t === 'p' && !b.runs.length && sb && (sb.t === 'tbl' || sb.t === 'dmath' || (sb.t === 'p' && !sb.runs.length))); });
    bl.forEach(function (b, i) {
      var adaLabel = label && pertama;
      if (b.t === 'p') xml += self.p(lbl().concat(b.runs), { kiri: kiri, gantung: adaLabel ? gantung : 0, tab: adaLabel ? kiri : 0, jc: b.tengah && !adaLabel ? 'center' : '' });
      else if (b.t === 'li') xml += self.p([{ t: 'txt', v: '•' }, { t: 'tab' }].concat(b.runs), { kiri: kiri + 360, gantung: 360, tab: kiri + 360 });
      else if (b.t === 'dmath') { if (adaLabel) xml += self.p(lbl(), { kiri: kiri, gantung: gantung, sesudah: 0 }); xml += '<w:p><w:pPr><w:ind w:left="' + kiri + '"/><w:spacing w:after="60"/></w:pPr><m:oMathPara><m:oMath>' + lateksKeOmml(b.v) + '</m:oMath></m:oMathPara></w:p>'; }
      else if (b.t === 'tbl') { if (adaLabel) xml += self.p(lbl(), { kiri: kiri, gantung: gantung, sesudah: 40 }); xml += self.tbl(b.rows, { kiri: kiri, kepala: b.kepala, lebar: Math.min(lebar || 8500, 9600 - kiri) }) + self.p([], { sesudah: 40 }); }
    });
    return xml;
  };

  function siapkanGambar(gb) {
    var keys = Object.keys(gb || {});
    return Promise.all(keys.map(function (id) {
      return new Promise(function (res) {
        var g = gb[id], bin = atob(g.data), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        var im = new Image(); im.onload = function () { res([id, { mime: g.mime, bytes: u, w: im.naturalWidth, h: im.naturalHeight }]); }; im.onerror = function () { res([id, null]); };
        im.src = 'data:' + g.mime + ';base64,' + g.data;
      });
    })).then(function (l) { var o = {}; l.forEach(function (p) { if (p[1]) o[p[0]] = p[1]; }); return o; });
  }
  function tglId(ms) { return ms ? new Date(ms).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Jakarta' }) : ''; }
  function rentang(nums) { var a = nums.slice().sort(function (p, q) { return p - q; }), seg = [], i = 0; while (i < a.length) { var j = i; while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++; seg.push(j === i ? String(a[i]) : j === i + 1 ? a[i] + ' dan ' + a[j] : a[i] + ' s.d. ' + a[j]); i = j + 1; } return seg.join(', '); }

  // d = hasil aksi soal.ekspor; o = { kunci: true/false }
  EW.buat = function (d, o) {
    o = o || {};
    return siapkanGambar(d.gambar).then(function (gb) {
      var W = new Penulis(gb), u = d.ujian, soal = d.soal, peta = {}, body = '';
      (d.wacana || []).forEach(function (w) { peta[w.id] = w; });
      var nPg = soal.filter(function (s) { return s.tipe === 'PG'; }).length, nEs = soal.length - nPg, totalBobot = soal.reduce(function (a, s) { return a + Number(s.bobot || 0); }, 0);
      // Kop
      if (u.nama_sekolah) body += W.p([{ t: 'txt', v: String(u.nama_sekolah).toUpperCase(), b: true, sz: 28 }], { jc: 'center', sesudah: 0 });
      body += W.p([{ t: 'txt', v: 'NASKAH SOAL', b: true, sz: 26 }], { jc: 'center', sesudah: 0 });
      body += W.p([{ t: 'txt', v: u.judul, b: true, sz: 26 }], { jc: 'center', sesudah: 160, garisBawah: false });
      var t = function (v, b) { return [{ t: 'txt', v: v, b: b }]; };
      body += W.tbl([
        [t('Mata Pelajaran'), t(': ' + (u.mapel || '-')), t('Waktu'), t(': ' + u.durasi_menit + ' menit')],
        [t('Kelas'), t(': ' + (u.kelas || 'Semua kelas')), t('Jumlah Soal'), t(': ' + soal.length + (nPg && nEs ? ' (' + nPg + ' pilihan ganda, ' + nEs + ' esai)' : nEs ? ' esai' : ' pilihan ganda'))],
        [t('Guru'), t(': ' + (u.nama_guru || '-')), t('Tanggal'), t(': ' + (tglId(u.jadwal_mulai) || '.............................'))]
      ], { tanpaGaris: true, kolom: [1700, 3200, 1500, 3238] });
      body += W.p([], { garisBawah: true, sesudah: 200 });
      // Soal
      var sudahW = {};
      soal.forEach(function (s, i) {
        var no = i + 1;
        if (s.id_wacana && peta[s.id_wacana] && !sudahW[s.id_wacana]) {
          sudahW[s.id_wacana] = 1;
          var nomor = []; soal.forEach(function (x2, j) { if (x2.id_wacana === s.id_wacana) nomor.push(j + 1); });
          body += W.p([{ t: 'txt', v: 'Teks untuk soal nomor ' + rentang(nomor), b: true }], { sebelum: 120, sesudah: 60, simpan: true });
          body += W.tbl([[{ xml: W.edumark(peta[s.id_wacana].isi, 0, null, 9000) }]], { lebar: 9600, warnaGaris: 'A6A6A6', isi: 'F7F7F7', padding: 100 });
          body += W.p([], { sesudah: 60 });
        }
        body += W.edumark(s.pertanyaan, 425, no + '.', 9000);
        if (s.tipe === 'PG') {
          for (var k = 0; k < s.jumlah_opsi; k++) body += W.edumark(s.opsi[HURUF[k]] || '', 850, HURUF[k] + '.', 8500);
        } else {
          body += W.p([{ t: 'txt', v: 'Jawab:', i: true, warna: '595959' }], { kiri: 425, sebelum: 40 });
          for (var g = 0; g < 4; g++) body += W.p([{ t: 'txt', v: '.................................................................................................................................' , warna: 'A6A6A6' }], { kiri: 425, sesudah: 40 });
        }
        body += W.p([], { sesudah: 80 });
      });
      // Kunci & pedoman (halaman baru)
      if (o.kunci) {
        body += W.p([{ t: 'txt', v: 'KUNCI JAWABAN DAN PEDOMAN PENSKORAN', b: true, sz: 26 }], { jc: 'center', pecah: true, sesudah: 0 });
        body += W.p([{ t: 'txt', v: u.judul + (u.mapel ? ' — ' + u.mapel : ''), sz: 22 }], { jc: 'center', sesudah: 200 });
        var rows = [[t('No'), t('Jenis'), t('Kunci / Pedoman Jawaban'), t('Bobot')]];
        soal.forEach(function (s, i) {
          rows.push([t(String(i + 1)), t(s.tipe === 'PG' ? 'PG' : 'Esai'), s.tipe === 'PG' ? t(String(s.kunci || '-'), true) : { xml: s.kunci ? W.edumark(s.kunci, 0, null, 6000) : W.p([{ t: 'txt', v: '(pedoman belum diisi)', i: true, warna: '808080' }], { sesudah: 0 }) }, t(String(s.bobot))]);
        });
        rows.push([t(''), t(''), t('Jumlah skor maksimal', true), t(String(Math.round(totalBobot * 100) / 100), true)]);
        body += W.tbl(rows, { kepala: true, kolom: [700, 1000, 6738, 1200], jc: ['center', 'center', '', 'center'] });
        body += W.p([{ t: 'txt', v: 'Nilai = (jumlah skor yang diperoleh ÷ ' + (Math.round(totalBobot * 100) / 100) + ') × 100', i: true }], { sebelum: 160 });
      }
      var NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"';
      var sect = '<w:sectPr><w:footerReference w:type="default" r:id="rIdFooter"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr>';
      var doc = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ' + NS + '><w:body>' + body + sect + '</w:body></w:document>';
      var fld = function (k) { return '<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ' + k + ' </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:t>1</w:t></w:r><w:r><w:fldChar w:fldCharType="end"/></w:r>'; };
      var footer = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ' + NS + '><w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="A6A6A6"/></w:pBdr><w:tabs><w:tab w:val="right" w:pos="9638"/></w:tabs></w:pPr><w:r><w:rPr><w:sz w:val="18"/><w:color w:val="595959"/></w:rPr><w:t xml:space="preserve">' + x(u.judul + (u.mapel ? ' — ' + u.mapel : '')) + '</w:t></w:r><w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:tab/><w:t xml:space="preserve">Halaman </w:t></w:r>' + fld('PAGE') + '<w:r><w:rPr><w:sz w:val="18"/></w:rPr><w:t xml:space="preserve"> dari </w:t></w:r>' + fld('NUMPAGES') + '</w:p></w:ftr>';
      var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:eastAsia="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="24"/><w:szCs w:val="24"/><w:lang w:val="id-ID"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="60" w:line="276" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="108" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="108" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>';
      var settings = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><w:updateFields w:val="true"/><m:mathPr><m:mathFont m:val="Cambria Math"/><m:dispDef/><m:wrapIndent m:val="1440"/><m:intLim m:val="subSup"/><m:naryLim m:val="undOvr"/></m:mathPr><w:defaultTabStop w:val="425"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>';
      var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdSettings" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rIdFooter" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>' + W.rel.join('') + '</Relationships>';
      var core = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + x('Naskah Soal — ' + u.judul) + '</dc:title><dc:creator>' + x(d.oleh || '') + '</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + new Date(d.dibuat || Date.now()).toISOString().replace(/\.\d+Z$/, 'Z') + '</dcterms:created></cp:coreProperties>';
      var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="gif" ContentType="image/gif"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>';
      var root = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>';
      return zip([{ name: '[Content_Types].xml', data: ct }, { name: '_rels/.rels', data: root }, { name: 'docProps/core.xml', data: core }, { name: 'word/document.xml', data: doc }, { name: 'word/styles.xml', data: styles }, { name: 'word/settings.xml', data: settings }, { name: 'word/footer1.xml', data: footer }, { name: 'word/_rels/document.xml.rels', data: rels }].concat(W.media));
    });
  };
  EW.namaBerkas = function (judul, kunci) { return ('Naskah Soal ' + (kunci ? 'dan Kunci ' : '') + '- ' + String(judul || 'Ujian')).replace(/[^\p{L}\p{N} ._-]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) + '.docx'; };
})();
