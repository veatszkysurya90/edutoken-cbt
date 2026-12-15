(window.EDU_BERKAS = window.EDU_BERKAS || {})['edumark'] = '1.6.0';
/* EduMark — format teks soal yang AMAN (tanpa HTML mentah):
 *   teks biasa • **tebal** • *miring* • $rumus$ • $$rumus blok$$ • ![gambar](ID_FILE_DRIVE) • tabel | a | b | • daftar "- item"
 * Rumus dirender KaTeX (dimuat malas dari cdnjs, versi dipatok). Bila KaTeX gagal dimuat, rumus tampil sebagai teks mentah. */
(function () {
  'use strict';
  var CFG = window.EDU_CONFIG, EM = window.EM = {}, katexJanji = null;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var A = '\uE000', B = '\uE001';

  function inline(t) {
    return t.replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>').replace(/(^|[^*])\*([^*\s][^*\n]*?)\*(?!\*)/g, '$1<em>$2</em>');
  }
  EM.render = function (src) {
    var hold = [];
    function simpan(html) { hold.push(html); return A + (hold.length - 1) + B; }
    var s = String(src == null ? '' : src).replace(/\r\n?/g, '\n');
    s = s.replace(/\\\$/g, function () { return simpan('$'); });
    s = s.replace(/\$\$([\s\S]+?)\$\$/g, function (m, t) { return simpan('<span class="em-math" data-d="1" data-tex="' + esc(t.trim()) + '"><span class="raw-math">' + esc(t.trim()) + '</span></span>'); });
    s = s.replace(/\$([^\s$](?:[^$\n]*?[^\s$])?)\$/g, function (m, t) { return simpan('<span class="em-math" data-tex="' + esc(t) + '"><span class="raw-math">' + esc(t) + '</span></span>'); });
    s = s.replace(/!\[([^\]\n]{0,80})\]\(([A-Za-z0-9_-]{10,80})\)/g, function (m, alt, id) { return simpan('<img loading="lazy" referrerpolicy="no-referrer" alt="' + esc(alt || 'gambar') + '" src="https://drive.google.com/thumbnail?id=' + id + '&sz=w1000">'); });
    var baris = esc(s).split('\n'), out = [], i = 0;
    while (i < baris.length) {
      var l = baris[i];
      if (/^\s*\|/.test(l)) {                                    // tabel
        var tb = [];
        while (i < baris.length && /^\s*\|/.test(baris[i])) tb.push(baris[i++]);
        var rows = tb.map(function (r) { return r.trim().replace(/^\||\|$/g, '').split('|').map(function (c) { return c.trim(); }); });
        var kepala = rows.length > 1 && rows[1].every(function (c) { return /^:?-{2,}:?$/.test(c); });
        var h = '<table>';
        rows.forEach(function (r, k) {
          if (kepala && k === 1) return;
          var tag = kepala && k === 0 ? 'th' : 'td';
          h += '<tr>' + r.map(function (c) { return '<' + tag + '>' + inline(c) + '</' + tag + '>'; }).join('') + '</tr>';
        });
        out.push(h + '</table>');
      } else if (/^\s*-\s+/.test(l)) {                           // daftar
        var li = [];
        while (i < baris.length && /^\s*-\s+/.test(baris[i])) li.push('<li>' + inline(baris[i++].replace(/^\s*-\s+/, '')) + '</li>');
        out.push('<ul>' + li.join('') + '</ul>');
      } else { out.push(inline(l)); i++; }
    }
    var html = out.join('<br>').replace(/<br>(<(?:table|ul))/g, '$1').replace(/(<\/(?:table|ul)>)<br>/g, '$1');
    html = html.replace(new RegExp(A + '(\\d+)' + B, 'g'), function (m, n) { return hold[+n]; });
    return '<div class="em">' + html + '</div>';
  };
  EM.muatKatex = function () {
    if (window.katex) return Promise.resolve(true);
    if (katexJanji) return katexJanji;
    katexJanji = new Promise(function (res) {
      var css = document.createElement('link'); css.rel = 'stylesheet'; css.href = CFG.KATEX.css; css.crossOrigin = 'anonymous'; document.head.appendChild(css);
      var js = document.createElement('script'); js.src = CFG.KATEX.js; js.crossOrigin = 'anonymous'; js.async = true;
      js.onload = function () { res(!!window.katex); }; js.onerror = function () { katexJanji = null; res(false); };
      document.head.appendChild(js);
    });
    return katexJanji;
  };
  // Pasang rumus pada semua .em-math di dalam elemen. Aman dipanggil berulang.
  EM.pasang = function (el) {
    var daftar = el.querySelectorAll('.em-math:not([data-ok])');
    if (!daftar.length) return;
    EM.muatKatex().then(function (ok) {
      if (!ok) return;
      daftar.forEach(function (n) {
        try { window.katex.render(n.getAttribute('data-tex'), n, { displayMode: n.getAttribute('data-d') === '1', throwOnError: false, output: 'html', strict: 'ignore', trust: false, maxExpand: 500 }); n.setAttribute('data-ok', '1'); } catch (e) { }
      });
    });
  };
  EM.isi = function (el, src) { el.innerHTML = EM.render(src); EM.pasang(el); };
})();
