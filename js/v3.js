let step3 = 0,
  tab3 = "setup",
  media3 = new Map(),
  loading3 = new Set(),
  pending3;
const zone3 = () => ["WIB", "WITA", "WIT"][(c.offset || 7) - 7],
  clock3 = (t) =>
    new Date(t + (c.offset || 7) * 3600000).toISOString().slice(11, 16),
  span3 = (r) =>
    r
      ? "Mulai " +
        clock3(r[0]) +
        "–" +
        clock3(r[1]) +
        " · Selesai " +
        clock3(r[2]) +
        "–" +
        clock3(r[3]) +
        " " +
        zone3()
      : "Belum tersedia",
  img3 = (id, fallback = "") => media3.get(id) || fallback,
  credit3 = () =>
    "<div class=credit>" +
    (brand.credit
      ? '<a href="' + E(brand.credit) + '">Powered by Kang JO</a>'
      : "Powered by Kang JO") +
    "</div>";
function state3(q) {
  if (q.stage === 2 && q.drying && !q.checked) return "Pengeringan";
  if (q.stage !== 0) return statuses[q.stage];
  if (q.skipped && q.arrived) return "Prioritas hadir";
  if (q.skipped) return "Dilewati sementara";
  if (q.called) return "Dipanggil";
  if (q.arrived) return "Hadir";
  return q.onway ? "Menuju lokasi" : "Menunggu";
}
function paint3() {
  document.title = brand.name + " · " + brand.slogan;
  let b = document.body.style;
  b.setProperty("--n", brand.navy);
  b.setProperty("--l", brand.accent);
  b.fontFamily = brand.font + ",sans-serif";
  for (let [k, f] of [
    ["hero", "0.webp"],
    ["mobile", img3(brand.hero, "0.webp")],
    ["process", "4.webp"],
  ])
    b.setProperty("--" + k, "url(" + img3(brand[k], f) + ")");
  let icon = img3(brand.dark || brand.logo);
  logo =
    '<a class=logo href="#home">' +
    (icon ? '<img height=44 alt="" src="' + icon + '">' : ic("cog")) +
    "<div>" +
    (brand.name === "OtoSteam" ? "Oto<span>Steam</span>" : E(brand.name)) +
    "<small>" +
    E(brand.slogan) +
    "</small></div></a>";
  if (img3(brand.icon)) {
    let el =
      document.querySelector("link[rel=icon]") ||
      document.createElement("link");
    el.rel = "icon";
    el.href = img3(brand.icon);
    document.head.append(el);
  }
}
function render() {
  if (!d) return;
  paint3();
  manifest3();
  renderPage();
  if (["login", "developer"].includes(page) && !u.role && img3(brand.login))
    document
      .querySelector(".login")
      ?.insertAdjacentHTML(
        "afterbegin",
        '<img width="100%" alt="" src="' + img3(brand.login) + '">',
      );
  app.insertAdjacentHTML("beforeend", credit3());
  if (d.flags && d.brand) loadImages3();
}
async function loadImages3() {
  let ids = [
    ...Object.values(brand),
    ...brand.gallery.split("|"),
    ...(d.media || []).map((m) => m.id),
  ];
  let todo = [...new Set(ids)].filter(
    (id) => /^[a-f0-9-]{36}$/i.test(id) && !media3.has(id) && !loading3.has(id),
  );
  if (!todo.length) return;
  todo.forEach((k) => loading3.add(k));
  for (let id of todo) {
    try {
      media3.set(
        id,
        "data:image/webp;base64," + (await request("mediaRead", { id })).image,
      );
    } catch {}
  }
  if (!document.querySelector("form:focus-within") && !dlg.open) render();
}
function live3() {
  const count = stage => d.Queues.filter(q => q.stage === stage).length;
  const metric = (stage, icon, text) =>
    `<div class="qMetric"><span aria-hidden="true">${ic(icon)}</span><div><strong>${count(stage)}</strong> mobil<div>${text}</div></div></div>`;
  return `<section class="queueStrip" aria-label="Antrean saat ini">
    <h2>Antrean <em>saat ini</em></h2>
    <div class="qNumbers" aria-live="polite">
      ${metric(0,"car-front","Menunggu")}
      ${metric(1,"droplets","Sedang dicuci")}
    </div>
    <div class="qActions">${link(ic("ticket")+" Ambil Nomor Antrean","book")}${link(ic("search")+" Cek Antrean Saya","track")}</div>
  </section>`;
}
async function sendPin3(f) {
  if (demo) return toast("Kode demo 123456");
  try {
    await request("otp", {
      phone: f.elements.phone.value,
      service: f.elements.service.value,
    });
    toast("Periksa WhatsApp Anda");
  } catch (e) {
    fail(e);
  }
}
function ticket3(q) {
  return (
    "<p>" +
    (q.stage === 0 ? span3(q.range) : "") +
    "</p>" +
    (q.stage === 0 && absent3(q)
      ? q.deadline
        ? "Hadir sebelum " + clock3(q.deadline)
        : q.onway
          ? "Menuju lokasi"
          : form("onway", "", "Sedang menuju lokasi", { key, id: q.id })
      : "") +
    qr(q.id) +
    "<p>Simpan kode pribadi ini</p><code>" +
    E(q.id) +
    "</code>" +
    credit3()
  );
}
function queueActions3(q) {
  return (
    row(
      (!q.skipped
        ? form("call", "", q.called ? "Panggil ulang" : "Panggil", { id: q.id })
        : "") +
        (absent3(q)
          ? form("arrive", "", "Konfirmasi hadir", { id: q.id }) +
            (q.called && !q.skipped
              ? form("skip", "", "Lewati sementara", { id: q.id })
              : "")
          : ""),
    ) + (q.deadline && absent3(q) ? "Batas hadir " + clock3(q.deadline) : "")
  );
}
function controls3() {
  if (level === 4) return "";
  let q = wait3(d)[0];
  return card(
    "Panggilan berikutnya",
    row(
      (q
        ? act(E(q.number) + " · " + E(q.plate), "job", q.id, "navy")
        : empty()) +
        btn("Periksa tiket", "scan3()") +
        (level <= 2
          ? c.pause
            ? btn("Buka kembali", "run('pause')")
            : btn("Jeda online", "pause3()")
          : ""),
    ) + E(c.pause || ""),
  );
}
function pause3() {
  let reason = prompt("Alasan jeda untuk pelanggan");
  if (reason) run("pause", { reason });
}
async function scan3() {
  modal(
    "Periksa kehadiran",
    '<input id=scanKey placeholder="Tempel kode atau pindai QR">' +
      btn("Cari", "checkKey3(scanKey.value)") +
      '<video id=cam muted playsinline style="max-width:100%"></video>',
  );
  if (!window.BarcodeDetector) return;
  let stream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
    });
    let video = $("cam"),
      reader = new BarcodeDetector({ formats: ["qr_code"] });
    video.srcObject = stream;
    await video.play();
    while (dlg.open && video.isConnected) {
      let [code] = await reader.detect(video);
      if (code) {
        checkKey3(code.rawValue);
        break;
      }
      await new Promise((ok) => setTimeout(ok, 300));
    }
  } catch {
  } finally {
    stream?.getTracks().forEach((t) => t.stop());
  }
}
function checkKey3(id) {
  if (qby(id.trim())) job(id.trim());
  else fail(Error("Tiket tidak ditemukan"));
}
function estimateFields3() {
  return (
    "<div class=parameters>" +
    Object.entries({
      bays: "Tempat cuci aktif",
      crew: "Tim tersedia",
      prep: "Persiapan (mnt)",
      dry: "Pengeringan (mnt)",
      qc: "Pemeriksaan (mnt)",
      buffer: "Tambahan batas atas",
      grace: "Toleransi hadir",
      maxOnline: "Maks. online",
      maxWait: "Maks. menunggu",
      manualMin: "Tunggu manual min.",
      manualMax: "Tunggu manual maks.",
      ttl: "Berlaku (mnt), 0 otomatis",
    })
      .map(([k, l]) => num(k, l, c[k] || 0))
      .join("") +
    sel(
      "offset",
      "Zona waktu",
      [
        [7, "WIB"],
        [8, "WITA"],
        [9, "WIT"],
      ],
      c.offset,
    ) +
    tick("separate", "Pengeringan terpisah", c.separate) +
    "</div>"
  );
}
function settings3() {
  return (
    card(
      "Estimasi antrean",
      form("estimate", estimateFields3(), "Simpan estimasi"),
    ) +
    card(
      "Dukungan Developer",
      form(
        "grant",
        field("email", "Email Developer", "", "email") +
          field("purpose", "Tujuan") +
          num("minutes", "Menit (maksimal 120, 0 untuk cabut)", 30),
        "Atur akses",
      ) +
        d.SupportGrants.slice(-4)
          .map((g) => "<p>" + E(g.developer) + " · " + dt(g.until) + "</p>")
          .join(""),
    )
  );
}
function stats3() {
  let list = d.Queues.filter(
      (q) =>
        (!from || q.day >= from) && (!to || q.day <= to) && reportMatch3(q),
    ),
    a = list.filter((q) => q.started && q.arrived && q.estimate),
    times = a.map((q) => (q.started - q.arrived) / 60000).sort((a, b) => a - b),
    n = times.length;
  return tiles("Median tunggu|Sesuai estimasi|Dilewati|Tidak hadir", [
    n
      ? Math.round(
          (times[Math.floor(n / 2)] + times[Math.ceil(n / 2) - 1]) / 2,
        ) + " mnt"
      : "—",
    n
      ? Math.round(
          (a.filter(
            (q) => q.started >= q.estimate[0] && q.started <= q.estimate[1],
          ).length /
            n) *
            100,
        ) + "%"
      : "—",
    list.filter((q) => q.skipped).length,
    list.filter((q) => q.stage === 6).length,
  ]);
}
function brandFields3() {
  let b = d.draft || brand;
  return (
    row(
      btn("Tema asli", "palette3(this,0)") +
        btn("Samudra", "palette3(this,1)") +
        btn("Senja", "palette3(this,2)"),
    ) +
    "<div class=parameters>" +
    Object.entries({
      name: "Nama aplikasi",
      slogan: "Slogan",
      headline: "Judul • 4 baris dipisah |",
      description: "Deskripsi",
      cta: "Teks tombol",
      icons: "Ikon • home|car|sparkles|ticket|phone",
      nav: "5 menu dipisah |",
      order: "Urutan menu 1–5",
      steps: "3 langkah dipisah |",
      map: "Peta HTTPS",
      social: "Media sosial HTTPS",
      footer: "Catatan footer",
      credit: "Tautan Powered by Kang JO",
      alt: "Deskripsi gambar",
      featured: "ID unggulan dipisah |",
      gallery: "ID galeri dipisah |",
    })
      .map(([k, l]) => field(k, l, b[k], "text", ""))
      .join("") +
    field("accent", "Aksen", b.accent, "color") +
    field("navy", "Warna utama", b.navy, "color") +
    sel("font", "Huruf", ["Jak", "Arial", "monospace"], b.font) +
    Object.entries({
      logo: "Logo",
      dark: "Logo latar gelap",
      thermal: "Logo struk",
      icon: "Ikon",
      hero: "Foto utama",
      mobile: "Foto ponsel",
      process: "Foto proses",
      login: "Foto login",
      photo1: "Paket 1",
      photo2: "Paket 2",
      photo3: "Paket 3",
    })
      .map(([k, l]) =>
        sel(
          k,
          l,
          [["", "Bawaan"], ...d.media.map((m) => [m.id, m.label])],
          b[k],
        ).replace(" required", ""),
      )
      .join("") +
    "</div><p>" +
    d.Services.map((x) => E(x.id) + " · " + E(x.name)).join(" / ") +
    "</p>"
  );
}
function developer3() {
  let i = d.install,
    step = step3 || i.step,
    labels = [
      "Pembeli",
      "Identitas",
      "Operasional",
      "Owner",
      "Modul",
      "Periksa dan terbitkan",
    ];
  let tabs = {
    setup: "Instalasi",
    brand: "Merek & halaman",
    media: "Gambar",
    preset: "Ekspor & impor",
    system: "Keamanan",
  };
  let top =
    "<header>" +
    logo +
    btn("Keluar", "run(\'logout\')") +
    '</header><div class="wrap dev"><small>DEVELOPER · ' +
    E(i.id) +
    "</small><h1>" +
    E(c.name) +
    "</h1>" +
    row(
      Object.entries(tabs)
        .map(([k, v]) =>
          btn(v, "tab3='" + k + "';render()", tab3 === k ? "navy" : ""),
        )
        .join(""),
    ) +
    "<hr>";
  if (tab3 === "setup") {
    let content = [
      field("buyer", "Pembeli", i.buyer) +
        field("contact", "Penanggung jawab", i.contact) +
        field("date", "Tanggal serah terima", i.date || hari(), "date") +
        num("warranty", "Garansi (hari)", i.warranty),
      brandFields3(),
      field("address", "Alamat", c.address) +
        field("phone", "Kontak", c.phone) +
        num("open", "Jam buka", c.open) +
        num("close", "Jam tutup", c.close) +
        estimateFields3(),
      field("owner", "Email Google Owner", i.owner, "email") +
        "<p>Owner sebelumnya tetap aktif sampai dinonaktifkan lewat Pengguna.</p>",
      Object.entries({
        online: "Antrean online",
        marketing: "Kampanye",
        tv: "Layar TV",
        member: "Keanggotaan",
      })
        .map(([k, v]) => tick(k, v, d.flags[k]))
        .join(""),
      "<p>" +
        E(i.buyer) +
        " · " +
        E(i.owner) +
        " · " +
        E(d.draft?.name) +
        " · " +
        c.bays +
        " tempat · " +
        i.warranty +
        " hari garansi</p>" +
        previewBtns3(),
    ][step - 1];
    return (
      top +
      row(
        labels
          .map((l, j) =>
            btn(
              j + 1 + ". " + l,
              "step3=" + (j + 1) + ";render()",
              step === j + 1 ? "lime" : "",
            ),
          )
          .join(""),
      ) +
      card(
        labels[step - 1],
        form(
          "install",
          content,
          step === 6 ? "Terbitkan" : "Simpan dan lanjut",
          { step },
        ),
      ) +
      "</div>"
    );
  }
  if (tab3 === "brand")
    return (
      top +
      card(
        "Draf halaman",
        form("draft", brandFields3(), "Simpan draf") +
          previewBtns3() +
          btn("Terbitkan draf", "run('publish')", "navy"),
      ) +
      card(
        "Versi terbit",
        reverse(d.history)
          .map((x) =>
            form("rollback", "", dt(x.at) + " · Pulihkan " + E(x.value.name), {
              id: x.id,
            }),
          )
          .join(""),
      ) +
      "</div>"
    );
  if (tab3 === "media")
    return (
      top +
      card(
        "Pustaka gambar",
        '<p>Gunakan foto publik. Unggahan dikompresi menjadi WebP.</p><input type=file accept="image/png,image/jpeg,image/webp" onchange="mediaUpload3(this)">' +
          d.media
            .map(
              (m) =>
                '<p><img width=90 src="' +
                img3(m.id) +
                '"> ' +
                E(m.label) +
                " · " +
                E(m.id) +
                form("deleteMedia", "", "Arsipkan", { id: m.id }) +
                "</p>",
            )
            .join(""),
      ) +
      "</div>"
    );
  if (tab3 === "preset") return top + presets3() + "</div>";
  return (
    top +
    card(
      "Status",
      E(i.buyer) +
        " · " +
        E(i.contact) +
        " · Garansi " +
        (i.date
          ? dt(Date.parse(i.date) + i.warranty * 86400000)
          : "belum dimulai") +
        row(
          btn(
            i.maintenance ? "Buka aplikasi" : "Mode pemeliharaan",
            "run('maintenance',{on:" + !i.maintenance + "})",
          ) + btn("Cadangkan", "run('backup')"),
        ) +
        (u.id.startsWith("emergency:")
          ? form(
              "developerEmail",
              field("email", "Email Google Developer", "", "email"),
              "Pulihkan akses",
            )
          : "") +
        d.backup
          .map((x) => "<p>" + dt(x.at) + " · " + E(x.id) + "</p>")
          .join(""),
    ) +
    card(
      "Dukungan",
      d.support
        ? "Sampai " +
            dt(d.support.until) +
            " · " +
            rp(d.support.total) +
            " · " +
            d.support.customers +
            " pelanggan"
        : "Belum ada izin Owner",
    ) +
    card(
      "Aktivitas",
      reverse(d.logs)
        .map((x) => "<p>" + dt(x.at) + " · " + E(x.action) + "</p>")
        .join(""),
    ) +
    "</div>"
  );
}
function previewBtns3() {
  return row(
    [390, 768, 1366]
      .map((w) => btn("Pratinjau " + w, "preview3(" + w + ")"))
      .join(""),
  );
}
function preview3(w) {
  let old = brand;
  brand = d.draft || brand;
  paint3();
  let html =
    '<link rel=stylesheet href="style.css"><meta charset=utf-8><body style="' +
    E(document.body.style.cssText) +
    '">' +
    landing() +
    credit3();
  brand = old;
  paint3();
  modal(
    "Pratinjau draf",
    "<div style='overflow:auto'><iframe title=Pratinjau sandbox width=" +
      w +
      " height=520></iframe></div>",
  );
  dlg.querySelector("iframe").srcdoc = html;
}
async function mediaUpload3(el) {
  try {
    let f = el.files[0];
    cek(
      f && f.size < 12000000 && /^image\/(jpeg|png|webp)$/.test(f.type),
      "Pilih JPG, PNG atau WebP di bawah 12 MB",
    );
    let im = await createImageBitmap(f),
      canvas = document.createElement("canvas"),
      n = confirm("Potong persegi untuk logo atau ikon?")
        ? Math.min(im.width, im.height)
        : 0;
    let w = n || im.width,
      h = n || im.height,
      k = Math.min(1, 1400 / Math.max(w, h));
    canvas.width = w * k;
    canvas.height = h * k;
    canvas
      .getContext("2d")
      .drawImage(
        im,
        (im.width - w) / 2,
        (im.height - h) / 2,
        w,
        h,
        0,
        0,
        canvas.width,
        canvas.height,
      );
    let img = canvas.toDataURL("image/webp", 0.74);
    cek(
      img.startsWith("data:image/webp") && img.length < 350000,
      "Perkecil gambar dahulu",
    );
    await run("media", { label: f.name, img: img.split(",")[1] });
  } catch (e) {
    fail(e);
  }
}
function presets3() {
  return (
    card(
      "Preset JSON",
      "<p>Pilih bagian untuk dipindahkan. Tinjau nama layanan dan hapus data pembeli dari semua teks sebelum ekspor.</p>" +
        ["theme", "modules", "estimate", "services", "messages", "receipt"]
          .map((k, j) =>
            tick(
              "pre" + k,
              [
                "Tema",
                "Modul",
                "Estimasi",
                "Layanan & komisi",
                "Pesan",
                "Struk",
              ][j],
            ),
          )
          .join("") +
        btn("Susun preset", "buildPreset3()") +
        "<input type=file accept=.json onchange='readPreset3(this)'><textarea id=presetText rows=10 placeholder='Tempel JSON di sini'></textarea>" +
        row(
          btn("Unduh JSON", "download3()") +
            btn("Bandingkan", "compare3()", "navy"),
        ),
    ) +
    card(
      "Pemulihan konfigurasi",
      reverse(d.imports)
        .map((x) => btn(dt(x.at) + " · Pulihkan", "restore3('" + x.id + "')"))
        .join(""),
    )
  );
}
function buildPreset3() {
  let x = { schema: 3, version: "3.0", exported: new Date().toISOString() };
  for (let k in d.preset)
    if (document.querySelector("[name=pre" + k + "]")?.checked)
      x[k] = d.preset[k];
  $("presetText").value = JSON.stringify(x, null, 2);
}
async function readPreset3(el) {
  if (el.files[0]?.size < 80000)
    $("presetText").value = await el.files[0].text();
  else toast("Berkas terlalu besar");
}
function download3() {
  let a = document.createElement("a");
  try {
    const x = JSON.parse($("presetText").value);
    validate3(x);
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify(x, null, 2)], { type: "application/json" }),
    );
    a.download = "Preset-v3.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  } catch (e) {
    fail(e);
  }
}
function validate3(x) {
  let tmp = awal("local");
  tmp.Services = structuredClone(d.Services);
  tmp.Settings = [structuredClone(c)];
  tmp.Queues = d.Queues;
  import3(tmp, x, uid(), Date.now());
}
function compare3() {
  try {
    let x = JSON.parse($("presetText").value);
    validate3(x);
    let sections = Object.keys(x).filter(
      (k) => !["version", "schema", "exported"].includes(k),
    );
    cek(sections.length, "Pilih bagian dahulu");
    pending3 = { value: x, version: version3 };
    modal(
      "Perbandingan preset",
      sections
        .map(
          (k) =>
            tick("sel" + k, "Terapkan " + k) +
            "<details><summary>Lihat tujuan dan usulan</summary><pre>" +
            E(JSON.stringify(d.preset[k], null, 2)) +
            "</pre>↓<pre>" +
            E(JSON.stringify(x[k], null, 2)) +
            "</pre></details>",
        )
        .join("") +
        "<p>Bagian tidak dicentang tetap. Nama layanan yang sama diperbarui. Periksa harga dan aturan komisi.</p>" +
        btn("Cadangkan dan terapkan", "commit3()", "lime"),
    );
  } catch (e) {
    fail(e);
  }
}
function commit3() {
  let x = { schema: 3, version: "3.0" };
  for (let k in pending3.value)
    if (document.querySelector("[name=sel" + k + "]")?.checked)
      x[k] = pending3.value[k];
  if (Object.keys(x).length > 2 && confirm("Terapkan pilihan?"))
    run("import", { version: pending3.version, value: x });
}
function restore3(id) {
  if (confirm("Pulihkan konfigurasi sebelum impor ini?"))
    run("restoreConfig", { id, version: version3 });
}
let byService3 = "",
  byStaff3 = "",
  trendMode3 = "day";
