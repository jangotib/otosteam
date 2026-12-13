const api = APP_CONFIG.GAS_URL,
  demo = !api,
  $ = (id) => document.getElementById(id),
  E = (x) =>
    String(x ?? "").replace(/[&<>"']/g, (s) => "&#" + s.charCodeAt(0) + ";"),
  rp = (n) => "Rp" + Number(n || 0).toLocaleString("id-ID"),
  dt = (t) =>
    t ? new Date(t).toLocaleString("id-ID", { timeZone: "Asia/Jakarta" }) : "—",
  ic = (n) => `<i data-lucide="${n}"></i>`,
  logo = `<a class="logo" href="#home">${ic("cog")}<div>Oto<span>Steam</span><small>CAR WASH & AUTO CARE</small></div></a>`;
const btn = (t, f, cl = "") =>
    `<button type="button" class="${cl}" onclick="${E(f)}">${t}</button>`,
  link = (t, h, cl = "") => `<a class="${cl}" href="#${E(h)}">${t}</a>`,
  field = (n, t, v = "", type = "text", extra = "required") =>
    `<label>${t}<input name="${n}" type="${type}" value="${E(v)}" ${extra}></label>`,
  num = (n, t, v = 0) => field(n, t, v, "number", "min=0 required"),
  tick = (n, t, v = false) =>
    `<label><input type="checkbox" name="${n}" ${v ? "checked" : ""}> ${t}</label>`,
  sel = (n, t, arr, v) =>
    `<label>${t}<select name="${n}" required>${arr
      .map((x) => {
        let [k, l] = Array.isArray(x) ? x : [x, x];
        return `<option value="${E(k)}" ${k === v ? "selected" : ""}>${E(l)}</option>`;
      })
      .join("")}</select></label>`,
  area = (n, t, v = "") =>
    `<label>${t}<textarea required name="${n}">${E(v)}</textarea></label>`,
  card = (h, b, cl = "") =>
    `<section class="card ${cl}">${h ? "<h2>" + h + "</h2>" : ""}${b}</section>`,
  row = (s) => "<div class=row>" + s + "</div>",
  tag = (s, i = 1) => `<span class="tag t${i}">${E(s)}</span>`,
  statuses = [
    "Menunggu",
    "Sedang Dicuci",
    "Pemeriksaan",
    "Selesai",
    "Diambil",
    "Batal",
  ],
  status = (q) => tag(statuses[q.stage], q.stage),
  empty = (s = "Belum ada data") =>
    `<p class="mut center">${ic("inbox")} ${s}</p>`;
let d,
  u = {},
  c = {},
  client = "",
  fonnte = false,
  token = sessionStorage.otoToken || "",
  key = sessionStorage.otoKey || "",
  page = "",
  busy = false,
  seqUI = 0,
  db,
  toastTime,
  updated,
  inst;
const uid = () => crypto.randomUUID(),
  icons = () => lucide.createIcons(),
  find = (k, id) => d[k]?.find((x) => x.id === id),
  nameOf = (id) => E(find("Users", id)?.name || id),
  act = (t, f, id, cl = "") => btn(t, `${f}(${JSON.stringify(id)})`, cl);
function toast(s) {
  msg.hidden = false;
  msg.textContent = s;
  clearTimeout(toastTime);
  toastTime = setTimeout(() => (msg.hidden = true), 4000);
}
function modal(title, html) {
  dlg.innerHTML =
    row("<h2>" + title + "</h2>" + btn("✕", "dlg.close()", "end")) +
    "<div id=errorBox></div>" +
    html;
  if (!dlg.open) dlg.showModal();
  icons();
}
function form(action, html, label = "Simpan", extra = {}, next = "") {
  return `<form data-action="${action}" data-extra="${E(JSON.stringify(extra))}" data-next="${next}">${html}<button class=lime>${label} ${ic("arrow-right")}</button></form>`;
}
function demoInit() {
  db = awal("owner@demo.id");
  for (let [i, role] of ["Admin", "Kasir", "Operator", "Operator"].entries())
    db.Users.push({
      id: role.toLowerCase() + i + "@demo.id",
      role,
      name: ["Bayu", "Rina", "Budi", "Fajar"][i],
      active: true,
    });
  let me = db.Users[0],
    run = (a, p, t) => jalan(db, me, a, p, uid(), t);
  run("open", { amount: 200000 }, Date.now() - 7 * 86400000);
  for (let i = 0; i < 22; i++) {
    let t =
      Date.now() -
      Math.max(0, 7 - Math.floor(i / 2)) * 86400000 -
      (22 - i) * 10000;
    let id = run(
      "walk",
      {
        name: ["Andi", "Ayu", "Dimas", "Nina", "Yoga"][i % 5],
        phone: "0812345678" + (i % 5),
        plate: "B " + (1234 + i) + " XYZ",
        service: "S" + (i % 3),
        type: "Medium",
        promo: true,
      },
      t,
    ).code;
    if (i < 20)
      run(
        "stage",
        {
          id,
          stage: 0,
          team: [db.Users[3 + (i % 2)].id],
          bay: i === 19 ? 2 : i === 18 ? 3 : 1,
        },
        t,
      );
    if (i < 18) run("stage", { id, stage: 1 }, t);
    if (i < 17)
      run("stage", { id, stage: 2, clean: true, dry: true, inside: true }, t);
    if (i < 16) {
      run(
        "pay",
        {
          id,
          cash: 200000,
          qr: i % 2 ? 20000 : 0,
          bank: 0,
          points: 0,
          discount: 0,
          ref: "demo" + i,
        },
        t,
      );
      run("stage", { id, stage: 3 }, t);
    }
  }
}
function demoRun(a, p) {
  let old = structuredClone(db),
    out = {};
  if (a === "login")
    u = old.Users.find((x) => x.id === p.credential && x.active) || {};
  else if (a === "logout") u = {};
  else if (a === "backup")
    old.BackupLogs.push({ at: Date.now(), id: "Simulasi" });
  else if (a === "photo")
    old.VehiclePhotos.push({ q: p.id, id: uid(), img: p.img });
  else if (a === "photoRead")
    return { img: old.VehiclePhotos.find((x) => x.id === p.id).img };
  else if (a !== "boot") {
    out = jalan(old, u, a, p, uid());
    old.ActivityLogs.push({ action: a, at: Date.now(), by: u.id || "Publik" });
  }
  db = old;
  try {
    sessionStorage.otoDemo = JSON.stringify({ db, u });
  } catch {
    toast("Ruang demo penuh");
  }
  return { data: layar(db, u, p.key || out.code), user: u, ...out };
}
async function request(a, p = {}, id = uid(), retry = 1) {
  if (demo) return demoRun(a, p);
  let r;
  try {
    let resp = await fetch(api, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: a, payload: p, token, request: id }),
      signal: AbortSignal.timeout(45000),
    });
    r = await resp.json();
  } catch (e) {
    if (a === "boot" && retry) return request(a, p, id, 0);
    throw Error("Koneksi terputus. Periksa status sebelum mengulangi.");
  }
  if (!r.ok) {
    if (r.error.message === "SERVER_BUSY" && retry) return request(a, p, id, 0);
    throw Error(r.error.message);
  }
  return r;
}
function apply(r) {
  d = r.data;
  u = r.user;
  c = d.Settings[0];
  client = r.client;
  fonnte = r.fonnte;
  updated = Date.now();
  if (r.token) sessionStorage.otoToken = token = r.token;
  if (!demo)
    try {
      sessionStorage.otoData = JSON.stringify(r);
      sessionStorage.otoTime = Date.now();
    } catch {}
}
function fail(e) {
  let s = e.message.replace(/^!/, "");
  if (dlg.open && $("errorBox"))
    $("errorBox").innerHTML = "<p class=hint>" + E(s) + "</p>";
  else toast(s);
}
async function run(a, p = {}, next = "") {
  if (busy) return;
  busy = true;
  seqUI++;
  let f = document.activeElement;
  if (f?.tagName === "BUTTON") f.disabled = true;
  try {
    let r = await request(a, p);
    apply(r);
    if (a === "logout") {
      sessionStorage.removeItem("otoToken");
      sessionStorage.removeItem("otoData");
      token = "";
      u = {};
      key = sessionStorage.otoKey = "";
      apply(await request("boot"));
      next = "home";
    }
    if (a === "book") {
      sessionStorage.otoKey = key = r.code;
      next = "track";
    }
    if (a === "login" || a === "emergencyLogin")
      next = u.role === "Operator" ? "queue" : "dash";
    dlg.close();
    if (next) location.hash = next;
    render();
    toast("Berhasil" + (demo ? " · Demo lokal" : ""));
    if (a === "pay") receipt(p.id);
    if (a === "walk") job(r.code);
  } catch (e) {
    fail(e);
  } finally {
    busy = false;
    if (f) f.disabled = false;
  }
}
document.addEventListener("submit", (e) => {
  e.preventDefault();
  let f = e.target,
    p = {
      ...Object.fromEntries(new FormData(f)),
      ...JSON.parse(f.dataset.extra),
    },
    a = f.dataset.action;
  if (a === "emergencyLogin") f.elements.password.value = "";
  if (a === "track") {
    key = sessionStorage.otoKey = p.key;
    return refresh(true);
  }
  if (a === "campaign") {
    let n = d.Customers.filter(
      (m) =>
        m.promo &&
        d.Queues.filter((q) => q.customer === m.id && q.paid).length >=
          Number(p.min),
    ).length;
    if (!confirm("Sasaran " + n + " kontak yang menyetujui promosi. Lanjut?"))
      return;
  }
  if (a === "pay") {
    p.qty = {};
    for (let x of d.Products)
      if (+p["qty" + x.id]) p.qty[x.id] = +p["qty" + x.id];
  }
  if (a === "stage" && f.elements.team) {
    p.team = new FormData(f).getAll("team");
    p.weights = p.team.map((k) => p["w" + k]);
    p.assign = e.submitter?.value === "assign";
  }
  if (
    [
      "campaign",
      "decision",
      "commission",
      "pay",
      "close",
      "user",
      "secret",
      "unbook",
      "request",
    ].includes(a) &&
    !confirm("Konfirmasi tindakan ini?")
  )
    return;
  run(a, p, f.dataset.next);
});
function qr(s) {
  let x = qrcode(0, "M");
  x.addData(s);
  x.make();
  return "<div class=qr>" + x.createSvgTag({ scalable: true }) + "</div>";
}
function utama() {
  return `<header>${logo}<nav>${link("Beranda", "home")}${link("Layanan", "services")}${link("Cara Kerja", "how")}${link("Booking", "book")}${link("Kontak", "contact")}</nav>${link("Pesan Sekarang", "book", "lime")}</header>`;
}
function packs(list) {
  return (
    "<div class=packs>" +
    list
      .map(
        (s, i) =>
          `<a class=pack href="#book/${encodeURIComponent(s.id)}"><img src="${s.img || 1}.webp" alt=""><div class=row>${E(s.name)}<b>${rp(s.price)}</b></div><p>${ic(["car", "wind", "sparkles"][i % 3])}${["Cuci bodi, velg, ban, dan pengeringan.", "Vacuum interior, dashboard, dan perawatan kabin.", "Perawatan eksterior dan interior menyeluruh."][i % 3]} · ${s.duration} menit</p></a>`,
      )
      .join("") +
    "</div>"
  );
}
function landing() {
  return `<div class=landing>${utama()}<div class=hero><h1>Mobil<br>Bersih,<br><span style="color:white">Kilap<br>Kembali.</span></h1><p>Perawatan profesional untuk<br>mobil yang selalu tampil prima.</p><div class=brush>${link("Booking Sekarang " + ic("arrow-right"), "book", "navy")}</div></div>
<div class=services><div class=row><h2 class="race brush">Layanan<br>Terbaik<br>Kami</h2><p>Perawatan profesional<br>untuk kendaraan yang<br>bersih dan nyaman.</p></div>${packs(d.Services.filter((s) => s.active).slice(0, 3))}</div>
<div class=how id=how><section><h2 class="race brush">Cara Kerjanya</h2><div class=row>${["Booking Online", "Datang ke OtoSteam", "Nikmati Hasilnya"].map((x, i) => `<div>${tag("0" + (i + 1), 3)} ${ic(["calendar", "car", "sparkles"][i])}<b>${x}</b>${["Pilih paket dan jadwal.", "Serahkan kendaraan Anda.", "Mobil siap digunakan."][i]}</div>`).join("")}</div>${link("Booking Sekarang →", "book", "lime")}</section></div>
<header id=contact>${logo}<div>${link("Lacak booking", "track")} · ${link("Member", "member")} · ${link("Masuk staf", "login")}</div><div>${E(c.address)}<br>${E(c.phone)} · ${c.open}.00–${c.close}.00 WIB</div>${inst ? btn("Pasang aplikasi", "inst.prompt()", "lime") : ""}</header></div>`;
}
function fields(sid) {
  return (
    sel(
      "service",
      "Paket layanan",
      d.Services.filter((s) => s.active).map((s) => [s.id, s.name]),
      sid,
    ) +
    sel(
      "type",
      "Jenis kendaraan",
      d.VehicleTypes.map((x) => x.id),
      "Medium",
    ) +
    field("plate", "Nomor polisi") +
    field("name", "Nama pelanggan") +
    field("phone", "WhatsApp", "", "tel") +
    field("email", "Email (opsional)", "", "email", "") +
    tick("promo", "Setuju menerima promosi")
  );
}
function booking(sid) {
  return card(
    "Booking online",
    form(
      "book",
      fields(sid) +
        field(
          "date",
          "Tanggal",
          hari(),
          "date",
          'required min="' + hari() + '"',
        ) +
        "<div id=slots></div>",
      "Konfirmasi booking",
    ),
  );
}
function slots() {
  let f = $("slots")?.closest("form");
  if (!f) return;
  let s = find("Services", f.service.value);
  if (!s) return;
  let times = [];
  for (let i = c.open * 60; i < c.close * 60; i += 15) {
    let h =
      f.date.value +
      "T" +
      String(Math.floor(i / 60)).padStart(2, "0") +
      ":" +
      String(i % 60).padStart(2, "0");
    if (ruang(d, s, h)) times.push([h, h.slice(11)]);
  }
  $("slots").innerHTML =
    sel(
      "time",
      times.length
        ? "Waktu tersedia (WIB)"
        : "Tidak ada slot. Pilih hari lain.",
      times,
    ) +
    `<h2>${rp(harga(d, s, f.type.value))} · ${s.duration} menit</h2><p>${E(c.address)}</p>`;
  f.querySelector("button").disabled = !times.length;
}
document.addEventListener("change", (e) => {
  if (["date", "type", "service"].includes(e.target.name)) slots();
});
function tracking() {
  let b = d.booking,
    q = d.job,
    m = d.member;
  return (
    card(
      "Lacak booking atau cek poin",
      form("track", field("key", "Kode pribadi", key), "Periksa"),
    ) +
    (b
      ? card(
          "Booking • " + E(b.plate),
          `<p>${E(b.time)} WIB · ${rp(b.amount)} · ${E(b.status)}</p><small>Simpan kode ini. Jangan bagikan.</small><p>${E(b.id)}</p>${qr(b.id)}` +
            (b.status === "Booking"
              ? form(
                  "reschedule",
                  field("time", "Jadwal baru (WIB)", b.time, "datetime-local"),
                  "Ubah jadwal",
                  { id: b.id, key },
                ) + form("unbook", "", "Batalkan booking", { id: b.id, key })
              : ""),
        )
      : "") +
    (q
      ? card(
          E(q.number),
          status(q) +
            E(q.service) +
            (q.stage === 4
              ? form(
                  "rate",
                  sel("score", "Penilaian", [5, 4, 3, 2, 1]) +
                    area("note", "Ulasan"),
                  "Kirim ulasan",
                  { id: q.id, key },
                )
              : ""),
        )
      : "") +
    (m
      ? card(
          E(m.name),
          "<h2>" +
            m.balance +
            " poin</h2>" +
            qr(key) +
            (m.promo
              ? form("optout", "", "Berhenti menerima promo", { key })
              : "") +
            m.history
              .map((x) => "<p>" + dt(x.at) + " · " + x.delta + "</p>")
              .join(""),
          "dark",
        )
      : "") +
    (!m && !b && !q && key ? empty("Kode tidak ditemukan") : "")
  );
}
