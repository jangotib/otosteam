/**
 * struk-printer.js — Mesin Cetak Struk Thermal 58/80mm (Web Bluetooth ESC/POS, RawBT, Browser Print, WA)
 * Standar: gas-struk-resi-printer (Render di Perangkat, 1 Render untuk Semua Output)
 */
window.StrukPrinter = {
  cfg: { lebar: 58, metode: 'browser', rangkap: 1, autoCut: true },
  pasang: function (o) { if (o && o.server) this.cfg = Object.assign(this.cfg, o.server); },

  rp: function (n) { return 'Rp ' + Math.round(Number(n || 0)).toLocaleString('id-ID'); },

  susunTeks: function (trx, toko) {
    var col = this.cfg.lebar === 80 ? 48 : 32;
    var hr = function (ch) { return new Array(col + 1).join(ch || '-'); };
    var lr = function (l, r) {
      l = String(l); r = String(r);
      var sp = Math.max(1, col - l.length - r.length);
      return l + new Array(sp + 1).join(' ') + r;
    };
    var center = function (s) {
      s = String(s).slice(0, col);
      var sp = Math.max(0, Math.floor((col - s.length) / 2));
      return new Array(sp + 1).join(' ') + s;
    };
    var layanan = [], pos = [], ops = [];
    try { layanan = JSON.parse(trx.JSON_Layanan || '[]'); } catch (e) {}
    try { pos = JSON.parse(trx.JSON_POS || '[]'); } catch (e) {}
    try { ops = JSON.parse(trx.JSON_Operator || '[]'); } catch (e) {}

    var lines = [
      center((toko.namaUsaha || 'OTOSTEAM').toUpperCase()),
      center(toko.alamat || ''),
      center('WA: ' + (toko.wa || '-')),
      hr('='),
      lr('Nota', trx.ID_Trx),
      lr('Tgl', String(trx.Tanggal || '').slice(0, 16)),
      lr('Kasir', trx.Kasir || '-'),
      lr('Plat', trx.Plat_Nomor),
      ops.length ? lr('Tim', ops.map(function (o) { return o.nama.split(' ')[0]; }).join(',')) : '',
      hr('-')
    ].filter(Boolean);

    layanan.concat(pos).forEach(function (it) {
      var q = Number(it.qty || 1);
      lines.push(String(it.nama).slice(0, col));
      lines.push(lr('  ' + q + 'x ' + StrukPrinter.rp(it.harga), StrukPrinter.rp(q * Number(it.harga))));
    });

    lines.push(hr('-'));
    if (Number(trx.Diskon_Loyalti || 0) > 0) lines.push(lr('Diskon Loyalti', '-' + this.rp(trx.Diskon_Loyalti)));
    lines.push(lr('TOTAL', this.rp(trx.Grand_Total)));
    lines.push(lr('Bayar (' + (trx.Metode_Bayar || 'Tunai') + ')', this.rp(trx.Grand_Total)));
    lines.push(hr('-'));
    lines.push(center('[ ' + (trx.Status === 'Batal' ? 'DIBATALKAN' : 'LUNAS') + ' ]'));
    lines.push(center(toko.footerStruk || 'Terima kasih!'));
    return lines.join('\n');
  },

  cetakBrowser: function (teks) {
    var w = window.open('', '_blank', 'width=340,height=600');
    if (!w) { Toast.tampil('Izinkan pop-up browser untuk mencetak struk.', 'warn'); return; }
    w.document.write('<!DOCTYPE html><html><head><title>Struk OtoSteam</title><style>@page{margin:2mm;size:' + this.cfg.lebar + 'mm auto}body{font-family:monospace;font-size:11px;white-space:pre;margin:0;padding:4px}</style></head><body>' + teks.replace(/</g, '&lt;') + '<script>window.onload=function(){window.print();setTimeout(function(){window.close();},400);};</script></body></html>');
    w.document.close();
  },

  cetakBluetooth: function (teks) {
    if (!navigator.bluetooth) {
      Toast.tampil('Browser ini tidak mendukung Web Bluetooth. Dialihkan ke Dialog Cetak.', 'warn');
      this.cetakBrowser(teks);
      return;
    }
    var encoder = new TextEncoder();
    var payload = encoder.encode('\x1B\x40' + teks + '\n\n\n\x1D\x56\x41\x00');
    navigator.bluetooth.requestDevice({ acceptAllDevices: true, optionalServices: ['000018f0-0000-1000-8000-00805f9b34fb'] })
      .then(function (dev) { return dev.gatt.connect(); })
      .then(function (srv) { return srv.getPrimaryService('000018f0-0000-1000-8000-00805f9b34fb'); })
      .then(function (svc) { return svc.getCharacteristic('00002af1-0000-1000-8000-00805f9b34fb'); })
      .then(function (ch) {
        var p = Promise.resolve();
        for (var i = 0; i < payload.length; i += 20) {
          (function (chunk) { p = p.then(function () { return ch.writeValue(chunk); }); })(payload.slice(i, i + 20));
        }
        return p;
      })
      .then(function () { Toast.tampil('Struk berhasil dicetak ke Printer Bluetooth!', 'ok'); })
      .catch(function () {
        Toast.tampil('Koneksi Bluetooth dibatalkan/gagal. Dialihkan ke Dialog Cetak.', 'warn');
        StrukPrinter.cetakBrowser(teks);
      });
  },

  cetakRawBT: function (teks) {
    var b64 = btoa(unescape(encodeURIComponent(teks + '\n\n\n')));
    window.location.href = 'rawbt:base64,' + b64;
  },

  kirimWaGratis: function (noWa, teks) {
    var d = String(noWa || '').replace(/\D/g, '');
    if (d.indexOf('0') === 0) d = '62' + d.slice(1);
    var url = 'https://wa.me/' + d + '?text=' + encodeURIComponent('```\n' + teks + '\n```');
    window.open(url, '_blank');
  },

  bukaModal: function (trx, toko, noWa) {
    var teks = this.susunTeks(trx, toko);
    Modal.buka('Pratinjau Struk Thermal ' + this.cfg.lebar + 'mm',
      '<div class="receipt-paper" id="rcpt-preview">' + teks.replace(/</g, '&lt;') + '</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:16px">' +
        '<button type="button" class="btn btn-lime" id="btn-pr-bt">Bluetooth ESC/POS</button>' +
        '<button type="button" class="btn btn-navy" id="btn-pr-br">Cetak Browser / USB</button>' +
        '<button type="button" class="btn btn-outline" id="btn-pr-rawbt">RawBT Android</button>' +
        '<button type="button" class="btn btn-outline" id="btn-pr-wa">Kirim WA Gratis</button>' +
      '</div>');
    document.getElementById('btn-pr-bt').onclick = function () { StrukPrinter.cetakBluetooth(teks); };
    document.getElementById('btn-pr-br').onclick = function () { StrukPrinter.cetakBrowser(teks); };
    document.getElementById('btn-pr-rawbt').onclick = function () { StrukPrinter.cetakRawBT(teks); };
    document.getElementById('btn-pr-wa').onclick = function () { StrukPrinter.kirimWaGratis(noWa, teks); };
  }
};