function localDay3(t = Date.now()) {
  return day3({ offset: c.offset || 7 }, t);
}
function reportMatch3(q) {
  return (
    q &&
    match(q) &&
    (!byService3 || q.service === byService3) &&
    (!byStaff3 || q.team.includes(byStaff3))
  );
}
function filter3() {
  return row(
    sel(
      "packageFilter",
      "Layanan",
      [["", "Semua"], ...new Set(d.Queues.map((x) => x.service))],
      byService3,
    ).replace(" required", ' onchange="byService3=this.value;content()"') +
      sel(
        "staffFilter",
        "Operator",
        [
          ["", "Semua"],
          ...d.Users.filter((v) => v.role === "Operator").map((v) => [
            v.id,
            v.name,
          ]),
        ],
        byStaff3,
      ).replace(" required", ' onchange="byStaff3=this.value;content()"'),
  );
}
function trend3(list) {
  let totals = {};
  for (let p of list) {
    let k = localDay3(p.at).slice(0, trendMode3 === "day" ? 10 : 7);
    totals[k] = (totals[k] || 0) + p.amount;
  }
  let peak = Math.max(1, ...Object.values(totals).map(Math.abs));
  return card(
    "Tren penerimaan",
    row(
      btn("Harian", "trendMode3='day';content()") +
        btn("Bulanan", "trendMode3='month';content()"),
    ) +
      (Object.keys(totals)
        .sort()
        .map((k) =>
          row(
            k +
              ' <progress max="' +
              peak +
              '" value="' +
              Math.abs(totals[k]) +
              '"></progress> ' +
              rp(totals[k]),
          ),
        )
        .join("") || empty()),
  );
}
let manifestKey3 = "",
  manifestBlob3;
