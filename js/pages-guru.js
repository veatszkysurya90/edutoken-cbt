(window.EDU_BERKAS = window.EDU_BERKAS || {})['pages-guru'] = '1.5.0';
/* pages-guru.js — Paket Ujian, Bank Soal (editor LaTeX/tabel/gambar + pratinjau), Koreksi Esai. */
(function () {
  'use strict';
  var H = window.Halaman, kepala = window.kepalaHalaman;
  var HURUF = ['A', 'B', 'C', 'D', 'E'];
  function jadwalTeks(u) { return !u.jadwal_mulai && !u.jadwal_selesai ? 'Tanpa jadwal' : Fmt.tgl(u.jadwal_mulai) + (u.jadwal_selesai ? ' → ' + Fmt.jam(u.jadwal_selesai) : ''); }

  // ───────── Paket Ujian ─────────
  var JENIS_LABEL = { keluar_fullscreen: 'Keluar layar penuh', pindah_tab: 'Pindah tab/aplikasi', jendela_blur: 'Jendela kehilangan fokus', dibuka_guru: 'Blokir dibuka guru', lainnya: 'Lainnya' };
  window.LABEL_PELANGGARAN = JENIS_LABEL;
  function formUjian(u, selesai) {
    u = u || { durasi_menit: 60, visibilitas: 'SEKOLAH', tampilkan_nilai: true };
    var ac = u.ac || { aktif: true, maks: 3, fullscreen: true, tab: true, pesan: '' }, terpilih = String(u.kelas || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    var kunci = !!(u.id && u.peserta > 0), BOLEH = ['jadwal_selesai', 'tampilkan_nilai', 'ac_aktif', 'ac_maks', 'ac_fullscreen', 'ac_tab', 'ac_pesan'];
    var d = UI.drawer({
      judul: u.id ? 'Ubah Paket Ujian' : 'Paket Ujian Baru', lebar: true,
      isi: '<form id="fu" class="kolom" novalidate>' + (kunci ? UI.banner('info', 'Ujian ini sudah dikerjakan siswa. Hanya jadwal selesai, tampilan nilai, dan pengaturan anti-cheat yang dapat diubah.') : '') +
        Form.field('judul', 'Judul ujian', { wajib: 1, nilai: u.judul, pj: 120, ph: 'Contoh: Penilaian Tengah Semester Fisika' }) +
        '<div class="form-grid">' + Form.field('mapel', 'Mata pelajaran', { nilai: u.mapel, pj: 60 }) + Form.field('durasi_menit', 'Durasi (menit)', { tipe: 'number', nilai: u.durasi_menit, min: 1, maks: 600, wajib: 1 }) + '</div>' +
        Form.field('visibilitas', 'Siapa yang dapat mengikuti', { tipe: 'select', opsi: [['SEKOLAH', 'Siswa sekolah saya'], ['PUBLIK', 'Semua siswa (publik)']], nilai: u.visibilitas }) +
        '<div class="field" data-f="kelas" id="kls-wadah"><label>Kelas yang dapat mengikuti</label><div class="kls-pilih" id="kls-box"><span class="redup kecil">Memuat daftar kelas…</span></div><div class="bantuan">Tanpa pilihan = semua kelas di sekolah.</div><div class="pesan-salah sembunyi"></div></div>' +
        '<div class="form-grid">' + Form.field('jadwal_mulai', 'Dibuka mulai', { tipe: 'datetime-local', nilai: Fmt.keInput(u.jadwal_mulai) }) + Form.field('jadwal_selesai', 'Ditutup pada', { tipe: 'datetime-local', nilai: Fmt.keInput(u.jadwal_selesai) }) + '</div>' +
        '<div class="kolom rapat">' + Form.sakelar('acak_soal', 'Acak urutan soal', u.acak_soal) + Form.sakelar('acak_opsi', 'Acak urutan opsi jawaban', u.acak_opsi) + Form.sakelar('tampilkan_nilai', 'Tampilkan nilai ke siswa setelah dikoreksi', u.tampilkan_nilai) + '</div>' +
        '<div class="kotak-ac"><div class="baris"><b>' + ik('perisai', 18) + ' Anti-cheat</b></div><p class="redup kecil" style="margin:4px 0 10px">Layar penuh dan deteksi pindah tab bersifat <b>pencegah &amp; pencatat</b> (tidak mutlak). Setiap pelanggaran dihitung server; saat mencapai batas, siswa otomatis diblokir sampai Anda membukanya di halaman Monitoring.</p>' +
        '<div class="kolom rapat">' + Form.sakelar('ac_aktif', 'Aktifkan anti-cheat untuk ujian ini', ac.aktif) + Form.sakelar('ac_fullscreen', 'Wajib layar penuh (keluar layar penuh = pelanggaran)', ac.fullscreen) + Form.sakelar('ac_tab', 'Deteksi pindah tab / jendela / aplikasi lain', ac.tab) + '</div>' +
        '<div class="form-grid" style="margin-top:10px">' + Form.field('ac_maks', 'Batas pelanggaran sebelum diblokir', { tipe: 'number', min: 1, maks: 10, nilai: ac.maks, bantuan: '1–10. Contoh 3 = pelanggaran ke-3 memblokir siswa.' }) + '<div></div></div>' +
        Form.field('ac_pesan', 'Pesan peringatan tambahan (opsional)', { tipe: 'textarea', baris: 2, pj: 300, nilai: ac.pesan, ph: 'Contoh: Dilarang membuka aplikasi lain selama ujian berlangsung.', bantuan: 'Ditampilkan kepada siswa bersama peringatan standar.' }) + '</div></form>',
      kaki: '<button class="btn btn-abu" id="batal">Batal</button><button class="btn btn-primer" id="simpan">Simpan</button>'
    });
    var f = Q('#fu', d.el);
    function aturAc() { var on = Q('[name=ac_aktif]', f).checked; ['ac_fullscreen', 'ac_tab', 'ac_maks', 'ac_pesan'].forEach(function (n) { Q('[name=' + n + ']', f).disabled = !on; }); }
    Q('[name=ac_aktif]', f).onchange = aturAc; aturAc();
    function aturKelas() { Q('#kls-wadah', f).classList.toggle('sembunyi', Q('[name=visibilitas]', f).value === 'PUBLIK'); }
    Q('[name=visibilitas]', f).onchange = aturKelas; aturKelas();
    (window.ambilKelasAktif ? window.ambilKelasAktif('') : Promise.resolve([])).then(function (n) {
      var box = Q('#kls-box', d.el); if (!box) return;
      box.innerHTML = n.length ? n.map(function (x) { return '<label class="kls-opsi"><input type="checkbox" data-kls="' + E(x) + '"' + (terpilih.indexOf(x) >= 0 ? ' checked' : '') + (kunci ? ' disabled' : '') + '><span>' + E(x) + '</span></label>'; }).join('') : '<span class="redup kecil">Belum ada daftar kelas. Minta admin sekolah menambahkannya di menu Kelas.</span>';
    }).catch(function () { var box = Q('#kls-box', d.el); if (box) box.innerHTML = '<span class="redup kecil">Daftar kelas tidak dapat dimuat.</span>'; });
    if (kunci) QA('[name]', f).forEach(function (x) { if (BOLEH.indexOf(x.name) < 0) x.disabled = true; });
    Q('#batal', d.el).onclick = d.tutup;
    Q('#simpan', d.el).onclick = function () {
      var v = Form.ambil(f); v.jadwal_mulai = Fmt.dariInput(v.jadwal_mulai); v.jadwal_selesai = Fmt.dariInput(v.jadwal_selesai); if (u.id) v.id = u.id;
      v.kelas = v.visibilitas === 'PUBLIK' ? [] : QA('[data-kls]:checked', f).map(function (c) { return c.getAttribute('data-kls'); });
      Form.galat(f, {});
      UI.tombol(this, function () { return API.tulis('ujian.simpan', v).then(function () { UI.toast('Paket ujian disimpan.', 'ok'); d.tutup(); selesai(); }); }).catch(function (e) { if (e.fields) Form.galat(f, e.fields); UI.galat(e); });
    };
  }

  H['paket-ujian'] = {
    render: function (el, ctx) {
      el.innerHTML = kepala('Paket Ujian', '<button class="btn btn-primer" id="baru">' + ik('plus', 16) + ' Paket Ujian Baru</button>') + '<div id="tb">' + UI.skel(4, 48) + '</div>';
      var tabel = null, data = [];
      function muat(fresh) {
        return Data.baca('ujian.list', {}, function (d) {
          if (!ctx.hidup()) return; data = d;
          if (tabel) return tabel.ulang(d);
          tabel = Tabel(Q('#tb'), {
            baris: d, caripH: 'Cari judul atau mapel…',
            kosong: UI.kosong('Belum ada paket ujian', 'Buat paket ujian pertama Anda, lalu tambahkan soal di Bank Soal.', '<p style="margin-top:12px"><button class="btn btn-primer" data-baru>' + ik('plus', 16) + ' Paket Ujian Baru</button></p>'),
            kolom: [
              { k: 'judul', label: 'Ujian', urut: 1, render: function (u) { return '<div class="tebal">' + E(u.judul) + '</div><div class="kecil redup">' + E(u.mapel || '—') + (u.kelas ? ' • ' + E(u.kelas) : '') + '</div>'; } },
              { k: 'jadwal_mulai', label: 'Jadwal', urut: 1, render: function (u) { return '<span class="kecil">' + E(jadwalTeks(u)) + '</span><div class="kecil redup">' + u.durasi_menit + ' menit</div>'; } },
              { k: 'jumlah_soal', label: 'Soal', urut: 1, render: function (u) { return u.jumlah_soal + ' <span class="kecil redup">(' + Fmt.angka(u.total_bobot) + ' poin)</span>'; } },
              { k: 'peserta', label: 'Peserta', urut: 1, render: function (u) { return u.selesai + '/' + u.peserta; } },
              { k: 'status', label: 'Status', urut: 1, render: function (u) { return pill(u.status); } }],
            aksi: function (u) { return '<div class="baris" style="gap:4px;flex-wrap:nowrap"><button class="btn btn-garis btn-sm" data-act="soal">Soal</button><button class="btn btn-hantu btn-sm" data-act="pantau">Pantau</button><button class="btn btn-hantu btn-sm" data-act="ubah">Ubah</button><button class="btn btn-hantu btn-sm" data-act="status">' + (u.status === 'DRAFT' ? 'Terbitkan' : u.status === 'TERBIT' ? 'Tutup' : 'Buka lagi') + '</button>' + '<button class="btn btn-hantu btn-sm btn-merah" data-act="hapus" aria-label="Hapus paket ujian ' + E(u.judul) + '" title="Hapus paket ujian">' + ik('hapus', 16) + ' Hapus</button>' + '</div>'; },
            onAksi: function (a, u, btn) {
              if (a === 'soal') return Router.go('bank-soal/' + u.id);
              if (a === 'pantau') return Router.go('monitor/' + u.id);
              if (a === 'ubah') return formUjian(u, function () { muat(true); });
              if (a === 'status') { var ke = u.status === 'DRAFT' ? 'TERBIT' : u.status === 'TERBIT' ? 'SELESAI' : 'TERBIT'; return UI.tombol(btn, function () { return API.tulis('ujian.status', { id: u.id, status: ke }).then(function () { UI.toast(ke === 'TERBIT' ? 'Ujian diterbitkan. Siswa dapat melihatnya.' : 'Ujian ditutup.', 'ok'); return muat(true); }); }).catch(UI.galat); }
              if (a === 'hapus') return UI.konfirm('Hapus paket ujian?', 'Paket <b>"' + E(u.judul) + '"</b> beserta soal' + (u.selesai ? ' dan ' + u.selesai + ' hasil siswa' : '') + ' akan dihapus. Paket langsung <b>hilang dari daftar ujian dan hasil siswa</b>, dari jadwal, monitoring, dan rekap.' + (u.peserta > u.selesai ? '<br><br><b>' + (u.peserta - u.selesai) + ' siswa masih mengerjakan.</b> Hapus setelah mereka selesai.' : '') + '<br><br>Tindakan ini tidak dapat dibatalkan.', 'Ya, hapus', true).then(function (y) { if (y) API.tulis('ujian.hapus', { id: u.id }).then(function () { UI.toast('Paket ujian dihapus.', 'ok'); muat(true); }, UI.galat); });
            },
            sesudah: function (r) { var b = Q('[data-baru]', r); if (b) b.onclick = function () { formUjian(null, function () { muat(true); }); }; }
          });
        }, { fresh: fresh }).catch(function (e) { if (ctx.hidup()) Q('#tb').innerHTML = UI.banner('err', E(e.message)); });
      }
      muat(); Q('#baru').onclick = function () { formUjian(null, function () { muat(true); }); };
    }
  };

  // ───────── Bank Soal ─────────
  function sisip(ta, jenis) {
    var s = ta.selectionStart, e = ta.selectionEnd, v = ta.value, sel = v.slice(s, e), ins = '';
    if (jenis === 'b') ins = '**' + (sel || 'teks tebal') + '**';
    else if (jenis === 'i') ins = '*' + (sel || 'teks miring') + '*';
    else if (jenis === 'm') ins = '$' + (sel || 'x^2') + '$';
    else if (jenis === 't') ins = '\n| Kolom 1 | Kolom 2 |\n|---|---|\n| isi | isi |\n';
    else ins = jenis;
    ta.value = v.slice(0, s) + ins + v.slice(e); ta.focus(); ta.selectionStart = ta.selectionEnd = s + ins.length; ta.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function toolbar() { return '<div class="toolbar"><button type="button" data-ins="b" title="Tebal" aria-label="Tebal">' + ik('tebal', 15) + '</button><button type="button" data-ins="i" title="Miring" aria-label="Miring">' + ik('miring', 15) + '</button><button type="button" data-ins="m" title="Rumus LaTeX" aria-label="Rumus LaTeX">' + ik('sigma', 15) + ' <span class="kecil">Rumus</span></button><button type="button" data-ins="t" title="Tabel" aria-label="Tabel">' + ik('tabel', 15) + ' <span class="kecil">Tabel</span></button><button type="button" data-ins="g" title="Gambar" aria-label="Gambar">' + ik('gambar', 15) + ' <span class="kecil">Gambar</span></button></div>'; }
  function pilihUjian(el, ctx) {
    el.innerHTML = kepala('Bank Soal') + '<div id="dft">' + UI.skel(3, 70) + '</div>';
    Data.baca('ujian.list', {}, function (d) {
      if (!ctx.hidup()) return;
      Q('#dft').innerHTML = d.length ? '<p class="redup" style="margin-bottom:14px">Pilih paket ujian untuk mengelola soalnya.</p><div class="grid g3">' + d.map(function (u) { return '<a class="kartu hover" href="#/bank-soal/' + u.id + '" style="color:inherit;display:block"><div class="baris" style="justify-content:space-between"><b>' + E(u.judul) + '</b>' + pill(u.status) + '</div><div class="redup kecil" style="margin-top:6px">' + E(u.mapel || '—') + '</div><div class="baris" style="margin-top:12px"><span class="pill p-info">' + u.jumlah_soal + ' soal</span><span class="pill p-abu">' + Fmt.angka(u.total_bobot) + ' poin</span></div></a>'; }).join('') + '</div>'
        : UI.kosong('Belum ada paket ujian', 'Buat paket ujian terlebih dahulu.', '<p style="margin-top:12px"><a class="btn btn-primer" href="#/paket-ujian">Ke Paket Ujian</a></p>');
    }).catch(function (e) { if (ctx.hidup()) Q('#dft').innerHTML = UI.banner('err', E(e.message)); });
  }
  function editorSoal(el, ctx, idUjian) {
    var data = null, sel = -1, f = null, kotor = false, terkunci = false;
    function kosongForm() { return { id: '', tipe: 'PG', pertanyaan: '', jumlah_opsi: 4, opsi: { A: '', B: '', C: '', D: '', E: '' }, kunci: '', bobot: 2, pedoman: '' }; }
    function dariSoal(s) { var o = { A: '', B: '', C: '', D: '', E: '' }; Object.keys(s.opsi || {}).forEach(function (k) { o[k] = s.opsi[k]; }); return { id: s.id, tipe: s.tipe, pertanyaan: s.pertanyaan, jumlah_opsi: s.jumlah_opsi || 4, opsi: o, kunci: s.tipe === 'PG' ? s.kunci : '', bobot: s.bobot, pedoman: s.tipe === 'ESAI' ? s.kunci : '' }; }
    function ambilDom() {
      if (!Q('#ed')) return;
      var q = Q('#q'); if (q) f.pertanyaan = q.value;
      var b = Q('#bobot'); if (b) f.bobot = b.value;
      if (f.tipe === 'PG') { HURUF.forEach(function (h) { var t = Q('#o_' + h); if (t) f.opsi[h] = t.value; }); var r = Q('input[name=kunci]:checked'); f.kunci = r ? r.value : ''; }
      else { var p = Q('#pedoman'); if (p) f.pedoman = p.value; }
    }
    function pratinjau() {
      var pv = Q('#pv'); if (!pv) return;
      var h = '<div class="kartu-judul"><h3>Pratinjau siswa</h3><span class="pill p-abu">' + (f.tipe === 'PG' ? 'Pilihan ganda' : 'Esai') + ' • ' + Fmt.angka(f.bobot || 0) + ' poin</span></div><div id="pq">' + EM.render(f.pertanyaan || '*Pertanyaan akan tampil di sini*') + '</div>';
      if (f.tipe === 'PG') for (var i = 0; i < f.jumlah_opsi; i++) { var hr = HURUF[i]; h += '<div class="opsi-ujian' + (f.kunci === hr ? ' pilih' : '') + '" style="cursor:default"><span class="huruf">' + hr + '</span><div style="flex:1;min-width:0">' + EM.render(f.opsi[hr] || '…') + '</div>' + (f.kunci === hr ? '<span class="pill p-ok">Kunci</span>' : '') + '</div>'; }
      else h += '<div class="input" style="margin-top:12px;min-height:90px;color:var(--teks2)">Siswa menulis jawaban esai di sini…</div>' + (f.pedoman ? '<div class="banner info" style="margin-top:12px">' + ik('info', 18) + '<div><b>Pedoman jawaban (hanya guru)</b><br>' + E(f.pedoman) + '</div></div>' : '');
      pv.innerHTML = h; EM.pasang(pv);
    }
    var pvTunda = debounce(function () { ambilDom(); pratinjau(); }, 180);
    function gambarDaftar() {
      var h = '';
      data.soal.forEach(function (s, i) { h += '<button type="button" data-i="' + i + '" class="' + (i === sel ? 'aktif' : '') + '"><b>' + (i + 1) + '</b><span class="kecil">' + (s.tipe === 'PG' ? 'PG' : 'Esai') + '</span><small>' + Fmt.angka(s.bobot) + ' poin</small></button>'; });
      Q('#ns').innerHTML = h || '<div class="kecil redup" style="padding:6px">Belum ada soal.</div>';
      QA('#ns button').forEach(function (b) { b.onclick = function () { pindah(+b.getAttribute('data-i')); }; });
    }
    function gambarEditor() {
      var h = '';
      if (!terkunci) h += '<div class="baris" style="justify-content:space-between;margin-bottom:12px"><div class="seg" id="seg"><button type="button" data-t="PG" class="' + (f.tipe === 'PG' ? 'aktif' : '') + '">Pilihan Ganda</button><button type="button" data-t="ESAI" class="' + (f.tipe === 'ESAI' ? 'aktif' : '') + '">Esai</button></div><span class="kecil redup">' + (f.id ? 'Soal ' + (sel + 1) + ' dari ' + data.soal.length : 'Soal baru') + '</span></div>';
      h += '<div class="field"><label for="q">Pertanyaan <span style="color:var(--primer)">*</span></label>' + toolbar() + '<textarea class="input" id="q" rows="5" placeholder="Tulis soal. Rumus: $x^2+y^2=r^2$ • Gambar: tombol Gambar • Tabel: tombol Tabel">' + E(f.pertanyaan) + '</textarea></div>';
      if (f.tipe === 'PG') {
        h += '<div class="baris" style="justify-content:space-between;margin:14px 0 4px"><b>Opsi jawaban</b><span class="kecil redup">Pilih bulatan hijau untuk menandai kunci</span></div>';
        for (var i = 0; i < f.jumlah_opsi; i++) { var hr = HURUF[i]; h += '<div class="opsi-baris' + (f.kunci === hr ? ' kunci' : '') + '" style="margin-top:10px"><label class="huruf" style="cursor:pointer" title="Jadikan kunci jawaban"><input type="radio" name="kunci" value="' + hr + '"' + (f.kunci === hr ? ' checked' : '') + ' class="sembunyi">' + hr + '</label><div style="flex:1;min-width:0">' + toolbar() + '<textarea class="input" id="o_' + hr + '" rows="2" placeholder="Opsi ' + hr + '">' + E(f.opsi[hr]) + '</textarea></div></div>'; }
        h += '<div class="baris" style="margin-top:12px">' + (f.jumlah_opsi < 5 ? '<button type="button" class="btn btn-garis btn-sm" id="plus-opsi">' + ik('plus', 14) + ' Tambah opsi</button>' : '') + (f.jumlah_opsi > 2 ? '<button type="button" class="btn btn-hantu btn-sm" id="min-opsi">Kurangi opsi</button>' : '') + '</div>';
      } else h += '<div class="field" style="margin-top:14px"><label for="pedoman">Pedoman jawaban (hanya terlihat guru)</label><textarea class="input" id="pedoman" rows="3" placeholder="Kata kunci atau rubrik penilaian">' + E(f.pedoman) + '</textarea></div>';
      h += '<div class="form-grid" style="margin-top:14px"><div class="field"><label for="bobot">Bobot (poin)</label><input class="input" id="bobot" type="number" min="0.5" max="100" step="0.5" value="' + E(f.bobot) + '"></div></div>';
      if (!terkunci) h += '<div class="baris" style="margin-top:16px;border-top:1px solid var(--garis);padding-top:14px"><button class="btn btn-primer" id="simpan">' + ik('cek', 16) + ' Simpan soal</button>' + (f.id ? '<button class="btn btn-abu" id="dup">' + ik('salin', 16) + ' Duplikat</button><button class="btn btn-hantu btn-sm" id="naik" aria-label="Naikkan">↑</button><button class="btn btn-hantu btn-sm" id="turun" aria-label="Turunkan">↓</button><span class="kanan"></span><button class="btn btn-hantu" id="hapus" style="color:var(--bahaya)">' + ik('hapus', 16) + ' Hapus</button>' : '') + '</div>';
      Q('#ed').innerHTML = h;
      if (terkunci) QA('#ed textarea,#ed input,#ed button.btn').forEach(function (x) { x.disabled = true; });
      pasang(); pratinjau();
    }
    function pasang() {
      var ed = Q('#ed');
      ed.oninput = function () { kotor = true; pvTunda(); };
      ed.onchange = function (e) { if (e.target.name === 'kunci') { ambilDom(); kotor = true; QA('.opsi-baris', ed).forEach(function (r) { r.classList.toggle('kunci', Q('input', r).checked); }); pratinjau(); } };
      ed.onclick = function (e) {
        var b = e.target.closest('[data-ins]');
        if (b) { var ta = b.closest('.toolbar').nextElementSibling; if (b.getAttribute('data-ins') === 'g') return unggahGambar(ta); return sisip(ta, b.getAttribute('data-ins')); }
        var t = e.target.closest('#seg button'); if (t && t.getAttribute('data-t') !== f.tipe) { ambilDom(); f.tipe = t.getAttribute('data-t'); if (f.tipe === 'ESAI' && +f.bobot < 5) f.bobot = 5; kotor = true; gambarEditor(); }
      };
      var p = Q('#plus-opsi'); if (p) p.onclick = function () { ambilDom(); f.jumlah_opsi++; kotor = true; gambarEditor(); };
      var m = Q('#min-opsi'); if (m) m.onclick = function () { ambilDom(); if (f.kunci === HURUF[f.jumlah_opsi - 1]) f.kunci = ''; f.jumlah_opsi--; kotor = true; gambarEditor(); };
      var sv = Q('#simpan'); if (sv) sv.onclick = function () { simpan(this); };
      var d = Q('#dup'); if (d) d.onclick = function () { UI.tombol(this, function () { return API.tulis('soal.duplikat', { id: f.id }).then(function (r) { UI.toast('Soal diduplikat.', 'ok'); return muat(r.id); }); }).catch(UI.galat); };
      var h = Q('#hapus'); if (h) h.onclick = function () { UI.konfirm('Hapus soal ini?', 'Soal nomor ' + (sel + 1) + ' akan dihapus dari paket ujian.', 'Hapus', true).then(function (y) { if (y) API.tulis('soal.hapus', { id: f.id }).then(function () { UI.toast('Soal dihapus.', 'ok'); kotor = false; return muat(); }, UI.galat); }); };
      function geser(arah) { var ids = data.soal.map(function (s) { return s.id; }), i = ids.indexOf(f.id), j = i + arah; if (j < 0 || j >= ids.length) return; var t = ids[i]; ids[i] = ids[j]; ids[j] = t; API.tulis('soal.urut', { id_ujian: idUjian, ids: ids }).then(function () { return muat(f.id); }, UI.galat); }
      var n = Q('#naik'); if (n) n.onclick = function () { geser(-1); }; var tr = Q('#turun'); if (tr) tr.onclick = function () { geser(1); };
    }
    function unggahGambar(ta) {
      var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/jpeg,image/png,image/webp,image/gif';
      var s = ta.selectionStart, e = ta.selectionEnd;
      inp.onchange = function () {
        if (!inp.files[0]) return; UI.toast('Mengunggah gambar…', 'info', 2500);
        UI.gambar(inp.files[0], 1100).then(function (g) { return API.panggil('gambar.unggah', { berkas: { mime: g.mime, data: g.data } }, { tanpaUlang: true, timeout: 60000 }); })
          .then(function (r) { ta.selectionStart = s; ta.selectionEnd = e; sisip(ta, '![gambar](' + r.data.id + ')'); UI.toast('Gambar ditambahkan.', 'ok', 2000); }).catch(UI.galat);
      };
      inp.click();
    }
    function simpan(btn) {
      ambilDom();
      var p = { id_ujian: idUjian, tipe: f.tipe, pertanyaan: f.pertanyaan, bobot: f.bobot };
      if (f.id) p.id = f.id;
      if (f.tipe === 'PG') { p.jumlah_opsi = f.jumlah_opsi; p.opsi = {}; for (var i = 0; i < f.jumlah_opsi; i++) p.opsi[HURUF[i]] = f.opsi[HURUF[i]]; p.kunci = f.kunci; } else p.kunci = f.pedoman;
      UI.tombol(btn, function () { return API.tulis('soal.simpan', p).then(function (r) { kotor = false; UI.toast('Soal disimpan.', 'ok'); return muat(r.id); }); }).catch(UI.galat);
    }
    function pindah(i) {
      function go() { sel = i; f = i >= 0 ? dariSoal(data.soal[i]) : kosongForm(); kotor = false; gambarDaftar(); gambarEditor(); }
      if (kotor) UI.konfirm('Perubahan belum disimpan', 'Pindah soal akan membuang perubahan yang belum disimpan.', 'Buang & pindah', true).then(function (y) { if (y) go(); }); else go();
    }
    function kepalaUjian() {
      var u = data.ujian;
      Q('#kep').innerHTML = '<a class="btn btn-hantu" href="#/bank-soal">← Semua ujian</a><h1 style="font-size:20px">' + E(u.judul) + '</h1>' + pill(u.status) + '<span class="kanan"></span>' + (u.status === 'DRAFT' ? '<button class="btn btn-primer" id="terbit">' + ik('main', 16) + ' Terbitkan ujian</button>' : u.status === 'TERBIT' && !u.terkunci ? '<button class="btn btn-abu" id="draf">Kembalikan ke draf</button>' : '');
      var t = Q('#terbit'); if (t) t.onclick = function () { UI.tombol(this, function () { return API.tulis('ujian.status', { id: u.id, status: 'TERBIT' }).then(function () { UI.toast('Ujian diterbitkan.', 'ok'); return muat(f && f.id); }); }).catch(UI.galat); };
      var d = Q('#draf'); if (d) d.onclick = function () { UI.tombol(this, function () { return API.tulis('ujian.status', { id: u.id, status: 'DRAFT' }).then(function () { return muat(f && f.id); }); }).catch(UI.galat); };
    }
    function muat(pilihId) {
      return API.baca('soal.list', { id_ujian: idUjian }, { fresh: true }).then(function (d) {
        if (!ctx.hidup()) return; data = d; terkunci = !!d.ujian.terkunci;
        var i = pilihId ? d.soal.map(function (s) { return s.id; }).indexOf(pilihId) : -1;
        if (i < 0 && !pilihId) i = d.soal.length ? Math.min(Math.max(sel, 0), d.soal.length - 1) : -1;
        sel = i; f = i >= 0 ? dariSoal(d.soal[i]) : kosongForm(); kotor = false;
        kepalaUjian(); gambarDaftar(); gambarEditor();
        Q('#kunci-info').innerHTML = terkunci ? UI.banner('info', 'Ujian ini sudah dikerjakan siswa, sehingga soal tidak dapat diubah lagi.') : '';
      });
    }
    el.innerHTML = '<div class="hal-kepala" id="kep">' + UI.skel(1, 36) + '</div><div id="kunci-info"></div><div class="editor-grid"><div class="kartu"><div class="baris" style="justify-content:space-between;margin-bottom:10px"><b>Daftar soal</b></div><div class="no-soal" id="ns"></div><button class="btn btn-garis btn-blok" id="baru" style="margin-top:10px">' + ik('plus', 16) + ' Soal baru</button></div><div class="kartu" id="ed">' + UI.skel(5, 40) + '</div><div class="pratinjau" id="pv"></div></div>';
    Q('#baru').onclick = function () { if (!terkunci) pindah(-1); else UI.toast('Soal tidak dapat ditambah karena ujian sudah dikerjakan.', 'warn'); };
    muat().catch(function (e) { if (ctx.hidup()) el.innerHTML = UI.banner('err', E(e.message)) + '<p style="margin-top:12px"><a class="btn btn-abu" href="#/bank-soal">Kembali</a></p>'; });
    window.onbeforeunload = function () { return kotor ? 'Perubahan belum disimpan.' : undefined; };
    var awal = ctx.id; setTimeout(function () { /* bersihkan saat pindah halaman */ }, 0);
    window.addEventListener('hashchange', function lepas() { if (ctx.id !== awal || !ctx.hidup()) { window.onbeforeunload = null; window.removeEventListener('hashchange', lepas); } });
  }
  H['bank-soal'] = { render: function (el, ctx) { return ctx.arg[0] ? editorSoal(el, ctx, ctx.arg[0]) : pilihUjian(el, ctx); } };

  // ───────── Koreksi Esai ─────────
  H.koreksi = {
    render: function (el, ctx) {
      var filter = '', aktif = null;
      el.innerHTML = kepala('Koreksi Esai') + '<div class="grid" style="grid-template-columns:minmax(0,.7fr) minmax(0,1.3fr);gap:16px;align-items:start"><div class="kartu" id="dft">' + UI.skel(4, 50) + '</div><div class="kartu" id="det">' + UI.kosong('Pilih jawaban untuk dikoreksi', 'Daftar di sebelah kiri berisi siswa yang esainya menunggu penilaian.') + '</div></div>';
      function muat(fresh) {
        return Data.baca('koreksi.antrian', filter ? { id_ujian: filter } : {}, function (d) {
          if (!ctx.hidup()) return;
          Q('#dft').innerHTML = '<div class="field" style="margin-bottom:10px"><label for="fl">Ujian</label><select class="input" id="fl"><option value="">Semua ujian (' + d.ujian.reduce(function (a, b) { return a + b.jumlah; }, 0) + ')</option>' + d.ujian.map(function (u) { return '<option value="' + E(u.id) + '"' + (u.id === filter ? ' selected' : '') + '>' + E(u.judul) + ' (' + u.jumlah + ')</option>'; }).join('') + '</select></div>' +
            (d.items.length ? '<div class="kolom rapat">' + d.items.map(function (i) { return '<button type="button" class="daftar-item" data-n="' + E(i.id_nilai) + '" style="width:100%;text-align:left;border:1px solid var(--garis);background:' + (aktif === i.id_nilai ? 'var(--primer-muda)' : '#fff') + '"><div class="avatar">' + E(Fmt.inisial(i.siswa)) + '</div><div style="min-width:0"><div class="tebal">' + E(i.siswa) + '</div><div class="kecil redup">' + E(i.kelas || '—') + ' • ' + E(i.judul) + '</div></div></button>'; }).join('') + '</div>' : UI.kosong('Semua esai sudah dinilai', 'Tidak ada jawaban yang menunggu koreksi.'));
          Q('#fl').onchange = function () { filter = this.value; muat(); };
          QA('[data-n]').forEach(function (b) { b.onclick = function () { buka(b.getAttribute('data-n'), d.items); }; });
        }, { fresh: fresh }).catch(function (e) { if (ctx.hidup()) Q('#dft').innerHTML = UI.banner('err', E(e.message)); });
      }
      function buka(id, items) {
        aktif = id; QA('[data-n]').forEach(function (b) { b.style.background = b.getAttribute('data-n') === id ? 'var(--primer-muda)' : '#fff'; });
        Q('#det').innerHTML = UI.skel(4, 60);
        API.panggil('koreksi.buka', { id_nilai: id }, { tanpaUlang: true }).then(function (r) {
          if (!ctx.hidup()) return; var d = r.data;
          Q('#det').innerHTML = '<div class="kartu-judul"><div><h3>' + E(d.siswa) + '</h3><div class="kecil redup">' + E(d.kelas || '—') + ' • ' + E(d.judul) + '</div></div></div>' +
            d.soal.map(function (s) { return '<div style="border:1px solid var(--garis);border-radius:14px;padding:14px;margin-bottom:14px" data-s="' + E(s.id) + '"><div class="baris" style="justify-content:space-between"><b>Esai ' + s.no + '</b><span class="pill p-abu">Maks ' + Fmt.angka(s.bobot) + ' poin</span></div><div class="em-soal" style="margin:8px 0"></div>' +
              (s.pedoman ? '<div class="banner info">' + ik('info', 18) + '<div><b>Pedoman</b><br>' + E(s.pedoman) + '</div></div>' : '') +
              '<div class="kecil redup" style="margin-top:10px">Jawaban siswa</div><div style="white-space:pre-wrap;background:var(--latar);border-radius:10px;padding:12px;margin-top:4px">' + (s.jawaban ? E(s.jawaban) : '<i class="redup">Tidak dijawab</i>') + '</div>' +
              '<div class="form-grid" style="margin-top:12px">' + Form.field('skor_' + s.id, 'Skor (0–' + Fmt.angka(s.bobot) + ')', { tipe: 'number', nilai: s.skor == null ? '' : s.skor, min: 0, maks: s.bobot }) + Form.field('cat_' + s.id, 'Catatan (opsional)', { nilai: s.catatan, pj: 300 }) + '</div></div>'; }).join('') +
            '<div class="baris"><button class="btn btn-primer" id="sv">' + ik('cek', 16) + ' Simpan & berikutnya</button><button class="btn btn-hantu" id="lw">Lewati</button></div>';
          d.soal.forEach(function (s) { var n = Q('[data-s="' + s.id + '"] .em-soal'); EM.isi(n, s.pertanyaan); });
          function berikut() { var i = items.map(function (x) { return x.id_nilai; }).indexOf(id); return items[i + 1] || items[i - 1] || null; }
          Q('#lw').onclick = function () { var n = berikut(); if (n) buka(n.id_nilai, items); else UI.toast('Tidak ada jawaban lain.', 'info'); };
          Q('#sv').onclick = function () {
            var nilai = {}, salah = false;
            d.soal.forEach(function (s) { var v = Q('[name="skor_' + s.id + '"]').value; if (v === '') { salah = true; return; } nilai[s.id] = { skor: Number(v), catatan: Q('[name="cat_' + s.id + '"]').value.trim() }; });
            if (salah) return UI.toast('Isi skor untuk semua soal esai (boleh 0).', 'warn');
            UI.tombol(this, function () { return API.tulis('koreksi.simpan', { id_nilai: id, nilai: nilai }).then(function (res) { UI.toast('Nilai tersimpan' + (res.status_koreksi === 'SELESAI' ? ' — nilai akhir ' + Fmt.angka(res.nilai) : ''), 'ok'); var n = berikut(); window.segarkanBadge && window.segarkanBadge(); return muat(true).then(function () { if (n) buka(n.id_nilai, items.filter(function (x) { return x.id_nilai !== id; })); else { aktif = null; Q('#det').innerHTML = UI.kosong('Semua esai sudah dinilai', 'Kerja bagus!'); } }); }); }).catch(UI.galat);
          };
        }, function (e) { UI.galat(e); Q('#det').innerHTML = UI.banner('err', E(e.message)); });
      }
      muat();
    }
  };

  // ───────── Monitoring ujian (Guru: pantau + buka blokir; Admin Sekolah: hanya pantau) ─────────
  H.monitor = {
    render: function (el, ctx) {
      var guru = ctx.me.role === 'GURU';
      if (!ctx.arg[0]) {
        el.innerHTML = kepala('Monitoring Ujian') + '<p class="redup" style="margin:-6px 0 14px">Pilih ujian untuk memantau siswa secara langsung: belum ujian, sedang mengerjakan, terblokir, atau selesai.</p><div id="tb">' + UI.skel(3, 56) + '</div>';
        Data.baca('ujian.list', {}, function (l) {
          if (!ctx.hidup()) return; var a = l.filter(function (u) { return u.status !== 'DRAFT'; });
          Tabel(Q('#tb'), { baris: a, caripH: 'Cari ujian…', pp: 12, kolom: [{ k: 'judul', label: 'Ujian', urut: 1, render: function (u) { return '<div class="tebal">' + E(u.judul) + '</div><div class="kecil redup">' + E(u.mapel || '—') + (u.kelas ? ' • ' + E(u.kelas) : '') + (u.nama_guru && !guru ? ' • ' + E(u.nama_guru) : '') + '</div>'; }, teks: function (u) { return u.judul + ' ' + (u.nama_guru || ''); } }, { k: 'jadwal_mulai', label: 'Jadwal', urut: 1, render: function (u) { return '<span class="kecil">' + E(jadwalTeks(u)) + '</span>'; } }, { k: 'peserta', label: 'Mulai/Selesai', render: function (u) { return u.peserta + ' / ' + u.selesai; } }, { k: 'status', label: 'Status', render: function (u) { return pill(u.status); } }],
            aksi: function () { return '<button class="btn btn-primer btn-sm" data-act="pantau">' + ik('mata', 15) + ' Pantau</button>'; }, onAksi: function (x, u) { Router.go('monitor/' + u.id); }, onBaris: function (u) { Router.go('monitor/' + u.id); },
            kosong: UI.kosong('Belum ada ujian yang diterbitkan', 'Terbitkan paket ujian terlebih dahulu di menu Paket Ujian.') });
        }).catch(function (e) { if (ctx.hidup()) Q('#tb').innerHTML = UI.banner('err', E(e.message)); });
        return;
      }
      var id = ctx.arg[0], saring = '', data = null, tAmbil = 0, timer = null, tik = null, sibuk = false;
      el.innerHTML = kepala('Monitoring Ujian', '<a class="btn btn-abu" href="#/monitor">' + ik('kiri', 16) + ' Semua ujian</a>') + '<div id="mon">' + UI.skel(4, 56) + '</div>';
      var LBL = { BELUM: 'Belum ujian', MENGERJAKAN: 'Mengerjakan', TERBLOKIR: 'Terblokir', SELESAI: 'Selesai' };
      function gambar() {
        var d = data, r = d.ringkas, h = '<div class="baris" style="margin-bottom:6px"><div><h2 style="margin:0">' + E(d.ujian.judul) + '</h2><div class="kecil redup">' + E(d.ujian.mapel || '') + (d.ujian.kelas ? ' • Kelas ' + E(d.ujian.kelas) : ' • Semua kelas') + ' • ' + d.ujian.durasi_menit + ' menit' + (d.ujian.ac.aktif ? ' • Anti-cheat: maks ' + d.ujian.ac.maks + ' pelanggaran' : ' • Anti-cheat nonaktif') + '</div></div><span class="kanan kecil redup" id="live"><span class="titik-live"></span> Langsung • diperbarui ' + Fmt.jam(d.waktu) + ' WIB</span></div>';
        h += '<div class="grid g4" style="margin:14px 0">' + [['BELUM', r.belum, 'abu'], ['MENGERJAKAN', r.mengerjakan, 'primer'], ['TERBLOKIR', r.terblokir, 'bahaya'], ['SELESAI', r.selesai, 'ok']].map(function (x) { return '<button class="kartu stat mon-kartu' + (saring === x[0] ? ' aktif' : '') + '" data-s="' + x[0] + '" style="text-align:left;cursor:pointer"><div class="label"><span>' + LBL[x[0]] + '</span></div><div class="angka">' + x[1] + '</div><div class="sub">dari ' + r.total + ' siswa</div></button>'; }).join('') + '</div>';
        h += '<div class="baris" style="margin-bottom:8px"><div class="seg" id="seg-s"><button data-s="" class="' + (!saring ? 'aktif' : '') + '">Semua</button>' + Object.keys(LBL).map(function (k) { return '<button data-s="' + k + '" class="' + (saring === k ? 'aktif' : '') + '">' + LBL[k] + '</button>'; }).join('') + '</div>' + (!guru ? '<span class="kecil redup kanan">Admin sekolah hanya dapat memantau. Pembukaan blokir dilakukan oleh guru.</span>' : '') + '</div><div id="tbm"></div>';
        Q('#mon').innerHTML = h;
        QA('[data-s]', Q('#mon')).forEach(function (b) { b.onclick = function () { saring = b.getAttribute('data-s') === saring ? '' : b.getAttribute('data-s'); gambar(); }; });
        var baris = d.siswa.filter(function (s) { return !saring || s.status === saring; });
        Tabel(Q('#tbm'), { baris: baris, pp: 25, caripH: 'Cari nama siswa…', kolom: [
          { k: 'nama', label: 'Siswa', urut: 1, render: function (s) { return '<div class="tebal">' + E(s.nama) + '</div><div class="kecil redup">' + E(s.kelas || '') + '</div>'; }, teks: function (s) { return s.nama + ' ' + s.kelas; } },
          { k: 'status', label: 'Status', urut: 1, render: function (s) { return pill(s.status, LBL[s.status]); } },
          { k: 'terjawab', label: 'Terjawab', urut: 1, render: function (s) { return s.status === 'BELUM' ? '—' : s.terjawab + ' / ' + s.total_soal; } },
          { k: 'pelanggaran', label: 'Pelanggaran', urut: 1, render: function (s) { if (s.status === 'BELUM') return '—'; var ac = d.ujian.ac, tip = (s.log || []).map(function (l) { return (LABEL_PELANGGARAN[l.j] || l.j) + ' ' + Fmt.jam(l.t); }).join('\n'); return '<span class="' + (s.pelanggaran ? 'tebal' : '') + '" style="' + (s.pelanggaran ? 'color:var(--bahaya,#B71C1C)' : '') + '" title="' + E(tip) + '">' + s.pelanggaran + (ac.aktif ? ' / ' + ac.maks : '') + '</span>' + ((s.log || []).length ? '<div class="kecil redup">' + E(LABEL_PELANGGARAN[s.log[s.log.length - 1].j] || s.log[s.log.length - 1].j) + '</div>' : ''); } },
          { k: 'sisa_ms', label: 'Sisa waktu', render: function (s) { return s.sisa_ms == null ? (s.selesai ? '<span class="kecil redup">' + Fmt.jam(s.selesai) + '</span>' : '—') : '<span class="mono" data-sisa="' + s.sisa_ms + '">' + Fmt.mmss(s.sisa_ms) + '</span>'; } },
          { k: 'nilai', label: 'Nilai', render: function (s) { return s.nilai == null ? '—' : '<b>' + Fmt.angka(s.nilai) + '</b>'; } }],
          aksi: function (s) { return guru && s.status === 'TERBLOKIR' ? '<button class="btn btn-primer btn-sm" data-act="buka">' + ik('gembok', 14) + ' Buka blokir</button>' : ''; },
          onAksi: function (a, s) { bukaBlokir(s); },
          kosong: UI.kosong(saring ? 'Tidak ada siswa berstatus ini' : 'Belum ada siswa', saring ? 'Coba pilih status lain.' : 'Siswa yang berhak mengikuti ujian ini akan tampil di sini.') });
        tAmbil = Date.now();
      }
      function bukaBlokir(s) {
        var d = UI.drawer({ judul: 'Buka blokir — ' + s.nama, isi: '<div class="kolom">' + UI.banner('warn', 'Siswa diblokir setelah <b>' + s.pelanggaran + ' pelanggaran</b>' + ((s.log || []).length ? ' (terakhir: ' + E(LABEL_PELANGGARAN[s.log[s.log.length - 1].j] || '') + ')' : '') + '. Setelah dibuka, hitungan pelanggaran diulang dari 0 dan siswa dapat melanjutkan dengan jawaban yang sudah tersimpan.') + '<div class="kecil redup">Sisa waktu siswa: <b>' + Fmt.mmss(s.sisa_ms || 0) + '</b>. Waktu ujian tetap berjalan selama diblokir.</div>' + Form.field('tambah_menit', 'Tambahan waktu (menit)', { tipe: 'select', opsi: [['0', 'Tanpa tambahan'], ['5', '+5 menit'], ['10', '+10 menit'], ['15', '+15 menit'], ['30', '+30 menit']], nilai: '0', bantuan: 'Opsional, untuk mengganti waktu yang terpakai saat diblokir.' }) + '</div>', kaki: '<button class="btn btn-abu" data-x2>Batal</button><button class="btn btn-primer" id="ya">Buka Blokir</button>' });
        Q('[data-x2]', d.el).onclick = d.tutup;
        Q('#ya', d.el).onclick = function () { var tm = +Q('[name=tambah_menit]', d.el).value; UI.tombol(this, function () { return API.tulis('monitor.buka', { id_ujian: id, id_siswa: s.id, tambah_menit: tm }).then(function () { d.tutup(); UI.toast(s.nama + ' dapat melanjutkan ujian.', 'ok'); ambil(); }); }).catch(UI.galat); };
      }
      function ambil() {
        if (sibuk) return Promise.resolve(); sibuk = true;
        return API.baca('monitor.data', { id_ujian: id }, { langsung: true }).then(function (d) { sibuk = false; if (!ctx.hidup()) return; data = d; gambar(); }, function (e) { sibuk = false; if (!ctx.hidup()) return; if (!data) Q('#mon').innerHTML = UI.banner('err', E(e.message)); else { var l = Q('#live'); if (l) l.innerHTML = 'Gagal memperbarui — mencoba lagi…'; } });
      }
      function jalan() { if (!ctx.hidup()) { clearInterval(timer); clearInterval(tik); return; } if (!document.hidden) ambil(); }
      ambil(); timer = setInterval(jalan, 8000);
      tik = setInterval(function () { if (!ctx.hidup()) { clearInterval(timer); clearInterval(tik); return; } var dt = Date.now() - tAmbil; QA('[data-sisa]').forEach(function (n) { n.textContent = Fmt.mmss(+n.getAttribute('data-sisa') - dt); }); }, 1000);
    }
  };
})();
