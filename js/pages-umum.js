(window.EDU_BERKAS = window.EDU_BERKAS || {})['pages-umum'] = '1.6.0';
/* pages-umum.js — Masuk/Daftar, Verifikasi dokumen, Dasbor, Rekap hasil, Pengaturan, Beli token. */
(function () {
  'use strict';
  var H = window.Halaman, S = window.Sesi;
  function sapaan() { var j = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', hour12: false }).format(new Date()); return j < 11 ? 'Selamat pagi' : j < 15 ? 'Selamat siang' : j < 18 ? 'Selamat sore' : 'Selamat malam'; }
  function kepala(judul, aksi) { return '<div class="hal-kepala"><h1>' + E(judul) + '</h1><span class="kanan"></span>' + (aksi || '') + '</div>'; }
  window.kepalaHalaman = kepala;

  // ───────── Masuk, Daftar, Beranda (publik) ─────────
  function kiriAuth(nama) {
    return '<section class="login-kiri"><a class="brand" href="#/" style="color:#fff;text-decoration:none"><div class="logo" style="background:rgba(255,255,255,.2)">' + ik('topi', 24) + '</div><div><b style="color:#fff;font-size:20px">' + E(nama) + '</b></div></a>' +
      '<h1>Ujian online lebih mudah, rumus tampil rapi.</h1><p>Platform ujian berbasis token untuk sekolah dan bimbingan belajar: soal dengan rumus LaTeX, tabel, dan gambar, dikerjakan langsung di browser.</p>' +
      '<ul class="fitur"><li><span class="fitur-ikon">' + ik('sigma', 16) + '</span>Rumus, tabel, dan gambar di soal & opsi jawaban</li><li><span class="fitur-ikon">' + ik('token', 16) + '</span>Sekolah membeli token, lalu membagikannya ke siswa</li><li><span class="fitur-ikon">' + ik('perisai', 16) + '</span>Layar penuh & pemantauan anti-curang</li><li><span class="fitur-ikon">' + ik('grafik', 16) + '</span>Rekap nilai ke Excel dan PDF</li></ul></section>';
  }
  function lihatSandi(f) {
    QA('input[type=password]', f).forEach(function (pw) {
      var t = document.createElement('button'); t.type = 'button'; t.className = 'btn btn-hantu btn-sm'; t.style.cssText = 'position:absolute;right:6px;top:30px'; t.textContent = 'Lihat';
      pw.parentNode.style.position = 'relative'; pw.parentNode.appendChild(t);
      t.onclick = function () { pw.type = pw.type === 'password' ? 'text' : 'password'; t.textContent = pw.type === 'password' ? 'Lihat' : 'Sembunyi'; };
    });
  }
  // Simpan sesi dari hasil auth.login / auth.daftar* (+ data awal dari _sesudah) lalu buka dasbor
  function masukkanSesi(r, buka) {
    S.simpan(r.data.token); S.me = r.data.me; Data.bersih();
    var b = r.sesudah && r.sesudah[0] && r.sesudah[0].ok ? r.sesudah[0].data : null;
    if (b) { S.branding = b.branding; S.badge = b.badge; S.me = b.me; Data.mem[Data.kunci('auth.boot', {})] = { d: b, v: Data.versi }; }
    if (r.sesudah && r.sesudah[1] && r.sesudah[1].ok) Data.mem[Data.kunci('dash.data', {})] = { d: r.sesudah[1].data, v: Data.versi };
    if (buka !== false) location.hash = '#/dasbor';
  }
  var SESUDAH_AWAL = [['auth.boot', {}], ['dash.data', {}]];
  function kartuAuth(el, isi, binding) {
    var nama = S.branding.nama || 'EduToken CBT';
    el.innerHTML = '<div class="login">' + kiriAuth(nama) + '<section class="login-kanan">' + isi + '</section></div>';
    var f = Q('#fm'); if (f) { lihatSandi(f); var i = Q('input', f); if (i && !binding) i.focus(); }
    return f;
  }

  H.masuk = {
    render: function (el) {
      var nama = S.branding.nama || 'EduToken CBT';
      var f = kartuAuth(el, '<form class="login-kartu" id="fm" novalidate><div><a href="#/" class="kecil">← Beranda</a><h1 style="font-size:24px;margin-top:6px">Masuk ke ' + E(nama) + '</h1><p class="redup" style="margin-top:4px">Gunakan email atau username dan sandi akun Anda.</p></div>' +
        Form.field('ident', 'Email atau username', { wajib: 1, auto: 'username', ph: 'nama@email.com atau username' }) + Form.field('sandi', 'Sandi', { tipe: 'password', wajib: 1, auto: 'current-password' }) +
        '<div id="galat"></div><button class="btn btn-primer btn-blok" type="submit" style="height:46px">Masuk</button>' +
        '<p class="tengah redup">Belum punya akun? <a href="#/daftar">Daftar sekarang</a></p></form>');
      try { var pre = sessionStorage.getItem('edu_prefill'); if (pre) { sessionStorage.removeItem('edu_prefill'); Q('input[name=ident]', f).value = pre; Q('input[name=sandi]', f).focus(); } } catch (e) { }
      f.onsubmit = function (e) {
        e.preventDefault(); var v = Form.ambil(f), btn = Q('button[type=submit]', f); Form.galat(f, {}); Q('#galat').innerHTML = '';
        if (!v.ident || !v.sandi) { Form.galat(f, { ident: v.ident ? '' : 'Wajib diisi', sandi: v.sandi ? '' : 'Wajib diisi' }); return; }
        UI.tombol(btn, function () { return API.panggil('auth.login', { ident: v.ident, sandi: v.sandi }, { tanpaUlang: true, sesudah: SESUDAH_AWAL }).then(function (r) { masukkanSesi(r); }); })
          .catch(function (er) { if (er.fields) Form.galat(f, er.fields); Q('#galat').innerHTML = UI.banner('err', E(er.message)); });
      };
    }
  };

  H.daftar = {
    render: function (el, ctx) {
      var mode = ctx.arg[0] || '';
      if (mode === 'siswa') return daftarSiswa(el, ctx);
      if (mode === 'sekolah') return daftarSekolah(el);
      kartuAuth(el, '<div class="login-kartu"><div><a href="#/masuk" class="kecil">← Kembali ke masuk</a><h1 style="font-size:24px;margin-top:6px">Daftar akun</h1><p class="redup" style="margin-top:4px">Pilih jenis akun yang ingin Anda buat.</p></div>' +
        '<a class="pilih-daftar" href="#/daftar/sekolah"><span class="fitur-ikon-b">' + ik('sekolah', 22) + '</span><span><b>Daftarkan sekolah / bimbel</b><span class="kecil redup">Untuk admin sekolah: buat akun, atur kelas, beli token, dan bagikan ke siswa.</span></span>' + ik('kanan', 18) + '</a>' +
        '<a class="pilih-daftar" href="#/daftar/siswa"><span class="fitur-ikon-b">' + ik('user', 22) + '</span><span><b>Saya siswa</b><span class="kecil redup">Perlu kode sekolah dari admin sekolah Anda. Token dibagikan oleh sekolah.</span></span>' + ik('kanan', 18) + '</a>' +
        '<p class="tengah redup">Sudah punya akun? <a href="#/masuk">Masuk</a></p></div>', true);
    }
  };

  // Setelah mendaftar siswa TIDAK langsung masuk: tampilkan ringkasan pendaftaran lalu arahkan ke halaman masuk
  function tampilTerdaftar(d) {
    Q('.login-kanan').innerHTML = '<div class="login-kartu tengah"><div style="color:var(--ok)">' + ik('ok', 52) + '</div><h1 style="font-size:24px;margin:10px 0 4px">Pendaftaran berhasil</h1><p class="redup" style="margin-top:0">Data Anda sudah terdaftar dan masuk ke dalam sistem.</p>' +
      '<dl class="ringkas-daftar"><div><dt>Atas nama</dt><dd>' + E(d.nama) + '</dd></div><div><dt>Kelas</dt><dd>' + E(d.kelas) + '</dd></div><div><dt>Sekolah</dt><dd>' + E(d.sekolah) + '</dd></div><div><dt>Masuk dengan</dt><dd class="mono">' + E(d.masuk_dengan) + '</dd></div></dl>' +
      '<p class="kecil redup">Token ujian dibagikan oleh admin sekolah. Silakan masuk untuk melihat jadwal ujian Anda.</p><button class="btn btn-primer btn-blok" id="ke-masuk" style="height:46px;margin-top:8px">Lanjut ke Halaman Masuk</button></div>';
    Q('#ke-masuk').onclick = function () { try { sessionStorage.setItem('edu_prefill', d.masuk_dengan); } catch (e) { } location.hash = '#/masuk'; };
  }
  function daftarSiswa(el, ctx) {
    var f = kartuAuth(el, '<form class="login-kartu" id="fm" novalidate><div><a href="#/daftar" class="kecil">← Pilih jenis akun</a><h1 style="font-size:24px;margin-top:6px">Daftar sebagai siswa</h1><p class="redup" style="margin-top:4px">Gunakan kode sekolah dari admin sekolah Anda.</p></div>' +
      Form.field('kode_sekolah', 'Kode sekolah', { wajib: 1, ph: 'Contoh: SMAN1', pj: 12, nilai: ctx.arg[1] || '' }) + '<div id="info-sekolah" class="kecil redup"></div><div id="kelas-box">' + Form.field('kelas', 'Kelas', { wajib: 1, tipe: 'select', opsi: [['', 'Isi kode sekolah dulu']] }) + '</div>' +
      Form.field('nama', 'Nama lengkap', { wajib: 1, auto: 'name', pj: 80 }) +
      '<div class="form-grid">' + Form.field('email', 'Email (opsional)', { tipe: 'email', auto: 'email', ph: 'nama@email.com' }) + Form.field('username', 'Username (opsional)', { ph: 'andi.pratama', pj: 30, auto: 'username' }) + '</div><div class="bantuan" style="margin-top:-8px">Isi salah satu: email atau username. Keduanya dapat dipakai untuk masuk.</div>' +
      Form.field('hp', 'Nomor WhatsApp', { tipe: 'tel', wajib: 1, auto: 'tel', ph: '081234567890', bantuan: 'Dipakai untuk pemberitahuan token dan nilai.' }) +
      Form.field('sandi', 'Sandi', { tipe: 'password', wajib: 1, auto: 'new-password', bantuan: 'Minimal 8 karakter, ada huruf dan angka.' }) + Form.field('sandi2', 'Ulangi sandi', { tipe: 'password', wajib: 1, auto: 'new-password' }) +
      '<div id="galat"></div><button class="btn btn-primer btn-blok" type="submit" style="height:46px">Daftar</button><p class="tengah redup">Sudah punya akun? <a href="#/masuk">Masuk</a></p></form>', true);
    var kodeEl = Q('input[name=kode_sekolah]', f), valid = false, terakhir = '';
    function pasangKelas(daftar, pesanKosong) {
      Q('#kelas-box').innerHTML = Form.field('kelas', 'Kelas', { wajib: 1, tipe: 'select', opsi: daftar.length ? [['', 'Pilih kelas']].concat(daftar.map(function (k) { return [k, k]; })) : [['', pesanKosong || 'Isi kode sekolah dulu']] });
    }
    function cekKode() {
      var kode = kodeEl.value.trim().toUpperCase(); if (kode === terakhir) return; terakhir = kode; valid = false;
      if (kode.length < 3) { Q('#info-sekolah').textContent = ''; pasangKelas([]); return; }
      Q('#info-sekolah').textContent = 'Memeriksa kode…';
      API.panggil('kelas.publik', { kode_sekolah: kode }, { tanpaUlang: true }).then(function (r) {
        if (kode !== terakhir) return; valid = true; var d = r.data;
        Q('#info-sekolah').innerHTML = '<span style="color:var(--ok)">' + ik('ok', 14) + ' ' + E(d.sekolah) + '</span>';
        pasangKelas(d.kelas, 'Sekolah belum menambahkan daftar kelas');
        if (!d.kelas.length) Q('#info-sekolah').innerHTML += '<div style="color:var(--awas);margin-top:4px">Admin sekolah belum membuat daftar kelas. Hubungi admin sekolah Anda.</div>';
      }, function (e) { if (kode !== terakhir) return; Q('#info-sekolah').innerHTML = '<span style="color:var(--awas)">' + E(e.message) + '</span>'; pasangKelas([]); });
    }
    kodeEl.oninput = debounce(cekKode, 450); if (kodeEl.value) cekKode(); else kodeEl.focus();
    f.onsubmit = function (e) {
      e.preventDefault(); var v = Form.ambil(f), btn = Q('button[type=submit]', f); Form.galat(f, {}); Q('#galat').innerHTML = '';
      if (!String(v.hp || '').replace(/\D/g, '')) return Form.galat(f, { hp: 'Nomor WhatsApp wajib diisi' });
      if (v.sandi !== v.sandi2) return Form.galat(f, { sandi2: 'Sandi tidak sama' });
      if (!v.email && !v.username) return Form.galat(f, { email: 'Isi email atau username', username: 'Isi email atau username' });
      if (!v.kelas) return Form.galat(f, { kelas: 'Pilih kelas Anda' });
      UI.tombol(btn, function () {
        return API.panggil('auth.daftar', { nama: v.nama, email: v.email, username: v.username, hp: v.hp, kelas: v.kelas, kode_sekolah: v.kode_sekolah, sandi: v.sandi }, { tulis: true }).then(function (r) { tampilTerdaftar(r.data.terdaftar); });
      }).catch(function (er) { if (er.fields) Form.galat(f, er.fields); Q('#galat').innerHTML = UI.banner('err', E(er.message)); });
    };
  }

  function daftarSekolah(el) {
    var f = kartuAuth(el, '<form class="login-kartu" id="fm" novalidate><div><a href="#/daftar" class="kecil">← Pilih jenis akun</a><h1 style="font-size:24px;margin-top:6px">Daftarkan sekolah Anda</h1><p class="redup" style="margin-top:4px">Anda akan menjadi admin sekolah. Setelah mendaftar, buat daftar kelas lalu beli dan bagikan token.</p></div>' +
      Form.field('nama_sekolah', 'Nama sekolah / bimbel', { wajib: 1, pj: 100, ph: 'SMP Negeri 1 Contoh' }) + Form.field('alamat', 'Alamat (opsional)', { pj: 200 }) +
      Form.field('nama', 'Nama admin', { wajib: 1, auto: 'name', pj: 80 }) +
      '<div class="form-grid">' + Form.field('email', 'Email', { tipe: 'email', auto: 'email', ph: 'admin@sekolah.sch.id' }) + Form.field('username', 'Username (opsional)', { pj: 30, ph: 'admin.sekolah', auto: 'username' }) + '</div><div class="bantuan" style="margin-top:-8px">Isi salah satu: email atau username.</div>' +
      Form.field('hp', 'Nomor WhatsApp', { tipe: 'tel', wajib: 1, auto: 'tel', ph: '081234567890', bantuan: 'Dipakai untuk pemberitahuan token dan nilai.' }) +
      '<div style="position:absolute;left:-9999px;top:-9999px" aria-hidden="true"><label>Website<input name="website" tabindex="-1" autocomplete="off"></label></div>' +
      Form.field('sandi', 'Sandi', { tipe: 'password', wajib: 1, auto: 'new-password', bantuan: 'Minimal 8 karakter, ada huruf dan angka.' }) + Form.field('sandi2', 'Ulangi sandi', { tipe: 'password', wajib: 1, auto: 'new-password' }) +
      '<div id="galat"></div><button class="btn btn-primer btn-blok" type="submit" style="height:46px">Daftarkan Sekolah</button><p class="tengah redup">Sudah punya akun? <a href="#/masuk">Masuk</a></p></form>');
    f.onsubmit = function (e) {
      e.preventDefault(); var v = Form.ambil(f), btn = Q('button[type=submit]', f); Form.galat(f, {}); Q('#galat').innerHTML = '';
      if (!String(v.hp || '').replace(/\D/g, '')) return Form.galat(f, { hp: 'Nomor WhatsApp wajib diisi' });
      if (v.sandi !== v.sandi2) return Form.galat(f, { sandi2: 'Sandi tidak sama' });
      if (!v.email && !v.username) return Form.galat(f, { email: 'Isi email atau username', username: 'Isi email atau username' });
      UI.tombol(btn, function () {
        return API.panggil('auth.daftarSekolah', { nama_sekolah: v.nama_sekolah, alamat: v.alamat, nama: v.nama, email: v.email, username: v.username, hp: v.hp, sandi: v.sandi, website: v.website }, { tulis: true, sesudah: SESUDAH_AWAL }).then(function (r) {
          masukkanSesi(r, false); var kode = r.data.kode_sekolah;
          Q('.login-kanan').innerHTML = '<div class="login-kartu tengah"><div style="color:var(--ok)">' + ik('ok', 52) + '</div><h1 style="font-size:24px;margin:10px 0 4px">Sekolah berhasil didaftarkan</h1><p class="redup">Bagikan kode ini kepada siswa agar mereka dapat mendaftar ke sekolah Anda:</p>' +
            '<div class="kode-sekolah"><span class="mono">' + E(kode) + '</span><button class="btn btn-hantu btn-sm" id="s-kode">' + ik('salin', 16) + ' Salin</button></div><p class="kecil redup">Kode ini juga tampil di dasbor Anda. Langkah berikutnya: buat daftar kelas, lalu beli token.</p>' +
            '<p style="margin-top:14px"><button class="btn btn-primer" id="ke-dasbor">Masuk ke Dasbor ' + ik('panah', 16) + '</button></p></div>';
          Q('#s-kode').onclick = function () { UI.salin(kode); }; Q('#ke-dasbor').onclick = function () { location.hash = '#/kelas'; };
        });
      }).catch(function (er) { if (er.fields) Form.galat(f, er.fields); Q('#galat').innerHTML = UI.banner('err', E(er.message)); });
    };
  }

  // ───────── Beranda (landing page publik; isi diedit Super Admin di Pengaturan → Konten Beranda) ─────────
  H.beranda = {
    render: function (el, ctx) {
      var nama = S.branding.nama || 'EduToken CBT', masuk = !!(S.token && S.me);
      el.innerHTML = '<div class="lp"><div class="lp-bagian">' + UI.skel(4, 90) + '</div></div>';
      API.panggil('landing.data', {}, { tanpaUlang: true }).then(function (r) { if (ctx.hidup()) tampil(r.data); }, function () {
        if (!ctx.hidup()) return;
        el.innerHTML = '<div class="lp"><div class="lp-bagian tengah"><h2>' + E(nama) + '</h2><p class="lp-sub">Halaman belum dapat dimuat. Periksa koneksi Anda lalu muat ulang.</p><a class="btn btn-primer" href="#/masuk">Masuk</a></div></div>';
      });
      function bagian(id, tampil, isi) { return tampil ? '<section class="lp-bagian' + (id === 'lp-cara' ? ' lp-abu' : '') + '" id="' + id + '">' + isi + '</section>' : ''; }
      function tampil(data) {
        var K = data.konten, T = K.tampil, nm = data.nama || nama, adaTesti = T.testimoni && data.testimoni.length;
        var nav = [['lp-manfaat', 'Manfaat', T.manfaat && K.manfaat.item.length], ['lp-cara', 'Cara kerja', T.cara && K.cara.item.length], ['lp-harga', 'Harga', T.harga], ['lp-testi', 'Testimoni', adaTesti], ['lp-faq', 'FAQ', T.faq && K.faq.item.length]].filter(function (n) { return n[2]; });
        var h = '<div class="lp">' + (masuk ? '<div class="lp-pratinjau">Pratinjau beranda — Anda masuk sebagai <b>' + E(S.me.nama) + '</b>. <a href="#/pengaturan/beranda">Kembali ke editor</a> • <a href="#/dasbor">Dasbor</a></div>' : '') +
          '<header class="lp-nav"><a class="brand" href="#/' + (masuk ? 'beranda' : '') + '"><div class="logo">' + ik('topi', 22) + '</div><div><b>' + E(nm) + '</b></div></a><nav class="lp-menu" aria-label="Bagian halaman">' + nav.map(function (n) { return '<button data-ke="' + n[0] + '">' + n[1] + '</button>'; }).join('') + '</nav><span class="kanan"></span>' +
          (masuk ? '<a class="btn btn-primer" href="#/dasbor">Ke Dasbor ' + ik('panah', 16) + '</a>' : '<a class="btn btn-garis lp-daftar" href="#/daftar">Daftar</a><a class="btn btn-primer" href="#/masuk">' + ik('keluar', 16) + ' Masuk</a>') + '</header>' +
          '<section class="lp-hero"><div class="lp-hero-isi">' + (K.hero.eyebrow ? '<span class="pill p-primer">' + E(K.hero.eyebrow) + '</span>' : '') + '<h1>' + E(K.hero.judul) + '</h1>' + (K.hero.teks ? '<p>' + E(K.hero.teks) + '</p>' : '') +
          '<div class="baris" style="gap:10px;flex-wrap:wrap">' + (K.hero.tombol1 ? '<a class="btn btn-primer btn-besar" href="#/daftar/sekolah">' + E(K.hero.tombol1) + ' ' + ik('panah', 16) + '</a>' : '') + (K.hero.tombol2 && T.harga ? '<button class="btn btn-garis btn-besar" data-ke="lp-harga">' + E(K.hero.tombol2) + '</button>' : '') + '</div>' + (K.hero.catatan ? '<div class="kecil redup" style="margin-top:12px">' + E(K.hero.catatan) + '</div>' : '') + '</div>' +
          '<div class="lp-mock" aria-hidden="true"><div class="lp-mock-atas"><b>Fisika • Gerak Lurus</b><span class="lp-mock-timer">44:12</span></div><div class="lp-mock-soal">Sebuah benda bermassa 2 kg dipercepat 3 m/s². Besar gaya resultan yang bekerja pada benda adalah…</div>' +
          ['3 N', '6 N', '9 N', '12 N'].map(function (t, i) { return '<div class="lp-mock-opsi' + (i === 1 ? ' pilih' : '') + '"><span>' + 'ABCD'[i] + '</span>' + t + '</div>'; }).join('') + '<div class="lp-mock-bawah"><span class="pill p-ok">' + ik('ok', 12) + ' Jawaban tersimpan</span><span class="pill p-info">' + ik('perisai', 12) + ' Mode layar penuh</span></div></div></section>';
        h += bagian('lp-manfaat', T.manfaat && K.manfaat.item.length, (K.manfaat.judul ? '<h2>' + E(K.manfaat.judul) + '</h2>' : '') + (K.manfaat.sub ? '<p class="lp-sub">' + E(K.manfaat.sub) + '</p>' : '') + '<div class="lp-grid">' + K.manfaat.item.map(function (m) { return '<div class="lp-kartu"><span class="fitur-ikon-b">' + ik(m.ikon, 22) + '</span><b>' + E(m.judul) + '</b><p>' + E(m.teks) + '</p></div>'; }).join('') + '</div>');
        h += bagian('lp-cara', T.cara && K.cara.item.length, (K.cara.judul ? '<h2>' + E(K.cara.judul) + '</h2>' : '') + '<div class="lp-langkah">' + K.cara.item.map(function (l, i) { return '<div class="lp-kartu"><span class="lp-no">' + (i + 1) + '</span><b>' + E(l.judul) + '</b><p>' + E(l.teks) + '</p></div>'; }).join('') + '</div>');
        h += bagian('lp-harga', T.harga, (K.harga.judul ? '<h2>' + E(K.harga.judul) + '</h2>' : '') + (K.harga.sub ? '<p class="lp-sub">' + E(K.harga.sub) + '</p>' : '') + '<div id="lp-harga-isi"></div>');
        h += bagian('lp-testi', adaTesti, (K.testimoni.judul ? '<h2>' + E(K.testimoni.judul) + '</h2>' : '') + '<div class="lp-grid">' + data.testimoni.map(function (t) { return '<figure class="lp-kartu lp-testi"><blockquote>“' + E(t.isi) + '”</blockquote><figcaption><span class="avatar">' + E(Fmt.inisial(t.nama)) + '</span><span><b>' + E(t.nama) + '</b><span class="kecil redup">' + E([t.jabatan, t.sekolah].filter(Boolean).join(' • ')) + '</span></span></figcaption></figure>'; }).join('') + '</div>');
        h += bagian('lp-faq', T.faq && K.faq.item.length, (K.faq.judul ? '<h2>' + E(K.faq.judul) + '</h2>' : '') + '<div class="lp-faq">' + K.faq.item.map(function (x) { return '<details><summary>' + E(x.t) + '</summary><p>' + E(x.j) + '</p></details>'; }).join('') + '</div>');
        if (T.cta) h += '<section class="lp-cta">' + (K.cta.judul ? '<h2>' + E(K.cta.judul) + '</h2>' : '') + (K.cta.teks ? '<p>' + E(K.cta.teks) + '</p>' : '') + '<div class="baris" style="justify-content:center;gap:10px;flex-wrap:wrap">' + (K.cta.tombol1 ? '<a class="btn btn-putih btn-besar" href="#/daftar/sekolah">' + E(K.cta.tombol1) + '</a>' : '') + (K.cta.tombol2 ? '<a class="btn btn-garis-putih btn-besar" href="#/masuk">' + E(K.cta.tombol2) + '</a>' : '') + '</div></section>';
        h += '<footer class="lp-kaki"><span>© ' + new Date().getFullYear() + ' ' + E(nm) + (K.footer.teks ? ' — ' + E(K.footer.teks) : '') + '</span><span class="kanan"></span>' + (masuk ? '<a href="#/dasbor">Dasbor</a>' : '<a href="#/masuk">Masuk</a><a href="#/daftar">Daftar</a>') + (data.kontak_wa ? '<a href="https://wa.me/' + E(data.kontak_wa) + '" target="_blank" rel="noopener">WhatsApp kami</a>' : '') + '</footer></div>';
        el.innerHTML = h;
        QA('[data-ke]', el).forEach(function (b) { b.onclick = function () { var t = document.getElementById(b.getAttribute('data-ke')); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }; });
        var box = Q('#lp-harga-isi'); if (!box) return;
        var paket = data.paket.length ? '<div class="lp-paket"><h3>Paket siap pakai</h3>' + data.paket.map(function (p) { return '<div class="lp-paket-item"><div><b>' + E(p.nama) + '</b><div class="kecil redup">' + p.jumlah_token + ' token' + (p.deskripsi ? ' • ' + E(p.deskripsi) : '') + (p.batas_beli ? ' • maks. ' + p.batas_beli + '× per sekolah' : '') + '</div></div><b class="harga">' + Fmt.rupiah(p.harga) + (p.habis ? '<span class="pill p-bahaya" style="margin-left:8px">Stok habis</span>' : '') + '</b></div>'; }).join('') + '</div>' : '';
        if (!data.harga_token) { box.innerHTML = '<div class="lp-kartu"><p>Tarif sedang disiapkan. Silakan hubungi kami untuk informasi harga.</p></div>' + paket; return; }
        box.innerHTML = '<div class="lp-harga-grid"><div class="lp-kartu lp-kalkulator"><div class="baris" style="justify-content:space-between;align-items:center"><b>Kalkulator token</b><span class="pill p-primer">' + Fmt.rupiah(data.harga_token) + ' / token</span></div><div class="form-grid" style="margin:14px 0"><div class="field"><label for="k-siswa">Jumlah siswa</label><input class="input" id="k-siswa" type="number" min="1" max="5000" value="100" inputmode="numeric"></div><div class="field"><label for="k-mapel">Jumlah mapel diujikan</label><input class="input" id="k-mapel" type="number" min="1" max="30" value="3" inputmode="numeric"></div></div><div id="k-hasil"></div><a class="btn btn-primer btn-blok" href="#/daftar/sekolah" style="margin-top:12px">Daftar dan beli token</a></div>' + paket + '</div>';
        function hitung() { var s = Math.max(0, Math.round(+Q('#k-siswa').value || 0)), m = Math.max(0, Math.round(+Q('#k-mapel').value || 0)), t = s * m; Q('#k-hasil').innerHTML = '<div class="k-baris"><span>Total token</span><b>' + Fmt.angka(t) + ' token</b></div><div class="kecil redup">' + Fmt.angka(s) + ' siswa × ' + Fmt.angka(m) + ' mapel</div><div class="k-baris k-total"><span>Total bayar</span><b>' + Fmt.rupiah(t * data.harga_token) + '</b></div>'; }
        Q('#k-siswa').oninput = hitung; Q('#k-mapel').oninput = hitung; hitung();
      }
    }
  };

  // ───────── Verifikasi dokumen (publik) ─────────
  H.verifikasi = {
    polos: true,
    render: function (el, ctx) {
      el.innerHTML = '<div class="login-kanan" style="min-height:100vh"><div class="login-kartu"><div class="brand"><div class="logo">' + ik('perisai', 22) + '</div><div><b>Verifikasi Dokumen</b><span>' + E(S.branding.nama) + '</span></div></div><p class="redup">Masukkan kode verifikasi yang tercetak pada dokumen rekap untuk memastikan keasliannya.</p><form id="fv" class="kolom">' + Form.field('kode', 'Kode verifikasi', { ph: 'Contoh: K7QMX29PD9RT', nilai: ctx.arg[0] || '', pj: 20 }) + '<button class="btn btn-primer" type="submit">Periksa</button></form><div id="hv"></div><p class="tengah kecil"><a href="#/masuk">Kembali ke aplikasi</a></p></div></div>';
      var f = Q('#fv'); function cek() {
        var kode = Form.ambil(f).kode; if (!kode) return; Q('#hv').innerHTML = UI.skel(2, 40);
        API.panggil('dok.verifikasi', { kode: kode }, { tanpaUlang: true }).then(function (r) { var d = r.data; Q('#hv').innerHTML = d.valid ? UI.banner('ok', '<b>Dokumen asli</b><br>' + E(d.judul) + ' (' + E(d.jenis) + ')<br>Dibuat ' + Fmt.tgl(d.dibuat) + ' oleh ' + E(d.dibuat_oleh || '—') + (d.sekolah ? '<br>' + E(d.sekolah) : '') + '<br>' + d.jumlah_baris + ' baris • sidik ' + E(d.hash)) : UI.banner('err', '<b>Tidak terverifikasi.</b> ' + E(d.alasan || '')); }, function (e) { Q('#hv').innerHTML = UI.banner('err', E(e.message)); });
      }
      f.onsubmit = function (e) { e.preventDefault(); cek(); }; if (ctx.arg[0]) cek();
    }
  };

  // ───────── Dasbor ─────────
  var IKON_STAT = { menunggu: 'dompet', sekolah: 'sekolah', terjual: 'token', pendapatan: 'grafik', saldo: 'token', siswa: 'users', jadwal: 'kalender', terpakai: 'ok', hariini: 'daftar', peserta: 'users', koreksi: 'edit', soal: 'bank', token: 'token', selesai: 'ok', nilai: 'piala' };
  // Peringatan bila ada berkas tampilan (GitHub) atau server (Apps Script) yang belum diperbarui
  function bannerVersi() {
    var c = window.cekVersi(); if (!c.berkasLama.length && !c.serverLama) return '';
    var p = [];
    if (c.berkasLama.length) p.push('Berkas tampilan belum diperbarui: <b>' + c.berkasLama.map(E).join(', ') + '</b>. Unggah berkas itu dari paket versi ' + E(c.frontend) + ' ke GitHub, tunggu 1–2 menit, lalu tekan Ctrl+F5.');
    if (c.serverLama) p.push('Server Apps Script masih versi <b>' + E(c.server) + '</b>, sedangkan tampilan ' + E(c.frontend) + '. Ganti berkas backend, lalu Deploy → Kelola deployment → Versi baru.');
    return UI.banner('warn', '<b>Pembaruan belum lengkap.</b> ' + p.join(' '));
  }
  function kartuVersi() {
    var c = window.cekVersi(), masalah = c.berkasLama.length || c.serverLama;
    return '<div class="kartu" id="kartu-versi"><h2>Versi Aplikasi</h2><div class="kecil redup" style="margin:6px 0">Tampilan <b>' + E(c.frontend) + '</b> • Server <b>' + E(c.server || '—') + '</b></div>' + (masalah ? bannerVersi() : '<div class="kecil" style="color:var(--ok)">' + ik('ok', 14) + ' Semua berkas tampilan dan server sudah sesuai.</div>') + '</div>';
  }
  // Perkecil angka kartu statistik secukupnya sampai muat di kotaknya (font & lebar layar berbeda-beda)
  function fitAngka(root) {
    QA('.stat .angka', root || document).forEach(function (a) {
      a.style.fontSize = ''; var fs = parseFloat(getComputedStyle(a).fontSize);
      while (a.scrollWidth > a.clientWidth + 1 && fs > 13) { fs -= 1; a.style.fontSize = fs + 'px'; }
    });
  }
  window.addEventListener('resize', debounce(function () { fitAngka(); }, 150));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitAngka(); });
  function statKartu(k) {
    var tek = k.fmt === 'rupiah' ? Fmt.rupiah(k.nilai) : (typeof k.nilai === 'number' ? Fmt.angka(k.nilai) : String(k.nilai)), n = tek.length, kls = n > 10 ? ' k3' : n > 8 ? ' k2' : n > 6 ? ' k1' : '';   // angka panjang mengecil agar tidak keluar dari kotak
    return '<div class="kartu stat ' + (k.tone || '') + '"><div class="label"><span>' + E(k.label) + '</span><span class="ikon">' + ik(IKON_STAT[k.k] || 'info', 18) + '</span></div><div class="angka' + kls + '" title="' + E(tek) + '">' + E(tek) + '</div><div class="sub">' + E(k.sub || '') + '</div></div>';
  }
  function kalender(hariAda) {
    var n = new Date(Date.now() + 7 * 3600e3), th = n.getUTCFullYear(), bl = n.getUTCMonth(), hi = n.getUTCDate(), awal = new Date(Date.UTC(th, bl, 1)).getUTCDay(), jml = new Date(Date.UTC(th, bl + 1, 0)).getUTCDate(), bulan = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'][bl];
    var h = '<div class="kartu"><div class="kartu-judul"><h3>' + bulan + ' ' + th + '</h3></div><table class="kal"><thead><tr>' + ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr></thead><tbody><tr>';
    for (var i = 0; i < awal; i++) h += '<td></td>';
    for (var d = 1; d <= jml; d++) { if ((awal + d - 1) % 7 === 0 && d > 1) h += '</tr><tr>'; h += '<td><span class="h' + (d === hi ? ' ini' : '') + (hariAda[d] ? ' ada' : '') + '">' + d + '</span></td>'; }
    return h + '</tr></tbody></table></div>';
  }
  function daftarJadwal(j, rute) {
    if (!j.length) return '<div class="redup kecil" style="padding:8px 0">Belum ada ujian terjadwal.</div>';
    return '<div class="kolom rapat">' + j.map(function (u) {
      var t = u.jadwal_mulai ? new Date(u.jadwal_mulai + 7 * 3600e3) : null, bln = t ? ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'][t.getUTCMonth()] : '—';
      return '<a class="daftar-item" href="#/' + (rute || 'dasbor') + '" style="color:inherit"><div class="tgl-chip"><small>' + bln + '</small><b>' + (t ? t.getUTCDate() : '–') + '</b></div><div style="min-width:0"><div class="tebal" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + E(u.judul) + '</div><div class="kecil redup">' + E(u.kelas || 'Semua kelas') + ' • ' + (u.jadwal_mulai ? Fmt.jam(u.jadwal_mulai) + (u.jadwal_selesai ? '–' + Fmt.jam(u.jadwal_selesai) : '') + ' WIB' : 'Kapan saja') + ' • ' + u.durasi_menit + ' mnt</div></div></a>';
    }).join('') + '</div>';
  }
  function grafikBatang(g) {
    if (!g || !g.label.length) return UI.kosong('Belum ada data grafik', 'Grafik muncul setelah ada data.');
    var maks = Math.max.apply(null, g.nilai.concat([1]));
    return '<div class="batang">' + g.nilai.map(function (n, i) { return '<div class="b"><span class="n">' + (g.fmt === 'rupiah' ? Fmt.rupiah(n).replace('Rp', '') : Fmt.angka(n)) + '</span><div class="tiang" style="height:' + Math.max(2, n / maks * 78) + '%" title="' + E(g.label[i]) + '"></div><span class="l">' + E(g.label[i]) + '</span></div>'; }).join('') + '</div>';
  }
  H.dasbor = {
    render: function (el, ctx) {
      var m = ctx.me, role = m.role;
      Data.baca('dash.data', {}, function (d) {
        if (!ctx.hidup()) return;
        var tt = { SUPER_ADMIN: ['Kelola paket, verifikasi pembayaran, dan pantau seluruh sekolah.', 'transaksi', 'Verifikasi Transaksi'], ADMIN_SEKOLAH: ['Kelola token, siswa, dan jadwal ujian sekolah Anda.', 'distribusi', 'Bagikan Token'], GURU: ['Siapkan soal terbaik hari ini. Berdayakan siswa dengan ujian berbasis token berkualitas.', 'paket-ujian', 'Buka Paket Ujian'], SISWA: ['Siap mengerjakan ujian hari ini? Pastikan token dan koneksi internet Anda aman.', 'ujian-saya', 'Lihat Ujian Saya'] }[role];
        var hari = {}; var n = new Date(Date.now() + 7 * 3600e3);
        (d.jadwal || []).forEach(function (u) { if (u.jadwal_mulai) { var t = new Date(u.jadwal_mulai + 7 * 3600e3); if (t.getUTCMonth() === n.getUTCMonth() && t.getUTCFullYear() === n.getUTCFullYear()) hari[t.getUTCDate()] = 1; } });
        var menu = (window.MENU_APP[role] || []).filter(function (x) { return x[0] !== 'dasbor' && x[0] !== 'pengaturan'; }).slice(0, 6);
        var h = '<div class="dasbor"><div class="dasbor-kiri">' + (role === 'SUPER_ADMIN' || role === 'ADMIN_SEKOLAH' ? bannerVersi() : '') + '<div class="hero"><div><h1>' + sapaan() + ', ' + E(m.nama.split(' ')[0]) + '! 👋</h1><p>' + E(tt[0]) + '</p><div class="baris" style="margin-top:14px"><a class="btn btn-primer" href="#/' + tt[1] + '">' + E(tt[2]) + ik('panah', 16) + '</a></div></div></div>';
        if (role === 'ADMIN_SEKOLAH' && m.kode_sekolah) { var tautan = location.origin + location.pathname + '#/daftar/siswa/' + m.kode_sekolah; h += '<div class="kartu kode-kartu"><div class="baris" style="justify-content:space-between;flex-wrap:wrap;gap:10px"><div><div class="kecil redup">Kode sekolah Anda (bagikan ke siswa untuk mendaftar)</div><div class="mono kode-besar">' + E(m.kode_sekolah) + '</div></div><div class="baris" style="gap:8px"><button class="btn btn-garis" data-salin="' + E(m.kode_sekolah) + '">' + ik('salin', 16) + ' Salin kode</button><button class="btn btn-primer" data-salin="' + E(tautan) + '">' + ik('salin', 16) + ' Salin tautan pendaftaran</button></div></div></div>'; }
        h += '<div class="grid g4">' + d.kartu.map(statKartu).join('') + '</div>';
        h += '<div class="kartu"><div class="kartu-judul"><h3>Tautan Cepat</h3></div><div class="tautan">' + menu.map(function (x) { return '<a href="#/' + x[0] + '">' + ik(x[2], 22) + E(x[1]) + '</a>'; }).join('') + '</div></div>';
        if (role === 'SUPER_ADMIN') {
          h += '<div class="grid g2"><div class="kartu"><div class="kartu-judul"><h3>Transaksi Menunggu</h3><a href="#/transaksi">Lihat semua</a></div>' + (d.daftar.length ? '<div class="kolom rapat">' + d.daftar.map(function (t) { return '<a class="daftar-item" href="#/transaksi" style="color:inherit"><div class="avatar">' + E(Fmt.inisial(t.nama_pembeli)) + '</div><div style="min-width:0"><div class="tebal">' + E(t.nama_pembeli) + '</div><div class="kecil redup">' + E(t.nama_paket) + ' • ' + Fmt.rupiah(t.nominal) + '</div></div><span class="kanan">' + pill('MENUNGGU') + '</span></a>'; }).join('') + '</div>' : '<div class="redup">Tidak ada transaksi yang menunggu. 🎉</div>') + '</div>';
          h += '<div class="kartu"><div class="kartu-judul"><h3>' + E(d.grafik.judul) + '</h3></div>' + grafikBatang(d.grafik) + '</div></div>';
        } else if (role === 'GURU') {
          h += '<div class="grid g2"><div class="kartu"><div class="kartu-judul"><h3>Tingkat Pengumpulan</h3></div>' + (d.donat ? (function () { var tot = d.donat.selesai + d.donat.berjalan, p = tot ? Math.round(d.donat.selesai / tot * 100) : 0; return '<div class="baris"><div class="donat" style="background:conic-gradient(var(--primer) ' + p * 3.6 + 'deg,#F3D5D3 0)"><div><span><b>' + p + '%</b><span class="kecil redup">terkumpul</span></span></div></div><div><div class="kecil redup">' + E(d.donat.judul) + '</div><div class="tebal" style="margin-top:6px">' + d.donat.selesai + ' selesai</div><div class="redup">' + d.donat.berjalan + ' belum/sedang mengerjakan</div></div></div>'; })() : UI.kosong('Belum ada ujian aktif', 'Terbitkan paket ujian untuk melihat pengumpulan.')) + '</div>';
          h += '<div class="kartu"><div class="kartu-judul"><h3>' + E(d.grafik.judul) + '</h3></div>' + grafikBatang(d.grafik) + '</div></div>';
        } else if (role === 'SISWA' && !d.kartu[0].nilai) {
          h += UI.banner('warn', '<b>Anda belum memiliki token.</b> Token dibagikan oleh admin sekolah Anda. Setelah mendapat token, mulai ujian dari menu <a href="#/ujian-saya">Ujian Saya</a>.');
        }
        h += '</div><aside class="dasbor-kanan">' + kalender(hari) + '<div class="kartu"><div class="kartu-judul"><h3>Jadwal Ujian</h3><a href="#/' + (role === 'SISWA' ? 'ujian-saya' : role === 'GURU' ? 'paket-ujian' : 'jadwal') + '">Lihat semua</a></div>' + daftarJadwal(d.jadwal || [], role === 'SISWA' ? 'ujian-saya' : role === 'GURU' ? 'paket-ujian' : 'jadwal') + '</div></aside></div>';
        el.innerHTML = h; fitAngka(el); QA('[data-salin]', el).forEach(function (b) { b.onclick = function () { UI.salin(b.getAttribute('data-salin')); }; });
        window.segarkanBadge && !ctx.sudahBadge && (ctx.sudahBadge = 1);
      }).catch(function (e) { if (ctx.hidup()) el.innerHTML = UI.banner('err', E(e.message)); });
    }
  };

  // ───────── Rekap hasil ujian (Excel & PDF) ─────────
  function halRekap(ekspor) {
    return {
      sub: ekspor ? undefined : undefined,
      render: function (el, ctx) {
        var role = ctx.me.role, f = { id_ujian: '', kelas: '', sekolah_id: '', dari: '', sampai: '' }, tabel = null, opsiTerisi = false;
        el.innerHTML = kepala(ekspor ? 'Rekap Hasil Ujian' : 'Nilai Siswa', ekspor ? '<button class="btn btn-abu" id="x-xlsx">' + ik('unduh', 16) + ' Unduh Excel</button><button class="btn btn-primer" id="x-pdf">' + ik('file', 16) + ' Unduh PDF</button>' : '') +
          '<div class="kartu" style="margin-bottom:16px"><div class="grid g4" id="filter"></div><div class="baris" style="margin-top:12px"><button class="btn btn-primer btn-sm" id="terapkan">Terapkan</button><button class="btn btn-hantu btn-sm" id="reset">Atur ulang</button></div></div><div id="ring"></div><div id="tb">' + UI.skel(4, 40) + '</div>';
        function filterUI(o) {
          var skolOpsi = ''; 
          Q('#filter').innerHTML = Form.field('id_ujian', 'Ujian', { tipe: 'select', opsi: [['', 'Semua ujian']].concat(o.ujian.map(function (u) { return [u.id, u.judul]; })), nilai: f.id_ujian }) + Form.field('kelas', 'Kelas', { tipe: 'select', opsi: [['', 'Semua kelas']].concat(o.kelas), nilai: f.kelas }) + Form.field('dari', 'Dari tanggal', { tipe: 'date', nilai: f.dari }) + Form.field('sampai', 'Sampai tanggal', { tipe: 'date', nilai: f.sampai });
        }
        function payload() { var v = Form.ambil(Q('#filter')); f = v; return { id_ujian: v.id_ujian, kelas: v.kelas, dari: v.dari ? Date.parse(v.dari + 'T00:00:00+07:00') : 0, sampai: v.sampai ? Date.parse(v.sampai + 'T23:59:59+07:00') : 0 }; }
        function muat(fresh) {
          var p = opsiTerisi ? payload() : {}; Q('#tb').innerHTML = UI.skel(4, 40);
          Data.baca('rekap.data', p, function (d) {
            if (!ctx.hidup()) return;
            if (!opsiTerisi) { filterUI(d.opsi); opsiTerisi = true; }
            var r = d.ringkas; Q('#ring').innerHTML = '<div class="grid g4" style="margin-bottom:16px">' + [['Peserta', r.peserta], ['Rata-rata', r.rata], ['Tertinggi', r.tertinggi], ['Terendah', r.terendah]].map(function (x) { return '<div class="kartu stat"><div class="label">' + x[0] + '</div><div class="angka">' + Fmt.angka(x[1]) + '</div></div>'; }).join('') + '</div>';
            Tabel(Q('#tb'), { baris: d.rows, pp: 15, caripH: 'Cari nama siswa atau ujian…', kolom: [{ k: 'nama_siswa', label: 'Siswa', urut: 1, render: function (r) { return '<span class="tebal">' + E(r.nama_siswa) + '</span>'; } }, { k: 'kelas', label: 'Kelas', urut: 1 }, { k: 'judul', label: 'Ujian', urut: 1 }, { k: 'skor_pg', label: 'PG', urut: 1, render: function (r) { return Fmt.angka(r.skor_pg); } }, { k: 'skor_esai', label: 'Esai', urut: 1, render: function (r) { return Fmt.angka(r.skor_esai); } }, { k: 'nilai', label: 'Nilai', urut: 1, render: function (r) { return '<b>' + Fmt.angka(r.nilai) + '</b>'; } }, { k: 'status_koreksi', label: 'Status', render: function (r) { return r.status_koreksi === 'SELESAI' ? pill('SELESAI', 'Selesai') : pill('MENUNGGU', 'Menunggu koreksi'); } }, { k: 'waktu_selesai', label: 'Selesai', urut: 1, render: function (r) { return Fmt.tgl(r.waktu_selesai); } }], kosong: UI.kosong('Belum ada data nilai', 'Nilai muncul setelah siswa mengumpulkan ujian.') });
          }, { fresh: fresh }).catch(function (e) { if (ctx.hidup()) Q('#tb').innerHTML = UI.banner('err', E(e.message)); });
        }
        muat();
        Q('#terapkan').onclick = function () { muat(true); }; Q('#reset').onclick = function () { f = {}; opsiTerisi = false; muat(true); };
        function unduh(fmt, btn) { UI.tombol(btn, function () { return API.tulis('rekap.ekspor', Object.assign(payload(), { format: fmt }), { timeout: 90000 }).then(function (d) { UI.unduh(d.nama, d.mime, d.data); UI.toast('Berkas ' + fmt.toUpperCase() + ' diunduh. Kode verifikasi: ' + d.kode, 'ok', 7000); }); }).catch(UI.galat); }
        if (ekspor) { Q('#x-xlsx').onclick = function () { unduh('xlsx', this); }; Q('#x-pdf').onclick = function () { unduh('pdf', this); }; }
      }
    };
  }
  H.rekap = halRekap(true); H.nilai = halRekap(false);

  // ───────── Pengaturan / Profil ─────────
  // ───────── Pengaturan: tab & editor konten beranda (Super Admin) ─────────
  function tabsPengaturan(akt) {
    return '<div class="seg seg-tab" role="tablist"><a href="#/pengaturan" class="' + (akt === 'umum' ? 'aktif' : '') + '" role="tab">Umum</a><a href="#/pengaturan/beranda" class="' + (akt === 'beranda' ? 'aktif' : '') + '" role="tab">Konten Beranda</a></div>';
  }
  function editorBeranda(el, ctx) {
    el.innerHTML = kepala('Pengaturan') + tabsPengaturan('beranda') + '<div id="eb">' + UI.skel(6, 60) + '</div>';
    API.baca('beranda.get', {}, { fresh: true }).then(function (d) {
      if (!ctx.hidup()) return;
      var K = JSON.parse(JSON.stringify(d.konten)), IKN = d.ikon, box = Q('#eb'), BATAS = { manfaat: 12, cara: 6, faq: 15 };
      function setPath(p, v) { var a = p.split('.'), o = K; for (var i = 0; i < a.length - 1; i++) o = o[a[i]]; o[a[a.length - 1]] = v; }
      function fld(p, label, v, o) { var id = 'eb-' + p.replace(/\./g, '-'); return '<div class="field"><label for="' + id + '">' + E(label) + '</label>' + (o.baris ? '<textarea class="input" id="' + id + '" rows="' + o.baris + '" maxlength="' + o.maks + '" data-k="' + p + '">' + E(v) + '</textarea>' : '<input class="input" id="' + id + '" maxlength="' + o.maks + '" value="' + E(v) + '" data-k="' + p + '">') + '</div>'; }
      function bag(kunci, judul, isi, bisaSembunyi) {
        return '<details class="eb-bag" open><summary><b>' + judul + '</b>' + (bisaSembunyi ? '<label class="eb-tampil"><input type="checkbox" data-t="' + kunci + '"' + (K.tampil[kunci] ? ' checked' : '') + '> Tampilkan di beranda</label>' : '') + '</summary><div class="eb-isi">' + isi + '</div></details>';
      }
      function pilihIkon(p, v) { return '<div class="field"><label>Ikon</label><div class="baris" style="gap:8px"><span class="fitur-ikon-b" style="flex:none">' + ik(v, 20) + '</span><select class="input" data-k="' + p + '">' + IKN.map(function (n) { return '<option' + (n === v ? ' selected' : '') + '>' + E(n) + '</option>'; }).join('') + '</select></div></div>'; }
      function daftarItem(kunci, nama, fields) {
        var item = K[kunci].item;
        return item.map(function (x, i) {
          return '<div class="eb-item"><div class="eb-item-kepala"><b>' + nama + ' ' + (i + 1) + '</b><span class="kanan"></span>' + (i > 0 ? '<button type="button" class="btn btn-hantu btn-ikon" data-a="naik:' + kunci + ':' + i + '" aria-label="Naikkan" title="Naikkan">↑</button>' : '') + (i < item.length - 1 ? '<button type="button" class="btn btn-hantu btn-ikon" data-a="turun:' + kunci + ':' + i + '" aria-label="Turunkan" title="Turunkan">↓</button>' : '') + '<button type="button" class="btn btn-hantu btn-ikon btn-merah" data-a="hapus:' + kunci + ':' + i + '" aria-label="Hapus ' + nama + ' ' + (i + 1) + '" title="Hapus">' + ik('hapus', 16) + '</button></div>' + fields(x, i) + '</div>';
        }).join('') + (item.length < BATAS[kunci] ? '<div><button type="button" class="btn btn-garis btn-sm" data-a="tambah:' + kunci + '">' + ik('plus', 16) + ' Tambah ' + nama.toLowerCase() + '</button></div>' : '<div class="kecil redup">Batas maksimum ' + BATAS[kunci] + ' item tercapai.</div>');
      }
      function gambar() {
        var y = window.scrollY;
        box.innerHTML = '<div class="banner info" style="margin-bottom:14px">' + ik('info', 18) + '<div>Ubah teks beranda di sini, lalu klik <b>Simpan</b>. Tarif dan paket diatur di menu <a href="#/paket">Tarif &amp; Paket Token</a>, testimoni di menu <a href="#/testimoni">Testimoni</a>. Kartu contoh soal di bagian atas bersifat tetap.</div></div>' +
          bag('hero', 'Bagian atas (hero)', '<div class="form-grid">' + fld('hero.eyebrow', 'Label kecil di atas judul', K.hero.eyebrow, { maks: 80 }) + fld('hero.catatan', 'Catatan kecil di bawah tombol', K.hero.catatan, { maks: 160 }) + '</div>' + fld('hero.judul', 'Judul utama *', K.hero.judul, { maks: 120 }) + fld('hero.teks', 'Teks pembuka', K.hero.teks, { maks: 400, baris: 3 }) + '<div class="form-grid">' + fld('hero.tombol1', 'Tombol utama (menuju pendaftaran sekolah)', K.hero.tombol1, { maks: 40 }) + fld('hero.tombol2', 'Tombol kedua (menuju bagian harga)', K.hero.tombol2, { maks: 40 }) + '</div>', false) +
          bag('manfaat', 'Manfaat', fld('manfaat.judul', 'Judul bagian', K.manfaat.judul, { maks: 120 }) + fld('manfaat.sub', 'Subjudul', K.manfaat.sub, { maks: 300, baris: 2 }) + daftarItem('manfaat', 'Manfaat', function (x, i) { var p = 'manfaat.item.' + i + '.'; return pilihIkon(p + 'ikon', x.ikon) + fld(p + 'judul', 'Judul *', x.judul, { maks: 80 }) + fld(p + 'teks', 'Penjelasan', x.teks, { maks: 300, baris: 2 }); }), true) +
          bag('cara', 'Cara kerja', fld('cara.judul', 'Judul bagian', K.cara.judul, { maks: 120 }) + daftarItem('cara', 'Langkah', function (x, i) { var p = 'cara.item.' + i + '.'; return fld(p + 'judul', 'Judul langkah *', x.judul, { maks: 80 }) + fld(p + 'teks', 'Penjelasan', x.teks, { maks: 300, baris: 2 }); }), true) +
          bag('harga', 'Harga (kalkulator & paket muncul otomatis)', fld('harga.judul', 'Judul bagian', K.harga.judul, { maks: 120 }) + fld('harga.sub', 'Subjudul', K.harga.sub, { maks: 300, baris: 2 }), true) +
          bag('testimoni', 'Testimoni (isi testimoni di menu Testimoni)', fld('testimoni.judul', 'Judul bagian', K.testimoni.judul, { maks: 120 }), true) +
          bag('faq', 'Pertanyaan umum (FAQ)', fld('faq.judul', 'Judul bagian', K.faq.judul, { maks: 120 }) + daftarItem('faq', 'Pertanyaan', function (x, i) { var p = 'faq.item.' + i + '.'; return fld(p + 't', 'Pertanyaan *', x.t, { maks: 160 }) + fld(p + 'j', 'Jawaban *', x.j, { maks: 600, baris: 3 }); }), true) +
          bag('cta', 'Ajakan di bagian bawah', fld('cta.judul', 'Judul', K.cta.judul, { maks: 120 }) + fld('cta.teks', 'Teks', K.cta.teks, { maks: 240, baris: 2 }) + '<div class="form-grid">' + fld('cta.tombol1', 'Tombol 1 (daftarkan sekolah)', K.cta.tombol1, { maks: 40 }) + fld('cta.tombol2', 'Tombol 2 (masuk)', K.cta.tombol2, { maks: 40 }) + '</div>', true) +
          bag('footer', 'Footer', fld('footer.teks', 'Teks tambahan setelah hak cipta', K.footer.teks, { maks: 200 }), false) +
          '<div class="eb-aksi"><button type="button" class="btn btn-primer" data-a="simpan">Simpan Perubahan</button><button type="button" class="btn btn-garis" data-a="pratinjau">Pratinjau di tab baru</button><span class="kanan"></span><button type="button" class="btn btn-abu" data-a="bawaan">Kembalikan ke teks bawaan</button></div>';
        window.scrollTo(0, y);
      }
      function simpan(tombol) {
        UI.tombol(tombol, function () { return API.tulis('beranda.simpan', { konten: K }).then(function (r) { K = r.konten; gambar(); UI.toast('Beranda diperbarui.', 'ok'); }); }).catch(UI.galat);
      }
      function bawaan() {
        UI.konfirm('Kembalikan ke teks bawaan?', 'Semua perubahan teks beranda akan diganti dengan teks bawaan aplikasi. Testimoni dan tarif tidak terpengaruh.', 'Ya, kembalikan', true).then(function (y) {
          if (y) API.tulis('beranda.simpan', { reset: true }).then(function (r) { K = r.konten; gambar(); UI.toast('Beranda dikembalikan ke teks bawaan.', 'ok'); }).catch(UI.galat);
        });
      }
      box.addEventListener('input', function (e) { var p = e.target.getAttribute && e.target.getAttribute('data-k'); if (p) setPath(p, e.target.value); });
      box.addEventListener('change', function (e) {
        var t = e.target; if (t.hasAttribute && t.hasAttribute('data-t')) K.tampil[t.getAttribute('data-t')] = t.checked;
        else if (t.tagName === 'SELECT' && t.hasAttribute('data-k')) { setPath(t.getAttribute('data-k'), t.value); gambar(); }
      });
      box.addEventListener('click', function (e) {
        var b = e.target.closest ? e.target.closest('[data-a]') : null; if (!b) return;
        var a = b.getAttribute('data-a').split(':');
        if (a[0] === 'simpan') return simpan(b);
        if (a[0] === 'pratinjau') return void window.open(location.pathname + '#/beranda', '_blank');
        if (a[0] === 'bawaan') return bawaan();
        var arr = K[a[1]].item, i = +a[2];
        if (a[0] === 'tambah') arr.push(a[1] === 'faq' ? { t: '', j: '' } : a[1] === 'cara' ? { judul: '', teks: '' } : { ikon: 'ok', judul: '', teks: '' });
        else if (a[0] === 'hapus') arr.splice(i, 1);
        else if (a[0] === 'naik' && i > 0) { var t1 = arr[i - 1]; arr[i - 1] = arr[i]; arr[i] = t1; }
        else if (a[0] === 'turun' && i < arr.length - 1) { var t2 = arr[i + 1]; arr[i + 1] = arr[i]; arr[i] = t2; }
        gambar();
      });
      gambar();
    }).catch(function (e) { if (ctx.hidup()) Q('#eb').innerHTML = UI.banner('err', E(e.message)); });
  }

  H.pengaturan = {
    render: function (el, ctx) {
      var m = ctx.me, sa = m.role === 'SUPER_ADMIN';
      if (sa && ctx.arg[0] === 'beranda') return editorBeranda(el, ctx);
      el.innerHTML = kepala(m.role === 'SISWA' ? 'Profil' : 'Pengaturan') + (sa ? tabsPengaturan('umum') : '') + '<div class="grid g2" style="align-items:start"><div class="kolom"><form class="kartu kolom" id="f-prof"><h2>Profil</h2>' + Form.field('nama', 'Nama', { nilai: m.nama, wajib: 1, pj: 80 }) + Form.field('email', 'Email', { nilai: m.email, rd: 1 }) + Form.field('hp', 'Nomor WhatsApp', { nilai: m.hp, tipe: 'tel', ph: '081234567890', bantuan: 'Dipakai untuk pemberitahuan token dan nilai.' }) + '<div><button class="btn btn-primer" type="submit">Simpan Profil</button></div></form>' +
        '<form class="kartu kolom" id="f-sandi"><h2>Ganti Sandi</h2>' + Form.field('sandi_lama', 'Sandi lama', { tipe: 'password', auto: 'current-password' }) + Form.field('sandi_baru', 'Sandi baru', { tipe: 'password', auto: 'new-password', bantuan: 'Minimal 8 karakter, ada huruf dan angka. Perangkat lain akan keluar otomatis.' }) + '<div><button class="btn btn-primer" type="submit">Ganti Sandi</button></div></form>' + kartuVersi() + '</div>' + (sa ? '<div id="notif">' + UI.skel(5, 40) + '</div>' : '<div class="kartu"><h2>Akun</h2><div class="kolom" style="margin-top:10px"><div><span class="redup">Peran</span><div class="tebal">' + E(roleLabel(m.role)) + '</div></div>' + (m.nama_sekolah ? '<div><span class="redup">Sekolah</span><div class="tebal">' + E(m.nama_sekolah) + '</div></div>' : '') + (m.kelas ? '<div><span class="redup">Kelas</span><div class="tebal">' + E(m.kelas) + '</div></div>' : '') + '</div></div>') + '</div>';
      Q('#f-prof').onsubmit = function (e) { e.preventDefault(); var f = this, v = Form.ambil(f); UI.tombol(Q('button', f), function () { return API.tulis('auth.profil', { nama: v.nama, hp: v.hp }).then(function (u) { Sesi.me = Object.assign(Sesi.me, u); UI.toast('Profil disimpan.', 'ok'); Form.galat(f, {}); }); }).catch(function (er) { if (er.fields) Form.galat(f, er.fields); UI.galat(er); }); };
      Q('#f-sandi').onsubmit = function (e) { e.preventDefault(); var f = this, v = Form.ambil(f); UI.tombol(Q('button', f), function () { return API.tulis('auth.gantiSandi', v).then(function (d) { Sesi.simpan(d.token); f.reset(); UI.toast('Sandi diganti.', 'ok'); Form.galat(f, {}); }); }).catch(function (er) { if (er.fields) Form.galat(f, er.fields); UI.galat(er); }); };
      if (sa) API.baca('notif.get', {}, { fresh: true }).then(function (n) {
        if (!ctx.hidup()) return;
        Q('#notif').innerHTML = '<form class="kartu kolom" id="f-notif"><h2>Aplikasi & Notifikasi</h2>' + Form.field('nama_aplikasi', 'Nama aplikasi', { nilai: n.nama_aplikasi, wajib: 1, pj: 40 }) + Form.field('app_url', 'Alamat aplikasi (untuk tautan di pesan)', { nilai: n.app_url, ph: 'https://nama.github.io/edutoken/' }) + Form.field('wa_admin', 'Nomor WA Super Admin', { nilai: n.wa_admin, ph: '081234567890', bantuan: 'Menerima pemberitahuan transaksi baru.' }) +
          Form.sakelar('wa_aktif', 'Aktifkan notifikasi WhatsApp (Fonnte)', n.wa_aktif) + Form.sakelar('email_aktif', 'Aktifkan notifikasi Email', n.email_aktif) +
          '<div class="tabel-bungkus"><table><thead><tr><th>Kejadian</th><th>WA</th><th>Email</th></tr></thead><tbody>' + n.events.map(function (e) { return '<tr data-ev="' + E(e.key) + '"><td>' + E(e.label) + '</td><td><input type="checkbox" data-k="wa"' + (e.wa ? ' checked' : '') + ' aria-label="WA ' + E(e.label) + '"></td><td><input type="checkbox" data-k="email"' + (e.email ? ' checked' : '') + ' aria-label="Email ' + E(e.label) + '"></td></tr>'; }).join('') + '</tbody></table></div><div><button class="btn btn-primer" type="submit">Simpan Pengaturan</button></div></form>' +
          '<form class="kartu kolom" id="f-rahasia" style="margin-top:16px"><h2>Token Fonnte (WhatsApp)</h2><p class="redup kecil">Disimpan aman di Script Properties server, tidak pernah ditampilkan penuh.</p>' + Form.field('nilai', 'Token Fonnte', { tipe: 'password', ph: n.fonnte.ada ? 'Terpasang: ' + n.fonnte.tersamar + ' (kosongkan = tidak diubah)' : 'Tempel token dari dashboard Fonnte', auto: 'off' }) +
          '<div class="baris"><button class="btn btn-primer" type="submit">Simpan Token</button>' + (n.fonnte.ada ? '<button class="btn btn-abu" type="button" id="hps-tok">Hapus Token</button>' : '') + '</div><hr style="border:0;border-top:1px solid var(--garis);width:100%"><div class="baris">' + '<div class="field" style="flex:1"><label for="tes-hp">Tes kirim WA ke</label><input class="input" id="tes-hp" placeholder="081234567890"></div><button class="btn btn-garis" type="button" id="tes" style="margin-top:20px">Kirim Tes</button></div></form>';
        Q('#f-notif').onsubmit = function (e) { e.preventDefault(); var f = this, v = Form.ambil(Q('.kolom', f) || f); v = { nama_aplikasi: Q('[name=nama_aplikasi]', f).value.trim(), app_url: Q('[name=app_url]', f).value.trim(), wa_admin: Q('[name=wa_admin]', f).value.trim(), wa_aktif: Q('[name=wa_aktif]', f).checked, email_aktif: Q('[name=email_aktif]', f).checked, events: QA('[data-ev]', f).map(function (tr) { return { key: tr.getAttribute('data-ev'), wa: Q('[data-k=wa]', tr).checked, email: Q('[data-k=email]', tr).checked }; }) };
          UI.tombol(Q('button[type=submit]', f), function () { return API.tulis('notif.simpan', v).then(function () { Sesi.branding.nama = v.nama_aplikasi; UI.toast('Pengaturan disimpan.', 'ok'); Form.galat(f, {}); }); }).catch(function (er) { if (er.fields) Form.galat(f, er.fields); UI.galat(er); }); };
        Q('#f-rahasia').onsubmit = function (e) { e.preventDefault(); var f = this, v = Q('[name=nilai]', f).value.trim(); if (!v) return UI.toast('Isi token terlebih dahulu.', 'warn'); UI.tombol(Q('button[type=submit]', f), function () { return API.tulis('rahasia.simpan', { kunci: 'FONNTE_TOKEN', nilai: v }).then(function () { UI.toast('Token Fonnte tersimpan.', 'ok'); H.pengaturan.render(el, ctx); }); }).catch(UI.galat); };
        var hps = Q('#hps-tok'); if (hps) hps.onclick = function () { UI.konfirm('Hapus token Fonnte?', 'Notifikasi WhatsApp akan berhenti terkirim.', 'Hapus', true).then(function (y) { if (y) API.tulis('rahasia.simpan', { kunci: 'FONNTE_TOKEN', nilai: '__HAPUS__' }).then(function () { UI.toast('Token dihapus.', 'ok'); H.pengaturan.render(el, ctx); }).catch(UI.galat); }); };
        Q('#tes').onclick = function () { var b = this, hp = Q('#tes-hp').value; UI.tombol(b, function () { return API.panggil('notif.tes', { hp: hp }, { timeout: 40000 }).then(function (r) { var d = r.data; UI.toast(d.berhasil ? 'Pesan tes terkirim.' : 'Gagal: ' + d.respon, d.berhasil ? 'ok' : 'err', 6000); }); }).catch(UI.galat); };
      }).catch(function (e) { if (ctx.hidup()) Q('#notif').innerHTML = UI.banner('err', E(e.message)); });
    }
  };

  // ───────── Beli token (Admin Sekolah): hitung otomatis atau paket siap pakai ─────────
  H['beli-token'] = {
    render: function (el, ctx) {
      var st = { langkah: 1, tab: 'hitung', item: null, metode: 'TRANSFER_BCA', bukti: null, harga: 0, paket: [], siswa: 30, mapel: 1 }, info = null;
      el.innerHTML = kepala('Beli Token') + '<div class="grid" style="grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);align-items:start" id="beli-grid"><div><div class="kartu" id="wizard">' + UI.skel(3, 70) + '</div></div><div class="kolom" id="samping"></div></div><div style="margin-top:18px"><div class="baris" style="margin-bottom:10px"><h2>Riwayat Transaksi</h2><button class="btn btn-garis btn-merah btn-sm kanan" id="hapus-semua">' + ik('hapus', 16) + ' Hapus Semua Riwayat</button></div><div id="riwayat">' + UI.skel(3, 40) + '</div></div>';
      if (window.innerWidth < 900) Q('#beli-grid').style.gridTemplateColumns = '1fr';
      function langkahBar() { return '<div class="langkah">' + ['Pilih Jumlah', 'Bayar', 'Unggah Bukti'].map(function (t, i) { return '<div data-n="' + (i + 1) + '" class="' + (st.langkah === i + 1 ? 'aktif' : st.langkah > i + 1 ? 'selesai' : '') + '">' + t + '</div>'; }).join('') + '</div>'; }
      function hitungHtml() {
        var t = st.siswa * st.mapel, total = t * st.harga;
        return '<div class="k-baris"><span>Harga per token</span><b>' + Fmt.rupiah(st.harga) + '</b></div><div class="k-baris"><span>Total token</span><b>' + Fmt.angka(t) + ' token</b></div><div class="kecil redup">' + Fmt.rupiah(st.harga) + ' × ' + Fmt.angka(st.siswa) + ' siswa × ' + Fmt.angka(st.mapel) + ' mapel</div><div class="k-baris k-total"><span>Total bayar</span><b>' + Fmt.rupiah(total) + '</b></div>';
      }
      function gambar() {
        var w = Q('#wizard'), h = langkahBar();
        if (st.menunggu && st.langkah === 1) {                            // masih ada pesanan menunggu verifikasi → belum boleh membeli lagi
          var m = st.menunggu;
          w.innerHTML = h + (st.baruKirim ? UI.banner('ok', '<b>Bukti terkirim.</b> Token terbit setelah admin memverifikasi pembayaran Anda.') + '<div style="height:12px"></div>' : '') +
            UI.banner('warn', '<b>Pesanan Anda sedang menunggu verifikasi.</b> Anda dapat membeli token lagi setelah pesanan ini diverifikasi atau ditolak oleh admin.') +
            '<div class="kalk" style="margin-top:14px"><div class="k-baris"><span>Pembelian</span><b>' + E(m.nama_paket) + '</b></div><div class="k-baris"><span>Jumlah token</span><b>' + Fmt.angka(m.jumlah_token) + ' token</b></div><div class="k-baris"><span>Metode</span><b>' + (m.metode === 'QRIS' ? 'QRIS' : 'Transfer BCA') + '</b></div><div class="k-baris"><span>Dikirim</span><b>' + Fmt.tgl(m.dibuat) + '</b></div><div class="k-baris k-total"><span>Nominal</span><b>' + Fmt.rupiah(m.nominal) + '</b></div></div>' +
            '<div style="margin-top:14px"><button class="btn btn-garis" id="cek-ulang">' + ik('info', 16) + ' Periksa Status</button></div>';
          Q('#cek-ulang', w).onclick = function () { st.baruKirim = false; UI.tombol(this, function () { return muatRiwayat(true); }); };
          return;
        }
        if (st.langkah === 1) {
          h += '<div class="seg" style="margin-bottom:14px"><button data-tab="hitung" class="' + (st.tab === 'hitung' ? 'aktif' : '') + '">Hitung otomatis</button><button data-tab="paket" class="' + (st.tab === 'paket' ? 'aktif' : '') + '">Paket siap pakai</button></div>';
          if (st.tab === 'hitung') {
            h += st.harga ? '<p class="redup kecil" style="margin-top:0">Satu token = satu siswa mengerjakan satu ujian. Masukkan jumlah siswa dan jumlah mata pelajaran yang akan diujikan; total token dan harga dihitung otomatis.</p><div class="form-grid"><div class="field"><label for="in-siswa">Jumlah siswa</label><input class="input" id="in-siswa" type="number" min="1" max="5000" value="' + st.siswa + '" inputmode="numeric"></div><div class="field"><label for="in-mapel">Jumlah mapel diujikan</label><input class="input" id="in-mapel" type="number" min="1" max="30" value="' + st.mapel + '" inputmode="numeric"></div></div><div class="kalk" id="hasil-hitung">' + hitungHtml() + '</div><div style="margin-top:14px"><button class="btn btn-primer" id="lanjut">Lanjut ke Pembayaran ' + ik('panah', 16) + '</button></div>' : UI.banner('warn', 'Tarif per token belum diatur oleh admin. Gunakan paket siap pakai atau hubungi admin.');
          } else {
            h += st.paket.length ? '<div class="kolom">' + st.paket.map(function (p) { return '<button class="paket' + (st.item && st.item.payload.id_paket === p.id ? ' pilih' : '') + ((p.habis || p.batas_tercapai) ? ' habis' : '') + '"' + ((p.habis || p.batas_tercapai) ? ' disabled aria-disabled="true"' : '') + ' data-p="' + E(p.id) + '"><div class="baris"><b>' + E(p.nama) + '</b><span class="pill p-primer kanan">' + p.jumlah_token + ' token</span></div><div class="kecil redup">' + E(p.deskripsi || 'Dibagikan ke siswa sekolah') + '</div>' + (p.stok_aktif ? '<div class="kecil" style="margin-top:6px;color:' + (p.habis ? 'var(--bahaya)' : 'var(--teks2)') + '">' + (p.habis ? 'Stok habis — tidak dapat dibeli' : 'Sisa stok: ' + Fmt.angka(p.stok)) + '</div>' : '') + (p.batas_beli ? '<div class="kecil" style="margin-top:4px;color:' + (p.batas_tercapai ? 'var(--bahaya)' : 'var(--teks2)') + '">' + (p.batas_tercapai ? 'Batas pembelian tercapai — sekolah Anda sudah memesan ' + p.sudah_dibeli + '× (maks. ' + p.batas_beli + '×)' : 'Maks. ' + p.batas_beli + '× per sekolah • sudah dipesan ' + p.sudah_dibeli + '×') + '</div>' : '') + '<div class="harga">' + Fmt.rupiah(p.harga) + '</div></button>'; }).join('') + '</div><div style="margin-top:14px"><button class="btn btn-primer" id="lanjut" ' + (st.item && st.item.payload.id_paket ? '' : 'disabled') + '>Lanjut ke Pembayaran ' + ik('panah', 16) + '</button></div>' : UI.kosong('Belum ada paket siap pakai', 'Gunakan tab Hitung otomatis.');
          }
        } else if (st.langkah === 2) {
          h += '<div class="seg" style="margin-bottom:14px"><button data-m="TRANSFER_BCA" class="' + (st.metode === 'TRANSFER_BCA' ? 'aktif' : '') + '">Transfer BCA</button><button data-m="QRIS" class="' + (st.metode === 'QRIS' ? 'aktif' : '') + '">QRIS</button></div>' +
            '<div class="banner info" style="margin-bottom:14px">' + ik('info', 18) + '<div>Total bayar: <b style="font-size:18px">' + Fmt.rupiah(st.item.nominal) + '</b> untuk <b>' + E(st.item.nama) + '</b> (' + Fmt.angka(st.item.token) + ' token)</div></div>';
          if (!info) h += UI.skel(2, 40);
          else if (st.metode === 'TRANSFER_BCA') h += info.norek ? '<div class="kolom"><div><div class="redup kecil">Bank</div><div class="tebal">' + E(info.bank) + ' • a.n. ' + E(info.atas_nama) + '</div></div><div><div class="redup kecil">Nomor rekening</div><div class="salin"><span class="mono" style="font-size:18px">' + E(info.norek) + '</span><button class="btn btn-hantu btn-sm" data-salin="' + E(info.norek) + '">' + ik('salin', 16) + 'Salin</button></div></div></div>' : UI.banner('warn', 'Admin belum mengisi nomor rekening.');
          else h += info.qris_url ? '<div class="tengah"><img class="qris" alt="Kode QRIS pembayaran" src="' + E(info.qris_url) + '"><p class="redup kecil" style="margin-top:8px">Pindai dengan aplikasi bank atau dompet digital Anda.</p></div>' : UI.banner('warn', 'Admin belum mengunggah QRIS.');
          if (info && info.instruksi) h += '<p class="redup kecil" style="margin-top:12px">' + E(info.instruksi) + '</p>';
          h += '<div class="baris" style="margin-top:16px"><button class="btn btn-abu" id="kembali">Kembali</button><button class="btn btn-primer" id="lanjut">Saya Sudah Bayar ' + ik('panah', 16) + '</button></div>';
        } else {
          h += '<div class="kolom"><div class="banner info">' + ik('info', 18) + '<div>Unggah foto/tangkapan layar bukti pembayaran <b>' + Fmt.rupiah(st.item.nominal) + '</b> via ' + (st.metode === 'QRIS' ? 'QRIS' : 'Transfer BCA') + '.</div></div><div id="dz"></div><div class="baris"><button class="btn btn-abu" id="kembali">Kembali</button><button class="btn btn-primer" id="kirim">Kirim Bukti Pembayaran</button></div></div>';
        }
        w.innerHTML = h;
        QA('[data-tab]', w).forEach(function (b) { b.onclick = function () { st.tab = b.getAttribute('data-tab'); st.item = null; gambar(); }; });
        QA('[data-p]', w).forEach(function (b) { b.onclick = function () { var p = st.paket.filter(function (x) { return x.id === b.getAttribute('data-p'); })[0]; if (p.habis || p.batas_tercapai) return UI.toast(p.habis ? 'Stok paket ini sudah habis.' : 'Batas pembelian paket ini sudah tercapai untuk sekolah Anda.', 'warn'); st.item = { nama: p.nama, token: p.jumlah_token, nominal: p.harga, payload: { id_paket: p.id } }; gambar(); }; });
        QA('[data-m]', w).forEach(function (b) { b.onclick = function () { st.metode = b.getAttribute('data-m'); gambar(); }; });
        QA('[data-salin]', w).forEach(function (b) { b.onclick = function () { UI.salin(b.getAttribute('data-salin')); }; });
        var si = Q('#in-siswa', w), mp = Q('#in-mapel', w);
        function ubahHitung() { st.siswa = Math.max(1, Math.min(5000, Math.round(+si.value || 1))); st.mapel = Math.max(1, Math.min(30, Math.round(+mp.value || 1))); Q('#hasil-hitung', w).innerHTML = hitungHtml(); }
        if (si) { si.oninput = ubahHitung; mp.oninput = ubahHitung; }
        var l = Q('#lanjut', w);
        if (l) l.onclick = function () {
          if (st.langkah === 1 && st.tab === 'hitung') { ubahHitung(); var t = st.siswa * st.mapel; st.item = { nama: 'Hitung otomatis: ' + st.siswa + ' siswa × ' + st.mapel + ' mapel', token: t, nominal: t * st.harga, payload: { mode: 'HITUNG', jumlah_siswa: st.siswa, jumlah_mapel: st.mapel } }; }
          if (st.langkah === 1 && !st.item) return;
          st.langkah++; if (st.langkah === 2 && !info) API.baca('bayar.info', {}, { fresh: true }).then(function (d) { info = d; gambar(); }).catch(UI.galat); gambar();
        };
        var k = Q('#kembali', w); if (k) k.onclick = function () { st.langkah--; gambar(); };
        if (st.langkah === 3) {
          var dz = UI.dropzone(Q('#dz', w), { judul: 'Unggah bukti pembayaran', terima: 'image/*,application/pdf', onPilih: function (g) { st.bukti = g; } }); if (st.bukti) dz.v = st.bukti;
          Q('#kirim', w).onclick = function () {
            var b = this; if (!st.bukti && !dz.v) return UI.toast('Pilih berkas bukti pembayaran terlebih dahulu.', 'warn'); var bukti = st.bukti || dz.v;
            UI.tombol(b, function () {
              var payload = Object.assign({ metode: st.metode, bukti: { mime: bukti.mime, data: bukti.data } }, st.item.payload);
              return API.tulis('transaksi.buat', payload, { timeout: 60000 }).then(function (t) { st.langkah = 1; st.item = null; st.bukti = null; st.menunggu = t; st.baruKirim = true; gambar(); muatRiwayat(true); });
            }).catch(function (er) { if (er && er.code === 'MENUNGGU_VERIFIKASI') { st.langkah = 1; st.item = null; muatRiwayat(true); } UI.galat(er); });
          };
        }
      }
      Promise.all([API.baca('tarif.get', {}, { fresh: true }), API.baca('paket.list', {}, { fresh: true }), API.baca('token.sekolah', {}, { fresh: true })]).then(function (r) {
        if (!ctx.hidup()) return; st.harga = r[0].harga_token; st.paket = r[1]; if (r[2].siswa && r[2].siswa.length) st.siswa = r[2].siswa.length;
        st.siap = true; gambar();
        Q('#samping').innerHTML = '<div class="kartu"><div class="kartu-judul"><h3>Saldo Token Sekolah</h3></div><div class="angka stat" style="padding:0;font-size:34px;color:var(--primer)">' + r[2].saldo + '</div><div class="kecil redup">' + r[2].terdistribusi + ' sudah dibagikan • ' + r[2].terpakai + ' terpakai</div><a class="btn btn-garis btn-blok" href="#/distribusi" style="margin-top:12px">Bagikan ke Siswa</a></div>';
      }).catch(UI.galat);
      function hasilHapus(r) {
        if (r.dihapus) UI.toast(r.dihapus + ' riwayat transaksi dihapus.', 'ok'); else if (!(r.dilewati || []).length) UI.toast('Tidak ada riwayat yang dapat dihapus.', 'info');
        if (r.dilewati && r.dilewati.length) UI.modal({ judul: r.dihapus ? 'Sebagian tidak dihapus' : 'Tidak dapat dihapus', ok: 'Mengerti', batal: 'Tutup', isi: '<p class="redup">' + r.dilewati.length + ' transaksi dilewati:</p><ul class="daftar-lewat">' + r.dilewati.map(function (x) { return '<li><b>' + E(x.nama || '—') + '</b><span class="redup"> — ' + E(x.alasan) + '</span></li>'; }).join('') + '</ul>' });
      }
      function hapusTrx(rows, semua) {
        UI.konfirm(semua ? 'Hapus semua riwayat transaksi?' : 'Hapus ' + rows.length + ' riwayat transaksi?', (semua ? 'Semua transaksi berstatus <b>Lunas</b> dan <b>Ditolak</b> akan dihapus dari riwayat Anda.' : 'Riwayat yang dipilih akan dihapus dari daftar Anda.') + '<br><br>Pesanan yang <b>masih menunggu verifikasi tidak ikut dihapus</b>. Token yang sudah terbit dan saldo sekolah tidak berubah.', semua ? 'Ya, hapus semua' : 'Ya, hapus', true).then(function (y) {
          if (!y) return;
          API.tulis('transaksi.hapus', semua ? { semua: true } : { ids: rows.map(function (r) { return r.id; }) }).then(function (r) { hasilHapus(r); muatRiwayat(true); }).catch(UI.galat);
        });
      }
      Q('#hapus-semua').onclick = function () { hapusTrx([], true); };
      function muatRiwayat(fresh) {
        return Data.baca('transaksi.list', {}, function (d) {
          if (!ctx.hidup()) return;
          var tunggu = d.filter(function (t) { return t.status === 'MENUNGGU'; })[0] || null, sblm = st.menunggu;
          st.menunggu = tunggu; if (!tunggu) st.baruKirim = false;
          if (st.langkah === 1 && st.siap && (!!sblm !== !!tunggu || (sblm && tunggu && sblm.id !== tunggu.id))) gambar();
          Tabel(Q('#riwayat'), { baris: d, cari: false, pp: 6, pilih: { bisa: function (r) { return r.status !== 'MENUNGGU'; }, aksi: [{ label: 'Hapus', ikon: 'hapus', kelas: 'btn-bahaya', onKlik: function (rows) { hapusTrx(rows); } }] }, aksi: function (r) { return r.status !== 'MENUNGGU' ? '<button class="btn btn-hantu btn-ikon btn-merah" data-act="hapus" aria-label="Hapus riwayat transaksi" title="Hapus riwayat">' + ik('hapus', 16) + '</button>' : ''; }, onAksi: function (a, r) { if (a === 'hapus') hapusTrx([r]); }, kolom: [{ k: 'dibuat', label: 'Tanggal', render: function (r) { return Fmt.tgl(r.dibuat); } }, { k: 'nama_paket', label: 'Pembelian' }, { k: 'jumlah_token', label: 'Token', render: function (r) { return Fmt.angka(r.jumlah_token); } }, { k: 'nominal', label: 'Nominal', render: function (r) { return Fmt.rupiah(r.nominal); } }, { k: 'metode', label: 'Metode', render: function (r) { return r.metode === 'QRIS' ? 'QRIS' : 'BCA'; } }, { k: 'status', label: 'Status', render: function (r) { return pill(r.status) + (r.catatan && r.status === 'DITOLAK' ? '<div class="kecil redup">' + E(r.catatan) + '</div>' : ''); } }], kosong: UI.kosong('Belum ada transaksi', 'Transaksi Anda akan tampil di sini.') });
        }, { fresh: fresh, tanpaCache: !!fresh }).catch(function () { });
      }
      muatRiwayat();
    }
  };
})();
