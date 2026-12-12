/**
 * api.js — Mesin Jaringan & Cache SWR Turbo2 (Anti-CORS text/plain, Batcher, Dedupe, Prefetch, PWA)
 */
var CFG = window.CONFIG || {};
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }

var BACA = {};
['auth.boot', 'public.tv', 'public.struk', 'pos.catalog', 'pos.lookupPlat', 'operator.tasks', 'komisi.summary', 'crm.list', 'finance.summary', 'settings.get', 'struk.list', 'printer.get'].forEach(function (a) { BACA[a] = 1; });

function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

var Muat = {
  n: 0,
  mulai: function () { this.n++; var el = document.getElementById('top-progress'); if (el) { el.classList.remove('selesai'); el.classList.add('aktif'); } },
  selesai: function () { this.n = Math.max(0, this.n - 1); if (!this.n) { var el = document.getElementById('top-progress'); if (el) { el.classList.remove('aktif'); el.classList.add('selesai'); } } }
};

var API = {
  token: '', lastMs: 0,
  isDemo: function () {
    return !CFG.GAS_API_URL || CFG.GAS_API_URL.indexOf('https://script.google.com/') !== 0 || sessionStorage.getItem('otosteam_demo') === '1';
  },
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this;
    if (this.isDemo()) {
      return window.DEMO.handle(action, payload).then(function (res) {
        if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, null);
        return o.lengkap ? res : res.data;
      });
    }
    var req = { action: action, token: this.token, payload: Object.assign({}, payload || {}) };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login') Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch') Data.setelahTulis(o.sesudah, res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    var self = this, ctrl = window.AbortController ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    var bolehUlang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(req),
      redirect: 'follow',
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { return JSON.parse(t); })
      .then(function (res) {
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) {
          return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        }
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        throw new ApiError('JARINGAN', 'Tidak dapat terhubung ke server GAS.');
      });
  },
  hangatkan: function (lingkup) {
    if (this.isDemo()) return;
    try {
      var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0;
      if (Date.now() - t < 240000) return;
      sessionStorage.setItem(k, Date.now());
      fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () {});
    } catch (e) {}
  }
};

var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () {}); }, 600);

function hashData(d) { var s = JSON.stringify(d || ''), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }

var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) {
      if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
      return Promise.resolve(e.d);
    }
    return this._jaringan(a, p, k, false);
  },
  _jaringan: function (a, p, k, latar) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, p, latar).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k] && window.Router) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1 || API.isDemo()) {
        paket.forEach(function (j) { API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); });
        continue;
      }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.ok) j.ok(r.data);
              else j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message));
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + (window.Sesi ? Sesi.uid : '')); } catch (e) {} },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { daftar.forEach(function (x) { var k = self.kunci(x[0], x[1]); if (!self.c[k] && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2000 }); else setTimeout(f, 700);
  },
  simpanSesi: debounce(function () {
    try {
      var o = {};
      Object.keys(Data.c).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 25).forEach(function (k) { o[k] = Data.c[k]; });
      sessionStorage.setItem('swr_' + (window.Sesi ? Sesi.uid : ''), JSON.stringify(o));
    } catch (e) {}
  }, 1000),
  pulihkanSesi: function () {
    try {
      var o = JSON.parse(sessionStorage.getItem('swr_' + (window.Sesi ? Sesi.uid : '')) || '{}');
      Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; });
    } catch (e) {}
  }
};

function Q(a, p, o) { return Data.ambil(a, p, o); }
function T(a, p, o) { return API.panggil(a, p, o); }

// Registrasi Service Worker & Tombol Install PWA (gas-pwa-github)
window.PWA = { deferredPrompt: null };
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('./sw.js').catch(function () {});
  });
}
window.addEventListener('beforeinstallprompt', function (e) {
  e.preventDefault();
  window.PWA.deferredPrompt = e;
  var btn = document.getElementById('btn-install-pwa');
  if (btn) btn.style.display = 'inline-flex';
});
