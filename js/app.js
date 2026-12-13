/**
 * app.js — Router Instan Turbo2 & 8 Layar Utama OtoSteam v1.1
 * Update v1.1: RBAC Owner/Kasir/Operator, Katalog Paket & Upsell Kustom, Alur Antre -> Operator Ambil/Selesai -> Kasir Bayar + Upsell 1 Struk
 */
(function () {
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rp(n) { return 'Rp ' + Math.round(Number(n || 0)).toLocaleString('id-ID'); }
  function badge(st) {
    var cls = String(st || '').toLowerCase();
    if (cls === 'lunas' || cls === 'aktif') cls = 'ok';
    else if (cls === 'selesai') cls = 'lime';
    else if (cls === 'nonaktif') cls = 'err';
    return '<span class="badge ' + esc(cls) + '">' + esc(st) + '</span>';
  }
  function exportCsv(filename, headers, rows) {
    var e = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; };
    var lines = [headers.map(e).join(',')].concat(rows.map(function (r) { return r.map(e).join(','); }));
    var blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  }

  window.Toast = {
    tampil: function (msg, tipe) {
      var root = document.getElementById('toast-root');
      var el = document.createElement('div');
      el.className = 'toast ' + (tipe || 'info');
      el.textContent = msg;
      root.appendChild(el);
      setTimeout(function () { el.remove(); }, 3400);
    }
  };

  window.Modal = {
    buka: function (title, html) {
      var root = document.getElementById('modal-root');
      root.innerHTML = '<div class="modal-box"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px">' +
        '<h3 style="font-family:var(--font-head);font-weight:800;font-style:italic">' + title + '</h3>' +
        '<button type="button" class="btn btn-outline btn-sm" id="modal-x">Tutup</button></div>' + html + '</div>';
      root.classList.add('open');
      document.getElementById('modal-x').onclick = Modal.tutup;
      root.onclick = function (e) { if (e.target === root) Modal.tutup(); };
    },
    tutup: function () {
      var root = document.getElementById('modal-root');
      root.classList.remove('open');
      root.innerHTML = '';
    }
  };

  // --- SESI & BOOT ---
  window.Sesi = {
    uid: '', me: null, boot: null,
    simpanToken: function (t) { API.token = t; sessionStorage.setItem('os_tok', t); },
    simpan: function (tok, me) {
      this.uid = me.id; this.me = me; this.simpanToken(tok);
      sessionStorage.setItem('os_me', JSON.stringify(me));
    },
    terapkanBoot: function (b) {
      this.boot = b; this.me = b.me; this.uid = b.me.id;
      sessionStorage.setItem('os_boot_' + this.uid, JSON.stringify(b));
      if (b.struk) StrukPrinter.pasang({ server: b.struk.printer });
    },
    bootTersimpan: function () {
      try {
        var me = JSON.parse(sessionStorage.getItem('os_me') || 'null');
        if (!me) return null;
        this.uid = me.id; this.me = me; API.token = sessionStorage.getItem('os_tok') || '';
        return JSON.parse(sessionStorage.getItem('os_boot_' + me.id) || 'null');
      } catch (e) { return null; }
    },
    hapus: function () {
      Data.hapusSemua();
      sessionStorage.removeItem('os_tok'); sessionStorage.removeItem('os_me');
      if (this.uid) sessionStorage.removeItem('os_boot_' + this.uid);
      sessionStorage.removeItem('otosteam_demo');
      this.me = null; this.boot = null; API.token = '';
    },
    berakhir: function (msg) {
      this.hapus();
      Toast.tampil(msg || 'Sesi berakhir. Silakan masuk lagi.', 'warn');
      window.location.hash = '#/login';
    }
  };

  // --- ROUTER INSTAN ---
  var Halaman = {};
  window.Router = {
    seq: 0, aktif: '',
    ke: function (hal) { window.location.hash = '#/' + hal; },
    parse: function () {
      var h = (window.location.hash || '#/login').replace(/^#\/?/, '');
      var parts = h.split('?');
      return { hal: parts[0] || 'login', q: {} };
    },
    tampilkan: function () {
      var r = this.parse();
      if (r.hal === 'tv') { renderTvPublic(); return; }
      if (r.hal === 'login' || !Sesi.me) { renderLogin(); return; }
      if (!Halaman[r.hal]) r.hal = Sesi.me.role === 'OPERATOR' ? 'operator' : 'pos';
      this.aktif = r.hal;
      Shell.pastikan();
      Shell.tandaiAktif(r.hal);
      this._renderHal(r.hal, r.q, false);
    },
    _renderHal: function (id, q, diam) {
      var self = this, seq = ++this.seq, h = Halaman[id], wadah = document.getElementById('isi');
      if (!wadah || !h) return;
      var skelTimer = null;
      if (!diam) {
        skelTimer = setTimeout(function () {
          if (seq === self.seq) wadah.innerHTML = '<div class="card"><div class="muted">Memuat data ' + esc(id) + '...</div></div>';
        }, 90);
      }
      var el = document.createElement('div'); el.className = 'isi-hal';
      var ctx = { el: el, q: q, basi: function () { return seq !== self.seq; } };
      Promise.resolve(h.render(ctx)).then(function () {
        clearTimeout(skelTimer);
        if (ctx.basi()) return;
        var sy = window.scrollY;
        wadah.innerHTML = ''; wadah.appendChild(el);
        if (diam) window.scrollTo(0, sy);
      }).catch(function (err) {
        clearTimeout(skelTimer);
        if (!ctx.basi()) Toast.tampil((err && err.message) || 'Gagal memuat halaman.', 'err');
      });
    },
    segarkanDiam: debounce(function () {
      if (Router.aktif && Halaman[Router.aktif]) Router._renderHal(Router.aktif, {}, true);
    }, 120)
  };

  // --- SHELL ---
  var Shell = {
    terpasang: false,
    pastikan: function () {
      if (this.terpasang && document.getElementById('isi')) return;
      var b = Sesi.boot || { branding: { namaUsaha: 'OtoSteam' }, menu: [], badge: {} };
      var navHtml = (b.menu || []).map(function (m) {
        var bdg = (b.badge && b.badge[m.id]) ? '<span class="nav-badge">' + b.badge[m.id] + '</span>' : '';
        return '<a href="#/' + m.id + '" class="nav-item" data-nav="' + m.id + '">' + ik(m.ikon) + '<span>' + esc(m.label) + '</span>' + bdg + '</a>';
      }).join('');
      document.getElementById('app').innerHTML =
        '<div class="shell">' +
          '<aside class="sidebar">' +
            '<div class="brand-box"><div class="brand-mark">OS</div><div><div class="brand-name">' + esc(b.branding.namaUsaha) + '</div><div class="brand-sub">' + esc(Sesi.me.role) + ' • ' + esc(Sesi.me.cabang) + '</div></div></div>' +
            '<nav class="nav-list">' + navHtml + '</nav>' +
            '<a href="javascript:void(0)" class="nav-item danger" id="btn-logout">' + ik('logout') + '<span>Keluar</span></a>' +
          '</aside>' +
          '<div class="main-col">' +
            '<header class="topbar">' +
              '<div class="topbar-left"><span class="fw-700">' + esc(Sesi.me.nama) + '</span>' + (API.isDemo() ? '<span class="demo-tag">MODE DEMO</span>' : '') + '</div>' +
              '<div class="topbar-right">' +
                '<button type="button" class="btn btn-lime btn-sm" id="btn-install-pwa" style="display:' + (window.PWA.deferredPrompt ? 'inline-flex' : 'none') + '">Pasang App</button>' +
                '<a href="#/tv" target="_blank" class="btn btn-outline btn-sm">' + ik('tv') + ' Layar TV Antrean</a>' +
              '</div>' +
            '</header>' +
            '<main id="isi"></main>' +
          '</div>' +
        '</div>';
      this.terpasang = true;
      document.getElementById('btn-logout').onclick = function () { Sesi.hapus(); Shell.terpasang = false; Router.ke('login'); };
      var btnPwa = document.getElementById('btn-install-pwa');
      if (btnPwa) btnPwa.onclick = function () {
        if (window.PWA.deferredPrompt) { window.PWA.deferredPrompt.prompt(); window.PWA.deferredPrompt = null; btnPwa.style.display = 'none'; }
      };
      Data.prefetch((b.menu || []).slice(0, 3).reduce(function (acc, m) {
        var d = Halaman[m.id]; return d && d.muat ? acc.concat(d.muat()) : acc;
      }, []));
    },
    tandaiAktif: function (id) {
      document.querySelectorAll('[data-nav]').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-nav') === id); });
    }
  };

  // =========================================================================
  // LAYAR 1: PUBLIC TV ANTREAN (TANPA LOGIN) — 4 TAHAP LIVE
  // =========================================================================
  function renderTvPublic() {
    Shell.terpasang = false;
    Q('public.tv', {}, { ttl: 10000 }).then(function (d) {
      var cols = [
        { key: 'Antre', label: '1. Menunggu Antrean', bg: 'var(--warn-bg)', tx: 'var(--warn-tx)' },
        { key: 'Dicuci', label: '2. Sedang Dicuci', bg: 'var(--info-bg)', tx: 'var(--info-tx)' },
        { key: 'Selesai', label: '3. Selesai (Siap Bayar)', bg: 'var(--navy)', tx: 'var(--lime)' },
        { key: 'Lunas', label: '4. Lunas Hari Ini', bg: 'var(--ok-bg)', tx: 'var(--ok-tx)' }
      ];
      var boardHtml = cols.map(function (c) {
        var list = (d.items || []).filter(function (i) { return i.status === c.key; });
        var cards = list.length ? list.map(function (i) {
          return '<div class="tv-card ' + (c.key === 'Selesai' ? 'ready' : '') + '">' +
            '<div class="tv-plat">' + esc(i.plat) + '</div>' +
            '<div class="muted" style="font-size:12px;margin-top:4px">' + esc(i.layanan) + '</div>' +
            (i.operator ? '<div style="font-size:11.5px;font-weight:700;margin-top:4px;color:var(--navy)">Operator: ' + esc(i.operator) + '</div>' : '') +
          '</div>';
        }).join('') : '<div class="muted" style="text-align:center;padding:24px;font-size:12px">Kosong</div>';
        return '<div class="tv-col"><div class="tv-col-head" style="background:' + c.bg + ';color:' + c.tx + '">' + c.label + ' (' + list.length + ')</div><div class="tv-col-body">' + cards + '</div></div>';
      }).join('');
      document.getElementById('app').innerHTML =
        '<div class="tv-wrap">' +
          '<div class="tv-head"><div style="display:flex;align-items:center;gap:12px"><div class="brand-mark">OS</div><div class="brand-name" style="font-size:22px">' + esc(d.namaUsaha) + ' — Antrean Live</div></div>' +
          '<div style="display:flex;align-items:center;gap:12px"><span class="mono" style="color:var(--lime);font-size:18px;font-weight:700">' + new Date().toLocaleTimeString('id-ID') + '</span><a href="#/login" class="btn btn-lime btn-sm">Masuk Kasir</a></div></div>' +
          '<div class="tv-board">' + boardHtml + '</div>' +
          '<div class="tv-ticker">' + esc(d.promoTicker) + '</div>' +
        '</div>';
    });
  }

  // =========================================================================
  // LAYAR 2: LOGIN & MODE DEMO INTERAKTIF
  // =========================================================================
  function renderLogin() {
    Shell.terpasang = false;
    API.hangatkan('admin');
    document.getElementById('app').innerHTML =
      '<div class="login-wrap">' +
        '<div class="login-hero">' +
          '<div style="display:flex;align-items:center;gap:10px"><div class="brand-mark" style="background:var(--navy);color:var(--lime)">OS</div><span class="brand-name" style="font-size:22px;color:var(--ink)">OTOSTEAM</span></div>' +
          '<div><h1>Showroom Clean,<br>Managed in 1 Click.</h1><p style="margin-top:14px;font-weight:600;color:var(--ink);max-width:420px">Alur antrean real-time: Kasir input plat & paket → Operator ambil & kerjakan → Selesai → Bayar + Upsell dalam 1 struk thermal 58mm.</p></div>' +
          '<div style="color:#fff;font-size:13px;font-weight:700"><span class="badge lime">WHITE-LABEL PWA</span> &nbsp; <a href="#/tv" style="color:var(--lime);text-decoration:underline">Buka Layar TV Antrean →</a></div>' +
        '</div>' +
        '<div class="login-right">' +
          '<div class="login-card">' +
            '<h2 class="page-title" style="margin-bottom:6px">Masuk ke OtoSteam</h2>' +
            '<p class="muted" style="margin-bottom:20px;font-size:13px">Gunakan akun Owner, Kasir, atau Operator Anda.</p>' +
            '<form id="login-form">' +
              '<div class="field"><label>Username</label><input class="input" id="l-user" required placeholder="darurat / kasir / operator"></div>' +
              '<div class="field"><label>Kata Sandi</label><input class="input" type="password" id="l-pass" required placeholder="••••••••"></div>' +
              '<button type="submit" class="btn btn-lime btn-block" id="btn-login" style="margin-top:6px">Masuk Sekarang →</button>' +
            '</form>' +
            '<div style="margin-top:14px;padding-top:14px;border-top:1px solid var(--border)">' +
              '<button type="button" class="btn btn-outline btn-block" id="btn-demo">Coba Mode Demo Interaktif</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</div>';

    document.getElementById('login-form').onsubmit = function (e) {
      e.preventDefault();
      var u = document.getElementById('l-user').value.trim();
      var p = document.getElementById('l-pass').value;
      var btn = document.getElementById('btn-login');
      btn.disabled = true; btn.textContent = 'Memproses...';
      T('auth.login', { username: u, password: p }, { lengkap: true, sesudah: [['auth.boot', {}], ['pos.catalog', {}]] }).then(function (res) {
        Sesi.simpan(res.data.token, res.data.me);
        var boot = res.sesudah && res.sesudah[0] && res.sesudah[0].ok ? res.sesudah[0].data : null;
        if (boot) { Sesi.terapkanBoot(boot); Router.ke(res.data.me.role === 'OPERATOR' ? 'operator' : 'pos'); }
        else { Q('auth.boot', {}, { paksa: true }).then(function (b) { Sesi.terapkanBoot(b); Router.ke(b.me.role === 'OPERATOR' ? 'operator' : 'pos'); }); }
      }).catch(function (er) {
        btn.disabled = false; btn.textContent = 'Masuk Sekarang →';
        Toast.tampil(er.message || 'Gagal masuk.', 'err');
      });
    };

    document.getElementById('btn-demo').onclick = function () {
      sessionStorage.setItem('otosteam_demo', '1');
      T('auth.login', { username: 'owner', password: 'demo' }).then(function (d) {
        Sesi.simpan(d.token, d.me);
        return Q('auth.boot', {}, { paksa: true });
      }).then(function (b) { Sesi.terapkanBoot(b); Router.ke('pos'); });
    };
  }

  // =========================================================================
  // LAYAR 3: KASIR & ANTREAN (ALUR BARU: INPUT ANTREAN -> SIAP BAYAR + UPSELL)
  // =========================================================================
  Halaman.pos = {
    muat: function () { return [['pos.catalog', {}]]; },
    render: function (ctx) {
      return Q('pos.catalog', {}).then(function (cat) {
        if (ctx.basi()) return;
        var cartLay = [], noWaPel = '', namaPel = '';
        var layananItems = (cat.items || []).filter(function (i) { return i.Tipe === 'LAYANAN'; });
        var posItemsCatalog = (cat.items || []).filter(function (i) { return i.Tipe === 'POS'; });

        var siapBayar = (cat.queue || []).filter(function (q) { return q.Status === 'Selesai'; });
        var sedangAntre = (cat.queue || []).filter(function (q) { return q.Status === 'Antre' || q.Status === 'Dicuci'; });

        function renderCart() {
          var sub = cartLay.reduce(function (s, i) { return s + i.harga * i.qty; }, 0);
          var listHtml = cartLay.map(function (i, idx) {
            return '<div style="display:flex;justify-content:space-between;align-items:center;padding:6px 0;border-bottom:1px solid var(--border);font-size:13px">' +
              '<span>' + esc(i.nama) + ' ×' + i.qty + '</span>' +
              '<div style="display:flex;align-items:center;gap:8px"><span class="mono fw-700">' + rp(i.harga * i.qty) + '</span>' +
              '<button type="button" class="btn btn-outline btn-sm" data-rm="' + idx + '" style="min-height:24px;padding:0 8px">×</button></div></div>';
          }).join('') || '<div class="muted" style="text-align:center;padding:16px;font-size:12.5px">Pilih paket jasa cuci di sebelah kiri.</div>';
          ctx.el.querySelector('#cart-list').innerHTML = listHtml;
          ctx.el.querySelector('#cart-total').textContent = rp(sub);
          ctx.el.querySelectorAll('[data-rm]').forEach(function (b) {
            b.onclick = function () { cartLay.splice(Number(b.getAttribute('data-rm')), 1); renderCart(); };
          });
        }

        function bukaModalBayar(trx) {
          var upsellCart = [], metode = 'Tunai', diskon = 0;
          var layArr = [];
          try { layArr = JSON.parse(trx.JSON_Layanan || '[]'); } catch (e) {}

          function hitungModal() {
            var subPos = upsellCart.reduce(function (s, i) { return s + i.harga * i.qty; }, 0);
            var grand = Math.max(0, Number(trx.Total_Layanan || 0) + subPos - diskon);
            var upHtml = upsellCart.map(function (i, idx) {
              return '<div style="display:flex;justify-content:space-between;padding:4px 0;font-size:12.5px"><span>+ ' + esc(i.nama) + ' ×' + i.qty + '</span><span class="mono fw-700">' + rp(i.harga * i.qty) + '</span></div>';
            }).join('') || '<div class="muted" style="font-size:12px">Belum ada tambahan makanan/minuman/produk.</div>';
            document.getElementById('m-upsell-list').innerHTML = upHtml;
            document.getElementById('m-grand').textContent = rp(grand);
          }

          var posBtns = posItemsCatalog.map(function (p) {
            return '<button type="button" class="pill-tab" data-addup="' + esc(p.ID_Item) + '" style="font-size:12px">+ ' + esc(p.Nama_Item) + ' (' + rp(p.Harga) + ')</button>';
          }).join('') || '<span class="muted" style="font-size:12px">Belum ada produk POS di Pengaturan.</span>';

          Modal.buka('Pembayaran & Upsell — ' + esc(trx.Plat_Nomor),
            '<div style="background:var(--surface);padding:12px;border-radius:10px;margin-bottom:12px">' +
              '<div class="fw-700" style="font-size:12.5px;margin-bottom:4px">Jasa Cuci Selesai (' + esc(trx.ID_Trx) + '):</div>' +
              layArr.map(function (l) { return '<div style="display:flex;justify-content:space-between;font-size:13px"><span>' + esc(l.nama) + '</span><span class="mono fw-700">' + rp(l.harga * (l.qty || 1)) + '</span></div>'; }).join('') +
            '</div>' +
            '<div style="margin-bottom:12px"><div class="fw-700" style="font-size:12.5px;margin-bottom:6px">Tambah Makanan / Minuman / Produk Lain (1 Struk):</div><div class="pills">' + posBtns + '</div></div>' +
            '<div id="m-upsell-list" style="margin-bottom:12px;padding:8px 10px;border:1px dashed var(--border);border-radius:8px"></div>' +
            '<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 0;border-top:2px solid var(--navy);margin-bottom:12px"><span class="fw-700">TOTAL BAYAR</span><span class="mono fw-700" id="m-grand" style="font-size:20px"></span></div>' +
            '<div class="pills" style="margin-bottom:14px">' +
              '<button type="button" class="pill-tab aktif" data-mpay="Tunai">Tunai</button>' +
              '<button type="button" class="pill-tab" data-mpay="QRIS">QRIS</button>' +
              '<button type="button" class="pill-tab" data-mpay="Transfer">Transfer</button>' +
            '</div>' +
            '<button type="button" class="btn btn-lime btn-block" id="btn-confirm-pay">Konfirmasi Bayar & Cetak Struk 58mm →</button>');

          hitungModal();
          document.querySelectorAll('[data-addup]').forEach(function (b) {
            b.onclick = function () {
              var id = b.getAttribute('data-addup');
              var it = posItemsCatalog.find(function (x) { return x.ID_Item === id; });
              if (!it) return;
              var ex = upsellCart.find(function (x) { return x.id === id; });
              if (ex) ex.qty++; else upsellCart.push({ id: it.ID_Item, nama: it.Nama_Item, harga: Number(it.Harga), qty: 1 });
              hitungModal();
            };
          });
          document.querySelectorAll('[data-mpay]').forEach(function (b) {
            b.onclick = function () {
              metode = b.getAttribute('data-mpay');
              document.querySelectorAll('[data-mpay]').forEach(function (x) { x.classList.toggle('aktif', x === b); });
            };
          });
          document.getElementById('btn-confirm-pay').onclick = function () {
            var btn = this; btn.disabled = true; btn.textContent = 'Memproses Pembayaran...';
            T('pos.checkout', { id: trx.ID_Trx, posItems: upsellCart, diskonLoyalti: diskon, metodeBayar: metode }, { sesudah: [['pos.catalog', {}]] })
              .then(function (res) {
                Modal.tutup();
                Toast.tampil('Pembayaran Lunas! Struk siap dicetak.', 'ok');
                StrukPrinter.bukaModal(res.trx, Sesi.boot.branding, res.noWa || '');
                Router._renderHal('pos', {}, false);
              }).catch(function (er) { btn.disabled = false; btn.textContent = 'Konfirmasi Bayar & Cetak Struk 58mm →'; Toast.tampil(er.message, 'err'); });
          };
        }

        var siapRows = siapBayar.map(function (q) {
          return '<tr style="background:#F7FEE7"><td class="mono fw-700">' + esc(q.Plat_Nomor) + '</td><td>' + badge('Siap Bayar') + '</td><td class="mono fw-700">' + rp(q.Total_Layanan) + '</td>' +
            '<td><button type="button" class="btn btn-lime btn-sm" data-paytrx="' + esc(q.ID_Trx) + '">Bayar & Tambah Upsell →</button></td></tr>';
        }).join('') || '<tr><td colspan="4" class="muted" style="text-align:center">Belum ada kendaraan selesai dicuci yang menunggu pembayaran.</td></tr>';

        var antreRows = sedangAntre.map(function (q) {
          var ops = []; try { ops = JSON.parse(q.JSON_Operator || '[]'); } catch (e) {}
          return '<tr><td class="mono fw-700">' + esc(q.Plat_Nomor) + '</td><td>' + badge(q.Status) + (ops.length ? ' <span class="muted" style="font-size:12px">(' + esc(ops[0].nama) + ')</span>' : '') + '</td><td class="mono">' + rp(q.Total_Layanan) + '</td>' +
            '<td><button type="button" class="btn btn-danger btn-sm" data-void="' + esc(q.ID_Trx) + '">Void</button></td></tr>';
        }).join('') || '<tr><td colspan="4" class="muted" style="text-align:center">Antrean cuci kosong.</td></tr>';

        ctx.el.innerHTML =
          '<div class="ribbon-4">' +
            '<div class="step-chip"><span class="step-num">1</span> Kasir Input Plat & Paket</div>' +
            '<div class="step-chip"><span class="step-num">2</span> Operator Ambil & Kerjakan</div>' +
            '<div class="step-chip"><span class="step-num">3</span> Operator Klik Selesai</div>' +
            '<div class="step-chip"><span class="step-num">4</span> Kasir Bayar + Upsell (1 Struk)</div>' +
          '</div>' +
          '<div class="card" style="border-left:5px solid var(--lime)">' +
            '<div class="page-head" style="margin-bottom:10px"><h3 style="font-family:var(--font-head);font-weight:800;font-style:italic">Siap Bayar di Kasir (' + siapBayar.length + ')</h3><span class="muted" style="font-size:12.5px">Kendaraan yang sudah diklik Selesai oleh Operator</span></div>' +
            '<div class="table-wrap"><table class="tbl"><thead><tr><th>Plat Nomor</th><th>Status</th><th>Tagihan Cuci</th><th>Aksi Pembayaran</th></tr></thead><tbody>' + siapRows + '</tbody></table></div>' +
          '</div>' +
          '<div class="split-pos">' +
            '<div style="display:flex;flex-direction:column;gap:16px">' +
              '<div class="card">' +
                '<h3 style="font-family:var(--font-head);font-weight:800;font-style:italic;margin-bottom:12px">Input Kendaraan Masuk (Antrean Baru)</h3>' +
                '<div class="grid-2">' +
                  '<div class="field"><label>Plat Nomor Kendaraan</label><input class="input plat-input" id="pos-plat" placeholder="B 1234 OTO"></div>' +
                  '<div class="field"><label>No. WhatsApp Pelanggan (Opsional)</label><input class="input" id="pos-wa" placeholder="0812xxxxxxxx"></div>' +
                '</div>' +
                '<div id="loyalti-banner"></div>' +
                '<div class="fw-700" style="font-size:12.5px;margin-bottom:10px">Pilih Paket Jasa Cuci:</div>' +
                '<div class="svc-grid" id="svc-grid">' +
                  layananItems.map(function (i) {
                    return '<div class="svc-card" data-add="' + esc(i.ID_Item) + '">' +
                      '<div class="svc-top"><span class="svc-cat">' + esc(i.Kategori_Kendaraan) + '</span></div>' +
                      '<div class="svc-body"><div class="svc-name">' + esc(i.Nama_Item) + '</div><div class="price-tag"><span>' + rp(i.Harga) + '</span></div></div></div>';
                  }).join('') +
                '</div>' +
              '</div>' +
              '<div class="card"><h3 style="font-family:var(--font-head);font-weight:800;font-style:italic;margin-bottom:10px">Sedang Antre / Dicuci Operator (' + sedangAntre.length + ')</h3>' +
                '<div class="table-wrap"><table class="tbl"><thead><tr><th>Plat Nomor</th><th>Status & Operator</th><th>Estimasi</th><th>Aksi</th></tr></thead><tbody>' + antreRows + '</tbody></table></div></div>' +
            '</div>' +
            '<div class="card" style="position:sticky;top:82px">' +
              '<h3 style="font-family:var(--font-head);font-weight:800;font-style:italic;margin-bottom:12px">Ringkasan Antrean Baru</h3>' +
              '<div id="cart-list"></div>' +
              '<div style="display:flex;justify-content:space-between;align-items:center;margin:14px 0;padding-top:10px;border-top:2px solid var(--navy)"><span class="fw-700">ESTIMASI CUCI</span><span class="mono fw-700" id="cart-total" style="font-size:20px">Rp 0</span></div>' +
              '<button type="button" class="btn btn-lime btn-block" id="btn-simpan-antre">Simpan & Kirim ke Operator →</button>' +
              '<div class="muted" style="font-size:11.5px;margin-top:8px;text-align:center">Pembayaran & tambahan makanan/minuman dilakukan setelah operator klik Selesai.</div>' +
            '</div>' +
          '</div>';

        renderCart();

        ctx.el.querySelectorAll('[data-add]').forEach(function (card) {
          card.onclick = function () {
            var id = card.getAttribute('data-add');
            var it = layananItems.find(function (x) { return x.ID_Item === id; });
            if (!it) return;
            var ex = cartLay.find(function (x) { return x.id === id; });
            if (ex) ex.qty++; else cartLay.push({ id: it.ID_Item, nama: it.Nama_Item, harga: Number(it.Harga), qty: 1, tipeKomisi: it.Tipe_Komisi, nilaiKomisi: Number(it.Nilai_Komisi) });
            renderCart();
          };
        });

        var platEl = ctx.el.querySelector('#pos-plat');
        platEl.addEventListener('blur', function () {
          var v = platEl.value.trim();
          if (!v) return;
          Q('pos.lookupPlat', { plat: v }).then(function (r) {
            var bnr = ctx.el.querySelector('#loyalti-banner');
            if (r && r.found) {
              noWaPel = r.pelanggan.No_WA || ''; namaPel = r.pelanggan.Nama || '';
              if (noWaPel && !ctx.el.querySelector('#pos-wa').value) ctx.el.querySelector('#pos-wa').value = noWaPel;
              bnr.innerHTML = '<div class="badge ' + (r.berhakGratis ? 'lime' : 'info') + '" style="margin-bottom:10px">' +
                (r.berhakGratis ? '🎉 Pelanggan VIP (' + esc(namaPel) + ') — Berhak Promo Loyalti!' : 'Pelanggan Lama: ' + esc(namaPel) + ' • Poin ' + r.pelanggan.Poin_Loyalti + '/' + r.targetLoyalti) + '</div>';
            } else bnr.innerHTML = '';
          });
        });

        ctx.el.querySelector('#btn-simpan-antre').onclick = function () {
          var plat = platEl.value.trim();
          if (!plat) { Toast.tampil('Ketik plat nomor kendaraan terlebih dahulu.', 'err'); return; }
          if (!cartLay.length) { Toast.tampil('Pilih minimal 1 paket jasa cuci.', 'err'); return; }
          var btn = this; btn.disabled = true; btn.textContent = 'Mengirim ke Operator...';
          T('pos.create', { platNomor: plat, noWa: ctx.el.querySelector('#pos-wa').value.trim() || noWaPel, namaPelanggan: namaPel, layanan: cartLay }, { sesudah: [['pos.catalog', {}]] })
            .then(function (res) {
              Toast.tampil('Plat ' + res.trx.Plat_Nomor + ' masuk antrean Operator!', 'ok');
              Router._renderHal('pos', {}, false);
            }).catch(function (er) { btn.disabled = false; btn.textContent = 'Simpan & Kirim ke Operator →'; Toast.tampil(er.message, 'err'); });
        };

        ctx.el.querySelectorAll('[data-paytrx]').forEach(function (b) {
          b.onclick = function () {
            var trx = siapBayar.find(function (x) { return x.ID_Trx === b.getAttribute('data-paytrx'); });
            if (trx) bukaModalBayar(trx);
          };
        });

        ctx.el.querySelectorAll('[data-void]').forEach(function (b) {
          b.onclick = function () {
            var id = b.getAttribute('data-void');
            Modal.buka('Batalkan Antrean (Audit Void)',
              '<form id="void-form"><div class="field"><label>Alasan Pembatalan</label><textarea class="textarea" id="void-alasan" required></textarea></div>' +
              '<button type="submit" class="btn btn-danger btn-block">Konfirmasi Void</button></form>');
            document.getElementById('void-form').onsubmit = function (e) {
              e.preventDefault();
              T('pos.void', { id: id, alasan: document.getElementById('void-alasan').value.trim() }, { sesudah: [['pos.catalog', {}]] })
                .then(function () { Modal.tutup(); Toast.tampil('Transaksi dibatalkan (Void).', 'warn'); Router._renderHal('pos', {}, false); });
            };
          };
        });
      });
    }
  };

  // =========================================================================
  // LAYAR 4: TUGAS OPERATOR (AMBIL ANTREAN -> KERJAKAN -> SELESAI)
  // =========================================================================
  Halaman.operator = {
    muat: function () { return [['operator.tasks', {}]]; },
    render: function (ctx) {
      return Q('operator.tasks', {}).then(function (d) {
        if (ctx.basi()) return;
        var antreCards = (d.antre || []).map(function (t) {
          var lay = []; try { lay = JSON.parse(t.JSON_Layanan || '[]'); } catch (e) {}
          return '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><span class="mono fw-700" style="font-size:22px">' + esc(t.Plat_Nomor) + '</span>' + badge('Antre') + '</div>' +
            '<div class="muted" style="margin:6px 0 14px;font-size:13px">' + esc(lay.map(function (x) { return x.nama; }).join(', ')) + '</div>' +
            '<button type="button" class="btn btn-lime btn-block" data-claim="' + esc(t.ID_Trx) + '">Ambil & Kerjakan →</button></div>';
        }).join('') || '<div class="card muted" style="text-align:center;padding:24px">Tidak ada kendaraan menunggu antrean.</div>';

        var kerjaCards = (d.dikerjakan || []).map(function (t) {
          var lay = []; try { lay = JSON.parse(t.JSON_Layanan || '[]'); } catch (e) {}
          return '<div class="card" style="border-left:5px solid var(--info-tx)"><div style="display:flex;justify-content:space-between;align-items:center"><span class="mono fw-700" style="font-size:22px">' + esc(t.Plat_Nomor) + '</span>' + badge('Dicuci') + '</div>' +
            '<div class="muted" style="margin:6px 0 14px;font-size:13px">' + esc(lay.map(function (x) { return x.nama; }).join(', ')) + '</div>' +
            '<button type="button" class="btn btn-navy btn-block" data-done="' + esc(t.ID_Trx) + '">Selesai Cuci ✓</button></div>';
        }).join('') || '<div class="card muted" style="text-align:center;padding:24px">Belum ada cucian yang sedang Anda kerjakan.</div>';

        ctx.el.innerHTML =
          '<div class="card-navy" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">' +
            '<div><div class="muted" style="color:#94A3B8;font-size:12px">Komisi Berjalan</div><div class="mono fw-700" style="font-size:24px;color:var(--lime)">' + rp(d.totalKomisi) + '</div></div>' +
            '<div><div class="muted" style="color:#94A3B8;font-size:12px">Sisa Kasbon</div><div class="mono fw-700" style="font-size:20px;color:#FEF9C3">' + rp(d.totalKasbon) + '</div></div>' +
          '</div>' +
          '<h3 style="font-family:var(--font-head);font-weight:800;font-style:italic">Sedang Dikerjakan (' + (d.dikerjakan || []).length + ')</h3><div class="grid-2">' + kerjaCards + '</div>' +
          '<h3 style="font-family:var(--font-head);font-weight:800;font-style:italic;margin-top:8px">Antrean Masuk — Siap Diambil (' + (d.antre || []).length + ')</h3><div class="grid-2">' + antreCards + '</div>';

        ctx.el.querySelectorAll('[data-claim]').forEach(function (b) {
          b.onclick = function () {
            T('pos.claim', { id: b.getAttribute('data-claim') }, { sesudah: [['operator.tasks', {}]] })
              .then(function () { Toast.tampil('Kendaraan diambil! Selamat bekerja.', 'ok'); Router._renderHal('operator', {}, false); })
              .catch(function (er) { Toast.tampil(er.message, 'err'); });
          };
        });
        ctx.el.querySelectorAll('[data-done]').forEach(function (b) {
          b.onclick = function () {
            T('pos.updateStatus', { id: b.getAttribute('data-done'), status: 'Selesai' }, { sesudah: [['operator.tasks', {}]] })
              .then(function () { Toast.tampil('Cucian selesai! Tagihan diteruskan ke Kasir.', 'ok'); Router._renderHal('operator', {}, false); })
              .catch(function (er) { Toast.tampil(er.message, 'err'); });
          };
        });
      });
    }
  };

  // =========================================================================
  // LAYAR 5: KOMISI, PERFORMA & KASBON OPERATOR
  // =========================================================================
  Halaman.komisi = {
    muat: function () { return [['komisi.summary', {}]]; },
    render: function (ctx) {
      return Q('komisi.summary', {}).then(function (d) {
        if (ctx.basi()) return;
        var ops = d.operators || [];
        var rows = ops.map(function (o, idx) {
          return '<tr><td><span class="badge lime">#' + (idx + 1) + '</span> <b>' + esc(o.nama) + '</b></td><td class="mono">' + o.mobil + ' unit</td>' +
            '<td class="mono">' + rp(o.komisiKotor) + '</td><td class="mono" style="color:var(--err-tx)">-' + rp(o.kasbon) + '</td>' +
            '<td class="mono fw-700">' + rp(o.bersih) + '</td>' +
            '<td style="display:flex;gap:6px"><button type="button" class="btn btn-outline btn-sm" data-ksb="' + esc(o.id) + '" data-nm="' + esc(o.nama) + '">+ Kasbon</button>' +
            '<button type="button" class="btn btn-lime btn-sm" data-cair="' + esc(o.id) + '" data-nm="' + esc(o.nama) + '">Cairkan & Slip</button></td></tr>';
        }).join('');
        ctx.el.innerHTML =
          '<div class="page-head"><h1 class="page-title">Komisi, Performa & Kasbon Operator</h1></div>' +
          '<div class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>Operator</th><th>Unit</th><th>Komisi Kotor</th><th>Kasbon</th><th>Bersih</th><th>Aksi</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';

        ctx.el.querySelectorAll('[data-ksb]').forEach(function (b) {
          b.onclick = function () {
            var id = b.getAttribute('data-ksb'), nm = b.getAttribute('data-nm');
            Modal.buka('Catat Kasbon — ' + nm,
              '<form id="ksb-form"><div class="field"><label>Nominal Kasbon (Rp)</label><input class="input" type="number" id="ksb-nom" required min="1000" value="20000"></div>' +
              '<div class="field"><label>Catatan</label><input class="input" id="ksb-cat" placeholder="Makan siang / bensin"></div>' +
              '<button type="submit" class="btn btn-navy btn-block">Simpan Kasbon</button></form>');
            document.getElementById('ksb-form').onsubmit = function (e) {
              e.preventDefault();
              T('komisi.kasbon', { idOperator: id, namaOperator: nm, nominal: Number(document.getElementById('ksb-nom').value), catatan: document.getElementById('ksb-cat').value }, { sesudah: [['komisi.summary', {}]] })
                .then(function () { Modal.tutup(); Toast.tampil('Kasbon dicatat!', 'ok'); Router._renderHal('komisi', {}, false); });
            };
          };
        });
        ctx.el.querySelectorAll('[data-cair]').forEach(function (b) {
          b.onclick = function () {
            T('komisi.cairkan', { idOperator: b.getAttribute('data-cair'), namaOperator: b.getAttribute('data-nm') }, { sesudah: [['komisi.summary', {}]] })
              .then(function (slip) {
                var teks = 'SLIP PENCAIRAN KOMISI\n' + Sesi.boot.branding.namaUsaha + '\n================================\nNo. Slip : ' + slip.noSlip + '\nOperator : ' + slip.namaOperator + '\nKotor    : ' + rp(slip.komisiKotor) + '\nKasbon   : -' + rp(slip.totalKasbon) + '\nBERSIH   : ' + rp(slip.komisiBersih) + '\n================================\nDicairkan oleh: ' + slip.owner;
                Modal.buka('Slip Pencairan ' + slip.noSlip, '<div class="receipt-paper">' + esc(teks) + '</div><button type="button" class="btn btn-lime btn-block" style="margin-top:14px" id="pr-slip">Cetak Slip</button>');
                document.getElementById('pr-slip').onclick = function () { StrukPrinter.cetakBrowser(teks); };
                Router._renderHal('komisi', {}, false);
              });
          };
        });
      });
    }
  };

  // =========================================================================
  // LAYAR 6: CRM, LOYALTI & WHATSAPP GANDA
  // =========================================================================
  Halaman.crm = {
    muat: function () { return [['crm.list', {}]]; },
    render: function (ctx) {
      return Q('crm.list', {}).then(function (d) {
        if (ctx.basi()) return;
        var rows = (d.pelanggan || []).map(function (p) {
          return '<tr><td class="mono fw-700">' + esc(p.Plat_Nomor) + '</td><td><b>' + esc(p.Nama) + '</b><div class="mono muted">' + esc(p.No_WA || '-') + '</div></td>' +
            '<td>' + badge(p.Segmen) + '</td><td class="mono fw-700">' + (p.Poin_Loyalti || 0) + ' / ' + (Sesi.boot.branding.targetLoyalti || 5) + '</td>' +
            '<td><button type="button" class="btn btn-lime btn-sm" data-wa="' + esc(p.No_WA) + '" data-nm="' + esc(p.Nama) + '" data-pl="' + esc(p.Plat_Nomor) + '">WA 1-Klik</button></td></tr>';
        }).join('');
        ctx.el.innerHTML =
          '<div class="page-head"><h1 class="page-title">CRM, Loyalti & WhatsApp Ganda</h1>' +
            '<div style="display:flex;gap:8px"><span class="badge ' + (d.waOtomatis ? 'ok' : 'warn') + '">' + (d.waOtomatis ? 'WA Otomatis (Fonnte) AKTIF' : 'Mode WA Gratis (wa.me)') + '</span>' +
            '<button type="button" class="btn btn-lime btn-sm" id="btn-blast">Broadcast Promo →</button></div></div>' +
          '<div class="card"><div class="table-wrap"><table class="tbl"><thead><tr><th>Plat Nomor</th><th>Pelanggan & WA</th><th>Segmen</th><th>Poin Loyalti</th><th>Aksi</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>';

        ctx.el.querySelectorAll('[data-wa]').forEach(function (b) {
          b.onclick = function () {
            var wa = b.getAttribute('data-wa');
            if (!wa) { Toast.tampil('Nomor WA belum terdaftar.', 'warn'); return; }
            StrukPrinter.kirimWaGratis(wa, 'Halo ' + b.getAttribute('data-nm') + ', kendaraan ' + b.getAttribute('data-pl') + ' sudah waktunya cuci kinclong lagi di ' + Sesi.boot.branding.namaUsaha + '!');
          };
        });
        ctx.el.querySelector('#btn-blast').onclick = function () {
          Modal.buka('Broadcast Promo WhatsApp (Antrean Ber-Batch)',
            '<form id="bl-form"><div class="field"><label>Segmen Sasaran</label><select class="select" id="bl-seg"><option value="ALL">Semua Pelanggan</option><option value="VIP">VIP</option><option value="Reguler">Reguler</option><option value="Tidur">Tidur (>30 Hari)</option></select></div>' +
            '<div class="field"><label>Pesan Promo</label><textarea class="textarea" id="bl-msg" required>Halo {nama}, yuk cuci mobil {plat} minggu ini dan dapatkan promo spesial!</textarea></div>' +
            '<button type="submit" class="btn btn-lime btn-block">Masukkan ke Antrean Blast</button></form>');
          document.getElementById('bl-form').onsubmit = function (e) {
            e.preventDefault();
            T('crm.blast', { segmen: document.getElementById('bl-seg').value, pesan: document.getElementById('bl-msg').value })
              .then(function (r) { Modal.tutup(); Toast.tampil(r.totalMasukAntrean + ' pesan masuk antrean blast!', 'ok'); });
          };
        };
      });
    }
  };

  // =========================================================================
  // LAYAR 7: KEUANGAN, GRAFIK, AUDIT VOID & TUTUP BUKU SHIFT
  // =========================================================================
  Halaman.finance = {
    muat: function () { return [['finance.summary', {}]]; },
    render: function (ctx) {
      return Q('finance.summary', {}).then(function (d) {
        if (ctx.basi()) return;
        var r = d.ringkasan || {};
        var voidRows = (d.voidList || []).map(function (v) {
          return '<tr style="background:#FFF5F5"><td class="mono">' + esc(v.ID_Trx) + '</td><td class="mono fw-700">' + esc(v.Plat_Nomor) + '</td><td class="mono">' + rp(v.Grand_Total) + '</td><td>' + esc(v.Alasan_Void) + '</td></tr>';
        }).join('') || '<tr><td colspan="4" class="muted" style="text-align:center">Tidak ada transaksi batal (Void).</td></tr>';

        var shiftRows = (d.shifts || []).map(function (s) {
          return '<tr><td>' + esc(s.Tanggal) + '</td><td>' + esc(s.Kasir) + '</td><td class="mono">' + rp(s.Nominal_Sistem) + '</td><td class="mono">' + rp(s.Nominal_Fisik) + '</td><td>' + badge(Number(s.Selisih) === 0 ? 'Cocok' : 'Selisih ' + rp(s.Selisih)) + '</td></tr>';
        }).join('');

        ctx.el.innerHTML =
          '<div class="page-head"><h1 class="page-title">Keuangan, Audit Void & Tutup Shift</h1>' +
            '<div style="display:flex;gap:8px"><button type="button" class="btn btn-outline btn-sm" id="btn-exp-csv">Export Excel/CSV</button>' +
            '<button type="button" class="btn btn-lime btn-sm" id="btn-tutup-shift">Tutup Buku Shift</button></div></div>' +
          '<div class="grid-4">' +
            '<div class="card-navy"><div class="muted" style="color:#94A3B8;font-size:12px">Total Omzet Lunas</div><div class="mono fw-700" style="font-size:20px;color:var(--lime)">' + rp(r.totalOmzet) + '</div></div>' +
            '<div class="card"><div class="muted" style="font-size:12px">Omzet Cuci</div><div class="mono fw-700" style="font-size:18px">' + rp(r.omzetLayanan) + '</div></div>' +
            '<div class="card"><div class="muted" style="font-size:12px">Omzet Upsell POS</div><div class="mono fw-700" style="font-size:18px">' + rp(r.omzetPos) + '</div></div>' +
            '<div class="card"><div class="muted" style="font-size:12px">Pengeluaran</div><div class="mono fw-700" style="font-size:18px;color:var(--err-tx)">' + rp(r.pengeluaran) + '</div></div>' +
          '</div>' +
          '<div class="grid-2">' +
            '<div class="card"><h3 style="font-family:var(--font-head);font-weight:800;font-style:italic;margin-bottom:10px">Tren Omzet: Cuci vs POS</h3>' + Charts.barGrouped(d.harian) + '</div>' +
            '<div class="card"><h3 style="font-family:var(--font-head);font-weight:800;font-style:italic;margin-bottom:10px">Metode Pembayaran</h3>' + Charts.donutPay(r.tunai, r.qris, r.transfer) + '</div>' +
          '</div>' +
          '<div class="card"><h3 style="font-family:var(--font-head);font-weight:800;font-style:italic;margin-bottom:10px;color:var(--err-tx)">Audit Transaksi Batal (Void)</h3>' +
            '<div class="table-wrap"><table class="tbl"><thead><tr><th>ID Nota</th><th>Plat</th><th>Nominal</th><th>Alasan & Pelaku</th></tr></thead><tbody>' + voidRows + '</tbody></table></div></div>' +
          '<div class="card"><h3 style="font-family:var(--font-head);font-weight:800;font-style:italic;margin-bottom:10px">Riwayat Tutup Buku Shift</h3>' +
            '<div class="table-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th>Kasir</th><th>Kas Sistem</th><th>Uang Fisik</th><th>Status</th></tr></thead><tbody>' + shiftRows + '</tbody></table></div></div>';

        ctx.el.querySelector('#btn-exp-csv').onclick = function () {
          var rows = (d.transaksi || []).map(function (t) { return [t.ID_Trx, t.Tanggal, t.Plat_Nomor, t.Status, t.Total_Layanan, t.Total_POS, t.Grand_Total, t.Metode_Bayar, t.Kasir, t.Alasan_Void]; });
          exportCsv('Laporan_OtoSteam.csv', ['ID_Trx', 'Tanggal', 'Plat', 'Status', 'Layanan', 'POS', 'Grand_Total', 'Metode', 'Kasir', 'Alasan_Void'], rows);
          Toast.tampil('File CSV/Excel berhasil diunduh!', 'ok');
        };
        ctx.el.querySelector('#btn-tutup-shift').onclick = function () {
          Modal.buka('Tutup Buku Shift Kasir',
            '<form id="shf-form"><div class="field"><label>Total Uang Tunai Fisik di Laci (Rp)</label><input class="input" type="number" id="shf-fisik" required min="0"></div>' +
            '<div class="field"><label>Keterangan</label><input class="input" id="shf-ket" placeholder="Shift Pagi / Sore"></div>' +
            '<button type="submit" class="btn btn-lime btn-block">Simpan & Hitung Selisih Kas</button></form>');
          document.getElementById('shf-form').onsubmit = function (e) {
            e.preventDefault();
            T('finance.shiftClose', { nominalFisik: Number(document.getElementById('shf-fisik').value), keterangan: document.getElementById('shf-ket').value }, { sesudah: [['finance.summary', {}]] })
              .then(function (res) { Modal.tutup(); Toast.tampil('Shift ditutup! Selisih kas: ' + rp(res.selisih), res.selisih === 0 ? 'ok' : 'warn'); Router._renderHal('finance', {}, false); });
          };
        };
      });
    }
  };

  // =========================================================================
  // LAYAR 8: PENGATURAN — RBAC (OWNER/KASIR/OPERATOR), KATALOG PRODUK, WHITE-LABEL
  // =========================================================================
  Halaman.settings = {
    muat: function () { return [['settings.get', {}]]; },
    render: function (ctx) {
      return Q('settings.get', {}).then(function (d) {
        if (ctx.basi()) return;
        var s = d.settings || {};
        var fonnte = (d.rahasia && d.rahasia.FONNTE_TOKEN) || {};
        var users = d.users || [];
        var catalog = d.catalog || [];
        var activeTab = 'rbac';

        function bukaModalUser(u) {
          u = u || {};
          Modal.buka(u.ID_User ? 'Edit Pengguna (' + esc(u.Username) + ')' : 'Tambah Pengguna Baru (RBAC)',
            '<form id="u-form">' +
              '<div class="field"><label>Nama Lengkap</label><input class="input" id="u-nama" required value="' + esc(u.Nama || '') + '" placeholder="Contoh: Budi Santoso"></div>' +
              '<div class="field"><label>Username Login</label><input class="input" id="u-uname" required value="' + esc(u.Username || '') + '" placeholder="Contoh: budi"></div>' +
              '<div class="field"><label>Password ' + (u.ID_User ? '(Kosongkan jika tidak diubah)' : '(Wajib min. 4 karakter)') + '</label><input class="input" type="password" id="u-pass" ' + (u.ID_User ? '' : 'required') + ' placeholder="••••••••"></div>' +
              '<div class="grid-2">' +
                '<div class="field"><label>Peran (Role RBAC)</label><select class="select" id="u-role">' +
                  '<option value="OWNER" ' + (u.Role === 'OWNER' ? 'selected' : '') + '>OWNER</option>' +
                  '<option value="KASIR" ' + (u.Role === 'KASIR' || !u.Role ? 'selected' : '') + '>KASIR</option>' +
                  '<option value="OPERATOR" ' + (u.Role === 'OPERATOR' ? 'selected' : '') + '>OPERATOR</option>' +
                '</select></div>' +
                '<div class="field"><label>Status Akun</label><select class="select" id="u-st">' +
                  '<option value="AKTIF" ' + (u.Status_Aktif !== 'NONAKTIF' ? 'selected' : '') + '>AKTIF</option>' +
                  '<option value="NONAKTIF" ' + (u.Status_Aktif === 'NONAKTIF' ? 'selected' : '') + '>NONAKTIF</option>' +
                '</select></div>' +
              '</div>' +
              '<div class="field"><label>Cabang</label><input class="input" id="u-cab" value="' + esc(u.Cabang || 'Cabang Pusat') + '"></div>' +
              '<button type="submit" class="btn btn-lime btn-block">Simpan Pengguna</button>' +
            '</form>');
          document.getElementById('u-form').onsubmit = function (e) {
            e.preventDefault();
            T('users.save', {
              ID_User: u.ID_User || '', Nama: document.getElementById('u-nama').value,
              Username: document.getElementById('u-uname').value, Password: document.getElementById('u-pass').value,
              Role: document.getElementById('u-role').value, Cabang: document.getElementById('u-cab').value,
              Status_Aktif: document.getElementById('u-st').value
            }, { sesudah: [['settings.get', {}], ['pos.catalog', {}]] }).then(function () {
              Modal.tutup(); Toast.tampil('Data pengguna berhasil disimpan!', 'ok'); Router._renderHal('settings', {}, false);
            }).catch(function (er) { Toast.tampil(er.message, 'err'); });
          };
        }

        function bukaModalCatalog(c) {
          c = c || {};
          Modal.buka(c.ID_Item ? 'Edit Produk / Paket' : 'Tambah Paket Cuci / Produk Upsell',
            '<form id="c-form">' +
              '<div class="grid-2">' +
                '<div class="field"><label>Tipe</label><select class="select" id="c-tipe">' +
                  '<option value="LAYANAN" ' + (c.Tipe !== 'POS' ? 'selected' : '') + '>Paket Jasa Cuci (LAYANAN)</option>' +
                  '<option value="POS" ' + (c.Tipe === 'POS' ? 'selected' : '') + '>Produk Upsell / Makanan / Minuman (POS)</option>' +
                '</select></div>' +
                '<div class="field"><label>Kategori</label><input class="input" id="c-kat" required value="' + esc(c.Kategori_Kendaraan || '') + '" placeholder="Mobil S/M / Motor / Minuman"></div>' +
              '</div>' +
              '<div class="field"><label>Nama Paket / Produk</label><input class="input" id="c-nama" required value="' + esc(c.Nama_Item || '') + '" placeholder="Contoh: Cuci Salju + Vakum / Es Kopi"></div>' +
              '<div class="grid-2">' +
                '<div class="field"><label>Harga (Rp)</label><input class="input" type="number" id="c-harga" required min="0" value="' + esc(c.Harga || 0) + '"></div>' +
                '<div class="field"><label>Stok (Khusus Produk POS)</label><input class="input" type="number" id="c-stok" value="' + esc(c.Stok !== '' && c.Stok !== undefined ? c.Stok : '') + '" placeholder="Kosongkan utk jasa cuci"></div>' +
              '</div>' +
              '<div class="grid-2">' +
                '<div class="field"><label>Tipe Komisi Operator</label><select class="select" id="c-tk">' +
                  '<option value="NOMINAL" ' + (c.Tipe_Komisi !== 'PERSEN' ? 'selected' : '') + '>Nominal (Rp)</option>' +
                  '<option value="PERSEN" ' + (c.Tipe_Komisi === 'PERSEN' ? 'selected' : '') + '>Persen (%)</option>' +
                '</select></div>' +
                '<div class="field"><label>Nilai Komisi</label><input class="input" type="number" id="c-nk" min="0" value="' + esc(c.Nilai_Komisi || 0) + '"></div>' +
              '</div>' +
              '<div class="field"><label>Status</label><select class="select" id="c-st">' +
                '<option value="AKTIF" ' + (c.Status_Aktif !== 'NONAKTIF' ? 'selected' : '') + '>AKTIF</option>' +
                '<option value="NONAKTIF" ' + (c.Status_Aktif === 'NONAKTIF' ? 'selected' : '') + '>NONAKTIF</option>' +
              '</select></div>' +
              '<button type="submit" class="btn btn-lime btn-block">Simpan Katalog</button>' +
            '</form>');
          document.getElementById('c-form').onsubmit = function (e) {
            e.preventDefault();
            T('catalog.save', {
              ID_Item: c.ID_Item || '', Tipe: document.getElementById('c-tipe').value,
              Kategori_Kendaraan: document.getElementById('c-kat').value, Nama_Item: document.getElementById('c-nama').value,
              Harga: Number(document.getElementById('c-harga').value), Stok: document.getElementById('c-stok').value,
              Tipe_Komisi: document.getElementById('c-tk').value, Nilai_Komisi: Number(document.getElementById('c-nk').value),
              Status_Aktif: document.getElementById('c-st').value
            }, { sesudah: [['settings.get', {}], ['pos.catalog', {}]] }).then(function () {
              Modal.tutup(); Toast.tampil('Produk/Paket berhasil disimpan!', 'ok'); Router._renderHal('settings', {}, false);
            }).catch(function (er) { Toast.tampil(er.message, 'err'); });
          };
        }

        function renderTabBody() {
          var box = ctx.el.querySelector('#set-body');
          if (activeTab === 'rbac') {
            var uRows = users.map(function (u) {
              return '<tr><td><b>' + esc(u.Nama) + '</b></td><td class="mono">' + esc(u.Username) + '</td><td>' + badge(u.Role) + '</td><td>' + esc(u.Cabang) + '</td><td>' + badge(u.Status_Aktif) + '</td>' +
                '<td><button type="button" class="btn btn-outline btn-sm" data-eu="' + esc(u.ID_User) + '">Edit</button></td></tr>';
            }).join('') || '<tr><td colspan="6" class="muted" style="text-align:center">Belum ada akun. Klik + Tambah Pengguna untuk membuat akun Owner, Kasir, atau Operator.</td></tr>';
            box.innerHTML =
              '<div class="card"><div class="page-head" style="margin-bottom:14px"><h3 style="font-family:var(--font-head);font-weight:800;font-style:italic">Manajemen Pengguna & Peran (RBAC)</h3>' +
                '<button type="button" class="btn btn-lime btn-sm" id="btn-add-u">+ Tambah Pengguna</button></div>' +
                '<div class="table-wrap"><table class="tbl"><thead><tr><th>Nama</th><th>Username</th><th>Peran</th><th>Cabang</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' + uRows + '</tbody></table></div></div>';
            document.getElementById('btn-add-u').onclick = function () { bukaModalUser(null); };
            box.querySelectorAll('[data-eu]').forEach(function (b) {
              b.onclick = function () { bukaModalUser(users.find(function (x) { return x.ID_User === b.getAttribute('data-eu'); })); };
            });
          } else if (activeTab === 'catalog') {
            var cRows = catalog.map(function (c) {
              return '<tr><td>' + badge(c.Tipe === 'POS' ? 'Upsell POS' : 'Paket Cuci') + '</td><td><b>' + esc(c.Nama_Item) + '</b><div class="muted" style="font-size:12px">' + esc(c.Kategori_Kendaraan) + '</div></td>' +
                '<td class="mono fw-700">' + rp(c.Harga) + '</td><td class="mono">' + (c.Tipe === 'POS' ? (c.Stok || 0) : (c.Tipe_Komisi === 'PERSEN' ? c.Nilai_Komisi + '%' : rp(c.Nilai_Komisi))) + '</td>' +
                '<td>' + badge(c.Status_Aktif) + '</td><td><button type="button" class="btn btn-outline btn-sm" data-ec="' + esc(c.ID_Item) + '">Edit</button></td></tr>';
            }).join('');
            box.innerHTML =
              '<div class="card"><div class="page-head" style="margin-bottom:14px"><h3 style="font-family:var(--font-head);font-weight:800;font-style:italic">Katalog Paket Cuci & Produk Upsell (POS)</h3>' +
                '<button type="button" class="btn btn-lime btn-sm" id="btn-add-c">+ Tambah Produk / Paket</button></div>' +
                '<div class="table-wrap"><table class="tbl"><thead><tr><th>Tipe</th><th>Nama & Kategori</th><th>Harga</th><th>Komisi / Stok</th><th>Status</th><th>Aksi</th></tr></thead><tbody>' + cRows + '</tbody></table></div></div>';
            document.getElementById('btn-add-c').onclick = function () { bukaModalCatalog(null); };
            box.querySelectorAll('[data-ec]').forEach(function (b) {
              b.onclick = function () { bukaModalCatalog(catalog.find(function (x) { return x.ID_Item === b.getAttribute('data-ec'); })); };
            });
          } else {
            box.innerHTML =
              '<div class="grid-2">' +
                '<div class="card"><h3 style="font-family:var(--font-head);font-weight:800;font-style:italic;margin-bottom:12px">Identitas White-Label & Loyalti</h3>' +
                  '<form id="set-form">' +
                    '<div class="field"><label>Nama Usaha</label><input class="input" id="s-nama" value="' + esc(s.NAMA_USAHA || '') + '"></div>' +
                    '<div class="field"><label>Alamat Usaha</label><input class="input" id="s-almt" value="' + esc(s.ALAMAT || '') + '"></div>' +
                    '<div class="field"><label>No. WhatsApp Toko</label><input class="input" id="s-wa" value="' + esc(s.NO_WA_TOKO || '') + '"></div>' +
                    '<div class="field"><label>Footer Struk Thermal 58mm</label><input class="input" id="s-foot" value="' + esc(s.FOOTER_STRUK || '') + '"></div>' +
                    '<div class="field"><label>Target Loyalti</label><input class="input" type="number" id="s-loy" value="' + esc(s.TARGET_LOYALTI || 5) + '"></div>' +
                    '<div class="field"><label>Notifikasi WA (Fonnte)</label><select class="select" id="s-waon"><option value="TIDAK" ' + (s.NOTIF_WA_AKTIF !== 'YA' ? 'selected' : '') + '>Mode Gratis (wa.me 1-Klik)</option><option value="YA" ' + (s.NOTIF_WA_AKTIF === 'YA' ? 'selected' : '') + '>Mode Otomatis (Fonnte API)</option></select></div>' +
                    '<button type="submit" class="btn btn-lime btn-block">Simpan Pengaturan</button>' +
                  '</form></div>' +
                '<div style="display:flex;flex-direction:column;gap:16px">' +
                  '<div class="card"><h3 style="font-family:var(--font-head);font-weight:800;font-style:italic;margin-bottom:10px">Kredensial Rahasia (Script Properties)</h3>' +
                    '<div class="muted" style="font-size:12px;margin-bottom:10px">Status Token Fonnte: <b>' + (fonnte.ada ? 'Terpasang (' + esc(fonnte.samaran) + ')' : 'Belum diatur') + '</b></div>' +
                    '<div style="display:flex;gap:8px"><input class="input" type="password" id="sec-fonnte" placeholder="Token API Fonnte..."><button type="button" class="btn btn-navy" id="btn-save-fonnte">Simpan</button></div></div>' +
                  '<div class="card"><h3 style="font-family:var(--font-head);font-weight:800;font-style:italic;margin-bottom:10px">Migrasi Database (Spreadsheet Lama)</h3>' +
                    '<div class="field"><label>ID / URL Spreadsheet Lama</label><input class="input" id="mig-id" placeholder="Tempel ID Spreadsheet lama..."></div>' +
                    '<div style="display:flex;gap:8px"><button type="button" class="btn btn-outline" id="btn-mig-dry">Pindai (Dry-Run)</button><button type="button" class="btn btn-lime" id="btn-mig-run">Jalankan Migrasi</button></div>' +
                    '<div id="mig-out" class="mono muted" style="margin-top:10px;font-size:12px"></div></div>' +
                '</div></div>';
            document.getElementById('set-form').onsubmit = function (e) {
              e.preventDefault();
              T('settings.save', {
                NAMA_USAHA: document.getElementById('s-nama').value, ALAMAT: document.getElementById('s-almt').value,
                NO_WA_TOKO: document.getElementById('s-wa').value, FOOTER_STRUK: document.getElementById('s-foot').value,
                TARGET_LOYALTI: document.getElementById('s-loy').value, NOTIF_WA_AKTIF: document.getElementById('s-waon').value
              }, { sesudah: [['settings.get', {}], ['auth.boot', {}]] }).then(function () { Toast.tampil('Pengaturan White-Label tersimpan!', 'ok'); });
            };
            document.getElementById('btn-save-fonnte').onclick = function () {
              var v = document.getElementById('sec-fonnte').value.trim(); if (!v) return;
              T('settings.saveSecret', { key: 'FONNTE_TOKEN', value: v }).then(function () { document.getElementById('sec-fonnte').value = ''; Toast.tampil('Token Fonnte diamankan!', 'ok'); });
            };
            document.getElementById('btn-mig-dry').onclick = function () {
              T('migrasi.run', { sourceId: document.getElementById('mig-id').value.trim(), dryRun: true }).then(function (r) { document.getElementById('mig-out').textContent = JSON.stringify(r, null, 2); });
            };
            document.getElementById('btn-mig-run').onclick = function () {
              T('migrasi.run', { sourceId: document.getElementById('mig-id').value.trim(), dryRun: false }).then(function (r) { document.getElementById('mig-out').textContent = JSON.stringify(r, null, 2); Toast.tampil('Migrasi selesai!', 'ok'); });
            };
          }
        }

        ctx.el.innerHTML =
          '<div class="page-head"><h1 class="page-title">Pengaturan OtoSteam</h1></div>' +
          '<div class="pills">' +
            '<button type="button" class="pill-tab aktif" data-stab="rbac">1. Pengguna & Peran (RBAC)</button>' +
            '<button type="button" class="pill-tab" data-stab="catalog">2. Paket Cuci & Upsell POS</button>' +
            '<button type="button" class="pill-tab" data-stab="brand">3. White-Label, Fonnte & Migrasi</button>' +
          '</div>' +
          '<div id="set-body"></div>';

        renderTabBody();
        ctx.el.querySelectorAll('[data-stab]').forEach(function (b) {
          b.onclick = function () {
            activeTab = b.getAttribute('data-stab');
            ctx.el.querySelectorAll('[data-stab]').forEach(function (x) { x.classList.toggle('aktif', x === b); });
            renderTabBody();
          };
        });
      });
    }
  };

  window.addEventListener('hashchange', function () { Router.tampilkan(); });
  window.addEventListener('DOMContentLoaded', function () {
    var bootLama = Sesi.bootTersimpan();
    if (bootLama && API.token) {
      Sesi.terapkanBoot(bootLama); Data.pulihkanSesi(); Router.tampilkan();
      if (!API.isDemo()) {
        API.panggil('auth.boot', {}, { diam: true }).then(function (b) {
          if (hashData(b) !== hashData(bootLama)) { Sesi.terapkanBoot(b); Shell.terpasang = false; Router.tampilkan(); }
        }).catch(function () {});
      }
    } else {
      Router.tampilkan();
    }
  });
})();
