/**
 * demo.js — Mode Demo Interaktif OtoSteam (Data Simulasi Lengkap di Browser)
 */
window.DEMO = (function () {
  var db = {
    branding: {
      namaUsaha: 'OtoSteam Carwash Demo',
      alamat: 'Jl. Raya Otomotif No. 88, Karawang',
      wa: '081234567890',
      logoUrl: '',
      footerStruk: 'Terima kasih! Cuci 5x Gratis 1x.',
      targetLoyalti: 5,
      cabangList: ['Cabang Pusat', 'Cabang Timur'],
      waOtomatis: false,
      emailAktif: false
    },
    items: [
      { ID_Item: 'LAY-01', Tipe: 'LAYANAN', Kategori_Kendaraan: 'Mobil S/M', Nama_Item: 'Cuci Salju Hidrolik + Vakum', Harga: 50000, Tipe_Komisi: 'NOMINAL', Nilai_Komisi: 15000, Stok: '', Status_Aktif: 'AKTIF' },
      { ID_Item: 'LAY-02', Tipe: 'LAYANAN', Kategori_Kendaraan: 'Mobil L/SUV', Nama_Item: 'Cuci Salju SUV + Semir Ban', Harga: 65000, Tipe_Komisi: 'NOMINAL', Nilai_Komisi: 20000, Stok: '', Status_Aktif: 'AKTIF' },
      { ID_Item: 'LAY-03', Tipe: 'LAYANAN', Kategori_Kendaraan: 'Detailing', Nama_Item: 'Full Detail & Jamur Kaca', Harga: 180000, Tipe_Komisi: 'PERSEN', Nilai_Komisi: 25, Stok: '', Status_Aktif: 'AKTIF' },
      { ID_Item: 'LAY-04', Tipe: 'LAYANAN', Kategori_Kendaraan: 'Motor', Nama_Item: 'Cuci Steam Motor + Semir', Harga: 20000, Tipe_Komisi: 'NOMINAL', Nilai_Komisi: 7000, Stok: '', Status_Aktif: 'AKTIF' },
      { ID_Item: 'POS-01', Tipe: 'POS', Kategori_Kendaraan: 'Minuman', Nama_Item: 'Es Kopi Susu OtoSteam', Harga: 15000, Tipe_Komisi: 'NOMINAL', Nilai_Komisi: 0, Stok: 48, Status_Aktif: 'AKTIF' },
      { ID_Item: 'POS-02', Tipe: 'POS', Kategori_Kendaraan: 'Aksesoris', Nama_Item: 'Parfum Mobil Citrus Fresh', Harga: 25000, Tipe_Komisi: 'NOMINAL', Nilai_Komisi: 0, Stok: 26, Status_Aktif: 'AKTIF' },
      { ID_Item: 'POS-03', Tipe: 'POS', Kategori_Kendaraan: 'Aksesoris', Nama_Item: 'Lap Microfiber Premium', Harga: 35000, Tipe_Komisi: 'NOMINAL', Nilai_Komisi: 0, Stok: 18, Status_Aktif: 'AKTIF' }
    ],
    operators: [
      { id: 'OP-1', nama: 'Budi Santoso', cabang: 'Cabang Pusat', mobil: 14, komisiKotor: 245000, kasbon: 30000, bersih: 215000 },
      { id: 'OP-2', nama: 'Andi Wijaya', cabang: 'Cabang Pusat', mobil: 11, komisiKotor: 190000, kasbon: 20000, bersih: 170000 },
      { id: 'OP-3', nama: 'Riko Pratama', cabang: 'Cabang Timur', mobil: 9, komisiKotor: 155000, kasbon: 0, bersih: 155000 }
    ],
    pelanggan: [
      { Plat_Nomor: 'B 1234 OTO', Nama: 'Pak Hendra', No_WA: '081299887766', Total_Kunjungan: 5, Poin_Loyalti: 5, Segmen: 'VIP', Terakhir_Cuci: '2026-12-12 10:15:00' },
      { Plat_Nomor: 'T 8821 KRG', Nama: 'Bu Sinta', No_WA: '081355443322', Total_Kunjungan: 3, Poin_Loyalti: 3, Segmen: 'Reguler', Terakhir_Cuci: '2026-12-11 14:20:00' },
      { Plat_Nomor: 'D 4501 XYZ', Nama: 'Mas Dimas', No_WA: '085611223344', Total_Kunjungan: 1, Poin_Loyalti: 1, Segmen: 'Tidur', Terakhir_Cuci: '2026-10-05 09:00:00' }
    ],
    transaksi: [
      { ID_Trx: 'TRX-261212-1001', Tanggal: '2026-12-12 09:10:00', Cabang: 'Cabang Pusat', Plat_Nomor: 'B 1234 OTO', JSON_Layanan: '[{"nama":"Cuci Salju Hidrolik + Vakum","harga":50000,"qty":1}]', JSON_POS: '[{"nama":"Es Kopi Susu OtoSteam","harga":15000,"qty":1}]', JSON_Operator: '[{"id":"OP-1","nama":"Budi Santoso"}]', Waktu_Mulai: '2026-12-12 09:12:00', Waktu_Selesai: '2026-12-12 09:38:00', Durasi_Menit: 26, Status: 'Selesai', Total_Layanan: 50000, Total_POS: 15000, Diskon_Loyalti: 0, Grand_Total: 65000, Metode_Bayar: 'QRIS', Kasir: 'Owner Demo', Alasan_Void: '' },
      { ID_Trx: 'TRX-261212-1002', Tanggal: '2026-12-12 10:05:00', Cabang: 'Cabang Pusat', Plat_Nomor: 'T 8821 KRG', JSON_Layanan: '[{"nama":"Cuci Salju SUV + Semir Ban","harga":65000,"qty":1}]', JSON_POS: '[]', JSON_Operator: '[{"id":"OP-1","nama":"Budi Santoso"},{"id":"OP-2","nama":"Andi Wijaya"}]', Waktu_Mulai: '2026-12-12 10:08:00', Waktu_Selesai: '', Durasi_Menit: 14, Status: 'Dicuci', Total_Layanan: 65000, Total_POS: 0, Diskon_Loyalti: 0, Grand_Total: 65000, Metode_Bayar: 'Tunai', Kasir: 'Owner Demo', Alasan_Void: '' },
      { ID_Trx: 'TRX-261212-1003', Tanggal: '2026-12-12 10:20:00', Cabang: 'Cabang Pusat', Plat_Nomor: 'F 9910 ABC', JSON_Layanan: '[{"nama":"Full Detail & Jamur Kaca","harga":180000,"qty":1}]', JSON_POS: '[{"nama":"Parfum Mobil Citrus Fresh","harga":25000,"qty":1}]', JSON_Operator: '[{"id":"OP-2","nama":"Andi Wijaya"}]', Waktu_Mulai: '', Waktu_Selesai: '', Durasi_Menit: 0, Status: 'Antre', Total_Layanan: 180000, Total_POS: 25000, Diskon_Loyalti: 0, Grand_Total: 205000, Metode_Bayar: 'Transfer', Kasir: 'Owner Demo', Alasan_Void: '' },
      { ID_Trx: 'TRX-261212-0999', Tanggal: '2026-12-12 08:30:00', Cabang: 'Cabang Pusat', Plat_Nomor: 'B 7777 ERR', JSON_Layanan: '[{"nama":"Cuci Steam Motor + Semir","harga":20000,"qty":1}]', JSON_POS: '[]', JSON_Operator: '[]', Waktu_Mulai: '', Waktu_Selesai: '', Durasi_Menit: 0, Status: 'Batal', Total_Layanan: 20000, Total_POS: 0, Diskon_Loyalti: 0, Grand_Total: 20000, Metode_Bayar: 'Tunai', Kasir: 'Kasir 1', Alasan_Void: 'Salah input plat nomor (oleh Kasir 1)' }
    ],
    shifts: [
      { ID_Log: 'SHF-001', Tanggal: '2026-12-11 18:00:00', Cabang: 'Cabang Pusat', Nominal_Sistem: 450000, Nominal_Fisik: 450000, Selisih: 0, Kasir: 'Kasir 1', Keterangan: 'Cocok pas' }
    ],
    pengeluaran: [
      { ID_Log: 'EXP-001', Tanggal: '2026-12-12 08:15:00', Cabang: 'Cabang Pusat', Kategori: 'Bahan Cuci', Nominal_Fisik: 85000, Kasir: 'Owner Demo', Keterangan: 'Beli sampo salju 5L' }
    ],
    users: [
      { ID_User: 'USR-1', Nama: 'Owner Demo', Username: 'owner', Role: 'OWNER', Cabang: 'Cabang Pusat', Status_Aktif: 'AKTIF' },
      { ID_User: 'USR-2', Nama: 'Kasir 1', Username: 'kasir', Role: 'KASIR', Cabang: 'Cabang Pusat', Status_Aktif: 'AKTIF' },
      { ID_User: 'OP-1', Nama: 'Budi Santoso', Username: 'budi', Role: 'OPERATOR', Cabang: 'Cabang Pusat', Status_Aktif: 'AKTIF' }
    ]
  };

  function handle(action, p) {
    p = p || {};
    return new Promise(function (resolve) {
      setTimeout(function () {
        if (action === 'auth.login') {
          var role = p.username === 'kasir' ? 'KASIR' : p.username === 'budi' ? 'OPERATOR' : 'OWNER';
          resolve({ ok: true, data: { token: 'DEMO_TOKEN', me: { id: 'USR-1', username: p.username || 'owner', role: role, nama: role === 'OWNER' ? 'Owner Demo' : role === 'KASIR' ? 'Kasir 1' : 'Budi Santoso', cabang: 'Cabang Pusat' } } });
        } else if (action === 'auth.boot') {
          var menu = [
            { id: 'pos', label: 'Kasir & Antrean', ikon: 'pos' },
            { id: 'operator', label: 'Tugas Operator', ikon: 'wrench' },
            { id: 'komisi', label: 'Komisi & Kasbon', ikon: 'wallet' },
            { id: 'crm', label: 'CRM & WhatsApp', ikon: 'users' },
            { id: 'finance', label: 'Keuangan & Audit', ikon: 'chart' },
            { id: 'settings', label: 'Pengaturan', ikon: 'settings' }
          ];
          var antre = db.transaksi.filter(function (t) { return ['Antre', 'Dicuci', 'Finishing'].indexOf(t.Status) > -1; }).length;
          resolve({ ok: true, data: { me: { id: 'USR-1', username: 'owner', role: 'OWNER', nama: 'Owner Demo', cabang: 'Cabang Pusat' }, menu: menu, badge: { pos: antre }, branding: db.branding, struk: { templates: [], printer: { lebar: 58, metode: 'browser' } } } });
        } else if (action === 'public.tv') {
          resolve({ ok: true, data: { namaUsaha: db.branding.namaUsaha, promoTicker: db.branding.footerStruk, waktuServer: new Date().toLocaleTimeString('id-ID'), items: db.transaksi.filter(function (t) { return t.Status !== 'Batal'; }).map(function (t) { return { id: t.ID_Trx, plat: t.Plat_Nomor, status: t.Status, durasi: t.Durasi_Menit, layanan: JSON.parse(t.JSON_Layanan || '[]').map(function (x) { return x.nama; }).join(', ') }; }) } });
        } else if (action === 'pos.catalog') {
          resolve({ ok: true, data: { items: db.items, operators: db.operators, queue: db.transaksi.filter(function (t) { return ['Antre', 'Dicuci', 'Finishing'].indexOf(t.Status) > -1; }) } });
        } else if (action === 'pos.lookupPlat') {
          var plat = String(p.plat || '').toUpperCase().trim();
          var pel = db.pelanggan.find(function (x) { return x.Plat_Nomor === plat; });
          resolve({ ok: true, data: pel ? { found: true, pelanggan: pel, berhakGratis: pel.Poin_Loyalti >= 5, targetLoyalti: 5 } : { found: false, plat: plat, targetLoyalti: 5 } });
        } else if (action === 'pos.create') {
          var id = 'TRX-DEMO-' + Math.floor(1000 + Math.random() * 9000);
          var tl = (p.layanan || []).reduce(function (s, i) { return s + i.harga * (i.qty || 1); }, 0);
          var tp = (p.posItems || []).reduce(function (s, i) { return s + i.harga * (i.qty || 1); }, 0);
          var gt = Math.max(0, tl + tp - Number(p.diskonLoyalti || 0));
          var row = { ID_Trx: id, Tanggal: new Date().toISOString().slice(0, 19).replace('T', ' '), Cabang: 'Cabang Pusat', Plat_Nomor: String(p.platNomor || '').toUpperCase(), JSON_Layanan: JSON.stringify(p.layanan || []), JSON_POS: JSON.stringify(p.posItems || []), JSON_Operator: JSON.stringify(p.operators || []), Waktu_Mulai: '', Waktu_Selesai: '', Durasi_Menit: 0, Status: (p.layanan || []).length ? 'Antre' : 'Selesai', Total_Layanan: tl, Total_POS: tp, Diskon_Loyalti: Number(p.diskonLoyalti || 0), Grand_Total: gt, Metode_Bayar: p.metodeBayar || 'Tunai', Kasir: 'Owner Demo', Alasan_Void: '' };
          db.transaksi.unshift(row);
          resolve({ ok: true, data: { trx: row, sig: 'DEMO_HMAC_SIG' } });
        } else if (action === 'pos.updateStatus') {
          var t = db.transaksi.find(function (x) { return x.ID_Trx === p.id; });
          if (t) t.Status = p.status;
          resolve({ ok: true, data: { id: p.id, status: p.status } });
        } else if (action === 'pos.void') {
          var tv = db.transaksi.find(function (x) { return x.ID_Trx === p.id; });
          if (tv) { tv.Status = 'Batal'; tv.Alasan_Void = p.alasan + ' (oleh Owner Demo)'; }
          resolve({ ok: true, data: { id: p.id, status: 'Batal' } });
        } else if (action === 'operator.tasks') {
          resolve({ ok: true, data: { tasks: db.transaksi.filter(function (t) { return ['Antre', 'Dicuci', 'Finishing'].indexOf(t.Status) > -1; }), totalKomisi: 245000, totalKasbon: 30000 } });
        } else if (action === 'komisi.summary') {
          resolve({ ok: true, data: { operators: db.operators, riwayat: [] } });
        } else if (action === 'komisi.kasbon') {
          var op = db.operators.find(function (o) { return o.id === p.idOperator; });
          if (op) { op.kasbon += Number(p.nominal || 0); op.bersih = Math.max(0, op.komisiKotor - op.kasbon); }
          resolve({ ok: true, data: { ok: true } });
        } else if (action === 'komisi.cairkan') {
          var op2 = db.operators.find(function (o) { return o.id === p.idOperator; });
          var slip = { noSlip: 'SLP-DEMO-01', namaOperator: op2 ? op2.nama : 'Operator', komisiKotor: op2 ? op2.komisiKotor : 0, totalKasbon: op2 ? op2.kasbon : 0, komisiBersih: op2 ? op2.bersih : 0, tanggal: new Date().toLocaleString('id-ID'), owner: 'Owner Demo' };
          if (op2) { op2.komisiKotor = 0; op2.kasbon = 0; op2.bersih = 0; }
          resolve({ ok: true, data: slip });
        } else if (action === 'crm.list') {
          resolve({ ok: true, data: { pelanggan: db.pelanggan, antrian: [], waOtomatis: db.branding.waOtomatis, emailAktif: db.branding.emailAktif } });
        } else if (action === 'crm.blast') {
          resolve({ ok: true, data: { blastId: 'BLW-DEMO', totalMasukAntrean: db.pelanggan.length } });
        } else if (action === 'finance.summary') {
          var ol = 0, opSum = 0, tun = 0, qr = 0, trf = 0, voids = [];
          db.transaksi.forEach(function (t) {
            if (t.Status === 'Batal') { voids.push(t); return; }
            ol += t.Total_Layanan; opSum += t.Total_POS;
            if (t.Metode_Bayar === 'QRIS') qr += t.Grand_Total;
            else if (t.Metode_Bayar === 'Transfer') trf += t.Grand_Total;
            else tun += t.Grand_Total;
          });
          resolve({
            ok: true,
            data: {
              ringkasan: { omzetLayanan: ol, omzetPos: opSum, totalOmzet: ol + opSum, tunai: tun, qris: qr, transfer: trf, pengeluaran: 85000 },
              harian: [
                { tgl: '10 Des', layanan: 420000, pos: 95000 },
                { tgl: '11 Des', layanan: 580000, pos: 140000 },
                { tgl: '12 Des', layanan: ol, pos: opSum }
              ],
              voidList: voids, shifts: db.shifts, pengeluaranList: db.pengeluaran,
              stok: db.items.filter(function (i) { return i.Tipe === 'POS'; }),
              transaksi: db.transaksi
            }
          });
        } else if (action === 'finance.shiftClose') {
          var sel = Number(p.nominalFisik || 0) - 65000;
          db.shifts.unshift({ ID_Log: 'SHF-NEW', Tanggal: new Date().toLocaleString('id-ID'), Cabang: 'Cabang Pusat', Nominal_Sistem: 65000, Nominal_Fisik: Number(p.nominalFisik || 0), Selisih: sel, Kasir: 'Owner Demo', Keterangan: p.keterangan || '' });
          resolve({ ok: true, data: { tunaiSistem: 65000, fisik: Number(p.nominalFisik || 0), selisih: sel } });
        } else if (action === 'settings.get') {
          resolve({ ok: true, data: { settings: { NAMA_USAHA: db.branding.namaUsaha, ALAMAT: db.branding.alamat, NO_WA_TOKO: db.branding.wa, FOOTER_STRUK: db.branding.footerStruk, TARGET_LOYALTI: 5, DAFTAR_CABANG: 'Cabang Pusat, Cabang Timur', NOTIF_WA_AKTIF: 'TIDAK', NOTIF_EMAIL_AKTIF: 'TIDAK' }, rahasia: { FONNTE_TOKEN: { ada: false, samaran: '', label: 'Token API Fonnte' }, APP_BASE_URL: { ada: false, samaran: '', label: 'URL Frontend' } }, users: db.users, catalog: db.items, templates: [], printer: { lebar: 58, metode: 'browser' } } });
        } else if (action === 'settings.save') {
          if (p.NAMA_USAHA) db.branding.namaUsaha = p.NAMA_USAHA;
          if (p.FOOTER_STRUK) db.branding.footerStruk = p.FOOTER_STRUK;
          resolve({ ok: true, data: { saved: true } });
        } else {
          resolve({ ok: true, data: { ok: true } });
        }
      }, 90);
    });
  }
  return { handle: handle };
})();
