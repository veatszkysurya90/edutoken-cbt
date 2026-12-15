(window.EDU_BERKAS = window.EDU_BERKAS || {})['pages-admin'] = '1.8.0';
/* pages-admin.js — Sekolah, Pengguna, Paket Token, Transaksi, Pembayaran, Distribusi, Jadwal, Blast WA. */
(function () {
  'use strict';
  var H = window.Halaman, kepala = window.kepalaHalaman;
  function opsiSekolah(list, semua) { return (semua ? [['', 'Semua sekolah']] : [['', '— Pilih sekolah —']]).concat(list.map(function (s) { return [s.id, s.nama]; })); }
  function csv(rows) { return rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\n'); }
  function unduhTeks(nama, teks) { var u = URL.createObjectURL(new Blob(['\uFEFF' + teks], { type: 'text/csv' })), a = document.createElement('a'); a.href = u; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 3000); }
  function segarkan(ctx, fn) { Data.tandaiBasi(); fn(); }

  // ───────── Sekolah (Super Admin) ─────────
  // ───────── Penghapusan (pengguna & kelas): konfirmasi + ringkasan hasil ─────────
  function daftarNama(rows, maks) { maks = maks || 5; return rows.slice(0, maks).map(function (r) { return '<b>' + E(r.nama) + '</b>'; }).join(', ') + (rows.length > maks ? ' dan ' + (rows.length - maks) + ' lainnya' : ''); }
  function hasilHapus(r, kata) {
    if (r.dihapus) UI.toast(r.dihapus + ' ' + kata + ' dihapus.', 'ok');
    if (r.dilewati && r.dilewati.length) UI.modal({ judul: r.dihapus ? 'Sebagian tidak dihapus' : 'Tidak dapat dihapus', ok: 'Mengerti', batal: 'Tutup', isi: '<p class="redup">' + r.dilewati.length + ' ' + kata + ' dilewati:</p><ul class="daftar-lewat">' + r.dilewati.map(function (x) { return '<li><b>' + E(x.nama || '—') + '</b><span class="redup"> — ' + E(x.alasan) + '</span></li>'; }).join('') + '</ul>' });
  }

  H.sekolah = {
    render: function (el, ctx) {
      el.innerHTML = kepala('Sekolah', '<button class="btn btn-primer" id="tambah">' + ik('plus', 16) + ' Tambah Sekolah</button>') + '<div id="tb">' + UI.skel(5, 40) + '</div>';
      var tabel;
      function buka(s) {
        var baru = !s; s = s || { aktif: true };
        var d = UI.drawer({ judul: baru ? 'Tambah Sekolah' : 'Ubah Sekolah', isi: '<form id="fs" class="kolom" novalidate>' + Form.field('nama', 'Nama sekolah', { nilai: s.nama, wajib: 1, pj: 100 }) + Form.field('kode', 'Kode sekolah', { nilai: s.kode, wajib: 1, pj: 12, bantuan: '3–12 huruf/angka. Dipakai siswa saat mendaftar agar terhubung ke sekolah ini.' }) + Form.field('alamat', 'Alamat', { nilai: s.alamat, pj: 200 }) + Form.sakelar('aktif', 'Sekolah aktif', s.aktif) +
          (baru ? '<hr style="border:0;border-top:1px solid var(--garis);width:100%"><h3>Akun Admin Sekolah (opsional)</h3>' + Form.field('a_nama', 'Nama admin', {}) + Form.field('a_email', 'Email admin', { tipe: 'email' }) + Form.field('a_sandi', 'Sandi awal', { tipe: 'password', bantuan: 'Minimal 8 karakter, ada huruf dan angka.' }) : '') + '</form>', kaki: '<button class="btn btn-abu" data-x2>Batal</button><button class="btn btn-primer" id="sv">Simpan</button>' });
        Q('[data-x2]', d.el).onclick = d.tutup;
        Q('#sv', d.el).onclick = function () {
          var f = Q('#fs', d.el), v = Form.ambil(f), p = { id: s.id, nama: v.nama, kode: v.kode, alamat: v.alamat, aktif: v.aktif };
          if (baru && v.a_email) p.admin = { nama: v.a_nama, email: v.a_email, sandi: v.a_sandi };
          UI.tombol(this, function () { return API.tulis('sekolah.simpan', p).then(function () { d.tutup(); UI.toast('Sekolah disimpan.', 'ok'); muat(); }); }).catch(function (er) { if (er.fields) Form.galat(f, er.fields); UI.galat(er); });
        };
      }
      // Hapus sekolah: wajib mengetik nama sekolah (tindakan besar & tidak bisa dibatalkan dari aplikasi)
      function hapusSekolah(r) {
        var pr = UI.modal({ judul: 'Hapus sekolah "' + r.nama + '"?', ok: 'Hapus sekolah', bahaya: true, isi:
          '<p>Tindakan ini <b>tidak dapat dibatalkan</b> dari aplikasi. Yang akan terjadi:</p><ul class="daftar-lewat" style="margin:8px 0 12px">' +
          '<li><b>' + Fmt.angka(r.jml_siswa) + ' siswa, ' + Fmt.angka(r.jml_guru) + ' guru, dan akun admin sekolah</b> dihapus dan tidak bisa masuk lagi</li>' +
          '<li><b>' + Fmt.angka(r.saldo_token) + ' token</b> yang belum terpakai hangus (tidak dikembalikan)</li>' +
          '<li>Paket ujian sekolah ini beserta nilainya hilang dari rekap</li>' +
          '<li>Riwayat transaksi tetap tersimpan di menu Transaksi untuk laporan keuangan</li></ul>' +
          '<div class="field"><label for="konf-nama">Ketik <b>' + E(r.nama) + '</b> untuk mengonfirmasi</label><input class="input" id="konf-nama" autocomplete="off" spellcheck="false"></div>' });
        var inp = Q('.modal #konf-nama'), ok = Q('.modal [data-o]'), nilai = '';
        function cocok() { return nilai.trim().toLowerCase() === String(r.nama).trim().toLowerCase(); }
        ok.disabled = true; inp.focus();
        inp.oninput = function () { nilai = inp.value; ok.disabled = !cocok(); };
        inp.onkeydown = function (e) { if (e.key === 'Enter' && cocok()) ok.click(); };
        pr.then(function (y) {
          if (!y || !cocok()) return;
          API.tulis('sekolah.hapus', { id: r.id, konfirmasi: nilai }).then(function (h) {
            UI.toast('Sekolah "' + h.nama + '" dihapus: ' + h.akun + ' akun dihapus, ' + h.token + ' token hangus.', 'ok', 6000); muat(true);
          }).catch(UI.galat);
        });
      }
      function muat(fresh) {
        Data.baca('sekolah.list', {}, function (list) {
          if (!ctx.hidup()) return;
          tabel = Tabel(Q('#tb'), { baris: list, caripH: 'Cari sekolah…', kolom: [{ k: 'nama', label: 'Sekolah', urut: 1, render: function (r) { return '<div class="tebal">' + E(r.nama) + '</div><div class="kecil redup mono">' + E(r.kode) + '</div>'; } }, { k: 'admin', label: 'Admin', render: function (r) { return E(r.admin || '—'); } }, { k: 'jml_siswa', label: 'Siswa', urut: 1 }, { k: 'jml_guru', label: 'Guru', urut: 1 }, { k: 'saldo_token', label: 'Saldo token', urut: 1 }, { k: 'aktif', label: 'Status', render: function (r) { return pill(r.aktif ? 'AKTIF' : 'NONAKTIF'); } }], aksi: function (r) { return '<span class="baris rapat" style="justify-content:flex-end;flex-wrap:nowrap"><button class="btn btn-hantu btn-ikon" data-act="edit" aria-label="Ubah ' + E(r.nama) + '" title="Ubah">' + ik('edit', 16) + '</button><button class="btn btn-hantu btn-ikon btn-merah" data-act="hapus" aria-label="Hapus ' + E(r.nama) + '" title="Hapus sekolah">' + ik('hapus', 16) + '</button></span>'; }, onAksi: function (a, r) { if (a === 'hapus') hapusSekolah(r); else buka(r); }, kosong: UI.kosong('Belum ada sekolah', 'Tambahkan sekolah pertama Anda.', '<p style="margin-top:12px"><button class="btn btn-primer" id="t2">Tambah Sekolah</button></p>'), sesudah: function (e) { var t = Q('#t2', e); if (t) t.onclick = function () { buka(); }; } });
        }, { fresh: fresh }).catch(function (e) { if (ctx.hidup()) Q('#tb').innerHTML = UI.banner('err', E(e.message)); });
      }
      Q('#tambah').onclick = function () { buka(); }; muat();
    }
  };

  // ───────── Pengguna (Super Admin & Admin Sekolah) ─────────
  function loginLabel(r) { return r.email || (r.username ? '@' + r.username : '—'); }
  // Daftar nama kelas AKTIF milik sebuah sekolah (Admin Sekolah/Guru: sekolahnya sendiri; Super Admin: sekolah pilihan)
  function ambilKelas(sekolahId) { return API.baca('kelas.list', sekolahId ? { sekolah_id: sekolahId } : {}).then(function (l) { return l.filter(function (k) { return k.aktif; }).map(function (k) { return k.nama; }); }); }
  window.ambilKelasAktif = ambilKelas;
  H.pengguna = {
    render: function (el, ctx) {
      var sa = ctx.me.role === 'SUPER_ADMIN', judul = sa ? 'Pengguna' : 'Siswa & Guru', skl = [], f = { role: '', sekolah_id: '' };
      el.innerHTML = kepala(judul, '<button class="btn btn-abu" id="impor">' + ik('unggah', 16) + ' Impor Massal</button><button class="btn btn-primer" id="tambah">' + ik('plus', 16) + ' Tambah Pengguna</button>') +
        '<div class="baris" style="margin-bottom:12px"><div class="seg" id="seg"><button data-r="" class="aktif">Semua</button>' + (sa ? '<button data-r="ADMIN_SEKOLAH">Admin Sekolah</button>' : '') + '<button data-r="GURU">Guru</button><button data-r="SISWA">Siswa</button>' + (sa ? '<button data-r="SUPER_ADMIN">Super Admin</button>' : '') + '</div>' + (sa ? '<select class="input" id="f-skl" style="max-width:260px"></select>' : '') + '</div><div id="tb">' + UI.skel(5, 40) + '</div>';
      function muat() {
        Data.baca('pengguna.list', { role: f.role, sekolah_id: f.sekolah_id }, function (list) {
          if (!ctx.hidup()) return;
          Tabel(Q('#tb'), { baris: list, caripH: 'Cari nama, email, atau username…', pp: 15, kolom: [{ k: 'nama', label: 'Nama', urut: 1, render: function (r) { return '<div class="baris rapat"><div class="avatar" style="width:32px;height:32px;font-size:12px">' + E(Fmt.inisial(r.nama)) + '</div><div><div class="tebal">' + E(r.nama) + '</div><div class="kecil redup">' + E(loginLabel(r)) + '</div></div></div>'; }, teks: function (r) { return r.nama + ' ' + r.email + ' ' + (r.username || ''); } }, { k: 'role', label: 'Peran', urut: 1, render: function (r) { return '<span class="pill p-primer">' + E(roleLabel(r.role)) + '</span>'; } }, { k: 'nama_sekolah', label: 'Sekolah', urut: 1, render: function (r) { return E(r.nama_sekolah || '—'); } }, { k: 'kelas', label: 'Kelas', urut: 1, render: function (r) { return E(r.kelas || '—'); } }, { k: 'status', label: 'Status', render: function (r) { return pill(r.status); } }], pilih: { bisa: bisaHapus, aksi: [{ label: 'Hapus', ikon: 'hapus', kelas: 'btn-bahaya', onKlik: hapusPengguna }] },
            aksi: function (r) { return '<button class="btn btn-hantu btn-ikon" data-act="edit" aria-label="Ubah">' + ik('edit', 16) + '</button>' + (bisaHapus(r) ? '<button class="btn btn-hantu btn-ikon btn-merah" data-act="hapus" aria-label="Hapus ' + E(r.nama) + '" title="Hapus">' + ik('hapus', 16) + '</button>' : ''); }, onAksi: function (a, r) { if (a === 'hapus') hapusPengguna([r]); else form(r); }, kosong: UI.kosong('Belum ada pengguna', 'Tambahkan pengguna atau impor dari daftar.') });
        }).catch(function (e) { if (ctx.hidup()) Q('#tb').innerHTML = UI.banner('err', E(e.message)); });
      }
      function bisaHapus(r) { return r.id !== ctx.me.id && (sa || r.role === 'GURU' || r.role === 'SISWA'); }
      function hapusPengguna(rows) {
        rows = rows.filter(bisaHapus); if (!rows.length) return UI.toast('Akun Anda sendiri tidak dapat dihapus.', 'warn');
        var adaGuru = rows.some(function (r) { return r.role === 'GURU'; }), adaAdmin = rows.some(function (r) { return r.role === 'ADMIN_SEKOLAH' || r.role === 'SUPER_ADMIN'; });
        UI.konfirm('Hapus ' + rows.length + ' pengguna?', 'Anda akan menghapus ' + daftarNama(rows) + '.<br><br>Akun yang dihapus <b>tidak dapat masuk lagi</b> dan data pribadinya dikosongkan. Riwayat nilai tetap tersimpan. Token yang belum terpakai dikembalikan ke saldo sekolah.' + (adaGuru ? '<br><br>Ujian milik guru tetap ada di sekolah.' : '') + (adaAdmin ? '<br><br><b>Perhatian:</b> akun admin yang dihapus tidak dapat dikembalikan.' : '') + '<br><br>Tindakan ini tidak dapat dibatalkan.', 'Ya, hapus', true).then(function (y) {
          if (!y) return;
          API.tulis('pengguna.hapus', { ids: rows.map(function (r) { return r.id; }) }, { timeout: 60000 }).then(function (r) { hasilHapus(r, 'pengguna'); muat(); }).catch(UI.galat);
        });
      }
      function form(u) {
        var baru = !u; u = u || { role: 'SISWA', status: 'AKTIF', sekolah_id: ctx.me.sekolah_id || '' };
        var peran = sa ? [['SUPER_ADMIN', 'Super Admin'], ['ADMIN_SEKOLAH', 'Admin Sekolah'], ['GURU', 'Guru'], ['SISWA', 'Siswa']] : [['GURU', 'Guru'], ['SISWA', 'Siswa']];
        var d = UI.drawer({ judul: baru ? 'Tambah Pengguna' : 'Ubah Pengguna', isi: '<form id="fp" class="kolom" novalidate>' + Form.field('nama', 'Nama lengkap', { nilai: u.nama, wajib: 1, pj: 80 }) +
          '<div class="form-grid">' + Form.field('email', 'Email', { tipe: 'email', nilai: u.email, ph: 'opsional bila ada username' }) + Form.field('username', 'Username', { nilai: u.username, pj: 30, ph: 'opsional, mis. andi.pratama', bantuan: 'Boleh dipakai untuk masuk. Huruf kecil/angka . - _ (3–30 karakter).' }) + '</div>' +
          Form.field('hp', 'WhatsApp', { nilai: u.hp, tipe: 'tel', ph: '081234567890' }) + '<div class="form-grid">' + Form.field('role', 'Peran', { tipe: 'select', opsi: peran, nilai: u.role }) + (sa ? Form.field('sekolah_id', 'Sekolah', { tipe: 'select', opsi: opsiSekolah(skl), nilai: u.sekolah_id }) : '') + '</div>' +
          Form.field('kelas', 'Kelas', { tipe: 'select', opsi: [['', 'Memuat daftar kelas…']], nilai: u.kelas }) + Form.field('status', 'Status', { tipe: 'select', opsi: [['AKTIF', 'Aktif'], ['NONAKTIF', 'Nonaktif']], nilai: u.status }) + Form.field('sandi', baru ? 'Sandi awal' : 'Sandi baru', { tipe: 'password', auto: 'new-password', wajib: baru, bantuan: baru ? 'Minimal 8 karakter, ada huruf dan angka.' : 'Kosongkan jika tidak ingin mengubah sandi.' }) + '</form>', kaki: '<button class="btn btn-abu" data-x2>Batal</button><button class="btn btn-primer" id="sv">Simpan</button>' });
        Q('[data-x2]', d.el).onclick = d.tutup;
        var fm = Q('#fp', d.el), selRole = Q('[name=role]', fm), selSkl = Q('[name=sekolah_id]', fm), selKls = Q('[name=kelas]', fm), boxKls = Q('[data-f=kelas]', fm);
        function isiKelas() {
          var siswa = selRole.value === 'SISWA'; boxKls.classList.toggle('sembunyi', !siswa); if (!siswa) return;
          var sk = sa ? selSkl.value : '', cur = selKls.getAttribute('data-cur') || selKls.value || u.kelas || '';
          if (sa && !sk) { selKls.innerHTML = '<option value="">— Pilih sekolah terlebih dahulu —</option>'; return; }
          ambilKelas(sk).then(function (n) {
            var bantu = Q('.bantuan', boxKls) || boxKls.insertBefore(Object.assign(document.createElement('div'), { className: 'bantuan' }), Q('.pesan-salah', boxKls));
            selKls.innerHTML = '<option value="">— Pilih kelas —</option>' + n.map(function (x) { return '<option value="' + E(x) + '"' + (x === cur ? ' selected' : '') + '>' + E(x) + '</option>'; }).join('');
            bantu.innerHTML = n.length ? (cur && n.indexOf(cur) < 0 ? 'Kelas lama "' + E(cur) + '" tidak ada di daftar. Pilih kelas yang sesuai.' : 'Pilih dari daftar kelas sekolah.') : 'Belum ada daftar kelas. Tambahkan dulu di menu <a href="#/kelas">Kelas</a>.';
          }).catch(function () { });
        }
        selRole.onchange = isiKelas; if (selSkl) selSkl.onchange = isiKelas; selKls.onchange = function () { selKls.setAttribute('data-cur', selKls.value); }; isiKelas();
        Q('#sv', d.el).onclick = function () { var v = Form.ambil(fm); v.id = u.id; UI.tombol(this, function () { return API.tulis('pengguna.simpan', v, { timeout: 45000 }).then(function () { d.tutup(); UI.toast('Pengguna disimpan.', 'ok'); muat(); }); }).catch(function (er) { if (er.fields) Form.galat(fm, er.fields); UI.galat(er); }); };
      }
      function impor() {
        var d = UI.drawer({ lebar: true, judul: 'Impor Pengguna Massal', isi: '<div class="kolom"><div class="form-grid">' + Form.field('role', 'Peran', { tipe: 'select', opsi: [['SISWA', 'Siswa'], ['GURU', 'Guru']] }) + (sa ? Form.field('sekolah_id', 'Sekolah', { tipe: 'select', opsi: opsiSekolah(skl) }) : '') + '</div><div id="info-kelas"></div>' + Form.field('data', 'Daftar pengguna', { tipe: 'textarea', baris: 9, ph: 'Satu baris per orang, dipisah koma atau tab:\nnama, email atau username, kelas, no. WhatsApp\nAndi Pratama, andi.pratama, X-A, 081234567890\nBudi Santoso, budi@email.com, X-B', bantuan: 'Kolom kedua boleh email atau username. Kelas siswa <b>harus ada di daftar kelas</b>. Maksimal 150 baris. Sandi awal dibuat otomatis dan ditampilkan <b>sekali saja</b> — unduh dan bagikan kepada pengguna.' }) + '<div id="hasil-impor"></div></div>', kaki: '<button class="btn btn-abu" data-x2>Tutup</button><button class="btn btn-primer" id="go">Impor</button>' });
        Q('[data-x2]', d.el).onclick = d.tutup;
        function infoKelas() { var sk = sa ? Q('[name=sekolah_id]', d.isi).value : ''; if (sa && !sk) { Q('#info-kelas', d.isi).innerHTML = ''; return; } ambilKelas(sk).then(function (n) { Q('#info-kelas', d.isi).innerHTML = n.length ? '<div class="kecil redup">Kelas yang tersedia: <b>' + n.map(E).join(', ') + '</b></div>' : UI.banner('warn', 'Belum ada daftar kelas. Buat dulu di menu <a href="#/kelas">Kelas</a>.'); }).catch(function () { }); }
        if (sa) Q('[name=sekolah_id]', d.isi).onchange = infoKelas; infoKelas();
        Q('#go', d.el).onclick = function () {
          var v = Form.ambil(d.isi), baris = v.data.split('\n').map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) { var c = l.split(/[,\t;]/).map(function (x) { return x.trim(); }); var id2 = c[1] || ''; return { nama: c[0], email: id2.indexOf('@') >= 0 ? id2 : '', username: id2.indexOf('@') >= 0 ? '' : id2, kelas: c[2], hp: c[3] }; });
          baris = baris.filter(function (b) { return !/^nama$/i.test(b.nama || ''); });
          if (!baris.length) return UI.toast('Isi daftar pengguna terlebih dahulu.', 'warn');
          UI.tombol(this, function () { return API.tulis('pengguna.impor', { role: v.role, sekolah_id: v.sekolah_id, baris: baris }, { timeout: 120000 }).then(function (r) {
            Q('#hasil-impor', d.isi).innerHTML = UI.banner('ok', '<b>' + r.dibuat.length + ' akun dibuat</b>' + (r.dilewati.length ? ', ' + r.dilewati.length + ' dilewati.' : '.')) + (r.dibuat.length ? '<div class="baris" style="margin:10px 0"><button class="btn btn-garis btn-sm" id="dl">' + ik('unduh', 16) + ' Unduh daftar sandi (CSV)</button></div><div class="tabel-bungkus"><table><thead><tr><th>Nama</th><th>Email / username</th><th>Kelas</th><th>Sandi awal</th></tr></thead><tbody>' + r.dibuat.map(function (x) { return '<tr><td>' + E(x.nama) + '</td><td>' + E(x.email || x.username) + '</td><td>' + E(x.kelas) + '</td><td class="mono">' + E(x.sandi) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') + (r.dilewati.length ? '<div class="kecil redup" style="margin-top:10px"><b>Dilewati:</b> ' + r.dilewati.map(function (x) { return 'baris ' + x.baris + ' (' + E(x.alasan) + ')'; }).join('; ') + '</div>' : '');
            var dl = Q('#dl', d.isi); if (dl) dl.onclick = function () { unduhTeks('akun-baru.csv', csv([['Nama', 'Email / username', 'Kelas', 'Sandi awal']].concat(r.dibuat.map(function (x) { return [x.nama, x.email || x.username, x.kelas, x.sandi]; })))); };
            muat(); }); }).catch(UI.galat);
        };
      }
      Q('#tambah').onclick = function () { form(); }; Q('#impor').onclick = impor;
      QA('#seg button').forEach(function (b) { b.onclick = function () { QA('#seg button').forEach(function (x) { x.classList.remove('aktif'); }); b.classList.add('aktif'); f.role = b.getAttribute('data-r'); muat(); }; });
      if (sa) Data.baca('sekolah.list', {}, function (l) { skl = l; var s = Q('#f-skl'); if (s) { s.innerHTML = opsiSekolah(l, true).map(function (o) { return '<option value="' + E(o[0]) + '"' + (f.sekolah_id === o[0] ? ' selected' : '') + '>' + E(o[1]) + '</option>'; }).join(''); s.onchange = function () { f.sekolah_id = s.value; muat(); }; } }).catch(function () { });
      muat();
    }
  };

  // ───────── Paket Token ─────────
  H.paket = {
    render: function (el, ctx) {
      el.innerHTML = kepala('Tarif & Paket Token', '<button class="btn btn-primer" id="tambah">' + ik('plus', 16) + ' Tambah Paket</button>') +
        '<div class="kartu" id="tarif">' + UI.skel(2, 60) + '</div><h2 style="margin:22px 0 4px">Paket siap pakai</h2><p class="redup kecil" style="margin-bottom:12px">Pilihan cepat untuk admin sekolah. Selain paket, admin sekolah juga dapat menghitung kebutuhan token sendiri berdasarkan tarif per token di atas.</p><div id="tb">' + UI.skel(3, 120) + '</div>';
      function hitung(h, s, m) { var t = Math.max(0, Math.round(s) || 0) * Math.max(0, Math.round(m) || 0); return { token: t, total: t * Math.max(0, Math.round(h) || 0) }; }
      function tarif() {
        Data.baca('landing.data', {}, function (d) {
          if (!ctx.hidup()) return;
          Q('#tarif').innerHTML = '<div class="baris" style="margin-bottom:6px"><h2>Tarif per token</h2></div><p class="redup kecil" style="margin-bottom:12px"><b>1 token = 1 siswa mengerjakan 1 ujian (mata pelajaran).</b> Total token = jumlah siswa × jumlah mapel yang diujikan. Harga dihitung otomatis di halaman Beli Token admin sekolah.</p>' +
            '<form id="ft" class="grid g2" style="align-items:start"><div class="kolom">' + Form.field('harga_token', 'Harga per token (Rp)', { tipe: 'number', min: 1, nilai: d.harga_token, wajib: 1 }) + Form.field('kontak_wa', 'WhatsApp kontak (tampil di beranda)', { nilai: d.kontak_wa ? '0' + d.kontak_wa.slice(2) : '', tipe: 'tel', ph: '081234567890', bantuan: 'Opsional. Tombol "Hubungi kami" di beranda memakai nomor ini.' }) + '<div><button class="btn btn-primer" type="submit">Simpan Tarif</button></div></div>' +
            '<div class="kartu" style="background:var(--primer-lembut,#FDECEA);box-shadow:none"><div class="tebal" style="margin-bottom:8px">Simulasi hitung</div><div class="form-grid"><div class="field"><label for="sim-s">Jumlah siswa</label><input class="input" id="sim-s" type="number" min="1" value="100"></div><div class="field"><label for="sim-m">Jumlah mapel</label><input class="input" id="sim-m" type="number" min="1" value="5"></div></div><div id="sim-h" style="margin-top:10px"></div></div></form>';
        function sim() { var h = +Q('[name=harga_token]', Q('#ft')).value || 0, r = hitung(h, +Q('#sim-s').value, +Q('#sim-m').value); Q('#sim-h').innerHTML = '<div class="kecil redup">' + Fmt.angka(+Q('#sim-s').value) + ' siswa × ' + Fmt.angka(+Q('#sim-m').value) + ' mapel = <b>' + Fmt.angka(r.token) + ' token</b></div><div style="font-size:26px;font-weight:700;color:var(--primer)">' + Fmt.rupiah(r.total) + '</div><div class="kecil redup">pada tarif ' + Fmt.rupiah(h) + ' / token</div>'; }
          ['#sim-s', '#sim-m', '[name=harga_token]'].forEach(function (s) { Q(s, Q('#tarif')).oninput = sim; }); sim();
          Q('#ft').onsubmit = function (e) { e.preventDefault(); var f = this, v = Form.ambil(f); UI.tombol(Q('button[type=submit]', f), function () { return API.tulis('tarif.simpan', { harga_token: v.harga_token, kontak_wa: v.kontak_wa }).then(function () { UI.toast('Tarif disimpan.', 'ok'); Form.galat(f, {}); }); }).catch(function (er) { if (er.fields) Form.galat(f, er.fields); UI.galat(er); }); };
        }).catch(function (e) { if (ctx.hidup()) Q('#tarif').innerHTML = UI.banner('err', E(e.message)); });
      }
      function buka(p) {
        var baru = !p; p = p || { aktif: true };
        var d = UI.drawer({ judul: baru ? 'Tambah Paket' : 'Ubah Paket', isi: '<form id="fk" class="kolom" novalidate>' + Form.field('nama', 'Nama paket', { nilai: p.nama, wajib: 1, pj: 80, ph: 'Paket UAS 50 token' }) + '<div class="form-grid">' + Form.field('jumlah_token', 'Jumlah token', { tipe: 'number', min: 1, nilai: p.jumlah_token || '', wajib: 1 }) + Form.field('harga', 'Harga (Rp)', { tipe: 'number', min: 0, nilai: p.harga || '', wajib: 1 }) + '</div>' + Form.field('deskripsi', 'Deskripsi singkat', { nilai: p.deskripsi, pj: 200 }) + Form.sakelar('aktif', 'Paket aktif (tampil untuk admin sekolah & beranda)', p.aktif) + '<div class="kotak-stok">' + Form.field('batas_beli', 'Batas pembelian per sekolah', { tipe: 'number', min: 0, nilai: p.batas_beli ? String(p.batas_beli) : '', ph: 'Kosong = tanpa batas', bantuan: 'Contoh: isi 1 agar setiap sekolah hanya dapat membeli paket ini satu kali. Pesanan yang ditolak tidak dihitung.' }) + '</div><div class="kotak-stok">' + Form.sakelar('stok_aktif', 'Batasi stok paket', p.stok_aktif) + '<div id="stok-box">' + Form.field('stok', 'Jumlah stok (paket)', { tipe: 'number', min: 0, nilai: p.stok_aktif ? String(p.stok) : '', bantuan: 'Setiap pembelian mengurangi stok 1. Saat stok 0, paket tidak dapat dibeli. Pembayaran yang ditolak mengembalikan stok.' }) + '</div></div></form>', kaki: '<button class="btn btn-abu" data-x2>Batal</button><button class="btn btn-primer" id="sv">Simpan</button>' });
        Q('[data-x2]', d.el).onclick = d.tutup;
        var cbStok = Q('[name=stok_aktif]', d.el), boxStok = Q('#stok-box', d.el);
        function tampilStok() { boxStok.style.display = cbStok.checked ? '' : 'none'; if (cbStok.checked) { var i = Q('[name=stok]', boxStok); if (i && i.value === '') i.focus(); } }
        cbStok.onchange = tampilStok; boxStok.style.display = cbStok.checked ? '' : 'none';
        Q('#sv', d.el).onclick = function () { var fm = Q('#fk', d.el), v = Form.ambil(fm); v.id = p.id; v.tipe = 'PER_SEKOLAH'; UI.tombol(this, function () { return API.tulis('paket.simpan', v).then(function () { d.tutup(); UI.toast('Paket disimpan.', 'ok'); muat(); }); }).catch(function (er) { if (er.fields) Form.galat(fm, er.fields); UI.galat(er); }); };
      }
      function hapusPaket(p) {
        UI.konfirm('Hapus paket "' + p.nama + '"?', 'Paket akan hilang dari halaman Beli Token admin sekolah dan dari beranda, dan tidak dapat dibeli lagi.<br><br>Riwayat transaksi paket ini <b>tetap tersimpan</b>. Pesanan yang masih menunggu verifikasi tetap dapat Anda verifikasi atau tolak di menu Transaksi.<br><br>Jika hanya ingin menyembunyikan sementara, gunakan <b>Ubah</b> lalu matikan "Paket aktif".', 'Ya, hapus paket', true).then(function (y) {
          if (!y) return;
          API.tulis('paket.hapus', { id: p.id }).then(function (r) { UI.toast('Paket "' + p.nama + '" dihapus.' + (r.menunggu ? ' ' + r.menunggu + ' pesanan paket ini masih menunggu verifikasi.' : ''), 'ok'); muat(true); }).catch(UI.galat);
        });
      }
      function muat(fresh) {
        Data.baca('paket.list', {}, function (all) {
          if (!ctx.hidup()) return; var list = all.filter(function (p) { return p.tipe === 'PER_SEKOLAH'; });
          Q('#tb').innerHTML = list.length ? '<div class="grid g3">' + list.map(function (p, i) { return '<div class="kartu hover"><div class="baris"><span class="pill p-primer">Paket sekolah</span><span class="kanan">' + pill(p.aktif ? 'AKTIF' : 'NONAKTIF') + '</span></div><h3 style="margin-top:10px">' + E(p.nama) + '</h3><div class="redup kecil" style="min-height:20px">' + E(p.deskripsi || '') + '</div><div class="kecil" style="margin-top:8px">' + (p.stok_aktif ? (p.habis ? '<span class="pill p-bahaya">Stok habis</span>' : 'Sisa stok: <b>' + Fmt.angka(p.stok) + '</b> paket') : '<span class="redup">Stok tanpa batas</span>') + '</div>' + (p.batas_beli ? '<div class="kecil" style="margin-top:2px">Maks. <b>' + p.batas_beli + '×</b> per sekolah</div>' : '') + '<div class="baris" style="margin-top:10px;align-items:flex-end"><div><div class="redup kecil">' + Fmt.angka(p.jumlah_token) + ' token • ' + Fmt.rupiah(p.harga / p.jumlah_token) + '/token</div><div style="font-size:24px;font-weight:700;color:var(--primer)">' + Fmt.rupiah(p.harga) + '</div></div><div class="kanan baris rapat" style="flex-wrap:nowrap"><button class="btn btn-hantu btn-ikon btn-merah" data-h="' + i + '" aria-label="Hapus paket ' + E(p.nama) + '" title="Hapus paket">' + ik('hapus', 16) + '</button><button class="btn btn-garis btn-sm" data-i="' + i + '">' + ik('edit', 14) + ' Ubah</button></div></div></div>'; }).join('') + '</div>' : UI.kosong('Belum ada paket siap pakai', 'Opsional. Admin sekolah tetap bisa membeli lewat hitung otomatis.', '<p style="margin-top:12px"><button class="btn btn-primer" id="t2">Tambah Paket</button></p>');
          QA('[data-i]', Q('#tb')).forEach(function (b) { b.onclick = function () { buka(list[+b.getAttribute('data-i')]); }; }); var t2 = Q('#t2'); if (t2) t2.onclick = function () { buka(); };
          QA('[data-h]', Q('#tb')).forEach(function (b) { b.onclick = function () { hapusPaket(list[+b.getAttribute('data-h')]); }; });
        }, { fresh: fresh }).catch(function (e) { if (ctx.hidup()) Q('#tb').innerHTML = UI.banner('err', E(e.message)); });
      }
      Q('#tambah').onclick = function () { buka(); }; tarif(); muat();
    }
  };

  // ───────── Transaksi (verifikasi) ─────────
  H.transaksi = {
    render: function (el, ctx) {
      var tab = 'MENUNGGU';
      el.innerHTML = kepala('Verifikasi Transaksi', '<button class="btn btn-garis btn-merah" id="hapus-semua">' + ik('hapus', 16) + ' Hapus Semua Riwayat</button>') + '<div class="tab" id="tabs">' + [['MENUNGGU', 'Menunggu'], ['LUNAS', 'Lunas'], ['DITOLAK', 'Ditolak'], ['', 'Semua']].map(function (t) { return '<button data-t="' + t[0] + '" class="' + (t[0] === tab ? 'aktif' : '') + '">' + t[1] + '</button>'; }).join('') + '</div><div id="tb">' + UI.skel(4, 40) + '</div>';
      function detail(t) {
        var d = UI.drawer({ lebar: true, judul: 'Transaksi ' + t.id.slice(-6).toUpperCase(), isi: '<div class="kolom"><div class="grid g2"><div><div class="redup kecil">Pembeli</div><div class="tebal">' + E(t.nama_pembeli) + '</div><div class="kecil redup">' + E(roleLabel(t.role_pembeli)) + (t.nama_sekolah ? ' • ' + E(t.nama_sekolah) : '') + '</div></div><div><div class="redup kecil">Paket</div><div class="tebal">' + E(t.nama_paket) + '</div><div class="kecil redup">' + t.jumlah_token + ' token • ' + (t.metode === 'QRIS' ? 'QRIS' : 'Transfer BCA') + '</div></div><div><div class="redup kecil">Nominal</div><div style="font-size:22px;font-weight:700;color:var(--primer)">' + Fmt.rupiah(t.nominal) + '</div></div><div><div class="redup kecil">Status</div>' + pill(t.status) + '<div class="kecil redup">' + Fmt.tgl(t.dibuat) + '</div></div></div><div id="bukti">' + UI.skel(2, 120) + '</div>' + (t.status === 'MENUNGGU' ? Form.field('catatan', 'Catatan (wajib jika ditolak)', { tipe: 'textarea', baris: 2, pj: 200 }) : (t.catatan ? '<div class="banner info">' + ik('info', 18) + '<div>' + E(t.catatan) + '</div></div>' : '')) + '</div>', kaki: t.status === 'MENUNGGU' ? '<button class="btn btn-bahaya" id="tolak">Tolak</button><button class="btn btn-ok" id="ok">' + ik('cek', 16) + ' Verifikasi & Terbitkan Token</button>' : '<button class="btn btn-abu" data-x2>Tutup</button>' });
        var x2 = Q('[data-x2]', d.el); if (x2) x2.onclick = d.tutup;
        API.panggil('transaksi.bukti', { id: t.id }, { timeout: 40000 }).then(function (r) { var b = r.data; Q('#bukti', d.el).innerHTML = b.mime === 'application/pdf' ? '<a class="btn btn-garis" id="pdf" href="#">' + ik('file', 16) + ' Buka bukti (PDF)</a>' : '<div class="kecil redup" style="margin-bottom:6px">Bukti pembayaran</div><img alt="Bukti pembayaran" style="max-width:100%;max-height:420px;border-radius:12px;border:1px solid var(--garis)" src="data:' + b.mime + ';base64,' + b.data + '">'; var pdf = Q('#pdf', d.el); if (pdf) pdf.onclick = function (e) { e.preventDefault(); var bin = atob(b.data), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); window.open(URL.createObjectURL(new Blob([u], { type: 'application/pdf' })), '_blank'); }; }).catch(function (e) { Q('#bukti', d.el).innerHTML = UI.banner('err', E(e.message)); });
        function proses(status, btn) {
          var cat = Q('[name=catatan]', d.el); cat = cat ? cat.value.trim() : '';
          if (status === 'DITOLAK' && !cat) return Form.galat(d.el, { catatan: 'Alasan penolakan wajib diisi' });
          UI.konfirm(status === 'LUNAS' ? 'Terbitkan token?' : 'Tolak transaksi?', status === 'LUNAS' ? 'Pastikan nominal pada bukti sesuai ' + Fmt.rupiah(t.nominal) + '. ' + t.jumlah_token + ' token akan terbit dan pembeli diberi tahu.' : 'Pembeli akan diberi tahu beserta alasan penolakan.', status === 'LUNAS' ? 'Ya, terbitkan' : 'Ya, tolak', status !== 'LUNAS').then(function (y) {
            if (!y) return; UI.tombol(btn, function () { return API.tulis('transaksi.verifikasi', { id: t.id, status: status, catatan: cat }).then(function () { d.tutup(); UI.toast(status === 'LUNAS' ? 'Token diterbitkan.' : 'Transaksi ditolak.', 'ok'); muat(true); window.segarkanBadge(); }); }).catch(UI.galat);
          });
        }
        var ok = Q('#ok', d.el), tl = Q('#tolak', d.el); if (ok) { ok.onclick = function () { proses('LUNAS', ok); }; tl.onclick = function () { proses('DITOLAK', tl); }; }
      }
      function hapusTrx(rows, semua) {
        var judul = semua ? 'Hapus semua riwayat transaksi?' : 'Hapus ' + rows.length + ' riwayat transaksi?';
        var isi = (semua ? 'Semua transaksi berstatus <b>Lunas</b> dan <b>Ditolak</b> akan dihapus dari daftar Anda.' : 'Riwayat yang dipilih akan dihapus dari daftar Anda.') + '<br><br>Transaksi yang <b>masih menunggu verifikasi tidak ikut dihapus</b>. Token yang sudah terbit, saldo sekolah, dan angka pendapatan di dasbor tidak berubah. Riwayat di akun admin sekolah juga tidak terhapus.';
        UI.konfirm(judul, isi, semua ? 'Ya, hapus semua' : 'Ya, hapus', true).then(function (y) {
          if (!y) return;
          API.tulis('transaksi.hapus', semua ? { semua: true } : { ids: rows.map(function (r) { return r.id; }) }).then(function (r) { if (!r.dihapus && !(r.dilewati || []).length) UI.toast('Tidak ada riwayat yang dapat dihapus.', 'info'); hasilHapus(r, 'riwayat transaksi'); muat(true); }).catch(UI.galat);
        });
      }
      Q('#hapus-semua').onclick = function () { hapusTrx([], true); };
      function muat(fresh) {
        Data.baca('transaksi.list', { status: tab }, function (list) {
          if (!ctx.hidup()) return;
          Tabel(Q('#tb'), { baris: list, caripH: 'Cari pembeli atau paket…', kolom: [{ k: 'dibuat', label: 'Tanggal', urut: 1, render: function (r) { return Fmt.tgl(r.dibuat); } }, { k: 'nama_pembeli', label: 'Pembeli', urut: 1, render: function (r) { return '<div class="tebal">' + E(r.nama_pembeli) + '</div><div class="kecil redup">' + E(r.nama_sekolah || roleLabel(r.role_pembeli)) + '</div>'; }, teks: function (r) { return r.nama_pembeli + ' ' + r.nama_paket; } }, { k: 'nama_paket', label: 'Paket', urut: 1 }, { k: 'nominal', label: 'Nominal', urut: 1, render: function (r) { return Fmt.rupiah(r.nominal); } }, { k: 'metode', label: 'Metode', render: function (r) { return r.metode === 'QRIS' ? 'QRIS' : 'BCA'; } }, { k: 'status', label: 'Status', render: function (r) { return pill(r.status); } }], onBaris: detail, pilih: { bisa: function (r) { return r.status !== 'MENUNGGU'; }, aksi: [{ label: 'Hapus', ikon: 'hapus', kelas: 'btn-bahaya', onKlik: function (rows) { hapusTrx(rows); } }] }, aksi: function (r) { return '<span class="baris rapat" style="justify-content:flex-end;flex-wrap:nowrap"><button class="btn ' + (r.status === 'MENUNGGU' ? 'btn-primer' : 'btn-abu') + ' btn-sm" data-act="d">' + (r.status === 'MENUNGGU' ? 'Periksa' : 'Detail') + '</button>' + (r.status !== 'MENUNGGU' ? '<button class="btn btn-hantu btn-ikon btn-merah" data-act="hapus" aria-label="Hapus riwayat transaksi" title="Hapus riwayat">' + ik('hapus', 16) + '</button>' : '<span style="display:inline-block;width:36px"></span>') + '</span>'; }, onAksi: function (a, r) { if (a === 'hapus') hapusTrx([r]); else detail(r); }, kosong: UI.kosong('Tidak ada transaksi', tab === 'MENUNGGU' ? 'Tidak ada transaksi yang menunggu verifikasi.' : 'Belum ada data.') });
        }, { fresh: fresh }).catch(function (e) { if (ctx.hidup()) Q('#tb').innerHTML = UI.banner('err', E(e.message)); });
      }
      QA('#tabs button').forEach(function (b) { b.onclick = function () { QA('#tabs button').forEach(function (x) { x.classList.remove('aktif'); }); b.classList.add('aktif'); tab = b.getAttribute('data-t'); Q('#tb').innerHTML = UI.skel(4, 40); muat(); }; });
      muat();
    }
  };

  // ───────── Pembayaran: BCA & QRIS ─────────
  H.pembayaran = {
    render: function (el, ctx) {
      el.innerHTML = kepala('Pengaturan Pembayaran') + '<div id="isi2">' + UI.skel(3, 60) + '</div>';
      Data.baca('bayar.info', {}, function (d) {
        if (!ctx.hidup()) return;
        Q('#isi2').innerHTML = '<div class="grid g2" style="align-items:start"><form class="kartu kolom" id="fb"><div class="baris"><span style="color:var(--primer)">' + ik('dompet', 22) + '</span><h2>Transfer Bank</h2></div>' + Form.field('bank', 'Nama bank', { nilai: d.bank || 'BCA' }) + Form.field('norek', 'Nomor rekening', { nilai: d.norek, tipe: 'text', pj: 30 }) + Form.field('atas_nama', 'Nama pemilik rekening', { nilai: d.atas_nama, pj: 80 }) + Form.field('instruksi', 'Instruksi pembayaran', { tipe: 'textarea', nilai: d.instruksi, pj: 500, bantuan: 'Tampil kepada pembeli di langkah pembayaran.' }) + '</form>' +
          '<div class="kartu kolom"><div class="baris"><span style="color:var(--primer)">' + ik('qr', 22) + '</span><h2>QRIS</h2></div><div id="qris-now" class="tengah">' + (d.qris_url ? '<img class="qris" alt="QRIS saat ini" src="' + E(d.qris_url) + '"><div class="kecil redup" style="margin-top:6px">QRIS saat ini</div>' : '<div class="redup">Belum ada QRIS.</div>') + '</div><div id="dz"></div></div></div><div style="margin-top:16px"><button class="btn btn-primer" id="sv">Simpan Pengaturan</button></div>';
        var dz = UI.dropzone(Q('#dz'), { judul: 'Unggah gambar QRIS baru', teks: 'JPG/PNG. Kosongkan jika tidak diganti.', maks: 1000 });
        Q('#sv').onclick = function () { var v = Form.ambil(Q('#fb')); if (dz.v) v.qris = { mime: dz.v.mime, data: dz.v.data }; UI.tombol(this, function () { return API.tulis('bayar.simpan', v, { timeout: 60000 }).then(function (r) { UI.toast('Pengaturan pembayaran disimpan.', 'ok'); Data.bersih(); H.pembayaran.render(el, ctx); }); }).catch(UI.galat); };
      }, { selalu: true }).catch(function (e) { if (ctx.hidup()) Q('#isi2').innerHTML = UI.banner('err', E(e.message)); });
    }
  };

  // ───────── Distribusi Token (Admin Sekolah) ─────────
  H.distribusi = {
    render: function (el, ctx) {
      el.innerHTML = kepala('Distribusi Token') + '<div id="isi2">' + UI.skel(3, 80) + '</div>';
      function muat(fresh) {
        Data.baca('token.sekolah', {}, function (d) {
          if (!ctx.hidup()) return;
          var kelas = Object.keys(d.siswa.reduce(function (m, s) { if (s.kelas) m[s.kelas] = 1; return m; }, {})).sort();
          Q('#isi2').innerHTML = '<div class="grid" style="grid-template-columns:minmax(0,1fr) minmax(0,1.4fr);align-items:start" id="dg"><div class="kolom"><div class="kartu"><div class="baris"><div class="stat" style="padding:0"><div class="redup kecil">Saldo token sekolah</div><div class="angka" style="font-size:40px;color:var(--primer)">' + d.saldo + '</div></div><div class="kanan kecil redup tebal">' + d.terdistribusi + ' di siswa<br>' + d.terpakai + ' terpakai</div></div>' + (d.saldo ? '' : '<div style="margin-top:10px">' + UI.banner('warn', 'Saldo kosong. <a href="#/beli-token">Beli token sekolah</a> terlebih dahulu.') + '</div>') + '</div>' +
            (d.kode_pool.length ? '<div class="kartu"><div class="kartu-judul"><h3>Kode token belum dibagikan</h3></div><p class="redup kecil" style="margin-bottom:8px">Siswa sekolah ini dapat memasukkan salah satu kode ini langsung saat memulai ujian.</p><div class="kolom rapat" style="max-height:240px;overflow:auto">' + d.kode_pool.map(function (k) { return '<div class="daftar-item" style="cursor:default"><span class="mono tebal">' + E(k) + '</span><button class="btn btn-hantu btn-sm kanan" data-salin="' + E(k) + '">' + ik('salin', 14) + '</button></div>'; }).join('') + '</div></div>' : '') + '</div>' +
            '<form class="kartu kolom" id="fd"><h2>Bagikan token</h2><div class="seg" id="mode"><button type="button" class="aktif" data-md="kelas">Per kelas</button><button type="button" data-md="siswa">Siswa terpilih</button></div><div id="pilih-kelas">' + Form.field('kelas', 'Kelas', { tipe: 'select', opsi: [['', '— Pilih kelas —']].concat(kelas) }) + '</div><div id="pilih-siswa" class="sembunyi"><div class="cari" style="max-width:none">' + ik('cari', 16) + '<input id="cs" placeholder="Cari siswa…"></div><div class="kolom rapat" style="max-height:230px;overflow:auto;margin-top:8px" id="ls"></div></div>' + Form.field('jumlah', 'Token per siswa', { tipe: 'number', min: 1, maks: 50, nilai: 1 }) + '<div id="ringkas" class="kecil redup"></div><div><button class="btn btn-primer" type="submit" ' + (d.saldo ? '' : 'disabled') + '>' + ik('kirim', 16) + ' Bagikan Token</button></div></form></div>' +
            '<h2 style="margin:22px 0 10px">Token per Siswa</h2><div id="tbs"></div>';
          if (window.innerWidth < 900) Q('#dg').style.gridTemplateColumns = '1fr';
          QA('[data-salin]').forEach(function (b) { b.onclick = function () { UI.salin(b.getAttribute('data-salin')); }; });
          var mode = 'kelas', dipilih = {};
          function ringkas() { var n = mode === 'kelas' ? d.siswa.filter(function (s) { return s.kelas === Q('[name=kelas]', Q('#fd')).value; }).length : Object.keys(dipilih).length, j = +Q('[name=jumlah]', Q('#fd')).value || 0; Q('#ringkas').textContent = n ? n + ' siswa × ' + j + ' token = ' + n * j + ' token (saldo ' + d.saldo + ')' : ''; }
          function daftarSiswa() { var q = Q('#cs').value.toLowerCase(); Q('#ls').innerHTML = d.siswa.filter(function (s) { return !q || (s.nama + ' ' + s.kelas).toLowerCase().indexOf(q) >= 0; }).slice(0, 80).map(function (s) { return '<label class="daftar-item"><input type="checkbox" data-sid="' + E(s.id) + '"' + (dipilih[s.id] ? ' checked' : '') + '><span style="flex:1">' + E(s.nama) + ' <span class="redup kecil">' + E(s.kelas || '') + '</span></span><span class="pill p-abu">' + s.tersedia + ' token</span></label>'; }).join('') || '<div class="redup kecil">Tidak ada siswa.</div>'; QA('[data-sid]', Q('#ls')).forEach(function (c) { c.onchange = function () { if (c.checked) dipilih[c.getAttribute('data-sid')] = 1; else delete dipilih[c.getAttribute('data-sid')]; ringkas(); }; }); }
          QA('#mode button').forEach(function (b) { b.onclick = function () { QA('#mode button').forEach(function (x) { x.classList.remove('aktif'); }); b.classList.add('aktif'); mode = b.getAttribute('data-md'); Q('#pilih-kelas').classList.toggle('sembunyi', mode !== 'kelas'); Q('#pilih-siswa').classList.toggle('sembunyi', mode !== 'siswa'); if (mode === 'siswa') daftarSiswa(); ringkas(); }; });
          Q('#cs').oninput = debounce(daftarSiswa, 150); Q('[name=kelas]', Q('#fd')).onchange = ringkas; Q('[name=jumlah]', Q('#fd')).oninput = ringkas;
          Q('#fd').onsubmit = function (e) { e.preventDefault(); var v = Form.ambil(this), p = { jumlah: +v.jumlah }; if (mode === 'kelas') { if (!v.kelas) return Form.galat(this, { kelas: 'Pilih kelas' }); p.kelas = v.kelas; } else { p.siswa_ids = Object.keys(dipilih); if (!p.siswa_ids.length) return UI.toast('Pilih minimal satu siswa.', 'warn'); }
            UI.konfirm('Bagikan token?', ringkasTeks(), 'Ya, bagikan').then(function (y) { if (!y) return; UI.tombol(Q('button[type=submit]', Q('#fd')), function () { return API.tulis('token.distribusi', p, { timeout: 60000 }).then(function (r) { UI.toast(r.token + ' token dibagikan ke ' + r.siswa + ' siswa.', 'ok'); muat(true); }); }).catch(UI.galat); }); };
          function ringkasTeks() { return Q('#ringkas').textContent || 'Token akan dibagikan.'; }
          Tabel(Q('#tbs'), { baris: d.siswa, caripH: 'Cari siswa…', pp: 12, kolom: [{ k: 'nama', label: 'Siswa', urut: 1 }, { k: 'kelas', label: 'Kelas', urut: 1 }, { k: 'tersedia', label: 'Token tersedia', urut: 1 }, { k: 'terpakai', label: 'Terpakai', urut: 1 }], kosong: UI.kosong('Belum ada siswa', 'Tambahkan atau impor siswa di menu Siswa & Guru.') });
        }, { fresh: fresh }).catch(function (e) { if (ctx.hidup()) Q('#isi2').innerHTML = UI.banner('err', E(e.message)); });
      }
      muat();
    }
  };

  // ───────── Jadwal Ujian (Admin Sekolah) ─────────
  H.jadwal = {
    render: function (el, ctx) {
      el.innerHTML = kepala('Jadwal Ujian') + '<div id="tb">' + UI.skel(4, 40) + '</div>';
      Data.baca('ujian.list', {}, function (list) {
        if (!ctx.hidup()) return;
        Tabel(Q('#tb'), { baris: list, caripH: 'Cari ujian atau guru…', kolom: [{ k: 'judul', label: 'Ujian', urut: 1, render: function (r) { return '<div class="tebal">' + E(r.judul) + '</div><div class="kecil redup">' + E(r.mapel) + ' • ' + E(r.nama_guru) + '</div>'; }, teks: function (r) { return r.judul + ' ' + r.nama_guru; } }, { k: 'kelas', label: 'Kelas', render: function (r) { return E(r.kelas || 'Semua'); } }, { k: 'jadwal_mulai', label: 'Jadwal', urut: 1, render: function (r) { return r.jadwal_mulai ? Fmt.tgl(r.jadwal_mulai) + (r.jadwal_selesai ? '<div class="kecil redup">s.d. ' + Fmt.tgl(r.jadwal_selesai) + '</div>' : '') : '<span class="redup">Kapan saja</span>'; } }, { k: 'durasi_menit', label: 'Durasi', render: function (r) { return r.durasi_menit + ' mnt'; } }, { k: 'jumlah_soal', label: 'Soal', urut: 1 }, { k: 'selesai', label: 'Selesai/peserta', render: function (r) { return r.selesai + ' / ' + r.peserta; } }, { k: 'status', label: 'Status', render: function (r) { return pill(r.status); } }], kosong: UI.kosong('Belum ada ujian', 'Guru di sekolah Anda belum membuat paket ujian.') });
      }).catch(function (e) { if (ctx.hidup()) Q('#tb').innerHTML = UI.banner('err', E(e.message)); });
    }
  };

  // ───────── Kelas (Admin Sekolah) ─────────
  H.kelas = {
    render: function (el, ctx) {
      el.innerHTML = kepala('Kelas', '<button class="btn btn-abu" id="sinkron" title="Buat daftar kelas dari kelas yang sudah dipakai siswa">' + ik('segar', 16) + ' Ambil dari data siswa</button><button class="btn btn-primer" id="tambah">' + ik('plus', 16) + ' Tambah Kelas</button>') +
        UI.banner('info', 'Daftar kelas ini dipakai di seluruh aplikasi: pendaftaran siswa, jadwal ujian, dan pembagian token. Dengan memilih dari daftar, penulisan kelas selalu seragam. Mengubah nama kelas otomatis memperbarui siswa dan jadwal ujian terkait.') + '<div style="height:14px"></div><div id="tb">' + UI.skel(4, 40) + '</div>';
      var daftar = [];
      function muat(fresh) {
        Data.baca('kelas.list', {}, function (l) {
          if (!ctx.hidup()) return; daftar = l;
          Tabel(Q('#tb'), { baris: l, caripH: 'Cari kelas…', pp: 20, kolom: [{ k: 'nama', label: 'Kelas', urut: 1, render: function (r) { return '<span class="tebal">' + E(r.nama) + '</span>'; } }, { k: 'jumlah_siswa', label: 'Siswa aktif', urut: 1 }, { k: 'aktif', label: 'Status', render: function (r) { return pill(r.aktif ? 'AKTIF' : 'NONAKTIF'); } }], pilih: { aksi: [{ label: 'Hapus', ikon: 'hapus', kelas: 'btn-bahaya', onKlik: hapusKelas }] },
            aksi: function (r) { return '<button class="btn btn-hantu btn-ikon" data-act="edit" aria-label="Ubah">' + ik('edit', 16) + '</button><button class="btn btn-hantu btn-ikon btn-merah" data-act="hapus" aria-label="Hapus kelas ' + E(r.nama) + '" title="Hapus">' + ik('hapus', 16) + '</button>'; }, onAksi: function (a, r) { if (a === 'hapus') hapusKelas([r]); else ubah(r); },
            kosong: UI.kosong('Belum ada kelas', 'Tambahkan kelas (mis. VII-A, X IPA 1) agar siswa dan ujian dapat dikelompokkan.', '<p style="margin-top:12px"><button class="btn btn-primer" id="t2">Tambah Kelas</button></p>') });
          var t2 = Q('#t2'); if (t2) t2.onclick = tambah;
        }, { fresh: fresh }).catch(function (e) { if (ctx.hidup()) Q('#tb').innerHTML = UI.banner('err', E(e.message)); });
      }
      function hapusKelas(rows) {
        UI.konfirm('Hapus ' + rows.length + ' kelas?', 'Anda akan menghapus kelas ' + daftarNama(rows, 8) + '.<br><br>Kelas yang <b>masih dipakai siswa atau ujian</b> tidak akan dihapus; pindahkan atau hapus siswanya terlebih dahulu.', 'Ya, hapus', true).then(function (y) {
          if (!y) return;
          API.tulis('kelas.hapus', { ids: rows.map(function (r) { return r.id; }) }).then(function (r) { hasilHapus(r, 'kelas'); muat(true); }).catch(UI.galat);
        });
      }
      function ubah(k) {
        var d = UI.drawer({ judul: 'Ubah Kelas', isi: '<form id="fk" class="kolom" novalidate>' + Form.field('nama', 'Nama kelas', { nilai: k.nama, wajib: 1, pj: 20 }) + Form.sakelar('aktif', 'Kelas aktif (dapat dipilih)', k.aktif) + '<div class="kecil redup">' + k.jumlah_siswa + ' siswa aktif di kelas ini.</div></form>', kaki: '<button class="btn btn-abu" data-x2>Batal</button><button class="btn btn-primer" id="sv">Simpan</button>' });
        Q('[data-x2]', d.el).onclick = d.tutup;
        Q('#sv', d.el).onclick = function () { var fm = Q('#fk', d.el), v = Form.ambil(fm); UI.tombol(this, function () { return API.tulis('kelas.simpan', { id: k.id, nama: v.nama, aktif: v.aktif }).then(function () { d.tutup(); UI.toast('Kelas disimpan.', 'ok'); muat(true); }); }).catch(function (er) { if (er.fields) Form.galat(fm, er.fields); UI.galat(er); }); };
      }
      function tambah() {
        var d = UI.drawer({ judul: 'Tambah Kelas', isi: '<form id="fk" class="kolom" novalidate>' + Form.field('nama', 'Nama kelas', { tipe: 'textarea', baris: 6, wajib: 1, ph: 'VII-A\nVII-B\nVII-C', bantuan: 'Satu kelas per baris. Maksimal 20 karakter, tanpa koma.' }) + '<div id="prog" class="kecil redup"></div></form>', kaki: '<button class="btn btn-abu" data-x2>Batal</button><button class="btn btn-primer" id="sv">Simpan</button>' });
        Q('[data-x2]', d.el).onclick = d.tutup;
        Q('#sv', d.el).onclick = function () {
          var fm = Q('#fk', d.el), baris = Q('[name=nama]', fm).value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
          if (!baris.length) return Form.galat(fm, { nama: 'Isi minimal satu kelas' });
          UI.tombol(this, function () {
            var gagal = [], ok = 0;
            return baris.reduce(function (p, n, i) { return p.then(function () { Q('#prog', d.el).textContent = 'Menyimpan ' + (i + 1) + ' dari ' + baris.length + '…'; return API.tulis('kelas.simpan', { nama: n }).then(function () { ok++; }, function (e) { gagal.push(n + ' (' + e.message + ')'); }); }); }, Promise.resolve()).then(function () {
              muat(true); if (!gagal.length) { d.tutup(); UI.toast(ok + ' kelas ditambahkan.', 'ok'); } else Q('#prog', d.el).innerHTML = UI.banner('warn', ok + ' berhasil. Gagal: ' + E(gagal.join('; ')));
            });
          }).catch(UI.galat);
        };
      }
      Q('#tambah').onclick = tambah;
      Q('#sinkron').onclick = function () { UI.tombol(this, function () { return API.tulis('kelas.sinkron', {}).then(function (r) { UI.toast(r.ditambah ? r.ditambah + ' kelas ditambahkan dari data siswa.' : 'Tidak ada kelas baru yang ditemukan.', r.ditambah ? 'ok' : 'info'); muat(true); }); }).catch(UI.galat); };
      muat();
    }
  };

  // ───────── Testimoni beranda (Super Admin) ─────────
  H.testimoni = {
    render: function (el, ctx) {
      el.innerHTML = kepala('Testimoni Beranda', '<button class="btn btn-primer" id="tambah">' + ik('plus', 16) + ' Tambah Testimoni</button>') + UI.banner('info', 'Testimoni aktif tampil di halaman beranda. Tambahkan hanya testimoni nyata dari pengguna Anda dan pastikan sudah mendapat izin.') + '<div style="height:14px"></div><div id="tb">' + UI.skel(3, 70) + '</div>';
      function buka(t) {
        t = t || { aktif: true, urutan: 0 };
        var d = UI.drawer({ judul: t.id ? 'Ubah Testimoni' : 'Tambah Testimoni', isi: '<form id="ft" class="kolom" novalidate>' + Form.field('nama', 'Nama', { nilai: t.nama, wajib: 1, pj: 60 }) + '<div class="form-grid">' + Form.field('jabatan', 'Jabatan', { nilai: t.jabatan, pj: 80, ph: 'Kepala Sekolah' }) + Form.field('sekolah', 'Sekolah / lembaga', { nilai: t.sekolah, pj: 100 }) + '</div>' + Form.field('isi', 'Isi testimoni', { tipe: 'textarea', baris: 5, nilai: t.isi, wajib: 1, pj: 500 }) + Form.field('urutan', 'Urutan tampil', { tipe: 'number', nilai: t.urutan, bantuan: 'Angka kecil tampil lebih dulu.' }) + Form.sakelar('aktif', 'Tampilkan di beranda', t.aktif) + '</form>', kaki: '<button class="btn btn-abu" data-x2>Batal</button><button class="btn btn-primer" id="sv">Simpan</button>' });
        Q('[data-x2]', d.el).onclick = d.tutup;
        Q('#sv', d.el).onclick = function () { var fm = Q('#ft', d.el), v = Form.ambil(fm); v.id = t.id; UI.tombol(this, function () { return API.tulis('testimoni.simpan', v).then(function () { d.tutup(); UI.toast('Testimoni disimpan.', 'ok'); muat(true); }); }).catch(function (er) { if (er.fields) Form.galat(fm, er.fields); UI.galat(er); }); };
      }
      function muat(fresh) {
        Data.baca('testimoni.list', {}, function (l) {
          if (!ctx.hidup()) return;
          Tabel(Q('#tb'), { baris: l, caripH: 'Cari testimoni…', pp: 10, kolom: [{ k: 'nama', label: 'Pemberi', urut: 1, render: function (r) { return '<div class="tebal">' + E(r.nama) + '</div><div class="kecil redup">' + E([r.jabatan, r.sekolah].filter(Boolean).join(' • ')) + '</div>'; }, teks: function (r) { return r.nama + ' ' + r.sekolah; } }, { k: 'isi', label: 'Isi', render: function (r) { return '<div style="max-width:420px;white-space:normal">' + E(r.isi.length > 140 ? r.isi.slice(0, 140) + '…' : r.isi) + '</div>'; } }, { k: 'urutan', label: 'Urutan', urut: 1 }, { k: 'aktif', label: 'Status', render: function (r) { return pill(r.aktif ? 'AKTIF' : 'NONAKTIF'); } }], aksi: function () { return '<button class="btn btn-hantu btn-ikon" data-act="edit" aria-label="Ubah">' + ik('edit', 16) + '</button>'; }, onAksi: function (a, r) { buka(r); }, kosong: UI.kosong('Belum ada testimoni', 'Beranda menyembunyikan bagian testimoni sampai ada yang aktif.') });
        }, { fresh: fresh }).catch(function (e) { if (ctx.hidup()) Q('#tb').innerHTML = UI.banner('err', E(e.message)); });
      }
      Q('#tambah').onclick = function () { buka(); }; muat();
    }
  };
})();
