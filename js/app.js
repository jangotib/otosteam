/**
 * app.js — Router Instan Turbo2 & 8 Layar Utama OtoSteam v1.0
 */
(function () {
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function rp(n) { return 'Rp ' + Math.round(Number(n || 0)).toLocaleString('id-ID'); }
  function badge(st) {
    var cls = String(st || '').toLowerCase();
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

  // --- SESI & BOOT (Turbo2 §4.3: 1-Call Login & 0-Wait F5) ---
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

  // --- ROUTER INSTAN (Turbo2 §4.5: seq guard + 90ms delayed skeleton + segarkanDiam) ---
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

  // --- SHELL (Sidebar + Topbar) ---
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
      // Prefetch idle 3 menu teratas (Turbo2 §4.4)
      Data.prefetch((b.menu || []).slice(0, 3).reduce(function (acc, m) {
        var d = Halaman[m.id]; return d && d.muat ? acc.concat(d.muat()) : acc;
      }, []));
    },
    tandaiAktif: function (id) {
      document.querySelectorAll('[data-nav]').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-nav') === id); });
    }
  };

  // =========================================================================
  // LAYAR 1: PUBLIC TV ANTREAN (TANPA LOGIN)
  // =========================================================================
  function renderTvPublic() {
    Shell.terpasang = false;
    Q('public.tv', {}, { ttl: 10000 }).then(function (d) {
      var cols = [
        { key: 'Antre', label: 'Antre', bg: 'var(--warn-bg)', tx: 'var(--warn-tx)' },
        { key: 'Dicuci', label: 'Sedang Dicuci', bg: 'var(--info-bg)', tx: 'var(--info-tx)' },
        { key: 'Finishing', label: 'Finishing / Vakum', bg: 'var(--navy)', tx: 'var(--lime)' },
        { key: 'Selesai', label: 'Siap Diambil', bg: 'var(--ok-bg)', tx: 'var(--ok-tx)' }
      ];
      var boardHtml = cols.map(function (c) {
        var list = (d.items || []).filter(function (i) { return i.status === c.key; });
        var cards = list.length ? list.map(function (i) {
          return '<div class="tv-card ' + (c.key === 'Selesai' ? 'ready' : '') + '">' +
            '<div class="tv-plat">' + esc(i.plat) + '</div>' +
            '<div class="muted" style="font-size:12px;margin-top:4px">' + esc(i.layanan) + '</div></div>';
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
          '<div><h1>Showroom Clean,<br>Managed in 1 Click.</h1><p style="margin-top:14px;font-weight:600;color:var(--ink);max-width:420px">Kasir 4-langkah, Cross-Sell POS Toko, Komisi & Kasbon Operator, Audit Void, dan CRM WhatsApp dalam satu aplikasi biaya server Rp 0.</p></div>' +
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
  // LAYAR 3: KASIR & ANTREAN 4-LANGKAH + CROSS-SELL POS
  // =========================================================================
  Halaman.pos = {
    muat: function () { return [['pos.catalog', {}]]; },
    render: function (ctx) {
      return Q('pos.catalog', {}).then(function (cat) {
        if (ctx.basi()) return;
        var cartLay = [], cartPos = [], selOps = [], metode = 'Tunai', tab = 'LAYANAN', diskonLoyalti = 0, noWaPel = '', namaPel = '';

        function renderCart() {
          var subLay = cartLay.reduce(function (s, i) { return s + i.harga * i.qty; }, 0);
          var subPos = cartPos.reduce(function (s, i) { return s + i.harga * i.qty; }, 0);
          var grand = Math.max(0, subLay + subPos - diskonLoyalti);
          var listHtml = cartLay.concat(cartPos).map(function (i) {
            return '<div style="display:flex;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--border);font-size:13px">' +
              '<span>' + esc(i.nama) + ' ×' + i.qty + '</span><span class="mono fw-700">' + rp(i.harga * i.qty) + '</span></div>';
          }).join('') || '<div class="muted" style="text-align:center;padding:18px;font-size:12.5px">Pilih paket cuci atau item POS di sebelah kiri.</div>';
          ctx.el.querySelector('#cart-list').innerHTML = listHtml;
          ctx.el.querySelector('#cart-total').textContent = rp(grand);
        }

        function renderGrid() {
          var items = (cat.items || []).filter(function (i) { return i.Tipe === tab; });
          ctx.el.querySelector('#svc-grid').innerHTML = items.map(function (i) {
            return '<div class="svc-card" data-add="' + esc(i.ID_Item) + '">' +
              '<div class="svc-top"><span class="svc-cat">' + esc(i.Kategori_Kendaraan) + '</span>' + (i.Stok !== '' ? '<span class="badge lime">Stok ' + i.Stok + '</span>' : '') + '</div>' +
              '<div class="svc-body"><div class="svc-name">' + esc(i.Nama_Item) + '</div><div class="price-tag"><span>' + rp(i.Harga) + '</span></div></div>' +
            '</div>';
          }).join('');
          ctx.el.querySelectorAll('[data-add]').forEach(function (card) {
            card.onclick = function () {
              var id = card.getAttribute('data-add');
              var it = cat.items.find(function (x) { return x.ID_Item === id; });
              if (!it) return;
              var arr = it.Tipe === 'LAYANAN' ? cartLay : cartPos;
              var ex = arr.find(function (x) { return x.id === id; });
              if (ex) ex.qty++;
              else arr.push({ id: it.ID_Item, nama: it.Nama_Item, harga: Number(it.Harga), qty: 1, tipeKomisi: it.Tipe_Komisi, nilaiKomisi: Number(it.Nilai_Komisi) });
              renderCart();
            };
          });
        }

        var opsHtml = (cat.operators || []).map(function (o) {
          return '<button type="button" class="pill-tab" data-op="' + esc(o.id) + '" data-opname="' + esc(o.nama) + '">' + esc(o.nama) + '</button>';
        }).join('');

        var queueHtml = (cat.queue || []).map(function (q) {
          return '<tr><td class="mono fw-700">' + esc(q.Plat_Nomor) + '</td><td>' + badge(q.Status) + '</td><td class="mono">' + rp(q.Grand_Total) + '</td>' +
            '<td style="display:flex;gap:6px;flex-wrap:wrap">' +
              '<button type="button" class="btn btn-lime btn-sm" data-st="' + esc(q.ID_Trx) + '" data-next="' + (q.Status === 'Antre' ? 'Dicuci' : q.Status === 'Dicuci' ? 'Finishing' : 'Selesai') + '">' + (q.Status === 'Antre' ? 'Mulai' : q.Status === 'Dicuci' ? 'Finishing' : 'Selesai') + '</button>' +
              '<button type="button" class="btn btn-danger btn-sm" data-void="' + esc(q.ID_Trx) + '">Void</button>' +
            '</td></tr>';
        }).join('') || '<tr><td colspan="4" class="muted" style="text-align:center">Belum ada antrean aktif.</td></tr>';

        ctx.el.innerHTML =
          '<div class="ribbon-4">' +
            '<div class="step-chip"><span class="step-num">1</span> Input Plat & Cek Loyalti</div>' +
            '<div class="step-chip"><span class="step-num">2</span> Layanan & Multi-Operator</div>' +
            '<div class="step-chip"><span class="step-num">3</span> Cross-Sell POS Toko</div>' +
            '<div class="step-chip"><span class="step-num">4</span> Bayar & Struk 58mm</div>' +
          '</div>' +
          '<div class="split-pos">' +
            '<div style="display:flex;flex-direction:column;gap:16px">' +
              '<div class="card">' +
                '<div class="grid-2">' +
                  '<div class="field"><label>Plat Nomor Kendaraan</label><input class="input plat-input" id="pos-plat" placeholder="B 1234 OTO"></div>' +
                  '<div class="field"><label>No. WhatsApp Pelanggan (Opsional)</label><input class="input" id="pos-wa" placeholder="0812xxxxxxxx"></div>' +
                '</div>' +
                '<div id="loyalti-banner"></div>' +
                '<div style="margin:8px 0 12px"><div class="fw-700" style="font-size:12.5px;margin-bottom:6px">Pilih Operator (Bisa Tim >1 Orang):</div><div class="pills">' + (opsHtml || '<span class="muted">Belum ada operator</span>') + '</div></div>' +
                '<div class="pills" style="margin-bottom:14px"><button type="button" class="pill-tab aktif" data-tab="LAYANAN">Paket Cuci & Detailing</button><button type="button" class="pill-tab" data-tab="POS">Cross-Sell POS (Kopi, Parfum)</button></div>' +
                '<div class="svc-grid" id="svc-grid"></div>' +
              '</div>' +
              '<div class="card"><div class="page-head" style="margin-bottom:12px"><h3 style="font-family:var(--font-head);font-weight:800;font-style:italic">Antrean Aktif</h3></div>' +
                '<div class="table-wrap"><table class="tbl"><thead><tr><th>Plat Nomor</th><th>Status</th><th>Total</th><th>Aksi</th></tr></thead><tbody>' + queueHtml + '</tbody></table></div></div>' +
            '</div>' +
            '<div class="card" style="position:sticky;top:82px">' +
              '<h3 style="font-family:var(--font-head);font-weight:800;font-style:italic;margin-bottom:12px">Tagihan Aktif</h3>' +
              '<div id="cart-list"></div>' +
              '<div style="display:flex;justify-content:space-between;align-items:center;margin:14px 0;padding-top:10px;border-top:2px solid var(--navy)"><span class="fw-700">GRAND TOTAL</span><span class="mono fw-700" id="cart-total" style="font-size:20px">Rp 0</span></div>' +
              '<div class="pills" style="margin-bottom:14px">' +
                '<button type="button" class="pill-tab aktif" data-pay="Tunai">Tunai</button>' +
                '<button type="button" class="pill-tab" data-pay="QRIS">QRIS</button>' +
                '<button type="button" class="pill-tab" data-pay="Transfer">Transfer</button>' +
              '</div>' +
              '<button type="button" class="btn btn-lime btn-block" id="btn-bayar">Bayar & Cetak Struk 58mm →</button>' +
            '</div>' +
          '</div>';

        renderGrid(); renderCart();

        ctx.el.querySelectorAll('[data-tab]').forEach(function (b) {
          b.onclick = function () {
            tab = b.getAttribute('data-tab');
            ctx.el.querySelectorAll('[data-tab]').forEach(function (x) { x.classList.toggle('aktif', x === b); });
            renderGrid();
          };
        });
        ctx.el.querySelectorAll('[data-op]').forEach(function (b) {
          b.onclick = function () {
            var id = b.getAttribute('data-op'), nama = b.getAttribute('data-opname');
            b.classList.toggle('aktif');
            var idx = selOps.findIndex(function (x) { return x.id === id; });
            if (idx > -1) selOps.splice(idx, 1); else selOps.push({ id: id, nama: nama });
          };
        });
        ctx.el.querySelectorAll('[data-pay]').forEach(function (b) {
          b.onclick = function () {
            metode = b.getAttribute('data-pay');
            ctx.el.querySelectorAll('[data-pay]').forEach(function (x) { x.classList.toggle('aktif', x === b); });
          };
        });

        // Lookup Plat Nomor & Auto-Loyalti
        var platEl = ctx.el.querySelector('#pos-plat');
        platEl.addEventListener('blur', function () {
          var v = platEl.value.trim();
          if (!v) return;
          Q('pos.lookupPlat', { plat: v }).then(function (r) {
            var bnr = ctx.el.querySelector('#loyalti-banner');
            if (r && r.found) {
              noWaPel = r.pelanggan.No_WA || ''; namaPel = r.pelanggan.Nama || '';
              if (noWaPel && !ctx.el.querySelector('#pos-wa').value) ctx.el.querySelector('#pos-wa').value = noWaPel;
              if (r.berhakGratis) {
                bnr.innerHTML = '<div style="background:var(--lime);color:var(--ink);padding:10px 14px;border-radius:10px;font-weight:800;margin-bottom:10px;display:flex;justify-content:space-between;align-items:center">' +
                  '<span>🎉 Pelanggan VIP (' + esc(namaPel) + ') — BERHAK GRATIS CUCI!</span><button type="button" class="btn btn-navy btn-sm" id="btn-klaim">Terapkan Gratis</button></div>';
                document.getElementById('btn-klaim').onclick = function () {
                  diskonLoyalti = cartLay.length ? cartLay[0].harga : 50000;
                  Toast.tampil('Diskon Loyalti diterapkan!', 'ok');
                  renderCart();
                };
              } else {
                bnr.innerHTML = '<div class="badge info" style="margin-bottom:10px">Pelanggan Lama: ' + esc(namaPel) + ' • Poin Loyalti ' + r.pelanggan.Poin_Loyalti + '/' + r.targetLoyalti + '</div>';
              }
            } else { bnr.innerHTML = ''; }
          });
        });

        ctx.el.querySelector('#btn-bayar').onclick = function () {
          var plat = platEl.value.trim();
          if (!plat) { Toast.tampil('Ketik plat nomor kendaraan terlebih dahulu.', 'err'); return; }
          if (!cartLay.length && !cartPos.length) { Toast.tampil('Pilih minimal 1 paket cuci atau item POS.', 'err'); return; }
          var btn = this; btn.disabled = true; btn.textContent = 'Menyimpan...';
          var wa = ctx.el.querySelector('#pos-wa').value.trim() || noWaPel;
          T('pos.create', {
            platNomor: plat, noWa: wa, namaPelanggan: namaPel,
            layanan: cartLay, posItems: cartPos, operators: selOps,
            diskonLoyalti: diskonLoyalti, metodeBayar: metode
          }, { sesudah: [['pos.catalog', {}]] }).then(function (res) {
            Toast.tampil('Transaksi ' + res.trx.ID_Trx + ' berhasil disimpan!', 'ok');
            StrukPrinter.bukaModal(res.trx, Sesi.boot.branding, wa);
            Router._renderHal('pos', {}, false);
          }).catch(function (er) { btn.disabled = false; btn.textContent = 'Bayar & Cetak Struk 58mm →'; Toast.tampil(er.message, 'err'); });
        };

        ctx.el.querySelectorAll('[data-st]').forEach(function (b) {
          b.onclick = function () {
            T('pos.updateStatus', { id: b.getAttribute('data-st'), status: b.getAttribute('data-next') }, { sesudah: [['pos.catalog', {}]] })
              .then(function () { Toast.tampil('Status cucian diperbarui!', 'ok'); Router._renderHal('pos', {}, false); });
          };
        });

        ctx.el.querySelectorAll('[data-void]').forEach(function (b) {
          b.onclick = function () {
            var id = b.getAttribute('data-void');
            Modal.buka('Batalkan Transaksi (Audit Void)',
              '<form id="void-form"><div class="field"><label>Alasan Pembatalan (Wajib Dicatat)</label><textarea class="textarea" id="void-alasan" required placeholder="Contoh: Salah input paket / pelanggan batal"></textarea></div>' +
              '<button type="submit" class="btn btn-danger btn-block">Konfirmasi Void Transaksi</button></form>');
            document.getElementById('void-form').onsubmit = function (e) {
              e.preventDefault();
              T('pos.void', { id: id, alasan: document.getElementById('void-alasan').value.trim() }, { sesudah: [['pos.catalog', {}]] })
                .then(function () { Modal.tutup(); Toast.tampil('Transaksi dibatalkan & masuk Audit Void.', 'warn'); Router._renderHal('pos', {}, false); })
                .catch(function (er) { Toast.tampil(er.message, 'err'); });
            };
          };
        });
      });
    }
  };

  // =========================================================================
  // LAYAR 4: TUGAS OPERATOR (MOBILE-FIRST)
  // =========================================================================
  Halaman.operator = {
    muat: function () { return [['operator.tasks', {}]]; },
    render: function (ctx) {
      return Q('operator.tasks', {}).then(function (d) {
        if (ctx.basi()) return;
        var cards = (d.tasks || []).map(function (t) {
          var next = t.Status === 'Antre' ? 'Dicuci' : t.Status === 'Dicuci' ? 'Finishing' : 'Selesai';
          return '<div class="card"><div style="display:flex;justify-content:space-between;align-items:center"><span class="mono fw-700" style="font-size:22px">' + esc(t.Plat_Nomor) + '</span>' + badge(t.Status) + '</div>' +
            '<div class="muted" style="margin:8px 0 14px;font-size:13px">Nota: ' + esc(t.ID_Trx) + '</div>' +
            '<button type="button" class="btn btn-lime btn-block" data-opst="' + esc(t.ID_Trx) + '" data-next="' + next + '">' + (next === 'Dicuci' ? 'Mulai Cuci →' : next === 'Finishing' ? 'Lanjut Finishing →' : 'Selesai Cuci ✓') + '</button></div>';
        }).join('') || '<div class="card muted" style="text-align:center;padding:32px">Belum ada antrean cuci aktif.</div>';

        ctx.el.innerHTML =
          '<div class="card-navy" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">' +
            '<div><div class="muted" style="color:#94A3B8;font-size:12px">Komisi Berjalan</div><div class="mono fw-700" style="font-size:24px;color:var(--lime)">' + rp(d.totalKomisi) + '</div></div>' +
            '<div><div class="muted" style="color:#94A3B8;font-size:12px">Sisa Kasbon</div><div class="mono fw-700" style="font-size:20px;color:#FEF9C3">' + rp(d.totalKasbon) + '</div></div>' +
          '</div><div class="grid-2">' + cards + '</div>';

        ctx.el.querySelectorAll('[data-opst]').forEach(function (b) {
          b.onclick = function () {
            T('pos.updateStatus', { id: b.getAttribute('data-opst'), status: b.getAttribute('data-next') }, { sesudah: [['operator.tasks', {}]] })
              .then(function () { Toast.tampil('Status diperbarui!', 'ok'); Router._renderHal('operator', {}, false); });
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
            '<div class="field"><label>Pesan Promo (gunakan {nama} dan {plat})</label><textarea class="textarea" id="bl-msg" required>Halo {nama}, yuk cuci mobil {plat} minggu ini dan dapatkan promo spesial!</textarea></div>' +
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
            '<div class="card-navy"><div class="muted" style="color:#94A3B8;font-size:12px">Total Omzet</div><div class="mono fw-700" style="font-size:20px;color:var(--lime)">' + rp(r.totalOmzet) + '</div></div>' +
            '<div class="card"><div class="muted" style="font-size:12px">Omzet Cuci</div><div class="mono fw-700" style="font-size:18px">' + rp(r.omzetLayanan) + '</div></div>' +
            '<div class="card"><div class="muted" style="font-size:12px">Omzet POS Toko</div><div class="mono fw-700" style="font-size:18px">' + rp(r.omzetPos) + '</div></div>' +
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
  // LAYAR 8: PENGATURAN WHITE-LABEL, FONNTE, PRINTER & MIGRASI
  // =========================================================================
  Halaman.settings = {
    muat: function () { return [['settings.get', {}]]; },
    render: function (ctx) {
      return Q('settings.get', {}).then(function (d) {
        if (ctx.basi()) return;
        var s = d.settings || {};
        var fonnte = (d.rahasia && d.rahasia.FONNTE_TOKEN) || {};
        ctx.el.innerHTML =
          '<div class="page-head"><h1 class="page-title">Pengaturan White-Label, WA & Migrasi</h1></div>' +
          '<div class="grid-2">' +
            '<div class="card"><h3 style="font-family:var(--font-head);font-weight:800;font-style:italic;margin-bottom:12px">Identitas White-Label & Loyalti</h3>' +
              '<form id="set-form">' +
                '<div class="field"><label>Nama Usaha</label><input class="input" id="s-nama" value="' + esc(s.NAMA_USAHA || '') + '"></div>' +
                '<div class="field"><label>Alamat Usaha</label><input class="input" id="s-almt" value="' + esc(s.ALAMAT || '') + '"></div>' +
                '<div class="field"><label>No. WhatsApp Toko</label><input class="input" id="s-wa" value="' + esc(s.NO_WA_TOKO || '') + '"></div>' +
                '<div class="field"><label>Footer Struk Thermal 58mm</label><input class="input" id="s-foot" value="' + esc(s.FOOTER_STRUK || '') + '"></div>' +
                '<div class="field"><label>Target Loyalti (Gratis 1x setiap N cuci)</label><input class="input" type="number" id="s-loy" value="' + esc(s.TARGET_LOYALTI || 5) + '"></div>' +
                '<div class="field"><label>Notifikasi WA Otomatis (Fonnte)</label><select class="select" id="s-waon"><option value="TIDAK" ' + (s.NOTIF_WA_AKTIF !== 'YA' ? 'selected' : '') + '>Mode Gratis (wa.me 1-Klik)</option><option value="YA" ' + (s.NOTIF_WA_AKTIF === 'YA' ? 'selected' : '') + '>Mode Otomatis (Fonnte API)</option></select></div>' +
                '<button type="submit" class="btn btn-lime btn-block">Simpan Pengaturan</button>' +
              '</form></div>' +
            '<div style="display:flex;flex-direction:column;gap:16px">' +
              '<div class="card"><h3 style="font-family:var(--font-head);font-weight:800;font-style:italic;margin-bottom:10px">Kredensial Rahasia (Script Properties)</h3>' +
                '<div class="muted" style="font-size:12px;margin-bottom:10px">Token Fonnte tersimpan aman di Script Properties, tidak pernah di Google Sheets. Status: <b>' + (fonnte.ada ? 'Terpasang (' + esc(fonnte.samaran) + ')' : 'Belum diatur') + '</b></div>' +
                '<div style="display:flex;gap:8px"><input class="input" type="password" id="sec-fonnte" placeholder="Masukkan Token API Fonnte baru..."><button type="button" class="btn btn-navy" id="btn-save-fonnte">Simpan</button></div></div>' +
              '<div class="card"><h3 style="font-family:var(--font-head);font-weight:800;font-style:italic;margin-bottom:10px">Migrasi Database (Spreadsheet Lama)</h3>' +
                '<div class="field"><label>ID / URL Spreadsheet Lama</label><input class="input" id="mig-id" placeholder="Tempel ID Spreadsheet lama..."></div>' +
                '<div style="display:flex;gap:8px"><button type="button" class="btn btn-outline" id="btn-mig-dry">Pindai (Dry-Run)</button><button type="button" class="btn btn-lime" id="btn-mig-run">Jalankan Migrasi</button></div>' +
                '<div id="mig-out" class="mono muted" style="margin-top:10px;font-size:12px"></div></div>' +
            '</div>' +
          '</div>';

        ctx.el.querySelector('#set-form').onsubmit = function (e) {
          e.preventDefault();
          T('settings.save', {
            NAMA_USAHA: document.getElementById('s-nama').value,
            ALAMAT: document.getElementById('s-almt').value,
            NO_WA_TOKO: document.getElementById('s-wa').value,
            FOOTER_STRUK: document.getElementById('s-foot').value,
            TARGET_LOYALTI: document.getElementById('s-loy').value,
            NOTIF_WA_AKTIF: document.getElementById('s-waon').value
          }, { sesudah: [['settings.get', {}], ['auth.boot', {}]] }).then(function () { Toast.tampil('Pengaturan White-Label tersimpan!', 'ok'); });
        };
        ctx.el.querySelector('#btn-save-fonnte').onclick = function () {
          var v = document.getElementById('sec-fonnte').value.trim();
          if (!v) return;
          T('settings.saveSecret', { key: 'FONNTE_TOKEN', value: v }).then(function () {
            document.getElementById('sec-fonnte').value = '';
            Toast.tampil('Token Fonnte diamankan di Script Properties!', 'ok');
          });
        };
        function runMig(dry) {
          var id = document.getElementById('mig-id').value.trim();
          if (!id) { Toast.tampil('Masukkan ID Spreadsheet lama.', 'warn'); return; }
          T('migrasi.run', { sourceId: id, dryRun: dry }).then(function (res) {
            document.getElementById('mig-out').textContent = JSON.stringify(res, null, 2);
            Toast.tampil(dry ? 'Pindai Dry-Run selesai.' : 'Migrasi data selesai!', 'ok');
          }).catch(function (er) { Toast.tampil(er.message, 'err'); });
        }
        ctx.el.querySelector('#btn-mig-dry').onclick = function () { runMig(true); };
        ctx.el.querySelector('#btn-mig-run').onclick = function () { runMig(false); };
      });
    }
  };

  // --- BOOTSTRAP APLIKASI (0-Wait F5) ---
  window.addEventListener('hashchange', function () { Router.tampilkan(); });
  window.addEventListener('DOMContentLoaded', function () {
    var bootLama = Sesi.bootTersimpan();
    if (bootLama && API.token) {
      Sesi.terapkanBoot(bootLama);
      Data.pulihkanSesi();
      Router.tampilkan();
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
