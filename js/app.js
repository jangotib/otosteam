const api = APP_CONFIG.GAS_URL,
  demo = !api,
  $ = (id) => document.getElementById(id),
  E = (x) =>
    String(x ?? "").replace(/[&<>"']/g, (s) => "&#" + s.charCodeAt(0) + ";"),
  rp = (n) => "Rp" + Number(n || 0).toLocaleString("id-ID"),
  dt = (t) =>
    t
      ? new Date(t).toLocaleString("id-ID", {
          timeZone: ["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"][
            (c.offset || 7) - 7
          ],
        })
      : "—",
  ic = (n) => `<i data-lucide="${n}"></i>`;
let logo = "",
  brand = identity3(),
  version3 = "";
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
    "Tidak hadir",
  ],
  status = (q) => tag(state3(q), q.stage),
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
    html +
    (title === "Pratinjau struk" ? "" : credit3());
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
  db.Users.push({
    role: "Tablet",
    id: "tablet@demo.id",
    active: true,
    name: "Area cuci",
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
    if (i < 17)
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
    if (i < 17) run("stage", { id, stage: 1 }, t);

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
    }
  }
}
function demoRun(a, p) {
  let old = structuredClone(db),
    out = {};
  if (a === "login" && p.developer)
    u = { role: "Developer", id: "dev:demo", name: "developer@demo.id" };
  else if (a === "media") {
    old.MediaLibrary.push({ id: uid(), label: p.label, img: p.img });
  } else if (a === "deleteMedia") {
    cek(
      !JSON.stringify([
        old.Branding,
        old.LandingPage,
        old.BrandingHistory.slice(-10),
      ]).includes(p.id),
      "Masih dipakai",
    );
    old.MediaLibrary.find((x) => x.id === p.id).deleted = true;
  } else if (a === "mediaRead")
    return { image: old.MediaLibrary.find((x) => x.id === p.id).img };
  else if (a === "login")
    u = old.Users.find((x) => x.id === p.credential && x.active) || {};
  else if (a === "logout") u = {};
  else if (a === "backup")
    old.BackupLogs.push({ at: Date.now(), id: "Simulasi" });
  else if (a === "photo")
    old.VehiclePhotos.push({ q: p.id, id: uid(), img: p.img });
  else if (a === "photoRead")
    return { img: old.VehiclePhotos.find((x) => x.id === p.id).img };
  else if (a !== "boot") {
    if (a === "book") cek(p.otp === "123456", "OTP demo 123456");
    let actor = u;
    if (a === "stage" && u.role === "Tablet") {
      cek(p.pin === "123456", "PIN demo 123456");
      actor = old.Users.find((x) => x.id === p.actor);
    }
    if (a === "operatorPin") cek(false, "PIN demo tetap 123456");
    out = jalan(old, actor, a, p, uid());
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
  if (!navigator.onLine && !demo && a !== "boot")
    throw Error("Offline. Sambungkan kembali sebelum menyimpan.");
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
  brand = d.brand || identity3();
  version3 = r.version;
  paint3();
  client = r.client;
  fonnte = r.fonnte;
  updated = Date.now();
  if (r.token) {
    sessionStorage.removeItem("otoData");
    sessionStorage.otoToken = token = r.token;
  }

  if (!demo && !u.role && !d.job && !d.member)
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
    if (a === "login" && page === "developer") p.developer = true;
    toast("Memproses…");
    let r = await request(a, p);
    apply(r);
    if (a === "logout") {
      media3.clear();
      loading3.clear();
      pending3 = null;
      step3 = 0;
      tab3 = "setup";
      sessionStorage.removeItem("otoToken");
      sessionStorage.removeItem("otoData");
      token = "";
      u = {};
      key = sessionStorage.otoKey = "";
      apply(await request("boot"));
      next = "home";
    }
    if (a === "book") {
      sessionStorage.otoNumber = r.data.job?.number || "";
      next = "terdaftar";
    }
    if (a === "login" || a === "emergencyLogin")
      next =
        u.role === "Developer"
          ? "developer"
          : u.role === "Operator"
            ? "queue"
            : "dash";
    dlg.close();
    if (next) location.hash = next;
    render();
    toast(r.info || "Berhasil" + (demo ? " · Demo lokal" : ""));
    if (a === "pay") receipt(p.id, true);
    if (["arrive"].includes(a)) job(p.id);
    if (a === "install") {
      step3 = d.install.step;
      render();
      window.scrollTo(0, 0);
    }
    if (a === "walk") job(r.code);
  } catch (e) {
    fail(e);
  } finally {
    busy = false;
    if (f) f.disabled = false;
    if (a === "book") slots();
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
  if (a === "draft" || (a === "install" && p.step === 2))
    p = { step: p.step, brand: Object.fromEntries(new FormData(f)) };
  if (a === "install" && p.step === 5)
    p.modules = Object.fromEntries(
      ["online", "member", "marketing", "tv"].map((k) => [k, !!p[k]]),
    );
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
  if (f.elements.pin) f.elements.pin.value = "";
  if (a === "stage" && p.stage === 0) {
    const lead = u.role === "Operator" ? u.id : p.actor;
    p.team = [
      lead,
      ...new FormData(f).getAll("mate").filter((id) => id !== lead),
    ];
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
  let routes = ["home", "services", "how", "book", "contact"],
    labels = brand.nav.split("|");
  return `<header>${logo}<nav>${[...brand.order].map((n) => link((brand.icons ? ic(brand.icons.split("|")[n - 1]) : "") + E(labels[n - 1]), routes[n - 1])).join("")}</nav>${link(E(brand.cta), "book", "lime")}</header>`;
}
function packs(list) {
  return (
    "<div class=packs>" +
    list
      .map(
        (s, i) =>
          `<a class=pack href="#book/${encodeURIComponent(s.id)}"><img src="${img3(brand["photo" + (i + 1)], i + 1 + ".webp")}" alt="${E(s.name)}"><div class=row>${E(s.name)}<b>${rp(s.price)}</b></div><p>${ic(["car", "wind", "sparkles"][i])}${E(s.name)} · Cuci ${s.duration} menit</p></a>`,
      )
      .join("") +
    "</div>"
  );
}
function landing() {
  let h = brand.headline.split("|").map(E),
    ids = brand.featured.split("|"),
    list = brand.featured
      ? ids.map((id) => find("Services", id)).filter((x) => x?.active)
      : d.Services.filter((s) => s.active);
  return `<div class=landing>${utama()}<div class=hero role=region aria-label="${E(brand.alt)}"><h1>${h[0]}<br>${h[1]}<br><span style="color:white">${h[2]}<br>${h[3]}</span></h1><p>${E(brand.description)}</p><div class=brush>${link(E(brand.cta) + " " + ic("arrow-right"), "book", "navy")}</div></div>
 ${live3()}
 <div class=services><div class=row><h2 class="race brush">Layanan<br>Terbaik<br>Kami</h2><p>Perawatan profesional<br>untuk kendaraan yang<br>bersih dan nyaman.</p></div>${packs(list.slice(0, 3))}</div>
 <div class=how id=how><section><h2 class="race brush">Cara Kerjanya</h2><div class=row>${brand.steps
   .split("|")
   .map(
     (x, i) =>
       `<div>${tag("0" + (i + 1), 3)} ${ic(["list", "ticket", "car"][i])}<b>${E(x)}</b>${["Pilih paket cuci.", "Konfirmasi nomor WhatsApp.", "Sebutkan pelat di kasir."][i]}</div>`,
   )
   .join("")}</div>${link(E(brand.cta) + " →", "book", "lime")}</section></div>
 ${brand.gallery
   .split("|")
   .filter(Boolean)
   .map(
     (id) =>
       '<img width="30%" alt="' +
       E(brand.alt) +
       '" src="' +
       img3(id, "0.webp") +
       '">',
   )
   .join("")}
 <header id=contact>${logo}<div>${d.flags.member ? link("Member", "member") + " · " : ""}${link("Masuk staf", "login")}</div><div>${E(c.address)}<br>${E(c.phone)} · ${c.open}.00–${c.close}.00 ${zone3()}<br>${E(brand.footer)} ${brand.map ? '<a href="' + E(brand.map) + '">Peta</a>' : ""} ${brand.social ? '<a href="' + E(brand.social) + '">Media sosial</a>' : ""}</div>${inst ? btn("Pasang aplikasi", "inst.prompt()", "lime") : ""}</header></div>`;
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
  if (!d.flags.online)
    return card("Antrean online tidak aktif", link("Beranda", "home"));
  return card(
    "Ambil nomor antrean",
    form(
      "book",
      fields(sid) +
        "<div id=slots></div><p id=otpInfo role=status></p>" +
        btn("Kirim OTP WhatsApp", "sendPin3(this.form)") +
        field(
          "otp",
          demo ? "Kode demo 123456" : "Kode OTP (5 menit)",
          "",
          "text",
          'required pattern="[0-9]{6}" inputmode=numeric',
        ),
      "Ambil nomor antrean",
    ),
  );
}
function slots() {
  let f = $("slots")?.closest("form");
  if (!f) return;
  let s = find("Services", f.elements.service.value);
  $("slots").innerHTML = s
    ? "<h2>" + rp(harga(d, s, f.elements.type.value)) + "</h2>"
    : "Layanan tidak tersedia";
  const offer = s && d.offers?.[s.id];
  let reason = offer ? offer.reason : "Layanan tidak tersedia";
  if (reason === "Di luar jam buka")
    reason += " (" + c.open + ".00–" + c.close + ".00 " + zone3() + ")";
  if (reason === "Perkiraan selesai melewati jam tutup")
    reason =
      "Paket ini tidak bisa selesai sebelum tutup. Coba paket yang lebih singkat.";
  if (reason === "Tempat cuci tutup")
    reason = "Layanan sementara tidak tersedia.";
  const locked = !!reason || !!f.dataset.sending || busy;
  f.querySelector(".lime").disabled = locked;
  f.querySelector("button[type=button]:not(#recheck)").disabled = locked;
  if (reason)
    $("slots").insertAdjacentHTML(
      "beforeend",
      "<p role=status>" +
        E(reason) +
        '</p><button id=recheck type=button onclick="checkOffer(this.form,true)">Periksa kembali</button>',
    );
}
async function checkOffer(form, manual = false) {
  if (!form || busy || form.dataset.sending || form.dataset.checking) return;
  form.dataset.checking = "1";
  if (manual) toast("Memeriksa pendaftaran…");
  try {
    const r = await request("boot", { key: "availability-check" });
    if (!form.isConnected || busy || form.dataset.sending) return;
    d.offers = r.data.offers;
    c = r.data.Settings[0];
    slots();
    if (manual)
      toast(
        form.querySelector("#recheck")
          ? "Pendaftaran belum dibuka"
          : "Pendaftaran tersedia",
      );
  } catch (e) {
    if (manual) fail(e);
  } finally {
    delete form.dataset.checking;
  }
}
setInterval(() => {
  if (!document.hidden) checkOffer($("slots")?.closest("form"));
}, 20000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) checkOffer($("slots")?.closest("form"));
});
document.addEventListener("change", (e) => {
  if (["date", "type", "service"].includes(e.target.name)) slots();
});
function tracking() {
  let b = d.booking,
    q = d.job,
    m = d.member;
  return (
    card(
      "Cek poin member",
      form("track", field("key", "Kode pribadi", key), "Periksa"),
    ) +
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
