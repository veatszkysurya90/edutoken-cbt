(window.EDU_BERKAS = window.EDU_BERKAS || {})['core'] = '1.8.0';
/* core.js — klien API, cache SWR, UI kit, router, shell. Tanpa framework. */
(function () {
  'use strict';
  var CFG = window.EDU_CONFIG, W = window;
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function Q(s, el) { return (el || document).querySelector(s); }
  function QA(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function jeda(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
  W.E = E; W.Q = Q; W.QA = QA; W.jeda = jeda; W.debounce = debounce;

  // ───────── Pemeriksa versi berkas: mendeteksi unggahan GitHub / deploy Apps Script yang belum lengkap ─────────
  var EDU_VERSI = '1.8.0', BERKAS_WAJIB = ['core', 'edumark', 'pages-umum', 'pages-admin', 'pages-guru', 'pages-siswa'];
  function mm(v) { return String(v || '').split('.').slice(0, 2).join('.'); }
  W.EDU_VERSI = EDU_VERSI;
  W.cekVersi = function () {
    var lama = BERKAS_WAJIB.filter(function (b) { return mm((W.EDU_BERKAS || {})[b]) !== mm(EDU_VERSI); }).map(function (b) { return b + '.js'; }), server = W.EDU_SERVER || '';
    return { frontend: EDU_VERSI, server: server, berkasLama: lama, serverLama: !!server && mm(server) !== mm(EDU_VERSI) };
  };

  // ───────── Ikon (gaya garis, 24px) ─────────
  var IK = {
    ulang: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
    mata: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    unduh: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
    buku: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
    dasbor: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    sekolah: '<path d="M14 22v-4a2 2 0 1 0-4 0v4"/><path d="m18 10 4 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-8l4-2"/><path d="M18 5v17"/><path d="m4 6 8-4 8 4"/><path d="M6 5v17"/><circle cx="12" cy="9" r="2"/>',
    token: '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4"/><path d="M10 9H8"/><path d="M16 13H8"/><path d="M16 17H8"/>',
    daftar: '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>',
    bank: '<path d="m16 6 4 14"/><path d="M12 6v14"/><path d="M8 8v12"/><path d="M4 4v16"/>',
    ok: '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>', cek: '<path d="M20 6 9 17l-5-5"/>',
    x: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>', plus: '<path d="M5 12h14"/><path d="M12 5v14"/>',
    edit: '<path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>', hapus: '<path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
    salin: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    unggah: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5"/><path d="M12 3v12"/>', unduh: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5"/><path d="M12 15V3"/>',
    cari: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>', lonceng: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    menu: '<path d="M4 12h16"/><path d="M4 6h16"/><path d="M4 18h16"/>', keluar: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>',
    atur: '<path d="M4 21v-7"/><path d="M4 10V3"/><path d="M12 21v-9"/><path d="M12 8V3"/><path d="M20 21v-5"/><path d="M20 12V3"/><path d="M2 14h4"/><path d="M10 8h4"/><path d="M18 16h4"/>',
    jam: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>', kalender: '<rect width="18" height="18" x="3" y="4" rx="2"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h18"/>',
    awas: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>', kanan: '<path d="m9 18 6-6-6-6"/>', kiri: '<path d="m15 18-6-6 6-6"/>',
    gambar: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>', tabel: '<path d="M12 3v18"/><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M3 9h18"/><path d="M3 15h18"/>',
    sigma: '<path d="M18 7V5a1 1 0 0 0-1-1H6.5a.5.5 0 0 0-.4.8l4.5 6a2 2 0 0 1 0 2.4l-4.5 6a.5.5 0 0 0 .4.8H17a1 1 0 0 0 1-1v-2"/>',
    grafik: '<path d="M12 20V10"/><path d="M18 20V4"/><path d="M6 20v-4"/>', piala: '<circle cx="12" cy="8" r="6"/><path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11"/>', main: '<polygon points="6 3 20 12 6 21 6 3"/>',
    gembok: '<rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a4 4 0 0 1 8 0v4"/>', kirim: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>', surat: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
    dompet: '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>',
    qr: '<rect width="5" height="5" x="3" y="3" rx="1"/><rect width="5" height="5" x="16" y="3" rx="1"/><rect width="5" height="5" x="3" y="16" rx="1"/><path d="M21 16h-3a2 2 0 0 0-2 2v3"/><path d="M21 21v.01"/><path d="M12 7v3a2 2 0 0 1-2 2H7"/><path d="M3 12h.01"/><path d="M12 3h.01"/><path d="M12 16v.01"/><path d="M16 12h1"/><path d="M21 12v.01"/><path d="M12 21v-1"/>',
    topi: '<path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/>',
    bendera: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>', segar: '<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
    toa: '<path d="m3 11 18-5v12L3 14v-3z"/><path d="M11.6 16.8a3 3 0 1 1-5.8-1.6"/>', tebal: '<path d="M6 12h9a4 4 0 0 1 0 8H7a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h7a4 4 0 0 1 0 8"/>', miring: '<path d="M19 4h-9"/><path d="M14 20H5"/><path d="M15 4 9 20"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>', perisai: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    kopi: '<path d="M12 3v18"/><path d="m5 12 7-7 7 7"/>', salinduplikat: '<rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>', mata: '<path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
    panah: '<path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>', sparkle: '<path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/>'
  };
  function ik(n, s) { s = s || 20; return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IK[n] || IK.info) + '</svg>'; }
  W.ik = ik;

  // ───────── Format ─────────
  var F = W.Fmt = {
    rupiah: function (n) { return 'Rp' + Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); },
    tgl: function (ms, pendek) { if (!ms) return '—'; return new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(Number(ms))).replace(/\./g, ':').replace(',', pendek ? '' : ''); },
    tglSaja: function (ms) { return ms ? new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(Number(ms))) : '—'; },
    jam: function (ms) { return ms ? new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(Number(ms))).replace('.', ':') : ''; },
    angka: function (n) { return new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(Number(n) || 0); },
    // [1,2,3,4] → "1 s.d. 4"; [1,2,5] → "1 dan 2, 5"; dipakai untuk label "Teks untuk soal nomor …"
    rentang: function (nums) {
      var a = nums.slice().sort(function (x, y) { return x - y; }), seg = [], i = 0;
      while (i < a.length) { var j = i; while (j + 1 < a.length && a[j + 1] === a[j] + 1) j++; seg.push(j === i ? String(a[i]) : j === i + 1 ? a[i] + ' dan ' + a[j] : a[i] + ' s.d. ' + a[j]); i = j + 1; }
      return seg.join(', ');
    },
    inisial: function (n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(function (x) { return x[0]; }).join('').toUpperCase(); },
    keInput: function (ms) { if (!ms) return ''; var d = new Date(Number(ms) + 7 * 3600e3); return d.toISOString().slice(0, 16); },      // WIB → value datetime-local
    dariInput: function (v) { return v ? Date.parse(v + ':00+07:00') : 0; },
    mmss: function (ms) { ms = Math.max(0, ms); var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); s = s % 60; return (h ? h + ':' : '') + (h && m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }
  };
  var PILL = { MENUNGGU: ['warn', 'Menunggu'], LUNAS: ['ok', 'Lunas'], DITOLAK: ['bahaya', 'Ditolak'], AKTIF: ['ok', 'Aktif'], NONAKTIF: ['abu', 'Nonaktif'], DRAFT: ['abu', 'Draf'], TERBIT: ['ok', 'Terbit'], SELESAI: ['info', 'Selesai'], TERSEDIA: ['ok', 'Tersedia'], TERPAKAI: ['abu', 'Terpakai'], BELUM: ['abu', 'Belum dikerjakan'], BERJALAN: ['primer', 'Sedang berjalan'], TERBLOKIR: ['bahaya', 'Terblokir'], MENGERJAKAN: ['primer', 'Mengerjakan'], BUKA: ['ok', 'Dibuka'], BERAKHIR: ['abu', 'Berakhir'], Antri: ['warn', 'Antri'], Terkirim: ['ok', 'Terkirim'], Gagal: ['bahaya', 'Gagal'], Berjalan: ['info', 'Berjalan'] };
  W.pill = function (s, label) { var p = PILL[s] || ['abu', s]; return '<span class="pill p-' + p[0] + '">' + E(label || p[1]) + '</span>'; };
  var ROLE_LABEL = { SUPER_ADMIN: 'Super Admin', ADMIN_SEKOLAH: 'Admin Sekolah', GURU: 'Guru', SISWA: 'Siswa' };
  W.roleLabel = function (r) { return ROLE_LABEL[r] || r; };

  // ───────── Progress bar ─────────
  var Bar = { n: 0, mulai: function () { if (!this.n++) { var b = Q('#bar'); if (b) { b.style.width = '30%'; b.classList.add('on'); } } }, selesai: function () { if (--this.n <= 0) { this.n = 0; var b = Q('#bar'); if (b) { b.style.width = '100%'; setTimeout(function () { b.classList.remove('on'); b.style.width = '0'; }, 250); } } } };

  // ───────── Sesi ─────────
  var S = W.Sesi = {
    token: null, me: null, branding: { nama: CFG.NAMA_DEFAULT }, badge: {},
    muat: function () { try { this.token = localStorage.getItem('edu_token'); } catch (e) { } },
    simpan: function (t) { this.token = t; try { t ? localStorage.setItem('edu_token', t) : localStorage.removeItem('edu_token'); } catch (e) { } },
    keluar: function (pesan) { this.simpan(null); this.me = null; this.badge = {}; Data.bersih(); if (pesan) UI.toast(pesan, 'warn'); location.hash = '#/masuk'; }
  };

  // ───────── Klien API (aturan REST: text/plain, tanpa preflight; baca di-batch; tulis idempoten) ─────────
  function API_URL() { return CFG.API_URL; }
  function kirim(body, tmo) {
    var ctl = new AbortController(), t = setTimeout(function () { ctl.abort(); }, tmo || 30000);
    return fetch(API_URL(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), signal: ctl.signal, redirect: 'follow' })
      .then(function (r) { clearTimeout(t); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .catch(function (e) { clearTimeout(t); var er = new Error(e.name === 'AbortError' ? 'Koneksi lambat. Coba lagi.' : 'Tidak dapat terhubung ke server.'); er.jaringan = true; throw er; });
  }
  function galatApi(er) { var e = new Error(er.message || 'Terjadi kesalahan.'); e.code = er.code; e.fields = er.fields; return e; }
  function tanganiRespon(r) {
      if (r && r.v) W.EDU_SERVER = r.v;
    if (r.tokenBaru) S.simpan(r.tokenBaru);
    if (r.nq) setTimeout(kuras, 400);
    if (!r.ok) { if (r.error.code === 'AUTH_REQUIRED' && S.token) { S.keluar('Sesi berakhir. Silakan masuk kembali.'); } throw galatApi(r.error); }
    return r;
  }
  var kurasJalan = false;
  function kuras() { if (kurasJalan || !S.token) return; kurasJalan = true; kirim({ action: 'notif.kuras', token: S.token, payload: {} }, 20000).catch(function () { }).then(function () { kurasJalan = false; }); }
  var antre = [], antreTimer = null;
  var API = W.API = {
    ok: function () { return /^https:\/\/script\.google(usercontent)?\.com\//.test(API_URL()); },
    // panggilan tunggal (tulis atau baca). Tulis otomatis diberi reqId → aman diulang saat jaringan putus.
    panggil: function (action, payload, opsi) {
      opsi = opsi || {};
      if (!API.ok()) return Promise.reject(Object.assign(new Error('Alamat server belum diatur. Isi API_URL di js/config.js.'), { code: 'CONFIG' }));
      var tulis = !!opsi.tulis, body = { action: action, token: S.token, payload: Object.assign({}, payload || {}) };
      if (tulis) body.payload._reqId = body.payload._reqId || (Date.now().toString(36) + Math.random().toString(36).slice(2, 10));
      if (opsi.fresh) body.payload._fresh = 1;
      if (opsi.sesudah) body.payload._sesudah = opsi.sesudah;
      var maks = tulis ? 3 : 3, coba = 0;
      function ulang() {
        Bar.mulai();
        return kirim(body, opsi.timeout).then(function (r) { Bar.selesai(); if (!r.ok && (r.error.code === 'SERVER_BUSY') && ++coba < maks) return jeda(500 * coba + Math.random() * 400).then(ulang); return tanganiRespon(r); },
          function (e) { Bar.selesai(); if (e.jaringan && ++coba < maks && !opsi.tanpaUlang) return jeda(600 * coba).then(ulang); throw e; });
      }
      return ulang().then(function (r) { if (tulis) Data.tandaiBasi(); return r; });
    },
    tulis: function (action, payload, opsi) { return API.panggil(action, payload, Object.assign({ tulis: true }, opsi)).then(function (r) { return r.data; }); },
    // baca dengan penggabungan otomatis (≤8 aksi dalam jendela 25 ms → 1 permintaan jaringan)
    baca: function (action, payload, opsi) {
      opsi = opsi || {};
      if (opsi.langsung || opsi.timeout) return API.panggil(action, payload, opsi).then(function (r) { return r.data; });
      return new Promise(function (res, rej) {
        antre.push({ a: action, p: Object.assign({}, payload || {}), fresh: opsi.fresh, res: res, rej: rej });
        if (!antreTimer) antreTimer = setTimeout(siram, 25);
      });
    }
  };
  function siram() {
    antreTimer = null;
    var grup = antre.splice(0, 8); if (antre.length) antreTimer = setTimeout(siram, 0);
    if (grup.length === 1) { var g = grup[0]; API.panggil(g.a, g.p, { fresh: g.fresh }).then(function (r) { g.res(r.data); }, g.rej); return; }
    if (!API.ok()) { grup.forEach(function (g) { g.rej(Object.assign(new Error('Alamat server belum diatur.'), { code: 'CONFIG' })); }); return; }
    var calls = grup.map(function (g) { var p = g.p; if (g.fresh) p._fresh = 1; return [g.a, p]; });
    Bar.mulai();
    kirim({ action: 'batch', token: S.token, payload: { calls: calls } }).then(function (r) {
      Bar.selesai(); if (r.tokenBaru) S.simpan(r.tokenBaru);
      if (!r.ok) { if (r.error && r.error.code === 'AUTH_REQUIRED') S.keluar('Sesi berakhir. Silakan masuk kembali.'); return grup.forEach(function (g) { g.rej(galatApi(r.error)); }); }
      r.data.forEach(function (x, i) { if (x.ok) grup[i].res(x.data); else { if (x.error.code === 'AUTH_REQUIRED' && S.token) S.keluar('Sesi berakhir. Silakan masuk kembali.'); grup[i].rej(galatApi(x.error)); } });
    }, function (e) { Bar.selesai(); grup.forEach(function (g) { g.rej(e); }); });
  }

  // ───────── Cache SWR (tampil seketika dari cache, perbarui di latar) ─────────
  var Data = W.Data = {
    mem: {}, versi: 0,
    kunci: function (a, p) { return (S.me ? S.me.id : '') + '|' + a + '|' + JSON.stringify(p || {}); },
    tandaiBasi: function () { this.versi++; },
    bersih: function () { this.mem = {}; this.versi++; try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('edu_c:') === 0) localStorage.removeItem(k); }); } catch (e) { } },
    // cb(data, dariCache). Mengembalikan promise data terbaru.
    baca: function (action, payload, cb, opsi) {
      opsi = opsi || {};
      var k = this.kunci(action, payload), m = this.mem[k], self = this;
      if (!m) { try { var j = localStorage.getItem('edu_c:' + k); if (j) { m = JSON.parse(j); self.mem[k] = m; } } catch (e) { } }
      if (m && !opsi.tanpaCache) cb(m.d, true);
      // Selalu segarkan di latar belakang bila data lokal sudah lebih dari 2 detik (perubahan oleh pengguna lain tidak diketahui klien ini)
      var perluSegar = !m || m.v !== this.versi || opsi.fresh || (Date.now() - (m.t || 0) > 2000);
      if (m && !perluSegar && !opsi.selalu) return Promise.resolve(m.d);
      return API.baca(action, payload, { fresh: !!(m && m.v !== this.versi) || opsi.fresh }).then(function (d) {
        var baru = { d: d, v: self.versi, t: Date.now() };
        var sama = m && JSON.stringify(m.d) === JSON.stringify(d);
        self.mem[k] = baru;
        try { var s = JSON.stringify(baru); if (s.length < 200000) localStorage.setItem('edu_c:' + k, s); } catch (e) { }
        if (!sama) cb(d, false);
        return d;
      });
    }
  };

  // ───────── UI kit ─────────
  var UI = W.UI = {
    toast: function (pesan, tipe, ms) {
      var w = Q('#toast'); if (!w) return;
      var el = document.createElement('div'); el.className = 'toast ' + (tipe || 'info'); el.setAttribute('role', 'status');
      el.innerHTML = '<span>' + ik(tipe === 'ok' ? 'ok' : tipe === 'err' ? 'awas' : tipe === 'warn' ? 'awas' : 'info', 18) + '</span><div>' + E(pesan) + '</div>';
      w.appendChild(el); setTimeout(function () { el.style.opacity = '0'; el.style.transition = 'opacity .3s'; setTimeout(function () { el.remove(); }, 300); }, ms || 4200);
    },
    galat: function (e) { UI.toast(e && e.message ? e.message : 'Terjadi kesalahan.', 'err', 6000); },
    modal: function (o) {
      return new Promise(function (res) {
        var t = document.createElement('div'), m = document.createElement('div'); t.className = 'tirai'; m.className = 'modal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
        m.innerHTML = '<h3>' + E(o.judul) + '</h3><div>' + (o.isi || '') + '</div><div class="baris"><button class="btn btn-abu" data-b>' + E(o.batal || 'Batal') + '</button><button class="btn ' + (o.bahaya ? 'btn-bahaya' : 'btn-primer') + '" data-o>' + E(o.ok || 'Ya, lanjut') + '</button></div>';
        function tutup(v) { t.remove(); m.remove(); document.removeEventListener('keydown', esc); res(v); }
        function esc(e) { if (e.key === 'Escape') tutup(false); }
        t.onclick = function () { tutup(false); }; Q('[data-b]', m).onclick = function () { tutup(false); }; Q('[data-o]', m).onclick = function () { tutup(true); };
        document.addEventListener('keydown', esc); document.body.appendChild(t); document.body.appendChild(m); Q('[data-o]', m).focus();
      });
    },
    konfirm: function (judul, isi, ok, bahaya) { return UI.modal({ judul: judul, isi: '<p class="redup">' + isi + '</p>', ok: ok, bahaya: bahaya }); },
    drawer: function (o) {
      var t = document.createElement('div'), d = document.createElement('aside'); t.className = 'tirai'; d.className = 'drawer' + (o.lebar ? ' lebar' : ''); d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
      d.innerHTML = '<div class="drawer-kepala"><h2>' + E(o.judul) + '</h2><button class="btn btn-hantu btn-ikon kanan" data-x aria-label="Tutup">' + ik('x') + '</button></div><div class="drawer-isi">' + (o.isi || '') + '</div>' + (o.kaki ? '<div class="drawer-kaki">' + o.kaki + '</div>' : '');
      function tutup() { t.remove(); d.remove(); document.removeEventListener('keydown', esc); if (o.onTutup) o.onTutup(); }
      function esc(e) { if (e.key === 'Escape') tutup(); }
      t.onclick = tutup; Q('[data-x]', d).onclick = tutup; document.addEventListener('keydown', esc);
      document.body.appendChild(t); document.body.appendChild(d);
      var c = { el: d, isi: Q('.drawer-isi', d), tutup: tutup }; if (o.onBuka) o.onBuka(c); return c;
    },
    // jalankan aksi async pada tombol: spinner + cegah klik ganda
    tombol: function (btn, fn) {
      if (btn.disabled) return Promise.resolve();
      var asli = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>';
      return Promise.resolve().then(fn).then(function (v) { btn.disabled = false; btn.innerHTML = asli; return v; }, function (e) { btn.disabled = false; btn.innerHTML = asli; throw e; });
    },
    skel: function (n, t) { var h = ''; for (var i = 0; i < (n || 3); i++) h += '<div class="skel" style="height:' + (t || 18) + 'px;margin:10px 0"></div>'; return h; },
    kosong: function (judul, isi, aksi) { return '<div class="kosong">' + ik('bank', 40) + '<b>' + E(judul) + '</b><div>' + E(isi || '') + '</div>' + (aksi || '') + '</div>'; },
    banner: function (tipe, isi) { return '<div class="banner ' + tipe + '">' + ik(tipe === 'ok' ? 'ok' : tipe === 'info' ? 'info' : 'awas', 18) + '<div>' + isi + '</div></div>'; },
    salin: function (teks) { return (navigator.clipboard ? navigator.clipboard.writeText(teks) : Promise.reject()).then(function () { UI.toast('Disalin', 'ok', 1500); }, function () { UI.toast('Tidak dapat menyalin. Salin manual.', 'warn'); }); },
    unduh: function (nama, mime, b64) { var bin = atob(b64), n = bin.length, u = new Uint8Array(n); for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i); var url = URL.createObjectURL(new Blob([u], { type: mime })), a = document.createElement('a'); a.href = url; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 4000); },
    // baca berkas gambar → kompres (maks sisi 1280px) → {mime,data,preview}
    gambar: function (file, maks) {
      return new Promise(function (res, rej) {
        if (!file) return rej(new Error('Tidak ada berkas.'));
        if (file.type === 'application/pdf') { if (file.size > 3 * 1024 * 1024) return rej(new Error('PDF maksimal 3 MB.')); var fr = new FileReader(); fr.onload = function () { res({ mime: 'application/pdf', data: String(fr.result).split(',')[1], preview: null }); }; fr.readAsDataURL(file); return; }
        if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type)) return rej(new Error('Gunakan gambar JPG, PNG, atau WEBP.'));
        var url = URL.createObjectURL(file), im = new Image();
        im.onload = function () {
          var s = Math.min(1, (maks || 1280) / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
          var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
          var out = c.toDataURL('image/jpeg', 0.82); res({ mime: 'image/jpeg', data: out.split(',')[1], preview: out });
        };
        im.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Gambar tidak dapat dibaca.')); }; im.src = url;
      });
    },
    dropzone: function (el, o) {
      el.classList.add('dropzone'); el.innerHTML = '<div>' + ik('unggah', 28) + '</div><div class="tebal">' + E(o.judul || 'Unggah gambar') + '</div><div class="kecil">' + E(o.teks || 'Klik atau seret berkas ke sini') + '</div><div data-pv></div><input type="file" accept="' + (o.terima || 'image/*') + '" class="sembunyi">';
      var inp = Q('input', el), hasil = { v: null };
      function ambil(f) { UI.gambar(f, o.maks).then(function (g) { hasil.v = g; Q('[data-pv]', el).innerHTML = g.preview ? '<img alt="pratinjau" src="' + g.preview + '">' : '<div class="pill p-info">' + ik('file', 14) + ' PDF siap diunggah</div>'; if (o.onPilih) o.onPilih(g); }).catch(UI.galat); }
      el.onclick = function (e) { if (e.target.tagName !== 'INPUT') inp.click(); }; inp.onchange = function () { ambil(inp.files[0]); };
      ['dragover', 'dragenter'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.preventDefault(); el.classList.add('seret'); }); });
      ['dragleave', 'drop'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.preventDefault(); el.classList.remove('seret'); }); });
      el.addEventListener('drop', function (e) { if (e.dataTransfer.files[0]) ambil(e.dataTransfer.files[0]); });
      return hasil;
    }
  };

  // ───────── Form ─────────
  var Fm = W.Form = {
    field: function (nama, label, o) {
      o = o || {}; var v = o.nilai == null ? '' : o.nilai, id = 'f_' + nama, req = o.wajib ? ' <span style="color:var(--primer)">*</span>' : '', h = '<div class="field' + (o.kelas ? ' ' + o.kelas : '') + '" data-f="' + nama + '"><label for="' + id + '">' + E(label) + req + '</label>';
      if (o.tipe === 'select') h += '<select class="input" id="' + id + '" name="' + nama + '">' + o.opsi.map(function (x) { var val = Array.isArray(x) ? x[0] : x, lab = Array.isArray(x) ? x[1] : x; return '<option value="' + E(val) + '"' + (String(val) === String(v) ? ' selected' : '') + '>' + E(lab) + '</option>'; }).join('') + '</select>';
      else if (o.tipe === 'textarea') h += '<textarea class="input" id="' + id + '" name="' + nama + '" rows="' + (o.baris || 3) + '" placeholder="' + E(o.ph || '') + '">' + E(v) + '</textarea>';
      else h += '<input class="input" id="' + id + '" name="' + nama + '" type="' + (o.tipe || 'text') + '" value="' + E(v) + '" placeholder="' + E(o.ph || '') + '"' + (o.auto ? ' autocomplete="' + o.auto + '"' : '') + (o.min != null ? ' min="' + o.min + '"' : '') + (o.maks != null ? ' max="' + o.maks + '"' : '') + (o.pj ? ' maxlength="' + o.pj + '"' : '') + (o.rd ? ' readonly' : '') + '>';
      return h + (o.bantuan ? '<div class="bantuan">' + o.bantuan + '</div>' : '') + '<div class="pesan-salah sembunyi"></div></div>';
    },
    sakelar: function (nama, label, nilai) { return '<label class="sakelar"><input type="checkbox" name="' + nama + '"' + (nilai ? ' checked' : '') + '><span>' + label + '</span></label>'; },
    ambil: function (root) {
      var o = {}; QA('[name]', root).forEach(function (el) { o[el.name] = el.type === 'checkbox' ? el.checked : el.value.trim(); }); return o;
    },
    galat: function (root, fields) {
      QA('.field.salah', root).forEach(function (f) { f.classList.remove('salah'); Q('.pesan-salah', f).classList.add('sembunyi'); });
      var pertama = null;
      Object.keys(fields || {}).forEach(function (k) { var f = Q('[data-f="' + k + '"]', root); if (!f) return; f.classList.add('salah'); var m = Q('.pesan-salah', f); m.innerHTML = ik('awas', 13) + E(fields[k]); m.classList.remove('sembunyi'); if (!pertama) pertama = f; });
      if (pertama) { var i = Q('.input', pertama); if (i) i.focus(); }
    }
  };

  // ───────── Tabel interaktif (cari, urut, halaman) ─────────
  W.Tabel = function (el, o) {
    var st = { q: '', urut: null, arah: 1, hal: 1, sel: {} }, pp = o.pp || 12;
    function bisaPilih(r) { return !o.pilih.bisa || o.pilih.bisa(r); }
    function terpilih() { return o.baris.filter(function (r) { return st.sel[r.id]; }); }
    function filter() {
      var rows = o.baris.slice();
      if (st.q) { var q = st.q.toLowerCase(); rows = rows.filter(function (r) { return o.kolom.some(function (c) { var v = c.teks ? c.teks(r) : r[c.k]; return String(v == null ? '' : v).toLowerCase().indexOf(q) >= 0; }); }); }
      if (st.urut) { var c = o.kolom.filter(function (x) { return x.k === st.urut; })[0]; rows.sort(function (a, b) { var x = c.teks ? c.teks(a) : a[c.k], y = c.teks ? c.teks(b) : b[c.k]; return (x > y ? 1 : x < y ? -1 : 0) * st.arah; }); }
      return rows;
    }
    function gambar() {
      var rows = filter(), tot = rows.length, hal = Math.min(st.hal, Math.max(1, Math.ceil(tot / pp))); st.hal = hal;
      if (o.pilih) { var ada = {}; rows.forEach(function (r) { ada[r.id] = 1; }); Object.keys(st.sel).forEach(function (k) { if (!ada[k]) delete st.sel[k]; }); }
      var vis = rows.slice((hal - 1) * pp, hal * pp);
      var h = (o.cari !== false ? '<div class="alat"><div class="cari" style="max-width:320px">' + ik('cari', 16) + '<input type="search" data-cari placeholder="' + E(o.caripH || 'Cari…') + '" value="' + E(st.q) + '" aria-label="Cari"></div>' + (o.alat || '') + '<span class="redup kecil kanan">' + tot + ' data</span></div>' : '');
      if (o.pilih) h += '<div data-bulk-slot></div>';
      if (!tot) return h + '<div class="kartu">' + (o.kosong || UI.kosong('Belum ada data', '')) + '</div>';
      h += '<div class="tabel-bungkus"><table><thead><tr>' + (o.pilih ? '<th class="cek"><input type="checkbox" data-semua aria-label="Pilih semua"></th>' : '') + o.kolom.map(function (c) { return '<th' + (c.urut ? ' class="urut" data-urut="' + c.k + '" aria-sort="' + (st.urut === c.k ? (st.arah > 0 ? 'ascending' : 'descending') : 'none') + '"' : '') + '>' + E(c.label) + (st.urut === c.k ? (st.arah > 0 ? ' ▲' : ' ▼') : '') + '</th>'; }).join('') + (o.aksi ? '<th></th>' : '') + '</tr></thead><tbody>';
      vis.forEach(function (r, i) { h += '<tr data-i="' + o.baris.indexOf(r) + '">' + (o.pilih ? '<td class="cek">' + (bisaPilih(r) ? '<input type="checkbox" data-pilih="' + E(r.id) + '"' + (st.sel[r.id] ? ' checked' : '') + ' aria-label="Pilih ' + E(r.nama || r.id) + '">' : '') + '</td>' : '') + o.kolom.map(function (c) { return '<td>' + (c.render ? c.render(r) : E(r[c.k])) + '</td>'; }).join('') + (o.aksi ? '<td class="aksi">' + o.aksi(r) + '</td>' : '') + '</tr>'; });
      h += '</tbody></table></div>';
      var np = Math.ceil(tot / pp); if (np > 1) { h += '<div class="paging">'; for (var p = 1; p <= np; p++) { if (np > 9 && Math.abs(p - hal) > 2 && p !== 1 && p !== np) { if (Math.abs(p - hal) === 3) h += '<span>…</span>'; continue; } h += '<button data-hal="' + p + '" class="' + (p === hal ? 'aktif' : '') + '">' + p + '</button>'; } h += '</div>'; }
      return h;
    }
    function segarPilih() {
      var slot = Q('[data-bulk-slot]', el), n = Object.keys(st.sel).length;
      if (slot) slot.innerHTML = n ? '<div class="bulk"><span><b>' + n + '</b> dipilih</span>' + o.pilih.aksi.map(function (a, i) { return '<button class="btn ' + (a.kelas || 'btn-abu') + ' btn-sm" data-bulk="' + i + '">' + (a.ikon ? ik(a.ikon, 16) + ' ' : '') + E(a.label) + '</button>'; }).join('') + '<button class="btn btn-hantu btn-sm" data-bulk-batal>Batal pilih</button></div>' : '';
      var sem = Q('[data-semua]', el);
      if (sem) { var rs = filter().filter(bisaPilih), c = rs.filter(function (r) { return st.sel[r.id]; }).length; sem.checked = rs.length > 0 && c === rs.length; sem.indeterminate = c > 0 && c < rs.length; sem.disabled = !rs.length; }
      QA('[data-bulk]', el).forEach(function (b) { b.onclick = function () { o.pilih.aksi[+b.getAttribute('data-bulk')].onKlik(terpilih()); }; });
      var bt = Q('[data-bulk-batal]', el); if (bt) bt.onclick = function () { st.sel = {}; QA('[data-pilih]', el).forEach(function (cb) { cb.checked = false; }); segarPilih(); };
    }
    function pasang() {
      el.innerHTML = gambar();
      if (o.pilih) {
        QA('[data-pilih]', el).forEach(function (cb) { cb.onclick = function (e) { e.stopPropagation(); var id = cb.getAttribute('data-pilih'); if (cb.checked) st.sel[id] = 1; else delete st.sel[id]; segarPilih(); }; });
        var sm = Q('[data-semua]', el); if (sm) sm.onchange = function () { filter().filter(bisaPilih).forEach(function (r) { if (sm.checked) st.sel[r.id] = 1; else delete st.sel[r.id]; }); QA('[data-pilih]', el).forEach(function (cb) { cb.checked = !!st.sel[cb.getAttribute('data-pilih')]; }); segarPilih(); };
        segarPilih();
      }
      var ci = Q('[data-cari]', el); if (ci) { ci.oninput = debounce(function () { st.q = ci.value; st.hal = 1; var pos = ci.selectionStart; pasang(); var n = Q('[data-cari]', el); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) { } }, 180); }
      QA('[data-urut]', el).forEach(function (th) { th.onclick = function () { var k = th.getAttribute('data-urut'); st.arah = st.urut === k ? -st.arah : 1; st.urut = k; pasang(); }; });
      QA('[data-hal]', el).forEach(function (b) { b.onclick = function () { st.hal = +b.getAttribute('data-hal'); pasang(); }; });
      QA('[data-act]', el).forEach(function (b) { b.onclick = function (e) { e.stopPropagation(); var tr = b.closest('tr'); o.onAksi(b.getAttribute('data-act'), o.baris[+tr.getAttribute('data-i')], b); }; });
      if (o.onBaris) QA('tbody tr', el).forEach(function (tr) { tr.style.cursor = 'pointer'; tr.onclick = function () { o.onBaris(o.baris[+tr.getAttribute('data-i')]); }; });
      if (o.sesudah) o.sesudah(el);
    }
    pasang(); return { ulang: function (baris) { o.baris = baris; pasang(); } };
  };

  // ───────── Router & shell ─────────
  var HAL = W.Halaman = {}, MENU = W.MENU_APP = {
    SUPER_ADMIN: [['dasbor', 'Dasbor', 'dasbor'], ['sekolah', 'Sekolah', 'sekolah'], ['pengguna', 'Pengguna', 'users'], ['paket', 'Tarif & Paket Token', 'token'], ['transaksi', 'Transaksi', 'dompet'], ['pembayaran', 'Pembayaran', 'qr'], ['testimoni', 'Testimoni', 'sparkle'], ['rekap', 'Rekap Hasil', 'grafik'], ['pengaturan', 'Pengaturan', 'atur']],
    ADMIN_SEKOLAH: [['dasbor', 'Dasbor', 'dasbor'], ['kelas', 'Kelas', 'topi'], ['pengguna', 'Siswa & Guru', 'users'], ['beli-token', 'Beli Token', 'dompet'], ['distribusi', 'Distribusi Token', 'token'], ['jadwal', 'Jadwal Ujian', 'kalender'], ['monitor', 'Monitoring Ujian', 'mata'], ['rekap', 'Rekap Hasil', 'grafik'], ['pengaturan', 'Pengaturan', 'atur']],
    GURU: [['dasbor', 'Dasbor', 'dasbor'], ['paket-ujian', 'Paket Ujian', 'daftar'], ['bank-soal', 'Bank Soal', 'bank'], ['monitor', 'Monitoring Ujian', 'mata'], ['koreksi', 'Koreksi Esai', 'edit'], ['nilai', 'Nilai Siswa', 'topi'], ['rekap', 'Rekap Hasil', 'grafik'], ['pengaturan', 'Pengaturan', 'atur']],
    SISWA: [['dasbor', 'Dasbor', 'dasbor'], ['ujian-saya', 'Ujian Saya', 'daftar'], ['hasil', 'Hasil', 'piala'], ['pengaturan', 'Profil', 'user']]
  };
  var R = W.Router = {
    id: 0,
    parse: function () { var h = (location.hash || '').replace(/^#\/?/, ''), p = h.split('/'); return { nama: p[0] || '', arg: p.slice(1).map(decodeURIComponent), hash: h }; },
    go: function (h) { location.hash = '#/' + h; },
    mulai: function () { W.addEventListener('hashchange', function () { R.tampil(); }); R.tampil(); },
    tampil: function () {
      var r = R.parse(), id = ++R.id;
      QA('.tirai,.drawer,.modal').forEach(function (n) { n.remove(); });
      if (r.nama === 'verifikasi' || r.nama === 'beranda') { Shell.polos(); W.scrollTo(0, 0); return HAL[r.nama].render(Q('#app'), { id: id, arg: r.arg, hidup: function () { return id === R.id; } }); }
      if (!S.token || !S.me) {                                      // belum masuk: hanya beranda, masuk, dan daftar yang terbuka
        var umum = r.nama === '' ? HAL.beranda : (r.nama === 'masuk' || r.nama === 'daftar') ? HAL[r.nama] : null;
        if (!umum) { location.hash = '#/masuk'; return; }
        W.scrollTo(0, 0); return umum.render(Q('#app'), { id: id, arg: r.arg, hidup: function () { return id === R.id; } });
      }
      if (r.nama === 'masuk' || r.nama === 'daftar' || !r.nama) { location.hash = '#/dasbor'; return; }
      var h = HAL[r.nama], menu = MENU[S.me.role] || [];
      var boleh = r.nama === 'ujian' || menu.some(function (m) { return m[0] === r.nama; }) || (h && h.sub && menu.some(function (m) { return m[0] === h.sub; }));
      if (!h || !boleh) { Shell.pasang(); Q('#isi').innerHTML = UI.kosong('Halaman tidak ditemukan', 'Alamat yang Anda buka tidak tersedia untuk akun ini.', '<p style="margin-top:12px"><a class="btn btn-primer" href="#/dasbor">Ke Dasbor</a></p>'); return; }
      var ctx = { id: id, arg: r.arg, me: S.me, hidup: function () { return id === R.id; } };
      if (h.polos) { Shell.polos(); return h.render(Q('#app'), ctx); }
      Shell.pasang(h.sub || r.nama); var el = Q('#isi'); el.innerHTML = UI.skel(4, 60); W.scrollTo(0, 0); h.render(el, ctx);
    }
  };
  var Shell = W.Shell = {
    polos: function () { var a = Q('#app'); if (!a.classList.contains('polos')) { a.classList.add('polos'); } },
    pasang: function (aktif) {
      var a = Q('#app'), perlu = !Q('#isi'), m = S.me, menu = MENU[m.role] || [];
      a.classList.remove('polos');
      if (perlu) {
        a.innerHTML = '<div class="shell"><aside class="sidebar" id="sb"><div class="brand"><div class="logo">' + ik('topi', 22) + '</div><div><b>' + E(S.branding.nama) + '</b><span>Ujian Online Berbasis Token</span></div></div>' +
          '<div class="peran-kartu"><small>' + E(roleLabel(m.role)) + '</small><div>' + E(m.nama_sekolah || m.nama) + '</div></div><nav class="menu" aria-label="Menu utama">' + menu.map(function (x) { return '<a href="#/' + x[0] + '" data-m="' + x[0] + '">' + ik(x[2]) + '<span>' + E(x[1]) + '</span><span class="lencana sembunyi" data-badge="' + x[0] + '"></span></a>'; }).join('') + '</nav>' +
          '<div class="sb-bawah"><a class="btn btn-abu btn-blok" href="#/masuk" id="btn-keluar">' + ik('keluar', 18) + ' Keluar</a></div></aside>' +
          '<div class="utama"><header class="topbar"><button class="ikon-btn hamburger" id="hb" aria-label="Buka menu">' + ik('menu') + '</button><div class="cari">' + ik('cari', 16) + '<input id="cari-global" placeholder="Cari menu…" aria-label="Cari menu"></div><span class="kanan"></span>' +
          '<button class="ikon-btn" id="btn-notif" aria-label="Pemberitahuan">' + ik('lonceng') + '<span class="titik sembunyi" id="titik"></span></button><div class="profil" id="profil" tabindex="0"><div class="avatar">' + E(Fmt.inisial(m.nama)) + '</div><div class="info"><div class="tebal">' + E(m.nama) + '</div><div class="kecil redup">' + E(roleLabel(m.role)) + '</div></div></div></header><main class="konten" id="isi" tabindex="-1"></main></div></div>';
        Q('#hb').onclick = function () { Q('#sb').classList.toggle('buka'); };
        Q('#btn-keluar').onclick = function (e) { e.preventDefault(); Sesi.keluar(); };
        Q('#profil').onclick = function () { R.go('pengaturan'); };
        Q('#btn-notif').onclick = function () { var b = Sesi.badge, p = []; if (b.transaksi) p.push(b.transaksi + ' transaksi menunggu verifikasi'); if (b.koreksi) p.push(b.koreksi + ' esai menunggu koreksi'); if (b.token) p.push('Anda memiliki ' + b.token + ' token siap pakai'); UI.toast(p.length ? p.join(' • ') : 'Tidak ada pemberitahuan baru.', 'info'); };
        Q('#cari-global').onkeydown = function (e) { if (e.key === 'Enter') { var q = this.value.toLowerCase(), t = menu.filter(function (x) { return x[1].toLowerCase().indexOf(q) >= 0; })[0]; if (t) { this.value = ''; R.go(t[0]); } else UI.toast('Menu tidak ditemukan.', 'warn'); } };
        QA('.menu a').forEach(function (x) { x.onclick = function () { Q('#sb').classList.remove('buka'); }; });
        W.onkeydown = function (e) { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); var c = Q('#cari-global'); if (c) c.focus(); } };
      }
      QA('.menu a').forEach(function (x) { x.classList.toggle('aktif', x.getAttribute('data-m') === aktif); });
      Shell.badge();
    },
    badge: function () {
      var b = S.badge || {}, map = { transaksi: b.transaksi, koreksi: b.koreksi, 'beli-token': b.token };
      QA('[data-badge]').forEach(function (el) { var n = map[el.getAttribute('data-badge')]; if (el.getAttribute('data-badge') === 'beli-token') n = 0; el.textContent = n || ''; el.classList.toggle('sembunyi', !n); });
      var tot = (b.transaksi || 0) + (b.koreksi || 0), t = Q('#titik'); if (t) { t.textContent = tot; t.classList.toggle('sembunyi', !tot); }
    }
  };
  W.segarkanBadge = function () { return API.baca('auth.boot', {}, { fresh: true }).then(function (d) { S.me = d.me; S.badge = d.badge; Shell.badge(); }).catch(function () { }); };

  // ───────── Bootstrap ─────────
  W.EduMulai = function () {
    S.muat();
    var app = Q('#app');
    function jalan() { R.mulai(); }
    if (!API.ok()) { app.innerHTML = '<div class="login-kartu" style="margin:12vh auto;padding:24px">' + UI.banner('warn', '<b>Alamat server belum diatur.</b><br>Buka <code>js/config.js</code> dan isi <code>API_URL</code> dengan URL Web App Google Apps Script Anda (berakhiran <code>/exec</code>).') + '</div>'; return; }
    if (S.token) {
      app.innerHTML = '<div style="padding:40px">' + UI.skel(3, 50) + '</div>';
      API.baca('auth.boot', {}, { langsung: true }).then(function (d) { S.me = d.me; S.branding = d.branding; S.badge = d.badge; jalan(); }, function (e) { if (e.code === 'AUTH_REQUIRED' || e.code === 'FORBIDDEN') { S.simpan(null); } jalan(); });
    } else { API.panggil('auth.config', {}, { tanpaUlang: true }).then(function (r) { S.branding = r.data; }, function () { }).then(jalan); }
    W.addEventListener('online', function () { UI.toast('Koneksi pulih.', 'ok', 2000); });
    W.addEventListener('offline', function () { UI.toast('Anda sedang offline.', 'warn', 4000); });
  };
})();
