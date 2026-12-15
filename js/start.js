function renderPage() {
  if (!d) return;
  let [path, id] = location.hash.slice(1).split("/");
  page = path === "track" ? "home" : path || "home";
  if (
    u.role === "Developer" &&
    !["home", "how", "contact", "services", "tv"].includes(page)
  ) {
    app.innerHTML = developer3();
    icons();
    return;
  }
  if (
    d.maintenance &&
    u.role !== "Developer" &&
    !["developer", "darurat"].includes(page)
  ) {
    app.innerHTML = card(
      "Sedang dalam pemeliharaan",
      "Silakan kembali beberapa saat lagi.",
    );
    return;
  }
  if (page === "tv") {
    if (!d.flags.tv) {
      app.innerHTML = card("Layar TV nonaktif", "");
      return;
    }
    const groups = ["Antrean", "Pencucian", "Pemeriksaan QC", "Selesai"];
    const symbols = [
      "car-front",
      "droplets",
      "clipboard-check",
      "circle-check",
    ];
    app.innerHTML = `<div class="tvPanel"><div class="tvTop">${logo}<time>${E(dt(updated))}</time></div>
    <div class="tvLanes">${groups
      .map((title, i) => {
        const rows = d.Queues.filter((q) => q.stage === i && !absent3(q));
        return `<section><h2>${ic(symbols[i])}${title}<span>${rows.length}</span></h2>
       ${
         rows
           .map((q) => {
             const serial =
               String(q.plate || "")
                 .toUpperCase()
                 .replace(/\s/g, "")
                 .replace(/^([A-Z]+)([0-9]+)([A-Z]*)$/, "$1 $2 $3")
                 .trim() || q.number;
             return (
               '<div class="tvPlate ' +
               (serial?.length > 10 ? "long" : "") +
               '">' +
               E(serial || "—") +
               "</div>"
             );
           })
           .join("") || '<div class="tvEmpty">—</div>'
       }</section>`;
      })
      .join("")}</div></div>`;
    icons();
    return;
  }
  if (["home", "how", "contact"].includes(page)) {
    app.innerHTML = landing();
    if (page !== "home") $(page).scrollIntoView();
  } else if (page === "services") {
    app.innerHTML =
      utama() +
      "<div class=wrap><h1 class=race>Pilih layanan</h1>" +
      d.Services.filter((x) => x.active)
        .map((s, i) =>
          card(
            E(s.name),
            d.VehicleTypes.map(
              (t) => "<p>" + t.id + " · " + rp(harga(d, s, t.id)) + "</p>",
            ).join("") + link("Pilih layanan", "book/" + s.id, "lime"),
          ),
        )
        .join("") +
      "</div>";
  } else if (page === "terdaftar") {
    app.innerHTML =
      utama() +
      '<div class="wrap login">' +
      card(
        "Pendaftaran berhasil",
        "<h1>" +
          E(sessionStorage.otoNumber) +
          "</h1><p>Simpan nomor ini. Saat tiba, sebutkan pelat mobil kepada kasir untuk konfirmasi kehadiran.</p>" +
          link("Kembali ke beranda", "home", "lime"),
      ) +
      "</div>";
  } else if (["book", "member"].includes(page)) {
    app.innerHTML =
      utama() +
      '<div class="wrap login">' +
      (page === "book" ? booking(decodeURIComponent(id || "")) : tracking()) +
      "</div>";
    slots();
  } else if (
    !u.role ||
    page === "login" ||
    page === "darurat" ||
    page === "developer"
  ) {
    app.innerHTML =
      utama() +
      '<div class="wrap login">' +
      card(
        page === "developer" ? "Masuk Developer" : "Masuk staf",
        u.role
          ? link("Buka ruang kerja", "dash", "lime") +
              btn("Keluar", "run('logout')")
          : demo && page === "developer"
            ? btn("Developer · Demo", "run('login',{developer:true})", "lime")
            : demo
              ? "<p class=hint>Demo lokal. Gunakan data contoh saja.</p>" +
                db.Users.filter((x) => x.active)
                  .map(
                    (x) =>
                      "<p>" +
                      btn(
                        E(x.role) + " · " + E(x.name),
                        `run('login',{credential:${JSON.stringify(x.id)}})`,
                        "navy",
                      ) +
                      "</p>",
                  )
                  .join("")
              : page === "darurat"
                ? "<h2>Akses darurat Developer</h2><p>Gunakan sandi sekali pakai dari editor Apps Script. Sesi berlaku 30 menit.</p>" +
                  form(
                    "emergencyLogin",
                    field(
                      "username",
                      "Pengguna darurat",
                      "",
                      "text",
                      "required autocomplete=off",
                    ) +
                      field(
                        "password",
                        "Password darurat",
                        "",
                        "password",
                        "required autocomplete=off",
                      ),
                    "Masuk darurat",
                  ) +
                  "<p>" +
                  link("Kembali ke login Google", "developer") +
                  "</p>"
                : "<div id=googleLogin>Memuat login Google…</div><hr>" +
                  (page === "developer"
                    ? link("Akses darurat Developer", "darurat", "navy")
                    : ""),
      ) +
      "</div>";
    if (!u.role && !demo && page !== "darurat") {
      function gis() {
        if (!$("googleLogin")) return;
        if (!client) {
          $("googleLogin").textContent = "Atur GOOGLE_CLIENT_ID di Apps Script";
          return;
        }
        google.accounts.id.initialize({
          client_id: client,
          callback: (r) => run("login", { credential: r.credential }),
        });
        $("googleLogin").innerHTML = "";
        google.accounts.id.renderButton($("googleLogin"), {
          theme: "outline",
          size: "large",
        });
      }
      if (!client || window.google?.accounts) gis();
      else {
        let script = document.createElement("script");
        script.src = "https://accounts.google.com/gsi/client";
        script.onload = gis;
        document.head.append(script);
      }
    }
  } else {
    app.innerHTML = shell();
    content();
  }
  icons();
}
async function refresh(force = false) {
  if (busy || document.hidden || (!force && dlg.open)) return;
  let n = ++seqUI;
  try {
    let r = await request("boot", {
      key: ["#track", "#member"].includes(location.hash) ? key : "",
    });
    if (n !== seqUI || busy || (!force && dlg.open)) return;
    if (!force && document.querySelector("form:focus-within")) return;
    apply(r);
    if (force || !$("bodyPage") || page === "tv") render();
    else if (["dash", "queue", "tx", "pos"].includes(page)) {
      content();
      $("stamp").textContent = "Pembaruan " + dt(updated);
    }
  } catch (e) {
    if (/Masuk ulang|dinonaktifkan/.test(e.message)) {
      sessionStorage.clear();
      location.replace(location.pathname + "#login");
      location.reload();
      return;
    }
    if (!d)
      app.innerHTML = card(
        "Server belum terhubung",
        E(e.message) + btn("Coba lagi", "refresh(true)"),
      );
    else fail(e);
  }
}
window.addEventListener("hashchange", () => {
  dlg.close();
  filter = "";
  window.scrollTo(0, 0);
  render();
  if (["track", "member"].includes(page) && !(d.booking || d.job || d.member))
    refresh(true);
});
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  inst = e;
  if (
    ["home", "settings"].includes(page) &&
    !document.querySelector("form:focus-within")
  )
    render();
});
if ("serviceWorker" in navigator && location.protocol !== "file:")
  navigator.serviceWorker.register("./sw.js");
if (demo) {
  if (sessionStorage.otoDemo && sessionStorage.otoDemo.includes("queue31"))
    ({ db, u } = JSON.parse(sessionStorage.otoDemo));
  else demoInit();
  apply(demoRun("boot", { key }));
  render();
} else {
  if (
    !token &&
    sessionStorage.otoData &&
    sessionStorage.otoData.includes("offers")
  ) {
    let snap = JSON.parse(sessionStorage.otoData);
    if (
      !snap.user.role ||
      (token && Date.now() - Number(sessionStorage.otoTime) < 1800000)
    ) {
      apply(snap);
      render();
    }
  }
  refresh(true);
}
setInterval(() => {
  if (
    !demo &&
    (["queue", "dash", "tv", "tx", "pos", "home"].includes(page) ||
      (page === "track" &&
        key &&
        !document.querySelector("form:focus-within"))) &&
    Date.now() - updated >= (page === "dash" ? 29000 : 14000)
  )
    refresh();
}, 5000);
setInterval(
  () =>
    document.querySelectorAll("[data-clock]").forEach((e) => {
      if (e.dataset.clock)
        e.textContent =
          Math.floor((Date.now() - Number(e.dataset.clock)) / 60000) + " mnt";
    }),
  1000,
);
