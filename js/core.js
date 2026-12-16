// Aturan operasional yang sama untuk API, demo dan pengujian.
function cek(x, m = "Data tidak valid") {
  if (!x) throw Error("!" + m);
}
function angka(x, min = 0, max = 100000000) {
  x = Number(x);
  cek(
    Number.isSafeInteger(x) && x >= min && x <= max,
    "Periksa nominal atau jumlah",
  );
  return x;
}
function teks(x, n = 120) {
  cek(
    typeof x === "string" && x.trim() && x.length <= n,
    "Lengkapi isian (maks. " + n + " karakter)",
  );
  return x.trim();
}
function hp(x) {
  let s = String(x)
    .replace(/\D/g, "")
    .replace(/^(62|0)?8/, "08");
  cek(/^08\d{8,12}$/.test(s), "Periksa nomor WhatsApp");
  return s;
}
function hari(t = Date.now()) {
  return new Date(t + 25200000).toISOString().slice(0, 10);
}
function awal(owner) {
  let d = {};
  for (let k of "Users Roles Settings Employees Customers Vehicles VehicleTypes Services ServicePrices Products Queues WorkOrders WorkAssignments Transactions TransactionItems Payments Cancellations CashierShifts CommissionRules Commissions CommissionPayments Attendance CustomerSegments WhatsAppTemplates Campaigns MessageLogs ActivityLogs BackupLogs Bookings Memberships PointsHistory Inspections VehiclePhotos Ratings AntrianNotif ST_Template".split(
    " ",
  ))
    d[k] = [];
  d.Users = [{ id: owner, name: "Pemilik", role: "Owner", active: true }];
  d.Roles = ["Owner", "Admin", "Kasir", "Operator"].map((id) => ({ id }));
  d.Settings = [
    {
      id: "toko",
      name: "OtoSteam",
      address: "",
      phone: "",
      open: 8,
      close: 18,
      bays: 4,
      step: 10000,
      worth: 1000,
      limit: 10,
      wa: false,
      mail: false,
      batch: 10,
    },
  ];
  d.VehicleTypes = ["Small", "Medium", "Large"].map((id) => ({ id }));
  d.Services = ["Cuci Reguler", "Interior Clean", "Full Detail"].map(
    (name, i) => ({
      name,
      id: "S" + i,
      price: [40000, 60000, 150000][i],
      duration: [30, 45, 90][i],
      active: true,
      img: i + 1,
    }),
  );
  d.Products = ["Air Mineral", "Parfum Mobil"].map((name, i) => ({
    name,
    id: "P" + i,
    price: [5000, 25000][i],
    active: true,
  }));
  d.WhatsAppTemplates = ["Booking", "Selesai", "Struk", "Promo", "Shift"].map(
    (id, i) => ({
      id,
      wa: i !== 4,
      mail: true,
      body: [
        "Booking {kode} dijadwalkan {jadwal}.",
        "Halo {nama}, kendaraan {plat} siap diambil.",
        "Pembayaran {kode} Rp{total} diterima.",
        "Halo {nama}, ada promo spesial untuk Anda!",
        "Selisih shift {kode} Rp{total}.",
      ][i],
    }),
  );
  d.ST_Template = [
    {
      id: "awal",
      body: "[C]{toko}\n[C]{alamat}\n[-]\n{nota}\n{plat}\n{item}\n[=]\n[LR]Total||{total}\n{bayar}\n[C]{status}\n[C]Terima kasih",
    },
  ];
  return init3(d);
}
function harga(d, s, type) {
  return (
    d.ServicePrices.find((r) => r.service === s.id && r.type === type)?.price ??
    s.price
  );
}
function saldo(d, c) {
  return d.PointsHistory.filter((r) => r.customer === c).reduce(
    (a, r) => a + r.delta,
    0,
  );
}
function jalan(d, u, a, p, id, now = Date.now()) {
  const own = u.role === "Owner",
    admin = own || u.role === "Admin",
    kas = admin || u.role === "Kasir",
    staff = kas || u.role === "Operator",
    c = d.Settings[0],
    day = day3(cfg3(d), now);
  expire3(d, now);
  let flags = d.FeatureFlags[0];
  if (["member"].includes(a) || (a === "pay" && +p.points))
    cek(flags.member, "Member nonaktif");
  if (["campaign"].includes(a)) cek(flags.marketing, "Kampanye nonaktif");
  if (a === "book")
    cek(flags.online && !u.role, "Gunakan tiket online sebagai pelanggan");
  if (
    [
      "grant",
      "estimate",
      "pause",
      "install",
      "draft",
      "publish",
      "rollback",
      "maintenance",
      "import",
      "restoreConfig",
    ].includes(a)
  )
    return control3(d, u, a, p, id, now);

  let seq = 0;
  function add(k, r) {
    let o = { id: id + "-" + ++seq, at: now, ...r };
    d[k].push(o);
    return o;
  }
  function get(k, key = p.id) {
    let r = d[k].find((x) => x.id === key);
    cek(r, "Data tidak ditemukan");
    return r;
  }
  function izin(b) {
    cek(b, "Akses dibatasi");
  }
  function notify(event, m, v, ref) {
    let t = get("WhatsAppTemplates", event);
    for (let channel of ["wa", "mail"])
      if (
        c[channel] &&
        t[channel] &&
        m[channel === "wa" ? "phone" : "email"] &&
        (event !== "Promo" || m.promo)
      )
        add("AntrianNotif", {
          channel,
          event,
          customer: m.id,
          ref,
          status: "Antri",
          body: (v.body || t.body).replace(/\{(\w+)\}/g, (_, k) =>
            String({ nama: m.name, ...v }[k] ?? ""),
          ),
          due: v.due || now,
        });
  }
  let out = {};
  function selesai(q) {
    if (q.stage !== 3 || !q.paid || q.done) return;
    q.done = true;
    let base =
        q.amount -
        Math.round(((q.discount + q.redeem) * q.amount) / q.subtotal),
      pool = q.fixed || Math.round((base * q.rate) / 100),
      weights = q.weights,
      total = weights.reduce((a, b) => a + b, 0),
      used = 0;
    q.team.forEach((employee, i) => {
      let amount =
        i === weights.length - 1
          ? pool - used
          : Math.floor((pool * weights[i]) / total);
      used += amount;
      add("Commissions", { employee, q: q.id, amount, status: "Menunggu" });
    });
    if (
      flags.member &&
      d.Memberships.some((m) => m.id === q.customer && m.active)
    )
      add("PointsHistory", {
        customer: q.customer,
        q: q.id,
        delta: Math.floor(q.total / c.step),
      });
  }
  let shift = d.CashierShifts.find((s) => s.user === u.id && !s.closed);
  if (["book", "walk"].includes(a)) {
    if (a === "walk") izin(kas);
    let s = get("Services", p.service);
    cek(s.active);
    get("VehicleTypes", p.type);
    let plate = teks(p.plate, 14).toUpperCase(),
      phone = hp(p.phone),
      name = teks(p.name),
      email = String(p.email || "").trim();
    cek(!email || /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email));
    let amount = harga(d, s, p.type);
    {
      let online = a === "book",
        plan = eta3(d, now).offers[s.id];
      plate = plate.replace(/[^A-Z0-9]/g, "");
      cek(/^[A-Z]{1,3}\d{1,4}[A-Z]{0,4}$/.test(plate), "Periksa pelat mobil");
      cek(
        d.Queues.filter((q) => q.stage === 0).length < cfg3(d).maxWait,
        "Antrean penuh",
      );
      if (online) {
        cek(!plan.reason, plan.reason);
        cek(
          !d.Queues.some(
            (q) =>
              q.online &&
              q.stage < 4 &&
              d.Customers.find((x) => x.id === q.customer)?.phone === phone,
          ),
          "Nomor masih aktif",
        );
      }
      cek(
        !d.Queues.some(
          (q) =>
            q.stage < 4 &&
            q.plate.replace(/\s/g, "") === plate.replace(/\s/g, ""),
        ),
        "Pelat masih dalam antrean",
      );
      let m =
        d.Customers.find((m) => m.phone === phone) ||
        add("Customers", { name, email, phone, promo: !!p.promo });
      if (!d.Vehicles.some((v) => v.customer === m.id && v.plate === plate))
        add("Vehicles", { plate, customer: m.id, type: p.type });
      let rule = d.CommissionRules.filter(
        (r) => r.service === s.id && r.type === p.type,
      ).at(-1);
      let q = add("Queues", {
        id,
        customer: m.id,
        plate,
        name: m.name,
        day,
        number:
          "A-" +
          String(d.Queues.filter((q) => q.day === day).length + 1).padStart(
            3,
            "0",
          ),
        stage: 0,
        amount,
        service: s.name,
        duration: s.duration,
        rate: rule?.rate ?? 30,
        fixed: rule?.fixed || 0,
        team: [],
        note: String(p.note || "").slice(0, 250),
        online,
        arrived: online ? 0 : now,
        estimate: plan.range,
        type: p.type,
        serviceId: s.id,
      });
      add("WorkOrders", { q: q.id, service: s.id });
      if (online) {
        q.early = wait3(d).indexOf(q) <= 3;
        issue31(d, q, "Tiket", now);
      }
      out.code = id;
    }
  } else if (a === "arrive") {
    izin(kas);
    let q = get("Queues");
    cek(
      q.stage === 0 && absent3(q),
      "Tiket sudah hadir atau melewati batas toleransi",
    );
    q.arrived = now;
    q.estimate = eta3(d, now).est[q.id];
  } else if (a === "rate") {
    let q = get("Queues");
    cek(q.stage === 4 && !d.Ratings.some((r) => r.q === q.id));
    add("Ratings", {
      q: q.id,
      score: angka(p.score, 1, 5),
      note: String(p.note || "").slice(0, 500),
    });
  } else if (a === "stage") {
    let q = get("Queues");
    cek(q.stage === p.stage && q.stage < 4, "Status berubah, muat ulang");
    izin(
      admin ||
        (u.role === "Operator" && (q.stage === 0 || q.team.includes(u.id))),
    );
    cek(!p.assign, "Gunakan Mulai cuci");
    if (q.stage === 0) {
      cek(!absent3(q), "Konfirmasi kehadiran dahulu");
      cek(ready31(d)[0]?.id === q.id, "Layani mobil hadir paling awal");
      cek(
        d.Queues.filter(
          (v) => v.stage === 1 || (v.stage === 2 && !cfg3(d).separate),
        ).length < Math.min(c.bays, cfg3(d).crew),
        "Kapasitas penuh",
      );
      {
        cek(
          Array.isArray(p.team) && (admin || p.team.includes(u.id)),
          "Operator wajib ikut bekerja",
        );
        cek(
          Array.isArray(p.team) &&
            p.team.length &&
            new Set(p.team).size === p.team.length,
          "Pilih operator",
        );
        q.team = p.team;
        q.weights = q.team.map((e, i) => {
          cek(get("Users", e).active && get("Users", e).role === "Operator");
          return 1;
        });
        q.bay = angka(p.bay, 1, c.bays);
      }
      cek(
        !d.Queues.some(
          (x) =>
            x.bay === q.bay &&
            (x.stage === 1 || (x.stage === 2 && !cfg3(d).separate)),
        ),
        "Tempat cuci masih digunakan",
      );
      cek(
        q.bay <= c.bays &&
          q.team.every(
            (e) =>
              get("Users", e).active &&
              !d.Queues.some(
                (x) => [1, 2].includes(x.stage) && x.team.includes(e),
              ),
          ),
        "Operator atau tempat tidak tersedia",
      );
      q.started = now;
      q.team.forEach((employee, i) =>
        add("WorkAssignments", { q: q.id, employee, weight: q.weights[i] }),
      );
    }
    if (q.stage === 1) {
      q.drying = now;
      q.checked = now;
    }
    if (q.stage === 2) {
      cek(p.fail || (p.clean && p.dry && p.inside), "Lengkapi pemeriksaan");
      add("Inspections", {
        q: q.id,
        pass: !p.fail,
        note: String(p.note || "").slice(0, 500),
        by: u.id,
      });
      if (p.fail) {
        const available = Array.from(
          { length: c.bays },
          (_, i) => i + 1,
        ).filter((b) => !d.Queues.some((x) => x.stage === 1 && x.bay === b));
        cek(
          available.length &&
            d.Queues.filter((x) => x.stage === 1).length < cfg3(d).crew,
          "Tunggu tempat cuci kosong",
        );
        q.bay = angka(p.bay || available[0], 1, c.bays);
        cek(
          !d.Queues.some((x) => x.stage === 1 && x.bay === q.bay),
          "Tempat cuci sedang terisi",
        );
        cek(
          !d.Queues.some(
            (x) => x.stage === 1 && x.team.some((e) => q.team.includes(e)),
          ),
          "Operator masih bertugas",
        );
        q.stage = 1;
        q.started = now;
        return out;
      }
      if (!q.paid) issue31(d, q, "Selesai", now);
      q.finished = now;
    }
    if (q.stage === 3) cek(q.paid, "Belum lunas");
    q.stage++;
    selesai(q);
    if (q.stage === 3 && q.paid) {
      q.stage = 4;
      q.handed = now;
    }
  } else if (a === "open") {
    izin(kas);
    cek(!shift, "Shift sudah aktif");
    add("CashierShifts", { user: u.id, opening: angka(p.amount) });
  } else if (a === "close") {
    izin(kas);
    cek(shift);
    let expected =
        shift.opening +
        d.Payments.filter(
          (r) => r.shift === shift.id && r.method === "Tunai",
        ).reduce((n, r) => n + r.amount, 0),
      actual = angka(p.actual);
    Object.assign(shift, {
      expected,
      actual,
      variance: actual - expected,
      closed: now,
      reason: actual === expected ? "" : teks(p.reason),
    });
    if (shift.variance)
      notify(
        "Shift",
        { email: d.Users.find((x) => x.role === "Owner").id },
        { kode: shift.id, total: shift.variance },
        shift.id,
      );
  } else if (a === "verifyShift") {
    izin(admin);
    let s = get("CashierShifts");
    cek(s.closed);
    s.verified = u.id;
  } else if (a === "pay") {
    izin(kas);
    cek(shift, "Buka shift dahulu");
    let q = get("Queues");
    cek(q.stage === 3 && !q.paid, "Pembayaran hanya setelah lulus QC");
    cek(!absent3(q), "Konfirmasi kehadiran dahulu");
    if (!q.invoice) {
      let items = [{ name: q.service, qty: 1, price: q.amount }];
      for (let x of d.Products.filter((x) => x.active && p.qty?.[x.id]))
        items.push({
          name: x.name,
          price: x.price,
          qty: angka(p.qty[x.id], 1, 99),
        });
      let subtotal = angka(
          items.reduce((n, i) => n + i.qty * i.price, 0),
          1,
        ),
        discount = angka(p.discount, 0, subtotal),
        points = angka(p.points, 0, Math.max(0, saldo(d, q.customer))),
        redeem = points * c.worth,
        total = angka(subtotal - discount - redeem);
      cek(
        admin ||
          discount * 100 <= subtotal * c.limit ||
          q.approved === discount,
        "Diskon perlu persetujuan",
      );
      if (points) {
        cek(get("Memberships", q.customer).active);
        add("PointsHistory", { customer: q.customer, q: q.id, delta: -points });
      }
      Object.assign(q, {
        cashier: u.name,
        subtotal,
        total,
        points,
        discount,
        redeem,
        invoice: "OT-" + day.replace(/-/g, "") + "-" + q.number,
        received: 0,
      });
      add("Transactions", { q: q.id, invoice: q.invoice, total, by: u.id });
      items.forEach((i) => add("TransactionItems", { q: q.id, ...i }));
    }
    let cash = angka(p.cash),
      qr = angka(p.qr),
      bank = angka(p.bank),
      remaining = q.total - q.received - qr - bank;
    cek(remaining >= 0 && cash >= remaining, "Periksa nominal pembayaran");
    if (qr + bank) {
      teks(p.ref);
      cek(!d.Payments.some((x) => x.ref === p.ref), "Referensi sudah dipakai");
    }
    for (let [method, amount] of [
      ["Tunai", Math.min(cash, remaining)],
      ["QRIS", qr],
      ["Transfer", bank],
    ])
      if (amount)
        add("Payments", {
          q: q.id,
          shift: shift.id,
          method,
          amount,
          by: u.id,
          ref: method === "Tunai" ? "" : p.ref,
        });
    q.change = Math.max(0, cash - remaining);
    q.received += qr + bank + Math.min(cash, remaining);
    q.paid = q.total === q.received;
    if (q.paid) {
      q.paidAt = now;
      selesai(q);
      issue31(d, q, "Struk", now);
      q.stage = 4;
      q.handed = now;
    }
  } else if (a === "request") {
    izin(kas);
    let q = get("Queues");
    cek(
      q.stage < 5 &&
        !d.Cancellations.some((x) => x.q === q.id && x.status === "Menunggu"),
    );
    add("Cancellations", {
      q: q.id,
      by: u.id,
      reason: teks(p.reason),
      discount: angka(p.discount || 0),
      status: "Menunggu",
    });
  } else if (a === "decision") {
    izin(admin);
    let r = get("Cancellations"),
      q = get("Queues", r.q);
    cek(r.by !== u.id && r.status === "Menunggu", "Harus disetujui akun lain");
    r.status = p.reject ? "Ditolak" : "Disetujui";
    r.actor = u.id;
    r.note = teks(p.note);
    if (!p.reject) {
      if (r.discount) q.approved = r.discount;
      else {
        if (q.received) cek(shift, "Buka shift untuk pengembalian dana");
        for (let k of ["Payments", "Commissions", "PointsHistory"])
          for (let x of d[k].filter((x) => x.q === q.id)) {
            if (k === "Payments")
              add(k, {
                q: q.id,
                shift: shift.id,
                method: x.method,
                amount: -x.amount,
                original: x.id,
                by: u.id,
              });
            if (k === "PointsHistory")
              add(k, {
                q: q.id,
                customer: q.customer,
                delta: -x.delta,
                original: x.id,
              });
            if (k === "Commissions") {
              if (x.status === "Dibayar")
                add(k, {
                  q: q.id,
                  employee: x.employee,
                  amount: -x.amount,
                  status: "Menunggu",
                  original: x.id,
                });
              else x.status = "Batal";
            }
          }
        q.stage = 5;
        q.paid = false;
      }
    }
  } else if (a === "optout") {
    let member = d.Memberships.find(
      (x) => x.code && x.code === p.key && x.active,
    );
    cek(member, "Kode member tidak berlaku");
    get("Customers", member.id).promo = false;
  } else if (a === "attend") {
    izin(staff);
    let r = d.Attendance.find((x) => x.user === u.id && x.day === day);
    if (!r) add("Attendance", { day, user: u.id });
    else {
      cek(!r.end);
      r.end = now;
    }
  } else if (a === "commission") {
    izin(admin);
    let r = get("Commissions");
    cek(r.status === p.status);
    if (r.status === "Menunggu") r.status = "Terverifikasi";
    else {
      izin(own);
      cek(r.status === "Terverifikasi");
      r.status = "Dibayar";
      add("CommissionPayments", {
        commission: r.id,
        employee: r.employee,
        amount: r.amount,
      });
    }
  } else if (a === "member") {
    izin(kas);
    let m = get("Customers"),
      r = d.Memberships.find((x) => x.id === m.id);
    if (r) {
      izin(admin);
      r.active = !r.active;
    } else add("Memberships", { id: m.id, active: true, code: id });
  } else if (a === "consent") {
    izin(kas);
    let m = get("Customers");
    m.promo = !!p.promo;
    m.consentAt = now;
  } else if (a === "rule") {
    izin(own);
    get("Services", p.service);
    get("VehicleTypes", p.type);
    add("CommissionRules", {
      service: p.service,
      type: p.type,
      rate: angka(p.rate, 0, 100),
      fixed: angka(p.fixed),
    });
  } else if (a === "user") {
    izin(own);
    let key = teks(p.email).toLowerCase();
    cek(/^[\w.+-]+@[\w.-]+\.\w+$/.test(key) && key !== u.id);
    if (p.role !== "Tablet") get("Roles", p.role);
    let r = d.Users.find((x) => x.id === key) || add("Users", { id: key });
    Object.assign(r, { name: teks(p.name), role: p.role, active: !!p.active });
    let employee =
      d.Employees.find((x) => x.id === key) || add("Employees", { id: key });
    employee.name = r.name;
  } else if (a === "settings") {
    izin(own);
    for (let k of ["phone", "address"]) c[k] = String(p[k] || "").slice(0, 160);
    for (let k of ["step", "worth", "bays", "open", "close", "limit", "batch"])
      c[k] = angka(p[k], ["open", "limit", "bays"].includes(k) ? 0 : 1);
    cek(
      c.open < c.close &&
        c.close <= 24 &&
        c.limit <= 100 &&
        c.bays <= 50 &&
        [10, 20, 50].includes(c.batch),
    );
    c.wa = !!p.wa;
    c.mail = !!p.mail;
  } else if (a === "template") {
    izin(own);
    add("ST_Template", { body: teks(p.body, 3000) });
  } else if (a === "catalog") {
    izin(admin);
    let k = p.kind;
    cek(["Services", "Products"].includes(k));
    let r = p.id ? get(k) : add(k, {});
    Object.assign(r, {
      name: teks(p.name),
      price: angka(p.price, 1),
      active: !!p.active,
    });
    if (k === "Services") {
      r.duration = angka(p.duration, 5, 600);
      for (let t of d.VehicleTypes) {
        let x =
          d.ServicePrices.find((v) => v.service === r.id && v.type === t.id) ||
          add("ServicePrices", { service: r.id, type: t.id });
        x.price = angka(p[t.id] || r.price, 1);
      }
    }
  } else if (a === "retry31") {
    izin(kas);
    let j = get("AntrianNotif");
    cek(j.status === "Gagal" && j.event !== "Promo" && j.event !== "OTP");
    j.status = "Antri";
    j.due = now;
  } else if (a === "channels") {
    izin(own || u.role === "Developer");
    c.wa = !!p.wa;
    c.mail = !!p.mail;
    cek(!p.web || /^https:\/\/[^\s]+$/.test(p.web));
    c.web = p.web || "";
  } else if (a === "message") {
    izin(own || u.role === "Developer");
    if (p.id === "OTP")
      cek(p.wa && p.body.includes("{otp}"), "OTP wajib aktif dan memuat {otp}");
    if (p.id === "Tiket") cek(p.body.includes("{nomor}"), "Gunakan {nomor}");
    Object.assign(get("WhatsAppTemplates"), {
      body: teks(p.body, 1000),
      wa: !!p.wa,
      mail: !!p.mail,
    });
  } else if (a === "campaign") {
    izin(admin);
    let min = angka(p.min),
      body = teks(p.body, 1000),
      due = p.time ? Date.parse(p.time + "+0" + cfg3(d).offset + ":00") : now;
    cek(Number.isFinite(due));
    let targets = d.Customers.filter(
      (m) =>
        m.promo &&
        d.Queues.filter((q) => q.customer === m.id && q.paid).length >= min,
    );
    cek(targets.length, "Tidak ada penerima");
    add("CustomerSegments", { min });
    add("Campaigns", { id, min, body, due, total: targets.length });
    let before = d.AntrianNotif.length;
    for (let m of targets) notify("Promo", m, { body, due }, id);
    cek(d.AntrianNotif.length > before, "Aktifkan kanal dan templat promo");
  } else if (a === "stop") {
    izin(admin);
    get("Campaigns").stop = true;
    d.AntrianNotif.filter(
      (x) => x.ref === p.id && x.status === "Antri",
    ).forEach((x) => (x.status = "Batal"));
  } else cek(false, "Aksi tidak tersedia");
  expire3(d, now);
  return out;
}
function layar(d, u, key, now = Date.now()) {
  expire3(d, now, true);
  let plan = eta3(d, now),
    i = d.Installation[0],
    flags = d.FeatureFlags[0],
    brand = d.Branding[0];

  let c = d.Settings[0],
    pub = {
      brand,
      flags,
      offers: plan.offers,
      maintenance: !!i.maintenance,
      Services: d.Services.filter((x) => x.active),
      VehicleTypes: d.VehicleTypes,
      ServicePrices: d.ServicePrices,
      Settings: [
        {
          name: c.name,
          offset: cfg3(d).offset,
          pause: c.pause,
          phone: c.phone,
          address: c.address,
          open: c.open,
          close: c.close,
          bays: c.bays,
        },
      ],
      Queues: d.Queues.filter((q) => q.stage < 4).map(
        ({
          number,
          stage,
          bay,
          called,
          skipped,
          arrived,
          drying,
          checked,
        }) => ({
          number: flags.tv ? number : "",
          stage,
          bay,
          called,
          skipped,
          arrived,
          drying,
          checked,
        }),
      ),
    };
  if (u.role === "Developer") {
    let grant = d.SupportGrants.filter((x) => x.developer === u.name).at(-1);
    return {
      ...pub,
      Settings: [cfg3(d)],
      WhatsAppTemplates: d.WhatsAppTemplates,
      install: i,
      draft: d.LandingPage[0]?.value,
      history: d.BrandingHistory.slice(-10),
      media: d.MediaLibrary.filter((x) => !x.deleted).map(({ id, label }) => ({
        id,
        label,
      })),
      preset: preset3(d),
      imports: d.ConfigImports.slice(-10).map(({ at, id }) => ({ at, id })),
      logs: d.ActivityLogs.slice(-30).map(({ action, at }) => ({ action, at })),
      backup: d.BackupLogs.slice(-5),
      support:
        grant?.until > now
          ? {
              until: grant.until,
              total: d.Payments.reduce((a, v) => a + v.amount, 0),
              customers: d.Customers.length,
            }
          : null,
    };
  }
  if (i.maintenance) return { ...pub, Queues: [], offers: {} };
  if (!u.role) {
    if (key && typeof key === "string") {
      let q = d.Queues.find(
          (q) => q.id === key || (q.booking && q.booking === key),
        ),
        m =
          flags.member && d.Memberships.find((x) => x.code === key && x.active);
      if (q)
        pub.job = {
          id: q.id,
          stage: q.stage,
          range: plan.est[q.id],
          online: q.online,
          onway: q.onway,
          arrived: q.arrived,
          called: q.called,
          deadline: q.deadline,
          skipped: q.skipped,
          drying: q.drying,
          checked: q.checked,
          number: q.number,
          plate: q.plate,
          service: q.service,
          total: q.total,
          paid: q.paid,
        };
      if (m) {
        let customer = d.Customers.find((x) => x.id === m.id);
        pub.member = {
          name: customer.name,
          promo: customer.promo,
          balance: saldo(d, m.id),
          history: d.PointsHistory.filter((x) => x.customer === m.id),
        };
      }
    }
    return pub;
  }
  d = {
    ...d,
    ...{ brand, flags, offers: plan.offers },
    Settings: [cfg3(d)],
    MediaLibrary: [],
    ConfigImports: [],
    LandingPage: [],
    BrandingHistory: [],
    Installation: [],
  };
  let staff = d.Users.filter((x) => x.active).map(({ id, name, role }) => ({
    id,
    name,
    role,
  }));
  if (u.role === "Owner")
    return { ...d, ST_Template: d.ST_Template.slice(-10) };
  if (u.role === "Admin")
    return {
      ...d,
      Users: staff,
      BackupLogs: [],
      SupportGrants: [],
      ActivityLogs: [],
    };
  let base = {
    ...pub,
    Users: staff,
    Attendance: d.Attendance.filter((x) => x.user === u.id),
    Commissions: d.Commissions.filter((x) => x.employee === u.id),
  };
  if (["Operator", "Tablet"].includes(u.role)) {
    const tablet = u.role === "Tablet",
      active = d.Queues.filter((x) => [1, 2].includes(x.stage));
    return {
      occupied: active.filter((x) => x.stage === 1).map((x) => x.bay),
      busyTeam: active.flatMap((x) => x.team),
      first: ready31(d)[0]?.id || "",
      ...base,
      Users: staff.filter((x) => x.role === "Operator"),
      Rank: tablet
        ? []
        : staff
            .map((x) => ({
              name: x.name,
              n: d.Queues.filter(
                (q) => q.team.includes(x.id) && [3, 4].includes(q.stage),
              ).length,
            }))
            .sort((a, b) => b.n - a.n),
      Queues: [
        ...ready31(d),
        ...d.Queues.filter(
          (q) =>
            q.stage !== 0 &&
            (tablet ? [1, 2].includes(q.stage) : q.team.includes(u.id)),
        ),
      ].map(
        ({
          id,
          stage,
          plate,
          number,
          note,
          service,
          started,
          team,
          day,
          arrived,
          at,
          bay,
          type,
          skipped,
        }) => ({
          id,
          stage,
          plate,
          number,
          note,
          service,
          started,
          team,
          day,
          arrived,
          at,
          bay,
          type,
          skipped,
        }),
      ),
    };
  }
  cek(u.role === "Kasir");
  return {
    ...base,
    Settings: [{ ...pub.Settings[0], worth: c.worth }],
    Queues: d.Queues,
    Bookings: [],
    Customers: d.Customers,
    Products: d.Products,
    Memberships: d.Memberships,
    PointsHistory: d.PointsHistory,
    Payments: d.Payments.filter(
      (r) => r.by === u.id || d.Queues.some((q) => q.id === r.q && q.stage < 4),
    ),
    CashierShifts: d.CashierShifts.filter((r) => r.user === u.id),
    TransactionItems: d.TransactionItems,
    ST_Template: d.ST_Template.slice(-1),
  };
}
// Aturan bersama GAS dan simulasi lokal. Waktu absolut dalam milidetik.
function defaults3() {
  return {
    bays: 4,
    crew: 4,
    prep: 5,
    dry: 10,
    qc: 5,
    buffer: 10,
    grace: 10,
    travel: 15,
    maxOnline: 5,
    maxWait: 15,
    offset: 7,
    separate: true,
    manualMin: 0,
    manualMax: 0,
    manualUntil: 0,
    pause: "",
  };
}
function identity3() {
  return {
    name: "OtoSteam",
    slogan: "CAR WASH & AUTO CARE",
    headline: "Mobil|Bersih,|Kilap|Kembali.",
    description: "Perawatan profesional untuk mobil yang selalu tampil prima.",
    cta: "Ambil Nomor Antrean",
    icons: "",
    nav: "Beranda|Layanan|Cara Kerja|Antrean|Kontak",
    order: "12345",
    steps: "Pilih layanan|Ambil nomor|Konfirmasi kehadiran",
    accent: "#d4fa00",
    navy: "#102f43",
    font: "Jak",
    logo: "",
    dark: "",
    thermal: "",
    icon: "",
    hero: "",
    mobile: "",
    process: "",
    login: "",
    photo1: "",
    photo2: "",
    photo3: "",
    alt: "Perawatan mobil",
    map: "",
    social: "",
    credit: "",
    footer: "",
    featured: "",
    gallery: "",
  };
}
function init3(d) {
  for (let k of "Installation Branding LandingPage ThemeSettings MediaLibrary FeatureFlags BrandingHistory SupportGrants ConfigImports".split(
    " ",
  ))
    d[k] = [];
  Object.assign(d.Settings[0], defaults3());
  d.Branding.push({ id: "live", ...identity3() });
  d.FeatureFlags.push({
    id: "modules",
    online: true,
    marketing: true,
    member: true,
    tv: true,
  });
  d.Installation.push({
    id: "local",
    buyer: "",
    owner: d.Users[0].id,
    warranty: 30,
    date: "",
    step: 1,
  });
  d.WhatsAppTemplates = d.WhatsAppTemplates.filter((x) => x.id !== "Booking");
  for (let [id, body] of Object.entries({
    Tiket: "Antrean {nomor}. Kode pribadi {kode}. Jam layanan dapat berubah.",
    Tiga: "{nomor}, tersisa tiga mobil.",
    Satu: "{nomor}, tersisa satu mobil.",
    Panggil: "{nomor}, silakan ke kasir.",
    Lewati: "{nomor} dilewati sementara. Segera konfirmasi kehadiran.",
  }))
    d.WhatsAppTemplates.push({ id, body, wa: true, mail: true });
  init31(d);
  return d;
}
function cfg3(d) {
  return { ...defaults3(), ...d.Settings[0], separate: true };
}
function day3(c, t) {
  return new Date(t + c.offset * 3600000).toISOString().slice(0, 10);
}
function absent3(q) {
  return q.online && !q.arrived;
}
function templates31() {
  return {
    OTP: "{toko} • Kode OTP Anda {otp}. Berlaku 5 menit. Jangan bagikan kepada siapa pun.",
    Tiket:
      "{toko} • Halo {nama}, pendaftaran berhasil. Nomor antrean {nomor} • {plat} • {paket} • {tanggal}. Konfirmasi kehadiran kepada kasir.",
    Tiga: "{toko} • Tersisa {sisa} mobil sebelum {nomor} ({plat}). Segera datang dan konfirmasi ke kasir.",
    Lewati:
      "{toko} • {nomor} ({plat}) dilewati sementara. Kami tunggu {menit} menit. Konfirmasi sebelum {batas}.",
    Hangus:
      "{toko} • Antrean {nomor} ({plat}) hangus. Silakan ambil nomor baru. {link}",
    Selesai:
      "{toko} • {plat} sudah selesai dicuci dan lulus QC. Silakan ke kasir untuk pembayaran dan pengambilan.",
    Struk:
      "{toko} • BUKTI PEMBAYARAN\n{kode} • {tanggal}\n{nama} • {plat}\nKasir {kasir}\n{item}\nPotongan {diskon}\nTotal {total} • {bayar}\nLUNAS • Terima kasih",
  };
}
function init31(d) {
  let c = d.Settings[0];
  if (c.queue31) return;
  c.queue31 = true;
  c.travel = 15;
  c.separate = true;
  for (let [id, body] of Object.entries(templates31())) {
    let r = d.WhatsAppTemplates.find((x) => x.id === id);
    if (!r) d.WhatsAppTemplates.push((r = { id, wa: true, mail: false }));
    else r.previous = r.body;
    r.body = body;
  }
  for (let j of d.AntrianNotif)
    if (["Panggil", "Satu"].includes(j.event) && j.status === "Antri")
      j.status = "Batal";
}
function issue31(d, q, event, t, extra = {}) {
  let c = cfg3(d),
    tpl = d.WhatsAppTemplates.find((x) => x.id === event),
    m = d.Customers.find((x) => x.id === q.customer);
  if (!tpl || !m) return;
  const local = (n) => new Date(n + c.offset * 3600000).toISOString(),
    rp = (v) => "Rp" + Number(v).toLocaleString("id-ID");
  let v = {
    toko: c.name,
    nama: m.name,
    nomor: q.number,
    plat: q.plate,
    paket: q.service,
    tanggal: local(t).slice(0, 16).replace("T", " "),
    link: c.web || "",
    menit: c.grace,
    batas: q.deadline
      ? local(q.deadline).slice(11, 16) +
        " " +
        ["WIB", "WITA", "WIT"][c.offset - 7]
      : "",
    kode: q.invoice,
    kasir: q.cashier,
    total: rp(q.total ?? q.amount),
    ...extra,
  };
  if (event === "Struk") {
    v.item = d.TransactionItems.filter((x) => x.q === q.id)
      .map((x) => x.qty + " × " + x.name + " " + rp(x.qty * x.price))
      .join("\n");
    v.diskon = rp(q.discount + q.redeem);
    v.bayar = d.Payments.filter((x) => x.q === q.id)
      .map((x) => x.method + " " + rp(x.amount))
      .join(", ");
  }
  let body = tpl.body.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? "");
  if (event === "Tiket" && q.early)
    body += "\nGiliran Anda sudah dekat. Segera menuju lokasi.";
  if (event === "Struk") body += "\nPowered by Kang JO";
  for (let channel of ["wa", "mail"]) {
    let id = q.id + "-" + event + "-" + channel;
    if (
      c[channel] &&
      tpl[channel] &&
      m[channel === "wa" ? "phone" : "email"] &&
      !d.AntrianNotif.some(
        (j) => j.ref === q.id && j.event === event && j.channel === channel,
      )
    )
      d.AntrianNotif.push({
        id,
        channel,
        event,
        customer: m.id,
        ref: q.id,
        status: "Antri",
        at: t,
        due: t,
        body,
      });
  }
}
function ready31(d) {
  return wait3(d).filter((q) => !absent3(q));
}
function expire3(d, t, readOnly = false) {
  let c = cfg3(d);
  for (let q of d.Queues)
    if (
      q.stage === 0 &&
      absent3(q) &&
      ((q.deadline && t >= q.deadline) || q.day !== day3(c, t))
    ) {
      q.stage = 6;
      q.expired = t;
      issue31(d, q, "Hangus", t);
    }
  if (readOnly) return;
  let busy = d.Queues.filter((x) => [1, 2].includes(x.stage)),
    free = d.Users.filter(
      (x) =>
        x.active &&
        x.role === "Operator" &&
        !busy.some((q) => q.team.includes(x.id)),
    ).length;
  let washing = busy.filter((q) => q.stage === 1).length;
  let slots = Math.min(c.bays - washing, c.crew - washing, free);
  for (let q of wait3(d)) {
    if (slots <= 0) break;
    if (!absent3(q)) {
      slots--;
      continue;
    }
    if (t < q.at + c.travel * 60000) continue;
    q.skipped = t;
    q.deadline = t + c.grace * 60000;
    issue31(d, q, "Lewati", t);
  }
  wait3(d).forEach((q, i) => {
    if (i <= 3 && absent3(q) && !q.early && !q.reminded) {
      q.reminded = t;
      issue31(d, q, "Tiga", t, { sisa: i });
    }
  });
}
function wait3(d) {
  return d.Queues.filter(
    (q) => q.stage === 0 && (!q.skipped || q.arrived),
  ).sort((a, b) => Number(!!b.skipped) - Number(!!a.skipped) || a.at - b.at);
}
function eta3(d, t) {
  let c = cfg3(d),
    n = Math.min(
      c.bays,
      c.crew,
      d.Users.filter((x) => x.active && x.role === "Operator").length || c.crew,
    ),
    bays = Array(n).fill(t),
    est = {},
    M = 60000;
  if (n) {
    let loads = d.Queues.filter(
      (q) => q.stage === 1 || (!c.separate && q.stage === 2),
    )
      .map(
        (q) =>
          Math.max(
            t + M,
            q.stage === 1
              ? q.started +
                  (q.duration + (c.separate ? c.dry : c.dry + c.qc)) * M
              : (q.drying || t) + (c.dry + c.qc) * M,
          ) +
          c.prep * M,
      )
      .sort((a, b) => b - a);
    loads.slice(0, n).forEach((v, i) => (bays[i] = v));
  }
  function range(s) {
    if (!n) return null;
    let start = Math.min(...bays),
      end = start + c.buffer * M;
    if (t < c.manualUntil) {
      start = t + c.manualMin * M;
      end = t + c.manualMax * M;
    }
    let work = (s.duration + c.dry + c.qc) * M;
    return [start, end, start + work, end + work];
  }
  for (let q of wait3(d)) {
    est[q.id] = range(q);
    if (n)
      bays[bays.indexOf(Math.min(...bays))] +=
        (q.duration + c.prep + (c.separate ? c.dry : c.dry + c.qc)) * M;
  }
  let minutes = (t / 60000 + 60 * c.offset) % 1440,
    waiting = d.Queues.filter((q) => q.stage === 0);
  let reason = !d.FeatureFlags[0].online
    ? "Antrean online tidak aktif"
    : c.pause ||
      (!n
        ? "Tempat cuci tutup"
        : minutes < c.open * 60 || minutes >= c.close * 60
          ? "Di luar jam buka"
          : waiting.length >= c.maxWait ||
              waiting.filter((q) => q.online).length >= c.maxOnline
            ? "Kuota penuh"
            : "");
  let offers = {};
  for (let s of d.Services.filter((s) => s.active)) {
    let r = range(s);
    offers[s.id] = {
      range: r,
      reason:
        reason ||
        (r && minutes + (r[3] - t) / M > c.close * 60
          ? "Perkiraan selesai melewati jam tutup"
          : ""),
    };
  }
  return { est, offers };
}
function adjust3(c, p, t) {
  for (let k of [
    "crew",
    "prep",
    "dry",
    "qc",
    "buffer",
    "grace",
    "travel",
    "maxOnline",
    "maxWait",
    "offset",
    "manualMin",
    "manualMax",
    "bays",
    "open",
    "close",
  ])
    if (k in p) c[k] = angka(p[k], 0, 1440);
  cek(
    c.offset >= 7 &&
      c.offset <= 9 &&
      c.open < c.close &&
      c.close <= 24 &&
      c.bays <= 50 &&
      c.crew <= 50 &&
      c.grace &&
      c.maxWait >= c.maxOnline &&
      c.manualMin <= c.manualMax,
    "Periksa jam, kapasitas dan rentang estimasi",
  );
  c.separate = true;
  if ("ttl" in p)
    c.manualUntil = +p.ttl ? t + angka(p.ttl, 1, 1440) * 60000 : 0;
}
function safe3(o, allowed) {
  cek(
    o &&
      typeof o === "object" &&
      !Array.isArray(o) &&
      Object.keys(o).every((k) => allowed.includes(k)),
    "Bidang tidak didukung",
  );
}
function brand3(d, p) {
  let o = identity3();
  safe3(p, Object.keys(o));
  for (let k in o) {
    let v = p[k] ?? o[k];
    cek(
      typeof v === "string" && v.length <= 350 && !/[<>]/.test(v),
      "Teks tidak valid",
    );
    if (["map", "social", "credit"].includes(k))
      cek(!v || /^https:\/\/[^\s]+$/.test(v), "Gunakan HTTPS");
    if (["accent", "navy"].includes(k)) cek(/^#[0-9a-f]{6}$/i.test(v));
    if (
      [
        "logo",
        "dark",
        "thermal",
        "icon",
        "hero",
        "mobile",
        "process",
        "login",
        "photo1",
        "photo2",
        "photo3",
      ].includes(k)
    )
      cek(
        !v || d.MediaLibrary.some((x) => x.id === v && !x.deleted),
        "Gambar tidak tersedia",
      );
    o[k] = v;
  }
  cek(
    !o.icons ||
      (o.icons.split("|").length === 5 &&
        o.icons
          .split("|")
          .every((x) =>
            [
              "home",
              "car",
              "sparkles",
              "ticket",
              "phone",
              "clock",
              "list",
              "map-pin",
              "star",
              "droplet",
              "circle-help",
            ].includes(x),
          )),
    "Pilih lima ikon dari daftar",
  );
  for (let v of o.gallery.split("|").filter(Boolean))
    cek(
      d.MediaLibrary.some((m) => !m.deleted && m.id === v),
      "ID galeri tidak valid",
    );
  cek(
    o.name.trim() &&
      o.cta.trim() &&
      o.headline.split("|").length === 4 &&
      o.nav.split("|").length === 5 &&
      o.steps.split("|").length === 3 &&
      [...o.order].sort().join("") === "12345" &&
      ["Jak", "Arial", "monospace"].includes(o.font),
    "Periksa judul, menu dan langkah",
  );
  return o;
}
function publish3(d, b, id, t) {
  d.Branding[0] = { id: "live", ...b };
  d.Settings[0].name = b.name;
  d.BrandingHistory.push({ id, at: t, value: b });
  d.LandingPage[0] = { id: "draft", value: b };
}
function preset3(d) {
  let c = cfg3(d),
    b = d.Branding[0],
    a = {};
  for (let k of [
    "crew",
    "prep",
    "dry",
    "qc",
    "buffer",
    "grace",
    "travel",
    "maxOnline",
    "maxWait",
    "separate",
    "bays",
  ])
    a[k] = c[k];
  let { online, marketing, member, tv } = d.FeatureFlags[0];
  return {
    schema: 3,
    version: "3.0",
    theme: { accent: b.accent, navy: b.navy, font: b.font, order: b.order },
    modules: { online, marketing, member, tv },
    estimate: a,
    services: d.Services.map((s) => ({
      name: s.name,
      price: s.price,
      duration: s.duration,
      types: d.VehicleTypes.map((v) => {
        let r = d.CommissionRules.filter(
          (x) => x.service === s.id && x.type === v.id,
        ).at(-1);
        return {
          type: v.id,
          price: harga(d, s, v.id),
          rate: r?.rate ?? 30,
          fixed: r?.fixed || 0,
        };
      }),
    })),
    messages: d.WhatsAppTemplates.filter((x) => x.id !== "Booking").map(
      ({ id, body, wa, mail }) => ({ id, body, wa, mail }),
    ),
    receipt: d.ST_Template.at(-1).body,
  };
}
function modules3(d, p) {
  safe3(p, ["online", "member", "marketing", "tv"]);
  for (let k in p) {
    cek(typeof p[k] === "boolean");
    if (!p[k] && k === "online")
      cek(
        !d.Queues.some((q) => q.stage === 0 && q.online),
        "Selesaikan antrean online dahulu",
      );
    if (!p[k] && k === "marketing")
      cek(
        !d.AntrianNotif.some(
          (j) =>
            j.event === "Promo" && ["Antri", "Diproses"].includes(j.status),
        ),
        "Hentikan kampanye aktif dahulu",
      );
  }
  Object.assign(d.FeatureFlags[0], p);
}
function import3(d, x, id, t, trusted = false) {
  safe3(x, [
    "schema",
    "version",
    "theme",
    "modules",
    "estimate",
    "services",
    "messages",
    "receipt",
    "exported",
  ]);
  cek(
    x.schema === 3 && x.version === "3.0" && JSON.stringify(x).length < 36000,
    "Skema tidak sesuai atau preset terlalu besar",
  );
  if (!trusted)
    cek(
      !/[<>@]|https?:|javascript:|data:|\d{10}/i.test(JSON.stringify(x)),
      "Hapus tautan, kontak atau skrip",
    );
  let current = preset3(d);
  if (x.modules) modules3(d, x.modules);
  if (x.estimate) {
    safe3(x.estimate, Object.keys(current.estimate));
    adjust3(d.Settings[0], { ...current.estimate, ...x.estimate }, t);
  }
  if (x.theme) {
    safe3(x.theme, Object.keys(current.theme));
    let { id: key, ...b } = d.Branding[0];
    publish3(d, brand3(d, { ...b, ...x.theme }), id, t);
  }
  cek(!x.services || Array.isArray(x.services), "Katalog harus berupa daftar");
  cek(!x.messages || Array.isArray(x.messages), "Templat harus berupa daftar");
  let names = new Set(),
    seq = 0;
  for (let s of x.services || []) {
    safe3(s, ["name", "price", "duration", "types"]);
    let name = teks(s.name),
      k = name.toLowerCase(),
      matches = d.Services.filter((r) => r.name.trim().toLowerCase() === k);
    cek(
      !names.has(k) && matches.length < 2,
      "Nama ambigu. Bedakan nama layanan dahulu.",
    );
    names.add(k);
    let service = matches[0] || { id: id + "-" + ++seq, active: true };
    if (!matches.length) d.Services.push(service);
    Object.assign(service, {
      name,
      price: angka(s.price, 1),
      duration: angka(s.duration, 5, 600),
    });
    for (let r of s.types || []) {
      safe3(r, ["type", "price", "rate", "fixed"]);
      let type = r.type;
      cek(d.VehicleTypes.some((v) => v.id === type));
      let item = d.ServicePrices.find(
        (v) => v.service === service.id && v.type === type,
      );
      if (!item)
        d.ServicePrices.push(
          (item = { id: id + "-" + ++seq, service: service.id, type }),
        );
      item.price = angka(r.price, 1);
      let rate = angka(r.rate, 0, 100),
        fixed = angka(r.fixed),
        old = d.CommissionRules.filter(
          (v) => v.service === service.id && v.type === type,
        ).at(-1);
      if ((old?.rate ?? 30) !== rate || (old?.fixed || 0) !== fixed)
        d.CommissionRules.push({
          id: id + "-" + ++seq,
          service: service.id,
          type,
          rate,
          fixed,
        });
    }
  }
  for (let m of x.messages || []) {
    safe3(m, ["id", "body", "wa", "mail"]);
    let dst = d.WhatsAppTemplates.find(
      (j) => j.id === m.id && j.id !== "Booking",
    );
    cek(dst && typeof m.wa === "boolean" && typeof m.mail === "boolean");
    if (m.id === "OTP") cek(m.wa && m.body.includes("{otp}"));
    if (m.id === "Tiket") cek(m.body.includes("{nomor}"));
    Object.assign(dst, { ...m, body: teks(m.body, 1000) });
  }
  if ("receipt" in x) teks(x.receipt, 3000);
  if (x.receipt && x.receipt !== current.receipt)
    d.ST_Template.push({ id, body: teks(x.receipt, 3000) });
}
function control3(d, u, a, p, id, t) {
  let i = d.Installation[0],
    c = d.Settings[0];
  if (a === "grant") {
    cek(u.role === "Owner");
    d.SupportGrants.push({
      id,
      by: u.id,
      developer: teks(p.email).toLowerCase(),
      purpose: teks(p.purpose),
      until: t + angka(p.minutes, 0, 120) * 60000,
    });
    return {};
  }
  if (a === "estimate") {
    cek(u.role === "Owner");
    adjust3(c, p, t);
    return {};
  }
  if (a === "pause") {
    cek(["Owner", "Admin"].includes(u.role));
    c.pause = p.reason ? teks(p.reason) : "";
    return {};
  }
  cek(u.role === "Developer", "Khusus Developer");
  if (a === "install") {
    let step = angka(p.step, 1, 6);
    if (step === 1)
      Object.assign(i, {
        buyer: teks(p.buyer),
        contact: teks(p.contact),
        date: teks(p.date),
        warranty: angka(p.warranty, 0, 3650),
      });
    if (step === 2)
      d.LandingPage[0] = { id: "draft", value: brand3(d, p.brand) };
    if (step === 3) {
      adjust3(c, p, t);
      c.address = teks(p.address);
      c.phone = hp(p.phone);
    }
    if (step === 4) {
      let email = teks(p.owner).toLowerCase();
      cek(/^[\w.+-]+@[\w.-]+\.\w+$/.test(email));
      cek(
        !i.live || email === i.owner,
        "Setelah terbit, kelola Owner lewat menu Pengguna",
      );
      let owner = d.Users.find((x) => x.id === email);
      cek(!owner || owner.role === "Owner", "Akun sudah punya peran lain");
      if (!owner)
        d.Users.push({
          id: email,
          name: "Pemilik",
          role: "Owner",
          active: true,
        });
      else cek(owner.active, "Gunakan Owner aktif");
      i.owner = email;
    }
    if (step === 5) modules3(d, p.modules);
    if (step === 6) {
      cek(
        i.buyer && c.address && i.owner && d.LandingPage[0],
        "Lengkapi langkah 1–4",
      );
      publish3(d, d.LandingPage[0].value, id, t);
      i.live = t;
    }
    i.step = Math.min(6, step + 1);
  } else if (a === "draft")
    d.LandingPage[0] = { id: "draft", value: brand3(d, p.brand) };
  else if (a === "publish" || a === "rollback") {
    let b =
      a === "publish"
        ? d.LandingPage[0]?.value
        : d.BrandingHistory.slice(-10).find((x) => x.id === p.id)?.value;
    cek(b, "Simpan draf dahulu");
    publish3(d, brand3(d, b), id, t);
  } else if (a === "maintenance") i.maintenance = !!p.on;
  else if (a === "import" || a === "restoreConfig") {
    let prior = preset3(d),
      target =
        a === "import"
          ? p.value
          : d.ConfigImports.find((x) => x.id === p.id)?.prior;
    cek(target && JSON.stringify(prior).length < 38000);
    let states = d.Services.map(({ id, active }) => [id, active]);
    if (a === "restoreConfig") {
      let record = d.ConfigImports.find((x) => x.id === p.id);
      let map = new Map(record.states);
      for (let s of d.Services) s.active = map.get(s.id) ?? false;
    }
    import3(d, target, id, t, a === "restoreConfig");
    d.ConfigImports.push({ id, at: t, by: u.id, prior, states });
  } else cek(false);
  return {};
}
