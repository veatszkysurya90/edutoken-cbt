(window.EDU_BERKAS = window.EDU_BERKAS || {})['pages-siswa'] = '1.8.0';
/* pages-siswa.js — Ujian Saya, layar pengerjaan ujian (mode fokus), Hasil. */
(function () {
  'use strict';
  var H = window.Halaman, kepala = window.kepalaHalaman;
  // Layar penuh (Fullscreen API). Tidak tersedia di iPhone → pemeriksaan layar penuh dilewati otomatis.
  var FS = {
    didukung: function () { var d = document.documentElement; return !!(d.requestFullscreen || d.webkitRequestFullscreen); },
    aktif: function () { return !!(document.fullscreenElement || document.webkitFullscreenElement); },
    t: 0,
    masuk: function () {
      FS.t = Date.now();
      var d = document.documentElement, f = d.requestFullscreen || d.webkitRequestFullscreen, p;
      if (!f) return Promise.resolve();
      try { p = f.call(d, { navigationUI: 'hide' }); } catch (e) { try { p = f.call(d); } catch (e2) { return Promise.resolve(); } }
      return Promise.resolve(p).then(function () { try { if (navigator.keyboard && navigator.keyboard.lock) navigator.keyboard.lock(['Escape']); } catch (e) { } }, function () { });
    },
    keluar: function () {
      try { if (navigator.keyboard && navigator.keyboard.unlock) navigator.keyboard.unlock(); } catch (e) { }
      try { if (FS.aktif()) (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) { }
    }
  };
  function cincin(n, ukuran) {
    var u = ukuran || 170, d = Math.round(u * 0.75), p = Math.max(0, Math.min(100, Number(n) || 0));
    return '<div class="skor-cincin" style="width:' + u + 'px;height:' + u + 'px;background:conic-gradient(var(--primer) ' + p * 3.6 + 'deg,var(--garis) 0)"><div style="width:' + d + 'px;height:' + d + 'px"><span><b style="font-size:' + Math.round(u * 0.22) + 'px">' + Fmt.angka(n) + '</b><span class="kecil redup">Nilai</span></span></div></div>';
  }

  // ───────── Ujian Saya ─────────
  H['ujian-saya'] = {
    render: function (el, ctx) {
      el.innerHTML = kepala('Ujian Saya') + '<div id="blk"></div><div id="tk"></div><div id="dft">' + UI.skel(3, 90) + '</div>';
      var tungguTimer = null, blokSebelum = {};
      function mulai(u, btn) {
        var kode = (Q('#kode') ? Q('#kode').value : '').trim().toUpperCase(), lanjut = u.saya === 'BERJALAN' || u.saya === 'TERBLOKIR', ulang = u.saya === 'ULANG';
        if (ulang) try { sessionStorage.removeItem('edu_j_' + u.id); } catch (e) { }
        var tanya = lanjut ? Promise.resolve(true) : ulang ? UI.konfirm('Mulai ujian ulang?', 'Guru mengizinkan Anda mengerjakan ulang "' + E(u.judul) + '" (' + u.durasi_menit + ' menit, ' + u.jumlah_soal + ' soal). Ujian ulang <b>tidak memakai token</b>. Jawaban sebelumnya tidak dibawa, dan nilai ujian ulang menggantikan nilai sebelumnya.', 'Mulai ujian ulang') : UI.konfirm('Mulai ujian sekarang?', 'Ujian "' + E(u.judul) + '" berdurasi ' + u.durasi_menit + ' menit dengan ' + u.jumlah_soal + ' soal. Memulai ujian memakai <b>1 token</b>' + (kode ? ' (kode ' + E(kode) + ')' : ' milik Anda') + ' dan timer langsung berjalan.', 'Mulai ujian');
        tanya.then(function (y) {
          if (!y) return;
          if (u.fs) FS.masuk();                                    // wajib dipanggil langsung dari klik pengguna
          UI.tombol(btn, function () {
            var jan = lanjut ? API.panggil('ujian.soal', { id_ujian: u.id }, { tanpaUlang: true, timeout: 30000 }).then(function (r) { return r.data; }) : API.tulis('ujian.mulai', { id_ujian: u.id, kode_token: kode }, { timeout: 40000 });
            return jan.then(function (p) { window.__paketUjian = p; window.segarkanBadge && window.segarkanBadge(); Router.go('ujian/' + u.id); });
          }).catch(function (e) {
            FS.keluar();
            if (e.code === 'TOKEN_HABIS') UI.toast('Anda belum punya token. Minta admin sekolah membagikan token, atau masukkan kode token dari sekolah.', 'warn', 7000);
            else UI.galat(e);
            if (['WAKTU_HABIS', 'SELESAI', 'BERAKHIR', 'BELUM_DIBUKA'].indexOf(e.code) >= 0) muat();
          });
        });
      }
      function infoBlokir() {
        var b = null; try { b = JSON.parse(sessionStorage.getItem('edu_blokir') || 'null'); } catch (e) { }
        return b;
      }
      function muat() {
        clearTimeout(tungguTimer);
        API.panggil('ujian.saya', {}, { tanpaUlang: true }).then(function (r) {
          if (!ctx.hidup()) return; var d = r.data;
          // Ujian yang diblokir: siswa menunggu di halaman ini; status diperiksa otomatis sampai guru membuka blokir
          var adaBlok = d.ujian.some(function (u) { return u.saya === 'TERBLOKIR'; }), bk = infoBlokir();
          d.ujian.forEach(function (u) { if (blokSebelum[u.id] && u.saya === 'BERJALAN') UI.toast('Guru telah membuka blokir "' + u.judul + '". Silakan lanjutkan ujian.', 'ok', 8000); blokSebelum[u.id] = u.saya === 'TERBLOKIR'; });
          if (bk && !d.ujian.some(function (u) { return u.id === bk.id && u.saya === 'TERBLOKIR'; })) { try { sessionStorage.removeItem('edu_blokir'); } catch (e) { } bk = null; }
          var bl = d.ujian.filter(function (u) { return u.saya === 'TERBLOKIR'; });
          Q('#blk').innerHTML = bl.length ? '<div class="banner-blokir" role="alert"><div class="bb-ikon">' + ik('gembok', 26) + '</div><div style="flex:1;min-width:0"><b>' + (bl.length === 1 ? 'Ujian "' + E(bl[0].judul) + '" diblokir' : bl.length + ' ujian diblokir') + '</b><div class="kecil">Batas pelanggaran tercapai' + (bl.length === 1 && bl[0].ac_maks ? ' (' + bl[0].pelanggaran + ' dari ' + bl[0].ac_maks + ')' : '') + '. Hubungi guru atau pengawas untuk membuka blokir. Waktu ujian tetap berjalan. Halaman ini memeriksa status otomatis, dan tombol <b>Lanjutkan ujian</b> aktif setelah blokir dibuka.</div></div><span class="spin spin-merah" aria-hidden="true"></span></div>' : '';
          if (adaBlok) tungguTimer = setTimeout(function () { if (ctx.hidup()) muat(); }, 7000);
          Q('#tk').innerHTML = '<div class="kartu" style="margin-bottom:16px"><div class="baris" style="justify-content:space-between;align-items:flex-end"><div class="baris" style="gap:14px"><div class="stat-ikon" style="width:48px;height:48px;border-radius:14px;background:var(--primer-muda);color:var(--primer);display:grid;place-items:center">' + ik('token', 24) + '</div><div><div class="kecil redup">Token saya</div><div style="font-size:26px;font-weight:700;line-height:1.1">' + d.token_tersedia + ' <span class="kecil redup" style="font-weight:500">tersedia</span></div></div></div>' +
            '<div class="field" style="min-width:260px;flex:1;max-width:380px"><label for="kode">Kode token dari sekolah (opsional)</label><input class="input" id="kode" placeholder="XXXX-XXXX-XXXX" autocomplete="off" style="font-family:ui-monospace,Menlo,monospace;letter-spacing:.08em;text-transform:uppercase" maxlength="14"></div><div class="kecil redup" style="max-width:240px">Token dibagikan oleh admin sekolah Anda. Ujian dikerjakan dalam layar penuh.</div></div></div>';
          Q('#dft').innerHTML = d.ujian.length ? '<div class="grid g3">' + d.ujian.map(function (u, i) {
            var btn, info = '';
            if (u.saya === 'SELESAI') btn = '<a class="btn btn-abu btn-blok" href="#/hasil">' + ik('piala', 16) + ' Lihat hasil</a>';
            else if (u.saya === 'BERJALAN') btn = '<button class="btn btn-primer btn-blok" data-i="' + i + '">' + ik('main', 16) + ' Lanjutkan ujian</button>';
            else if (u.saya === 'TERBLOKIR') { btn = '<button class="btn btn-garis btn-blok" disabled>' + ik('gembok', 16) + ' Menunggu guru membuka blokir</button>'; info = (u.ac_maks ? 'Pelanggaran ' + u.pelanggaran + '/' + u.ac_maks + ' • ' : '') + 'Sisa waktu ' + Fmt.mmss(u.sisa_ms || 0); }
            else if (u.saya === 'ULANG') { btn = '<button class="btn btn-primer btn-blok" data-i="' + i + '">' + ik('main', 16) + ' Mulai ujian ulang</button>'; info = 'Diizinkan guru • tanpa token'; }
            else if (u.waktu === 'BELUM') { btn = '<button class="btn btn-abu btn-blok" disabled>Belum dibuka</button>'; info = 'Dibuka ' + Fmt.tgl(u.jadwal_mulai); }
            else if (u.waktu === 'BERAKHIR') btn = '<button class="btn btn-abu btn-blok" disabled>Jadwal berakhir</button>';
            else btn = '<button class="btn btn-primer btn-blok" data-i="' + i + '">' + ik('main', 16) + ' Mulai ujian</button>';
            return '<div class="kartu"><div class="baris" style="justify-content:space-between"><b style="min-width:0">' + E(u.judul) + '</b>' + (u.saya === 'SELESAI' ? pill('SELESAI') : u.saya === 'ULANG' ? pill('BUKA', 'Ujian ulang') : u.saya === 'BERJALAN' ? pill('BERJALAN') : u.saya === 'TERBLOKIR' ? pill('TERBLOKIR') : u.waktu === 'BUKA' ? pill('BUKA') : u.waktu === 'BELUM' ? pill('DRAFT', 'Belum dibuka') : pill('BERAKHIR')) + '</div>' +
              '<div class="redup kecil" style="margin:4px 0 12px">' + E(u.mapel || '—') + (u.nama_guru ? ' • ' + E(u.nama_guru) : '') + '</div><div class="baris" style="margin-bottom:12px"><span class="pill p-info">' + ik('jam', 13) + ' ' + u.durasi_menit + ' menit</span><span class="pill p-abu">' + u.jumlah_soal + ' soal</span></div>' +
              '<div class="kecil redup" style="margin-bottom:12px;min-height:18px">' + (info || (u.jadwal_selesai ? 'Ditutup ' + Fmt.tgl(u.jadwal_selesai) : 'Tanpa batas jadwal')) + '</div>' + btn + '</div>';
          }).join('') + '</div>' : UI.kosong('Belum ada ujian untuk Anda', 'Ujian akan muncul di sini setelah guru menerbitkannya untuk kelas Anda.');
          QA('#dft [data-i]').forEach(function (b) { b.onclick = function () { mulai(d.ujian[+b.getAttribute('data-i')], b); }; });
        }, function (e) { if (ctx.hidup()) Q('#dft').innerHTML = UI.banner('err', E(e.message)); });
      }
      muat();
    }
  };

  // ───────── Hasil ─────────
  H.hasil = {
    render: function (el, ctx) {
      el.innerHTML = kepala('Hasil Ujian') + '<div id="hs">' + UI.skel(3, 120) + '</div>';
      Data.baca('hasil.saya', {}, function (d) {
        if (!ctx.hidup()) return;
        Q('#hs').innerHTML = d.length ? '<div class="grid g3">' + d.map(function (h) {
          return '<div class="kartu tengah"><div class="tebal">' + E(h.judul) + '</div><div class="kecil redup" style="margin-bottom:14px">' + E(h.mapel || '—') + ' • ' + Fmt.tgl(h.waktu_selesai) + '</div>' +
            (h.tampil ? cincin(h.nilai, 140) + '<div class="baris" style="justify-content:center;margin-top:14px"><span class="pill p-ok">Pilihan ganda ' + Fmt.angka(h.skor_pg) + '</span><span class="pill p-info">Esai ' + Fmt.angka(h.skor_esai) + '</span></div><div class="kecil redup" style="margin-top:8px">Skor ' + Fmt.angka(h.skor_total) + ' dari ' + Fmt.angka(h.maks) + '</div>'
              : '<div style="padding:22px 0;color:var(--teks2)">' + ik('gembok', 36) + '<div class="tebal" style="margin-top:8px;color:var(--teks)">' + (h.menunggu_koreksi ? 'Menunggu koreksi esai' : 'Nilai belum ditampilkan') + '</div><div class="kecil">' + (h.menunggu_koreksi ? 'Guru sedang memeriksa jawaban esai Anda.' : 'Guru akan menampilkan hasil ujian ini nanti.') + '</div></div>') + '</div>';
        }).join('') + '</div>' : UI.kosong('Belum ada hasil ujian', 'Hasil muncul di sini setelah Anda mengumpulkan ujian.', '<p style="margin-top:12px"><a class="btn btn-primer" href="#/ujian-saya">Ke Ujian Saya</a></p>');
      }).catch(function (e) { if (ctx.hidup()) Q('#hs').innerHTML = UI.banner('err', E(e.message)); });
    }
  };

  // ───────── Layar ujian (mode fokus) ─────────
  H.ujian = {
    polos: true,
    render: function (el, ctx) {
      var id = ctx.arg[0], PRATINJAU = ctx.arg[1] === 'pratinjau', S = { pratinjau: PRATINJAU, p: null, j: {}, r: {}, i: 0, offset: 0, dirty: false, jalan: false, selesai: false, offline: false, terakhir: 0, mengumpulkan: false, ac: null, v: 0, blok: false, blokTimer: null, gerbang: false, tahan: false, fsOk: true, lastV: 0, gagalFs: 0, memulihkan: false }, timers = [], kunciLokal = 'edu_j_' + id;
      function lokalSimpan() { if (S.pratinjau) return; try { sessionStorage.setItem(kunciLokal, JSON.stringify({ j: S.j, r: S.r, pc: (S.p && S.p.percobaan) || 1 })); } catch (e) { } }
      function lokalBaca() { if (S.pratinjau) return null; try { var lk = JSON.parse(sessionStorage.getItem(kunciLokal) || 'null'); return lk && (lk.pc || 1) === ((S.p && S.p.percobaan) || 1) ? lk : null; } catch (e) { return null; } }
      function bersih() { timers.forEach(clearInterval); timers = []; window.onbeforeunload = null; document.removeEventListener('keydown', tombol); document.removeEventListener('visibilitychange', terlihat); window.removeEventListener('online', simpan); window.removeEventListener('hashchange', cekPindah); document.removeEventListener('fullscreenchange', fsBerubah); document.removeEventListener('webkitfullscreenchange', fsBerubah); window.removeEventListener('blur', jendelaBlur); ['contextmenu', 'copy', 'cut', 'paste', 'dragstart'].forEach(function (ev) { document.removeEventListener(ev, cegah); }); var t = Q('#ac-tirai'); if (t) t.remove(); }
      function cekPindah() {
        if (ctx.hidup()) return;
        if (!S.selesai && !S.blok && S.ac && S.ac.aktif && S.p) { try { sessionStorage.setItem('edu_ac_' + id, 'lainnya'); } catch (e) { } bersih(); location.hash = '#/ujian/' + id; return; }   // meninggalkan halaman ujian = pelanggaran
        bersih();
      }
      function galatAwal(e) {
        if (S.pratinjau) { el.innerHTML = '<div class="login-kanan" style="min-height:100vh"><div class="login-kartu tengah">' + ik('awas', 40) + '<h2 style="margin:10px 0">Pratinjau tidak dapat dibuka</h2><p class="redup">' + E(e.message) + '</p><p style="margin-top:16px"><a class="btn btn-primer" href="#/bank-soal/' + E(id) + '">Kembali ke Bank Soal</a></p></div></div>'; return; }
        el.innerHTML = '<div class="login-kanan" style="min-height:100vh"><div class="login-kartu tengah">' + ik(e.code === 'SELESAI' || e.code === 'WAKTU_HABIS' ? 'ok' : 'awas', 40) + '<h2 style="margin:10px 0">' + (e.code === 'WAKTU_HABIS' ? 'Waktu ujian habis' : e.code === 'SELESAI' ? 'Ujian sudah dikumpulkan' : 'Ujian tidak dapat dibuka') + '</h2><p class="redup">' + E(e.message) + '</p><p style="margin-top:16px"><a class="btn btn-primer" href="#/ujian-saya">Kembali ke Ujian Saya</a></p></div></div>';
      }
      function mulaiDengan(p) {
        S.p = p; S.offset = p.now - Date.now(); S.j = Object.assign({}, p.jawaban); S.r = Object.assign({}, p.ragu);
        if (p.terblokir) { S.ac = p.ac; S.v = p.pelanggaran || 0; return tampilBlokir(); }      // diblokir: kembali ke Ujian Saya
        var lk = lokalBaca(); if (lk) { Object.keys(lk.j || {}).forEach(function (k) { if (lk.j[k] !== S.j[k]) { S.j[k] = lk.j[k]; S.dirty = true; } }); Object.keys(lk.r || {}).forEach(function (k) { if (lk.r[k] !== S.r[k]) { S.r[k] = lk.r[k]; S.dirty = true; } }); }
        gambarKerangka(); acInit(); if (S.blok) tampilBlokir(); else { tampilSoal(0); tampilNav(); } tick();
        timers.push(setInterval(tick, 1000)); timers.push(setInterval(function () { if (S.dirty) simpan(); }, 8000));
        document.addEventListener('keydown', tombol); document.addEventListener('visibilitychange', terlihat); window.addEventListener('online', simpan); window.addEventListener('hashchange', cekPindah);
        window.onbeforeunload = S.pratinjau ? null : function () { return S.selesai ? undefined : 'Ujian sedang berlangsung. Yakin ingin meninggalkan halaman?'; };
        if (S.dirty) simpan();
      }
      function terlihat() { if (document.hidden) { if (S.ac && S.ac.aktif && S.ac.tab && !S.selesai && !S.blok && !S.gerbang) lapor('pindah_tab'); } else { tick(); if (S.dirty && !S.blok) simpan(); } }
      function sisa() { return S.p.batas - (Date.now() + S.offset); }
      function tick() {
        if (S.selesai) return; var s = sisa(), t = Q('#tm'), bs = Q('#bk-sisa'); if (bs) bs.textContent = Fmt.mmss(Math.max(0, s)); if (S.blok && s <= 0) { var bi = Q('#bk-info'); if (bi) bi.textContent = 'Waktu ujian habis. Jawaban Anda yang tersimpan akan dinilai otomatis oleh sistem.'; } if (!t) return;
        t.textContent = Fmt.mmss(s); t.classList.toggle('mepet', s < 5 * 60000);
        if (s <= 0 && !S.mengumpulkan && !S.blok) { UI.toast('Waktu habis. Jawaban Anda dikumpulkan otomatis.', 'warn', 6000); kumpul(true); }
      }
      function setStatus(teks, tipe) { var s = Q('#ss'); if (!s) return; s.className = 'status-simpan ' + (tipe || 'ok'); s.innerHTML = ik(tipe === 'off' ? 'awas' : 'ok', 14) + '<span>' + E(teks) + '</span>'; }
      function simpan() {
        if (S.pratinjau) { S.dirty = false; setStatus('Pratinjau — jawaban tidak disimpan', 'ok'); return Promise.resolve(); }
        if (S.jalan || S.selesai || S.mengumpulkan) return Promise.resolve();
        S.jalan = true; S.dirty = false; var j = Object.assign({}, S.j), r = Object.assign({}, S.r);
        setStatus('Menyimpan…', 'ok');
        return API.panggil('ujian.jawab', { id_ujian: id, jawaban: j, ragu: r }, { tanpaUlang: true, timeout: 15000 }).then(function (res) {
          S.jalan = false; S.offline = false; S.terakhir = Date.now();
          setStatus('Jawaban tersimpan ' + Fmt.jam(Date.now()), 'ok');
          if (res.data && res.data.terblokir && !S.blok) return tampilBlokir();
          if (res.data && res.data.selesai && !S.mengumpulkan) kumpul(true);
        }, function (e) { S.jalan = false; S.dirty = true; S.offline = true; setStatus('Offline — jawaban dikirim ulang otomatis', 'off'); });
      }
      var simpanTunda = debounce(simpan, 2500);
      function ubah() { S.dirty = true; lokalSimpan(); simpanTunda(); tampilNav(); }
      // Soal yang belum dijawab (indeks). Tombol Kumpulkan terkunci selama masih ada (pengumpulan otomatis saat waktu habis tetap berjalan).
      function belumDijawab() { var b = []; S.p.soal.forEach(function (s, i) { var v = S.j[s.id]; if (v === undefined || v === null || String(v).trim() === '') b.push(i); }); return b; }
      function updKumpul() {
        var k = Q('#kumpul'); if (!k || S.mengumpulkan) return; var b = belumDijawab().length;
        k.classList.toggle('btn-terkunci', b > 0); k.setAttribute('aria-disabled', b > 0 ? 'true' : 'false');
        k.title = b > 0 ? b + ' soal belum dijawab. Klik untuk menuju soal yang belum dijawab.' : 'Kumpulkan jawaban';
      }
      function gambarKerangka() {
        S.wKini = '';
        var bar = S.pratinjau ? '<div class="pratinjau-bar" role="note">' + ik('mata', 16) + '<span><b>Mode pratinjau guru</b> — tampilan sama dengan yang dilihat siswa. Jawaban tidak disimpan dan tidak memakai token.' + (S.p.acak && (S.p.acak.soal || S.p.acak.opsi) ? ' Untuk siswa, urutan ' + (S.p.acak.soal && S.p.acak.opsi ? 'soal dan opsi' : S.p.acak.soal ? 'soal' : 'opsi') + ' akan diacak.' : '') + (S.p.ac_asli && S.p.ac_asli.aktif ? ' Anti-curang tidak aktif di pratinjau.' : '') + '</span><button class="btn btn-sm btn-garis" id="tutup-pv">Tutup pratinjau</button></div>' : '';
        el.innerHTML = '<div class="ujian-shell">' + bar + '<header class="ujian-atas"><div style="min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + E(S.p.ujian.judul) + '</b><div class="kecil redup">' + E(S.p.ujian.mapel || '') + '</div></div><span class="kanan"></span><span class="pill p-abu sembunyi" id="ac-chip"></span><div class="status-simpan ok" id="ss"></div><div class="timer" id="tm" role="timer" aria-label="Sisa waktu">--:--</div><button class="btn btn-primer" id="kumpul">Kumpulkan</button></header>' +
          '<div class="ujian-isi" id="ui"><section class="kartu" id="soal"><div class="soal-dua" id="sd"><div class="wacana-pane sembunyi" id="wp" tabindex="0" aria-label="Teks bacaan"><div class="wacana-label" id="wp-lab"></div><div class="wacana-teks" id="wp-isi"></div></div><div id="qp" style="min-width:0"></div></div></section><aside><div class="kartu sticky-kanan"><h3 style="margin-bottom:10px">Navigasi soal</h3><div class="nav-soal" id="nav"></div><div class="kecil redup kolom rapat" style="margin-top:14px"><span><i style="display:inline-block;width:12px;height:12px;border-radius:4px;background:var(--primer);vertical-align:middle"></i> Terjawab</span><span><i style="display:inline-block;width:12px;height:12px;border-radius:4px;background:var(--warn);vertical-align:middle"></i> Ragu-ragu</span><span><i style="display:inline-block;width:12px;height:12px;border-radius:4px;border:1.5px solid var(--garis);vertical-align:middle"></i> Belum dijawab</span></div></div></aside></div></div>';
        Q('#kumpul').onclick = function () {
          var b = belumDijawab();
          if (b.length) { UI.toast('Masih ada ' + b.length + ' soal belum dijawab (nomor ' + Fmt.rentang(b.map(function (i) { return i + 1; })) + '). Jawab semua soal sebelum mengumpulkan.', 'warn', 6000); return tampilSoal(b[0]); }
          kumpul(false);
        };
        setStatus(S.pratinjau ? 'Pratinjau — jawaban tidak disimpan' : 'Jawaban akan tersimpan otomatis', 'ok');
        var tp = Q('#tutup-pv'); if (tp) tp.onclick = function () { S.selesai = true; bersih(); Router.go('bank-soal/' + id); };
      }
      function tampilNav() {
        var h = ''; S.p.soal.forEach(function (s, i) { var c = (S.r[s.id] ? 'ragu' : S.j[s.id] ? 'jawab' : '') + (i === S.i ? ' kini' : ''); h += '<button type="button" class="' + c + '" data-i="' + i + '" aria-label="Soal ' + (i + 1) + '">' + (i + 1) + '</button>'; });
        var n = Q('#nav'); if (!n) return; n.innerHTML = h; QA('button', n).forEach(function (b) { b.onclick = function () { tampilSoal(+b.getAttribute('data-i')); }; }); updKumpul();
      }
      // Wacana di kiri, pertanyaan di kanan. Jika soal berikutnya memakai wacana yang sama, panel wacana TIDAK digambar ulang
      // (posisi gulir siswa tetap); hanya pertanyaan yang berganti. Soal tanpa wacana tampil satu layar.
      function tampilWacana(s) {
        var w = s.w && S.p.wacana && S.p.wacana[s.w] ? s.w : '', wp = Q('#wp'), ada = !!w;
        Q('#sd').classList.toggle('ada', ada); Q('#ui').classList.toggle('ada-wacana', ada); wp.classList.toggle('sembunyi', !ada);
        if (!ada) { S.wKini = ''; return; }
        if (S.wKini === w) return;
        var no = []; S.p.soal.forEach(function (x, k) { if (x.w === w) no.push(k + 1); });
        Q('#wp-lab').innerHTML = ik('buku', 16) + '<span>Teks untuk soal nomor ' + E(Fmt.rentang(no)) + '</span>';
        EM.isi(Q('#wp-isi'), S.p.wacana[w].isi); wp.scrollTop = 0; S.wKini = w;
      }
      function tampilSoal(i) {
        S.i = Math.max(0, Math.min(S.p.soal.length - 1, i)); var s = S.p.soal[S.i], box = Q('#qp'), n = S.p.soal.length;
        tampilWacana(s);
        var h = '<div class="baris" style="justify-content:space-between;margin-bottom:12px"><b>Soal ' + (S.i + 1) + ' <span class="redup" style="font-weight:500">dari ' + n + '</span></b><span class="pill p-abu">' + Fmt.angka(s.bobot) + ' poin</span></div><div id="q" style="font-size:16px"></div>';
        if (s.tipe === 'PG') s.opsi.forEach(function (o) { h += '<button type="button" class="opsi-ujian' + (S.j[s.id] === o.k ? ' pilih' : '') + '" data-k="' + E(o.k) + '" aria-pressed="' + (S.j[s.id] === o.k) + '"><span class="huruf">' + E(o.l) + '</span><div style="flex:1;min-width:0" data-o="' + E(o.k) + '"></div></button>'; });
        else h += '<div class="field" style="margin-top:14px"><label for="es">Jawaban Anda</label><textarea class="input" id="es" rows="9" maxlength="5000" placeholder="Tulis jawaban Anda di sini…">' + E(S.j[s.id] || '') + '</textarea><div class="bantuan" id="cnt">' + (S.j[s.id] || '').length + ' / 5000 karakter</div></div>';
        h += '<div class="baris" style="justify-content:space-between;margin-top:20px;border-top:1px solid var(--garis);padding-top:16px"><button class="btn btn-abu" id="prev"' + (S.i === 0 ? ' disabled' : '') + '>' + ik('kiri', 16) + ' Sebelumnya</button><button class="btn ' + (S.r[s.id] ? 'btn-ok' : 'btn-garis') + '" id="ragu" style="' + (S.r[s.id] ? 'background:var(--warn);color:#fff;border-color:var(--warn)' : '') + '">' + ik('bendera', 16) + ' ' + (S.r[s.id] ? 'Ragu-ragu ✓' : 'Ragu-ragu') + '</button><button class="btn btn-primer" id="next"' + (S.i === n - 1 ? ' disabled' : '') + '>Selanjutnya ' + ik('kanan', 16) + '</button></div>';
        box.innerHTML = h; EM.isi(Q('#q', box), s.pertanyaan);
        if (s.tipe === 'PG') { s.opsi.forEach(function (o) { EM.isi(Q('[data-o="' + o.k + '"]', box), o.t); });
          QA('.opsi-ujian', box).forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-k'); S.j[s.id] = S.j[s.id] === k ? '' : k; ubah(); tampilSoal(S.i); }; }); }
        else { var ta = Q('#es', box); ta.oninput = function () { S.j[s.id] = ta.value; Q('#cnt').textContent = ta.value.length + ' / 5000 karakter'; ubah(); }; }
        Q('#prev', box).onclick = function () { tampilSoal(S.i - 1); }; Q('#next', box).onclick = function () { tampilSoal(S.i + 1); };
        Q('#ragu', box).onclick = function () { S.r[s.id] = S.r[s.id] ? 0 : 1; ubah(); tampilSoal(S.i); };
        tampilNav(); window.scrollTo(0, 0);
      }
      function tombol(e) {
        var t = e.target.tagName; if (t === 'TEXTAREA' || t === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey || S.selesai) return;
        if (e.key === 'ArrowRight') tampilSoal(S.i + 1); else if (e.key === 'ArrowLeft') tampilSoal(S.i - 1);
        else if (/^[a-e]$/i.test(e.key)) { var s = S.p.soal[S.i]; if (s.tipe !== 'PG') return; var o = s.opsi.filter(function (x) { return x.l === e.key.toUpperCase(); })[0]; if (o) { S.j[s.id] = S.j[s.id] === o.k ? '' : o.k; ubah(); tampilSoal(S.i); } }
      }
      function tampilHasil(d) {
        S.selesai = true; bersih(); FS.keluar(); try { sessionStorage.removeItem(kunciLokal); } catch (e) { } delete window.__paketUjian;
        el.innerHTML = '<div class="login-kanan" style="min-height:100vh"><div class="login-kartu tengah"><div style="color:var(--ok)">' + ik('ok', 52) + '</div><h1 style="font-size:24px;margin:10px 0 4px">Ujian dikumpulkan</h1><p class="redup">Terima kasih, jawaban Anda sudah tersimpan.</p>' +
          (d.tampil ? '<div style="margin:18px 0">' + cincin(d.nilai, 150) + '</div>' : '<div class="banner info" style="margin:18px 0;text-align:left">' + ik('info', 18) + '<div>' + (d.menunggu_koreksi ? 'Jawaban esai Anda akan dikoreksi guru. Nilai akan muncul di menu Hasil.' : 'Nilai akan ditampilkan sesuai pengaturan guru di menu Hasil.') + '</div></div>') +
          '<div class="baris" style="justify-content:center"><a class="btn btn-primer" href="#/hasil">Lihat Hasil</a><a class="btn btn-abu" href="#/dasbor">Ke Dasbor</a></div></div></div>';
      }
      function selesaiPratinjau(auto) {
        var b = belumDijawab().length, n = S.p.soal.length; S.selesai = true; bersih();
        el.innerHTML = '<div class="login-kanan" style="min-height:100vh"><div class="login-kartu tengah"><div style="color:var(--info,#3B82F6)">' + ik('mata', 48) + '</div><h1 style="font-size:24px;margin:10px 0 4px">Pratinjau selesai</h1><p class="redup">' + (auto ? 'Waktu pratinjau habis. ' : '') + 'Di ujian sungguhan, pada tahap ini jawaban siswa dikumpulkan dan dinilai. Pratinjau tidak menyimpan apa pun.</p><p class="kecil redup" style="margin-top:8px">Terjawab ' + (n - b) + ' dari ' + n + ' soal.</p><div class="baris" style="justify-content:center;margin-top:18px"><a class="btn btn-primer" href="#/bank-soal/' + E(id) + '">Kembali ke Bank Soal</a><button class="btn btn-abu" id="ulang-pv">Ulangi pratinjau</button></div></div></div>';
        Q('#ulang-pv').onclick = function () { location.reload(); };
      }
      function kumpul(auto) {
        if (S.selesai || S.mengumpulkan) return;
        if (S.pratinjau) { if (auto) return selesaiPratinjau(true); return UI.konfirm('Kumpulkan ujian?', 'Ini pratinjau: siswa akan melihat konfirmasi seperti ini sebelum mengumpulkan. Jawaban pratinjau tidak disimpan.', 'Selesai pratinjau').then(function (y) { if (y) selesaiPratinjau(false); }); }
        var belum = S.p.soal.filter(function (s) { return !S.j[s.id]; }).length, ragu = S.p.soal.filter(function (s) { return S.r[s.id]; }).length, n = S.p.soal.length;
        var tanya = auto ? Promise.resolve(true) : UI.konfirm('Kumpulkan ujian?', 'Terjawab <b>' + (n - belum) + '</b> dari ' + n + ' soal' + (belum ? ', <b>' + belum + '</b> belum dijawab' : '') + (ragu ? ', ' + ragu + ' ditandai ragu-ragu' : '') + '. Setelah dikumpulkan, jawaban tidak dapat diubah.', 'Kumpulkan sekarang');
        tanya.then(function (y) {
          if (!y) return; S.mengumpulkan = true; var btn = Q('#kumpul'); if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spin"></span>'; }
          var coba = 0;
          function kirim() {
            return API.tulis('ujian.kumpul', { id_ujian: id, jawaban: S.j, ragu: S.r }, { timeout: 60000 }).then(tampilHasil, function (e) {
              if (e.code === 'SELESAI') return tampilHasil({ tampil: false });
              if (e.jaringan && ++coba < (auto ? 8 : 2)) return jeda(1500 * coba).then(kirim);
              S.mengumpulkan = false; if (btn) { btn.disabled = false; btn.innerHTML = 'Kumpulkan'; }
              setStatus(e.jaringan ? 'Gagal mengirim — periksa koneksi lalu tekan Kumpulkan lagi' : e.message, 'off'); UI.galat(e);
              if (auto && e.jaringan) setTimeout(function () { kumpul(true); }, 5000);
            });
          }
          kirim();
        });
      }
      // ───────── Anti-cheat (layar penuh, pindah tab, blokir) ─────────
      var JUDUL_PELANGGARAN = { keluar_fullscreen: 'Anda keluar dari mode layar penuh.', pindah_tab: 'Anda berpindah tab atau jendela.', jendela_blur: 'Jendela ujian kehilangan fokus.', lainnya: 'Anda meninggalkan halaman ujian.' };
      function tirai(html) {
        var t = Q('#ac-tirai'); if (t) t.remove();
        var d = document.createElement('div'); d.id = 'ac-tirai'; d.className = 'ac-tirai'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true'); d.innerHTML = html; document.body.appendChild(d);
        var sh = Q('.ujian-shell'); if (sh) sh.classList.add('ac-sembunyi'); return d;
      }
      function tutupTirai() { var t = Q('#ac-tirai'); if (t) t.remove(); var sh = Q('.ujian-shell'); if (sh) sh.classList.remove('ac-sembunyi'); S.tahan = false; S.gerbang = false; }
      function updChip() { var c = Q('#ac-chip'); if (!c) return; if (!S.ac || !S.ac.aktif) { c.classList.add('sembunyi'); return; } c.classList.remove('sembunyi'); c.textContent = 'Pelanggaran ' + S.v + '/' + S.ac.maks; c.className = 'pill ' + (S.v ? 'p-warn' : 'p-abu'); }
      function masukFs(lanjut) {
        FS.masuk().then(function () {
          if (FS.aktif()) return lanjut();
          S.gagalFs++;
          if (S.gagalFs >= 2) { S.fsOk = false; UI.toast('Browser menolak layar penuh. Pemeriksaan layar penuh dinonaktifkan; deteksi pindah tab tetap berjalan.', 'warn', 8000); return lanjut(); }
          UI.toast('Layar penuh belum aktif. Tekan tombol sekali lagi.', 'warn');
        });
      }
      function acInit() {
        S.ac = S.p.ac || { aktif: false, maks: 3, fullscreen: false, tab: false, pesan: '' };
        S.v = S.p.pelanggaran || 0; S.blok = !!S.p.terblokir; S.fsOk = FS.didukung();
        updChip();
        if (!S.ac.aktif) return;
        document.addEventListener('fullscreenchange', fsBerubah); document.addEventListener('webkitfullscreenchange', fsBerubah); window.addEventListener('blur', jendelaBlur);
        ['contextmenu', 'copy', 'cut', 'paste', 'dragstart'].forEach(function (ev) { document.addEventListener(ev, cegah); });
        var sh = Q('.ujian-shell'); if (sh) sh.classList.add('ujian-aman');
        var tertunda = null; try { tertunda = sessionStorage.getItem('edu_ac_' + id); sessionStorage.removeItem('edu_ac_' + id); } catch (e) { }
        function perluGerbang() { return !S.selesai && !S.blok && S.ac.fullscreen && S.fsOk && !FS.aktif(); }
        if (perluGerbang()) {
          if (Date.now() - FS.t < 5000) setTimeout(function () { if (perluGerbang() && !S.gerbang && !S.tahan) tampilGerbang(); }, 900);   // layar penuh baru diminta: beri waktu browser masuk
          else tampilGerbang();
        }
        if (tertunda && !S.blok) setTimeout(function () { lapor(tertunda); }, 300);
      }
      function tampilGerbang() {
        S.gerbang = true;
        var d = tirai('<div class="ac-kartu"><div class="ac-ikon">' + ik('perisai', 38) + '</div><h2>Ujian dalam layar penuh</h2><p>Ujian ini wajib dikerjakan dalam <b>mode layar penuh</b>. Jangan berpindah tab atau jendela selama ujian. Pelanggaran dicatat dan setelah <b>' + S.ac.maks + ' pelanggaran</b> ujian Anda diblokir.</p>' + (S.ac.pesan ? '<p class="ac-pesan">' + E(S.ac.pesan) + '</p>' : '') + '<button class="btn btn-primer btn-besar" id="ac-masuk">Lanjutkan ujian</button></div>');
        Q('#ac-masuk', d).onclick = function () { masukFs(function () { tutupTirai(); tick(); }); };
      }
      function tampilPeringatan(jenis, penuh) {
        var d = tirai('<div class="ac-kartu"><div class="ac-ikon peringatan">' + ik('awas', 38) + '</div><h2>Peringatan anti-curang</h2><p class="tebal">' + E(JUDUL_PELANGGARAN[jenis] || 'Terdeteksi aktivitas yang tidak diizinkan.') + '</p><p class="ac-pesan">' + E(S.ac.pesan || 'Tetap berada di halaman ujian dalam mode layar penuh. Setiap pelanggaran dicatat dan dapat dilihat guru.') + '</p><div class="ac-hitung">Pelanggaran <b id="ac-v">' + S.v + '</b> dari <b>' + S.ac.maks + '</b></div>' +
          (penuh ? '<p class="kecil" id="ac-tunggu">Batas pelanggaran tercapai. Menunggu konfirmasi server…</p>' : '<p class="kecil">Jika mencapai ' + S.ac.maks + ' pelanggaran, ujian Anda diblokir dan hanya guru yang dapat membukanya kembali.</p><button class="btn btn-primer btn-besar" id="ac-lanjut">Kembali ke ujian</button>') + '</div>');
        var b = Q('#ac-lanjut', d); if (b) b.onclick = function () { if (S.ac.fullscreen && S.fsOk && !FS.aktif()) masukFs(tutupTirai); else tutupTirai(); };
      }
      function lapor(jenis) {
        if (S.selesai || S.blok || !S.ac || !S.ac.aktif || S.tahan) return;
        var now = Date.now(); if (now - S.lastV < 2000) return;       // beberapa sinyal dalam 2 detik = 1 pelanggaran
        S.lastV = now; S.tahan = true; S.gerbang = false; S.v++; updChip(); tampilPeringatan(jenis, S.v >= S.ac.maks); kirimLapor(jenis, 0);
      }
      function kirimLapor(jenis, coba) {
        API.panggil('ujian.pelanggaran', { id_ujian: id, jenis: jenis }, { tanpaUlang: true, timeout: 15000 }).then(function (r) {
          var d = r.data || {}; if (d.selesai || S.selesai) return;
          if (typeof d.jumlah === 'number') { S.v = d.jumlah; updChip(); var v = Q('#ac-v'); if (v) v.textContent = S.v; }
          if (d.terblokir) return tampilBlokir();
          var tg = Q('#ac-tunggu'); if (tg) { tg.remove(); tampilPeringatan(jenis, false); }     // server belum memblokir: kembalikan tombol lanjut
        }, function () { if (coba < 5 && !S.selesai) setTimeout(function () { kirimLapor(jenis, coba + 1); }, 3000 * (coba + 1)); });
      }
      function fsBerubah() { if (!S.ac || !S.ac.aktif || S.selesai || S.blok) return; if (S.gerbang) { if (FS.aktif()) { tutupTirai(); tick(); } return; } if (S.ac.fullscreen && S.fsOk && !FS.aktif()) lapor('keluar_fullscreen'); }
      function jendelaBlur() { if (!S.ac || !S.ac.aktif || !S.ac.tab || S.selesai || S.blok || S.gerbang || S.tahan) return; setTimeout(function () { if (!document.hidden && !document.hasFocus()) lapor('jendela_blur'); }, 500); }
      function cegah(e) { if (!S.selesai) e.preventDefault(); }
      // Diblokir: tutup layar ujian dan kembali ke Ujian Saya. Di sana status diperiksa otomatis; siswa melanjutkan setelah guru membuka blokir.
      function tampilBlokir() {
        S.blok = true; S.gerbang = false; S.tahan = false; FS.keluar();
        try { sessionStorage.setItem('edu_blokir', JSON.stringify({ id: id, judul: S.p && S.p.ujian ? S.p.ujian.judul : '' })); } catch (e) { }
        S.selesai = true; bersih(); delete window.__paketUjian;
        UI.toast('Ujian diblokir karena batas pelanggaran tercapai. Tunggu guru membuka blokir.', 'warn', 8000);
        Router.go('ujian-saya');
      }
      var p = !PRATINJAU && window.__paketUjian && window.__paketUjian.ujian && window.__paketUjian.ujian.id === id ? window.__paketUjian : null;
      if (p) return mulaiDengan(p);
      el.innerHTML = '<div style="padding:40px;max-width:700px;margin:auto">' + UI.skel(4, 50) + '</div>';
      API.panggil(PRATINJAU ? 'ujian.pratinjau' : 'ujian.soal', { id_ujian: id }, { tanpaUlang: true, timeout: 30000 }).then(function (r) { if (ctx.hidup()) mulaiDengan(r.data); }, function (e) { if (ctx.hidup()) galatAwal(e); });
    }
  };
})();
