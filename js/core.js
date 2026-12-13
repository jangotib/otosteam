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
      bays: 3,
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
        "Halo {nama}, ada promo spesial di OtoSteam!",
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
  return d;
}
function harga(d, s, type) {
  return (
    d.ServicePrices.find((r) => r.service === s.id && r.type === type)?.price ??
    s.price
  );
}
function ruang(d, s, time, skip) {
  let c = d.Settings[0],
    start = Date.parse(time + "+07:00"),
    end = start + s.duration * 60000,
    h = Number(time.slice(11, 13)) * 60 + Number(time.slice(14));
  if (
    !/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(time) ||
    !Number.isFinite(start) ||
    start <= Date.now() ||
    h < c.open * 60 ||
    h + s.duration > c.close * 60
  )
    return false;
  let ranges = d.Bookings.filter((b) => b.id !== skip && b.status === "Booking")
    .map((b) => [b.start, b.end])
    .concat(
      d.Queues.filter((q) => q.stage === 1).map((q) => [
        q.started,
        q.started + q.duration * 60000,
      ]),
    );
  return [
    start,
    ...ranges.map((r) => r[0]).filter((t) => t > start && t < end),
  ].every((t) => ranges.filter(([a, b]) => a <= t && t < b).length < c.bays);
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
    day = hari(now);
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
    if (d.Memberships.some((m) => m.id === q.customer && m.active))
      add("PointsHistory", {
        customer: q.customer,
        q: q.id,
        delta: Math.floor(q.total / c.step),
      });
  }
  let shift = d.CashierShifts.find((s) => s.user === u.id && !s.closed);
  if (["book", "walk", "checkin"].includes(a)) {
    let b = a === "checkin" ? get("Bookings") : null;
    if (b) {
      izin(kas);
      cek(b.status === "Booking", "Booking sudah diproses");
      p = { ...b };
      b.status = "Hadir";
    }
    let s = get("Services", p.service);
    cek(s.active);
    get("VehicleTypes", p.type);
    let plate = teks(p.plate, 14).toUpperCase(),
      phone = hp(p.phone),
      name = teks(p.name),
      email = String(p.email || "").trim();
    cek(!email || /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(email));
    let amount = harga(d, s, p.type);
    if (a === "book") {
      cek(typeof p.time === "string");
      cek(ruang(d, s, p.time), "Slot tidak tersedia. Pilih jam lain.");
      let start = Date.parse(p.time + "+07:00");
      let r = add("Bookings", {
        id,
        name,
        email,
        plate,
        phone,
        start,
        end: start + s.duration * 60000,
        time: p.time,
        type: p.type,
        service: s.id,
        amount,
        promo: !!p.promo,
        status: "Booking",
      });
      notify("Booking", r, { kode: id, jadwal: p.time }, id);
      out.code = id;
    } else {
      izin(kas);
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
        booking: b?.id || "",
      });
      add("WorkOrders", { q: q.id, service: s.id });
      out.code = id;
    }
  } else if (a === "reschedule" || a === "unbook") {
    let b = get("Bookings");
    cek(b.status === "Booking", "Booking sudah diproses");
    if (a === "unbook") b.status = "Batal";
    else {
      let s = get("Services", b.service);
      cek(ruang(d, s, p.time, b.id), "Slot penuh");
      b.time = p.time;
      b.start = Date.parse(p.time + "+07:00");
      b.end = b.start + s.duration * 60000;
    }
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
    izin(kas || (staff && q.team.includes(u.id) && [0, 1].includes(q.stage)));
    if (q.stage === 0) {
      if (kas) {
        cek(
          Array.isArray(p.team) &&
            p.team.length &&
            new Set(p.team).size === p.team.length,
          "Pilih operator",
        );
        q.team = p.team;
        q.weights = q.team.map((e, i) => {
          cek(get("Users", e).active);
          return angka(p.weights?.[i] || 1, 1, 100);
        });
        q.bay = angka(p.bay, 1, c.bays);
      }
      if (p.assign) {
        izin(kas);
        return out;
      }
      cek(
        !d.Queues.some((x) => x.bay === q.bay && x.stage === 1),
        "Tempat cuci masih digunakan",
      );
      q.started = now;
      q.team.forEach((employee, i) =>
        add("WorkAssignments", { q: q.id, employee, weight: q.weights[i] }),
      );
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
        cek(
          !d.Queues.some((x) => x.stage === 1 && x.bay === q.bay),
          "Tempat cuci sedang terisi",
        );
        q.stage = 1;
        return out;
      }
      notify("Selesai", get("Customers", q.customer), { plat: q.plate }, q.id);
      q.finished = now;
    }
    if (q.stage === 3) cek(q.paid, "Belum lunas");
    q.stage++;
    selesai(q);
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
    cek(q.stage < 4 && !q.paid, "Sudah lunas atau batal");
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
    cek(
      remaining >= 0 && (cash + qr + bank || !q.total),
      "Periksa nominal pembayaran",
    );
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
      notify(
        "Struk",
        get("Customers", q.customer),
        { kode: q.invoice, total: q.total },
        q.id,
      );
    }
  } else if (a === "request") {
    izin(kas);
    let q = get("Queues");
    cek(
      q.stage !== 5 &&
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
    let member = d.Memberships.find((x) => x.code === p.key && x.active);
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
    get("Roles", p.role);
    let r = d.Users.find((x) => x.id === key) || add("Users", { id: key });
    Object.assign(r, { name: teks(p.name), role: p.role, active: !!p.active });
    let employee =
      d.Employees.find((x) => x.id === key) || add("Employees", { id: key });
    employee.name = r.name;
  } else if (a === "settings") {
    izin(own);
    for (let k of ["name", "phone", "address"])
      c[k] = String(p[k] || "").slice(0, 160);
    for (let k of ["step", "worth", "bays", "open", "close", "limit", "batch"])
      c[k] = angka(p[k], ["open", "limit"].includes(k) ? 0 : 1);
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
  } else if (a === "message") {
    izin(admin);
    Object.assign(get("WhatsAppTemplates"), {
      body: teks(p.body, 1000),
      wa: !!p.wa,
      mail: !!p.mail,
    });
  } else if (a === "campaign") {
    izin(admin);
    let min = angka(p.min),
      body = teks(p.body, 1000),
      due = p.time ? Date.parse(p.time + "+07:00") : now;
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
  return out;
}
function layar(d, u, key) {
  let c = d.Settings[0],
    pub = {
      Services: d.Services.filter((x) => x.active),
      VehicleTypes: d.VehicleTypes,
      ServicePrices: d.ServicePrices,
      Settings: [
        {
          name: c.name,
          phone: c.phone,
          address: c.address,
          open: c.open,
          close: c.close,
          bays: c.bays,
        },
      ],
      Bookings: d.Bookings.filter((b) => b.status === "Booking").map(
        ({ start, end, status }) => ({ start, end, status }),
      ),
      Queues: d.Queues.filter((q) => q.stage < 4).map(
        ({ number, stage, started, duration }) => ({
          number,
          stage,
          started,
          duration,
        }),
      ),
    };
  if (!u.role) {
    if (key && typeof key === "string") {
      let b = d.Bookings.find((b) => b.id === key),
        q = d.Queues.find((q) => q.id === key || q.booking === key),
        m = d.Memberships.find((m) => m.code === key && m.active);
      if (b) pub.booking = b;
      if (q)
        pub.job = {
          id: q.id,
          stage: q.stage,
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
  let staff = d.Users.filter((x) => x.active).map(({ id, name, role }) => ({
    id,
    name,
    role,
  }));
  if (u.role === "Owner")
    return { ...d, ST_Template: d.ST_Template.slice(-10) };
  if (u.role === "Admin") return { ...d, Users: staff, BackupLogs: [] };
  let base = {
    ...pub,
    Users: staff,
    Attendance: d.Attendance.filter((x) => x.user === u.id),
    Commissions: d.Commissions.filter((x) => x.employee === u.id),
  };
  if (u.role === "Operator")
    return {
      ...base,
      Rank: staff
        .map((x) => ({
          name: x.name,
          n: d.Queues.filter(
            (q) => q.team.includes(x.id) && [3, 4].includes(q.stage),
          ).length,
        }))
        .sort((a, b) => b.n - a.n),
      Queues: d.Queues.filter((q) => q.team.includes(u.id)).map(
        ({ id, stage, plate, number, note, service, started, team, day }) => ({
          id,
          stage,
          plate,
          number,
          note,
          service,
          started,
          team,
          day,
        }),
      ),
    };
  cek(u.role === "Kasir");
  return {
    ...base,
    Settings: [{ ...pub.Settings[0], worth: c.worth }],
    Queues: d.Queues,
    Bookings: d.Bookings,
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