function manifest3() {
  if (location.protocol === "file:") return;
  let icon = img3(brand.icon),
    k = JSON.stringify([brand.name, brand.navy, brand.icon, !!icon]);
  if (k === manifestKey3) return;
  manifestKey3 = k;
  let root = new URL("./", location.href).href;
  let m = {
    id: root,
    name: brand.name,
    short_name: brand.name,
    start_url: root,
    scope: root,
    display: "standalone",
    background_color: "#ffffff",
    theme_color: brand.navy,
    icons: [192, 512].map((size) => ({
      src: root + "icon-" + size + ".png",
      sizes: size + "x" + size,
      type: "image/png",
    })),
  };
  if (icon) {
    let image = new Image();
    image.onload = () => {
      if (k !== manifestKey3) return;
      for (let [i, n] of [192, 512].entries()) {
        let cv = document.createElement("canvas");
        cv.width = cv.height = n;
        cv.getContext("2d").drawImage(image, 0, 0, n, n);
        m.icons[i].src = cv.toDataURL("image/png");
      }
      installManifest3(m);
    };
    image.src = icon;
  } else installManifest3(m);
}
function installManifest3(m) {
  if (manifestBlob3) URL.revokeObjectURL(manifestBlob3);
  manifestBlob3 = URL.createObjectURL(
    new Blob([JSON.stringify(m)], { type: "application/manifest+json" }),
  );
  document.querySelector('link[rel="manifest"]').href = manifestBlob3;
  document.querySelector('meta[name="theme-color"]').content = m.theme_color;
  document.querySelector('link[rel="apple-touch-icon"]').href = m.icons[0].src;
}

function palette3(el, i) {
  let [dark, light] = [
    ["#102f43", "#d4fa00"],
    ["#04314d", "#44eedd"],
    ["#371c39", "#ffc158"],
  ][i];
  el.form.elements.accent.value = light;
  el.form.elements.navy.value = dark;
}
