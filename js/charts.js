/**
 * charts.js — Grafik SVG Native (Omzet Layanan vs POS & Donat Metode Pembayaran)
 */
window.Charts = {
  barGrouped: function (data) {
    if (!data || !data.length) return '<div class="muted" style="padding:24px;text-align:center">Belum ada data omzet harian.</div>';
    var max = 1;
    data.forEach(function (d) { max = Math.max(max, d.layanan || 0, d.pos || 0); });
    var w = 460, h = 190, padL = 16, padB = 28, bw = Math.min(28, (w - 40) / (data.length * 2.6));
    var step = (w - 32) / data.length;
    var bars = data.map(function (d, i) {
      var x = padL + i * step + step * 0.15;
      var h1 = Math.max(4, Math.round(((d.layanan || 0) / max) * (h - padB - 20)));
      var h2 = Math.max(4, Math.round(((d.pos || 0) / max) * (h - padB - 20)));
      return '<rect x="' + x + '" y="' + (h - padB - h1) + '" width="' + bw + '" height="' + h1 + '" rx="4" fill="#182C3C"><title>Layanan: Rp ' + (d.layanan || 0).toLocaleString('id-ID') + '</title></rect>' +
        '<rect x="' + (x + bw + 4) + '" y="' + (h - padB - h2) + '" width="' + bw + '" height="' + h2 + '" rx="4" fill="#C4E818"><title>POS Toko: Rp ' + (d.pos || 0).toLocaleString('id-ID') + '</title></rect>' +
        '<text x="' + (x + bw) + '" y="' + (h - 8) + '" text-anchor="middle" font-size="11" fill="#5C6F7E">' + String(d.tgl).slice(-6) + '</text>';
    }).join('');
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto">' + bars + '</svg>' +
      '<div style="display:flex;gap:16px;font-size:12px;margin-top:6px"><span><b style="color:#182C3C">■</b> Layanan Cuci</span><span><b style="color:#B2D412">■</b> POS Toko</span></div>';
  },

  donutPay: function (tunai, qris, transfer) {
    var tot = Math.max(1, (tunai || 0) + (qris || 0) + (transfer || 0));
    var segs = [
      { label: 'Tunai', val: tunai || 0, color: '#182C3C' },
      { label: 'QRIS', val: qris || 0, color: '#C4E818' },
      { label: 'Transfer', val: transfer || 0, color: '#3B82F6' }
    ];
    var r = 56, c = 2 * Math.PI * r, off = 0;
    var circles = segs.map(function (s) {
      var len = (s.val / tot) * c;
      var el = '<circle cx="80" cy="80" r="' + r + '" fill="none" stroke="' + s.color + '" stroke-width="22" stroke-dasharray="' + len + ' ' + (c - len) + '" stroke-dashoffset="' + (-off) + '" transform="rotate(-90 80 80)"/>';
      off += len;
      return el;
    }).join('');
    var leg = segs.map(function (s) {
      return '<div style="display:flex;justify-content:space-between;font-size:12.5px;margin-bottom:6px"><span><b style="color:' + s.color + '">●</b> ' + s.label + '</span><span class="mono fw-700">Rp ' + s.val.toLocaleString('id-ID') + '</span></div>';
    }).join('');
    return '<div style="display:flex;align-items:center;gap:18px;flex-wrap:wrap"><svg width="160" height="160" viewBox="0 0 160 160">' + circles + '<text x="80" y="84" text-anchor="middle" font-size="12" font-weight="800" fill="#142330">Total</text></svg><div style="flex:1;min-width:160px">' + leg + '</div></div>';
  }
};
