const menus = [
  ["dash", "Dashboard", "layout-dashboard", 3, "Menu utama"],
  ["queue", "Antrean", "layers", 4, "Operasional"],
  ["bookings", "Arsip booking", "archive", 2],
  ["pos", "Kasir / POS", "shopping-cart", 3],
  ["tx", "Transaksi", "receipt", 3],
  ["cancel", "Persetujuan", "shield-check", 2],
  ["shift", "Shift kasir", "clock", 3],
  ["tv", "Layar TV", "monitor", 3],
  ["servicesAdmin", "Layanan", "car", 2, "Master data"],
  ["products", "Produk", "package", 2],
  ["crm", "Pelanggan", "users", 3],
  ["attendance", "Absensi", "calendar-check", 4, "Karyawan"],
  ["commission", "Komisi", "wallet", 4],
  ["ranking", "Peringkat", "trophy", 4],
  ["marketing", "WhatsApp & email", "send", 2, "Marketing"],
  ["report", "Laporan", "chart-column", 2, "Analitik"],
  ["settings", "Pengaturan", "settings", 1, "Sistem"],
  ["users", "Pengguna", "users", 1],
  ["logs", "Log & cadangan", "database", 1],
];
let level,
  filter = "",
  from = "",
  to = "",
  activeQ;
const sum = (arr, k = "amount") => arr.reduce((n, x) => n + x[k], 0),
  reverse = (a) => [...a].reverse(),
  qby = (id) => find("Queues", id),
  myShift = () => d.CashierShifts.find((x) => x.user === u.id && !x.closed),
  match = (q) =>
    [q.plate, q.name, q.number, q.invoice]
      .join(" ")
      .toLowerCase()
      .includes(filter.toLowerCase());
function table(cols, rows) {
  return rows.length
    ? `<div class=scroll><table><thead><tr>${cols
        .split("|")
        .map((t) => "<th>" + t + "</th>")
        .join(
          "",
        )}</tr></thead><tbody>${rows.map((r) => "<tr>" + r.map((x) => "<td>" + x + "</td>").join("") + "</tr>").join("")}</tbody></table></div>`
    : empty();
}
function tiles(labels, values) {
  return (
    "<div class=tiles>" +
    labels
      .split("|")
      .map((t, i) =>
        card(
          "",
          row(
            t +
              "<span class=end>" +
              ic(["wallet", "car", "shopping-bag", "coins"][i]) +
              "</span>",
          ) +
            "<strong>" +
            values[i] +
            "</strong>",
          i ? "" : "dark",
        ),
      )
      .join("") +
    "</div>"
  );
}
function shell() {
  level =
    u.role === "Tablet"
      ? 4
      : ["", "Owner", "Admin", "Kasir", "Operator"].indexOf(u.role);
  let list = menus.filter(
      (x) =>
        (u.role !== "Tablet" || x[0] === "queue") &&
        (x[0] === "marketing" || d.flags[x[0]] !== false) &&
        x[3] >= level &&
        (level !== 4 || x[3] === 4),
    ),
    active = list.find((x) => x[0] === page) || list[0];
  page = active[0];
  let nav = (x) => link(ic(x[2]) + x[1], x[0], page === x[0] ? "on" : "");
  return (
    "<aside id=side>" +
    logo +
    credit3() +
    btn("Tutup menu", "side.classList.remove('open')", "menu") +
    list
      .map(
        (x) =>
          (x[4] ? "<small>" + x[4].toUpperCase() + "</small>" : "") + nav(x),
      )
      .join("") +
    btn("Keluar", "run('logout')", "danger") +
    "</aside><main><nav>" +
    btn(ic("menu"), "side.classList.toggle('open')", "menu") +
    link(E(c.name), "home") +
    " / " +
    active[1] +
    (level <= 3
      ? '<input placeholder="Cari pelat, nama, nota…" value="' +
        E(filter) +
        '" oninput="filter=this.value;content()">'
      : "") +
    "<span class=end>" +
    E(u.name) +
    " · " +
    u.role +
    "</span>" +
    btn(ic("refresh-cw"), "refresh(true)") +
    "</nav><div class=row><h1>" +
    active[1] +
    "</h1><small id=stamp>" +
    (demo ? "Demo lokal" : "Pembaruan " + dt(updated)) +
    "</small><div class=end></div>" +
    (level <= 3
      ? btn("＋ Antrean baru", "walk()", "lime") +
        link("Buka kasir", "pos", "navy")
      : "") +
    "</div><div id=bodyPage></div></main><div class=mobile>" +
    list
      .filter((x) =>
        ["dash", "queue", "pos", "shift", "attendance", "commission"].includes(
          x[0],
        ),
      )
      .slice(0, 5)
      .map(nav)
      .join("") +
    "</div>"
  );
}
function content() {
  if (!$("bodyPage")) return;
  $("bodyPage").innerHTML = views[page]();
  icons();
}
function walk() {
  modal(
    "Registrasi kendaraan",
    form(
      "walk",
      fields() + area("note", "Kondisi awal", "Baik"),
      "Masukkan ke antrean",
      {},
      "queue",
    ),
  );
}
function qtable(list) {
  return table(
    "Nomor|Kendaraan|Pelanggan|Paket|Tahap|Tagihan|Aksi",
    list
      .filter(match)
      .map((q) => [
        E(q.number),
        E(q.plate),
        E(q.name),
        E(q.service),
        status(q),
        rp(q.total ?? q.amount) + " " + (q.paid ? "✓" : ""),
        act("Detail", "job", q.id),
      ]),
  );
}
function job(id) {
  let q = qby(id),
    cash = level <= 3,
    formBody = "";
  let step = level === 3 ? "" : taskForm32(q);
  if (q.stage === 0 && cash) step = queueActions3(q) + step;
  if (level === 3 && q.stage === 0 && !absent3(q))
    step += "<p>Menunggu operator</p>";
  if (q.stage === 1) step = "<p>Tempat cuci " + E(q.bay) + "</p>" + step;
  modal(
    E(q.plate),
    row(status(q) + E(q.service)) +
      "<p>" +
      E(q.note) +
      " · " +
      q.team.map(nameOf).join(", ") +
      "</p>" +
      step +
      "<hr>" +
      row(
        (cash && q.stage === 3 && !q.paid
          ? act("Kasir", "pos", id, "navy")
          : "") +
          (cash && q.invoice ? act("Struk", "receipt", id) : "") +
          (cash && q.stage < 5
            ? act("Batal / diskon", "cancelRequest", id)
            : "") +
          "",
      ) +
      (u.role === "Tablet" || (level === 4 && !q.team.includes(u.id))
        ? ""
        : field(
            "photo",
            "Foto dengan izin pelanggan",
            "",
            "file",
            'accept="image/*" onchange="photo(this)"',
          )) +
      (d.VehiclePhotos || [])
        .filter((x) => x.q === id)
        .map((x) => act("Lihat foto", "seePhoto", x.id))
        .join(""),
  );
  activeQ = id;
}
function showKey(id) {
  modal(
    "Kode akses pribadi",
    qr(id) + "<p>" + E(id) + "</p>Bagikan hanya kepada pelanggan terkait.",
  );
}
function redo(id) {
  let note = prompt("Alasan cuci ulang");
  if (note) run("stage", { id, stage: 2, fail: true, note });
}
async function photo(el) {
  try {
    if (!el.files[0] || !confirm("Pelanggan mengizinkan penyimpanan foto?"))
      return;
    let im = await createImageBitmap(el.files[0]),
      cv = document.createElement("canvas"),
      scale = Math.min(1, 900 / Math.max(im.width, im.height));
    cv.width = im.width * scale;
    cv.height = im.height * scale;
    cv.getContext("2d").drawImage(im, 0, 0, cv.width, cv.height);
    run("photo", {
      id: activeQ,
      consent: true,
      img: cv.toDataURL("image/jpeg", 0.75).split(",")[1],
    });
  } catch (e) {
    fail(e);
  }
}
async function seePhoto(id) {
  try {
    let r = await request("photoRead", { id });
    modal(
      "Dokumentasi",
      '<img width=100% src="data:image/jpeg;base64,' + E(r.img) + '">',
    );
  } catch (e) {
    fail(e);
  }
}
function cancelRequest(id) {
  modal(
    "Ajukan persetujuan",
    form(
      "request",
      area("reason", "Alasan") +
        num("discount", "Diskon (0 untuk pembatalan penuh)"),
      "Ajukan",
      { id },
    ),
  );
}
function decision(id) {
  modal(
    "Keputusan",
    form(
      "decision",
      area("note", "Catatan keputusan") + tick("reject", "Tolak permintaan"),
      "Konfirmasi",
      { id },
    ),
  );
}
function pos(id) {
  if (!myShift())
    return modal(
      "Shift belum dibuka",
      btn("Buka shift", "dlg.close();location.hash='shift'", "lime"),
    );
  let q = qby(id);
  modal(
    "Kasir • " + E(q.plate),
    form(
      "pay",
      `<div id=checkout class=split oninput="calc()"><section><h3>Pesanan</h3>${card(E(q.service), rp(q.amount))}${
        q.invoice
          ? ""
          : "<h3>Produk tambahan</h3>" +
            d.Products.filter((x) => x.active)
              .map(
                (x) =>
                  "<div class=product>" +
                  ic("shopping-bag") +
                  num("qty" + x.id, E(x.name) + " · " + rp(x.price)) +
                  "</div>",
              )
              .join("") +
            num("discount", "Diskon (Rp)") +
            (d.flags.member
              ? num("points", "Gunakan poin • saldo " + saldo(d, q.customer))
              : "<input type=hidden name=points value=0>")
      }</section><section><div class="card dark" id=total></div>${num("cash", "Tunai diterima") + num("qr", "QRIS terverifikasi") + num("bank", "Transfer terverifikasi") + field("ref", "Referensi non-tunai", "", "text", "")}<h3 id=change></h3></section></div>`,
      "Konfirmasi pembayaran",
      { id },
    ),
  );
  activeQ = id;
  calc();
}
function calc() {
  let f = $("checkout").closest("form"),
    q = qby(activeQ),
    n = q.invoice
      ? q.total - q.received
      : q.amount +
        d.Products.reduce(
          (s, x) => s + x.price * Number(f["qty" + x.id]?.value || 0),
          0,
        ) -
        f.discount.value -
        f.points.value * c.worth;
  $("total").innerHTML = "Tagihan<strong>" + rp(n) + "</strong>";
  let left = n - f.cash.value - f.qr.value - f.bank.value;
  $("change").textContent =
    (left > 0 ? "Sisa " : "Kembali ") + rp(Math.abs(left));
}
function dashboard() {
  let today = localDay3(),
    qs = d.Queues.filter((q) => q.day === today && q.stage < 5),
    pays = d.Payments.filter((x) => localDay3(x.at) === today),
    v = Array.from({ length: 7 }, (_, i) =>
      sum(
        d.Payments.filter(
          (x) => localDay3(x.at) === localDay3(Date.now() - (6 - i) * 86400000),
        ),
      ),
    ),
    pts = v.map((n, i) => [24 + i * 71, 155 - (n / Math.max(...v, 1)) * 130]);
  let m = ["Tunai", "QRIS", "Transfer"].map((x) =>
      sum(pays.filter((p) => p.method === x)),
    ),
    tot = Math.max(sum(pays), 1),
    a = (m[0] * 100) / tot,
    b = a + (m[1] * 100) / tot;
  return (
    tiles(
      "Omzet hari ini|Kendaraan masuk|Belum lunas|" +
        (level === 3 ? "Shift" : "Komisi hari ini"),
      [
        rp(sum(pays)),
        qs.length,
        qs.filter((q) => !q.paid).length,
        level === 3
          ? myShift()
            ? "Aktif"
            : "Tutup"
          : rp(
              sum(
                d.Commissions.filter(
                  (x) => localDay3(x.at) === today && x.status !== "Batal",
                ),
              ),
            ),
      ],
    ) +
    "<div class=tiles>" +
    statuses
      .slice(0, 4)
      .map((s, i) =>
        link(
          tag(s, i) + " " + d.Queues.filter((q) => q.stage === i).length,
          "queue",
          "card",
        ),
      )
      .join("") +
    "</div><div class=split>" +
    card(
      "Tren omzet",
      "<small>7 hari terakhir · pembayaran bersih</small>" +
        `<svg class=chart viewBox="0 0 480 190"><defs><linearGradient id=l x2="0" y2="1"><stop stop-color="#d4fa00" stop-opacity=".55"/><stop offset="1" stop-color="#fff"/></linearGradient></defs><path d="M${pts.join("L")}V160H24Z" fill="url(#l)"/><path d="M${pts.join("L")}" stroke="#102f43" stroke-width="3" fill="none"/>${pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="5" fill="#d4fa00" stroke="#102f43"><title>${rp(v[i])}</title></circle><text x="${x}" y="181" text-anchor="middle" font-size="12">${localDay3(Date.now() - (6 - i) * 86400000).slice(5)}</text>`).join("")}</svg>`,
    ) +
    card(
      "Metode pembayaran",
      `<div class=ring style="background:conic-gradient(#102f43 ${a}%,#d4fa00 ${a}% ${b}%,#70929d ${b}%)"><div>${pays.length} pembayaran</div></div>` +
        ["Tunai", "QRIS", "Transfer"]
          .map((x, i) => row(x + "<b class=end>" + rp(m[i]) + "</b>"))
          .join(""),
    ) +
    "</div>" +
    card(
      "Kunjungan terbaru",
      qtable(reverse(d.Queues).filter(match).slice(0, 10)),
    )
  );
}
function board() {
  if (level === 4) return operator32();
  return (
    controls3() +
    ((level === 4
      ? tiles("Tugas aktif|Selesai|Komisi menunggu|Sudah dibayar", [
          d.Queues.filter((q) => q.stage < 3).length,
          d.Queues.filter((q) => [3, 4].includes(q.stage)).length,
          rp(
            sum(
              d.Commissions.filter((r) =>
                ["Menunggu", "Terverifikasi"].includes(r.status),
              ),
            ),
          ),
          rp(sum(d.Commissions.filter((r) => r.status === "Dibayar"))),
        ])
      : "") +
      "<div class=board>" +
      statuses
        .slice(0, 4)
        .map((s, i) => {
          let list = d.Queues.filter((q) => q.stage === i && match(q));
          if (i === 0)
            list.sort(
              (a, b) =>
                Number(!!b.skipped && !!b.arrived) -
                  Number(!!a.skipped && !!a.arrived) || a.at - b.at,
            );
          return (
            "<div><h3>" +
            tag(s, i) +
            " " +
            list.length +
            "</h3>" +
            (list
              .map((q) =>
                card(
                  E(q.number) + " " + status(q),
                  `<b>${E(q.plate)}</b><p>${E(q.service)}</p><small>${q.team.map(nameOf).join(", ")} <span data-clock="${q.started || q.at || ""}"></span></small><p>${level === 4 ? "" : tag(q.paid ? "Lunas" : "Belum lunas", q.paid ? 3 : 0)}</p>` +
                    act("Buka tugas →", "job", q.id, "navy"),
                ),
              )
              .join("") || empty("Kosong")) +
            "</div>"
          );
        })
        .join("") +
      "</div>" +
      (level === 4
        ? card(
            "Riwayat saya",
            table(
              "Nomor|Pelat|Paket|Tahap",
              reverse(d.Queues).map((q) => [
                E(q.number),
                E(q.plate),
                E(q.service),
                status(q),
              ]),
            ),
          )
        : ""))
  );
}
function edit(k, id) {
  let x = find(k, id) || {},
    s = k === "Services";
  modal(
    s ? "Layanan" : "Produk",
    form(
      "catalog",
      field("name", "Nama", x.name) +
        num("price", "Harga dasar", x.price) +
        (s
          ? num("duration", "Durasi menit", x.duration || 30) +
            d.VehicleTypes.map((t) =>
              field(
                t.id,
                t.id + " (kosong = harga dasar)",
                x.id ? harga(d, x, t.id) : "",
                "number",
                "min=1",
              ),
            ).join("")
          : "") +
        tick("active", "Aktif", x.active !== false),
      "Simpan",
      { kind: k, id },
    ),
  );
}
function catalog(k) {
  return (
    btn("＋ Tambah", "edit('" + k + "')", "lime") +
    "<div class=grid>" +
    d[k]
      .map((x) =>
        card(
          E(x.name),
          "<p>" +
            rp(x.price) +
            "</p>" +
            row(
              tag(x.active ? "Aktif" : "Nonaktif", x.active ? 3 : 5) +
                btn("Ubah", `edit('${k}',${JSON.stringify(x.id)})`),
            ),
        ),
      )
      .join("") +
    "</div>"
  );
}
function contact(id) {
  let m = find("Customers", id),
    r = find("Memberships", id);
  modal(
    E(m.name),
    "<p>" +
      E(m.phone) +
      " · " +
      saldo(d, id) +
      " poin</p>" +
      form(
        "consent",
        tick("promo", "Izin promosi dari pelanggan", m.promo),
        "Simpan preferensi",
        { id },
      ) +
      (d.flags.member && r ? act("Kode member", "showKey", r.code) : "") +
      (d.flags.member && (!r || level <= 2)
        ? form(
            "member",
            "",
            r
              ? r.active
                ? "Nonaktifkan member"
                : "Aktifkan member"
              : "Daftar member",
            { id },
          )
        : "") +
      qtable(d.Queues.filter((q) => q.customer === id)),
  );
}
function shiftPage() {
  let s = myShift(),
    rows = d.CashierShifts.filter((x) => x.closed);
  return (
    card(
      s ? "Tutup shift" : "Buka shift",
      s
        ? form(
            "close",
            "<p>Kas seharusnya " +
              rp(
                s.opening +
                  sum(
                    d.Payments.filter(
                      (x) => x.shift === s.id && x.method === "Tunai",
                    ),
                  ),
              ) +
              "</p>" +
              num("actual", "Kas fisik") +
              field("reason", "Alasan jika selisih", "", "text", ""),
            "Tutup shift",
          )
        : form("open", num("amount", "Modal awal"), "Buka shift"),
    ) +
    card(
      "Rekonsiliasi",
      table(
        "Kasir|Tutup|Sistem|Aktual|Selisih|Alasan|Verifikasi",
        reverse(rows).map((x) => [
          nameOf(x.user),
          dt(x.closed),
          rp(x.expected),
          rp(x.actual),
          rp(x.variance),
          E(x.reason),
          x.verified
            ? nameOf(x.verified)
            : level < 3
              ? form("verifyShift", "", "Verifikasi", { id: x.id })
              : "Menunggu",
        ]),
      ),
    )
  );
}
function comm() {
  return (
    card(
      "Hak komisi",
      table(
        "Operator|Tanggal|Kendaraan|Nilai|Status|Aksi",
        reverse(d.Commissions).map((x) => [
          nameOf(x.employee),
          dt(x.at),
          E(qby(x.q)?.plate),
          rp(x.amount),
          E(x.status),
          x.status === "Dibayar"
            ? act("Slip", "slip", x.id)
            : (level === 1 && x.status === "Terverifikasi") ||
                (level < 3 && x.status === "Menunggu")
              ? form(
                  "commission",
                  "",
                  x.status === "Menunggu" ? "Verifikasi" : "Bayar",
                  { id: x.id, status: x.status },
                )
              : "—",
        ]),
      ),
    ) +
    (level === 1
      ? card(
          "Aturan komisi",
          form(
            "rule",
            sel(
              "service",
              "Paket",
              d.Services.map((x) => [x.id, x.name]),
            ) +
              sel(
                "type",
                "Ukuran",
                d.VehicleTypes.map((x) => x.id),
              ) +
              num("rate", "Persentase", 30) +
              num("fixed", "Nominal tetap (prioritas jika > 0)"),
          ) +
            table(
              "Paket|Jenis|Persen|Tetap",
              reverse(d.CommissionRules).map((x) => [
                E(find("Services", x.service).name),
                x.type,
                x.rate,
                rp(x.fixed),
              ]),
            ),
        )
      : "")
  );
}
function slip(id) {
  let x = find("Commissions", id);
  modal(
    "Slip",
    `<h3>Slip komisi • ${E(c.name)}</h3>${nameOf(x.employee)}<p>${dt(x.at)} · ${E(qby(x.q)?.plate)}</p><strong>${rp(x.amount)} · Dibayar</strong>` +
      btn("Cetak / PDF", "print()"),
  );
}

function marketing() {
  return (
    (level === 1 ? channels31() : "") +
    ("<div class=split>" +
      card(
        "Kampanye pelanggan",
        form(
          "campaign",
          num("min", "Minimal kunjungan lunas") +
            field(
              "time",
              "Jadwal lokal (kosong untuk sekarang)",
              "",
              "datetime-local",
              "",
            ) +
            area("body", "Pesan", "Halo {nama}, ") +
            "<p>Hanya pelanggan yang menyetujui promo. Periksa kanal dan isi sebelum mengirim.</p>",
          "Jadwalkan siaran",
        ) +
          d.Campaigns.map((x) =>
            row(
              dt(x.due) +
                " · " +
                x.total +
                " kontak" +
                (x.stop
                  ? "Dihentikan"
                  : form("stop", "", "Hentikan", { id: x.id })),
            ),
          ).join(""),
      ) +
      "</div>" +
      card(
        "Riwayat pengiriman",
        table(
          "Waktu|Jenis|Kanal|Status",
          reverse(d.AntrianNotif).map((x) => [
            dt(x.at),
            x.event,
            x.channel,
            E(x.status) +
              (x.status === "Gagal" && x.event !== "Promo"
                ? form("retry31", "", "Kirim ulang", { id: x.id })
                : ""),
          ]),
        ),
      ))
  );
}
function setting() {
  return (
    settings3() +
    ("<div class=split>" +
      card(
        "Profil usaha",
        form(
          "settings",

          field("address", "Alamat", c.address, "text", "") +
            field("phone", "Kontak", c.phone, "text", "") +
            [
              ["open", "Jam buka lokal"],
              ["close", "Jam tutup lokal"],
              ["bays", "Tempat cuci"],
              ["limit", "Batas diskon kasir (%)"],
              ["step", "Belanja untuk 1 poin"],
              ["worth", "Nilai tukar 1 poin"],
            ]
              .map(([k, l]) => num(k, l, c[k]))
              .join("") +
            tick("wa", "WhatsApp via Fonnte", c.wa) +
            tick("mail", "Email", c.mail) +
            sel("batch", "Pesan per menit", [10, 20, 50], c.batch),
        ),
      ) +
      "<div>" +
      card(
        "Model struk",
        form(
          "template",
          area("body", "Format teks", d.ST_Template.at(-1).body),
        ) +
          reverse(d.ST_Template)
            .map((x) => act("Pulihkan " + dt(x.at), "restoreTemplate", x.id))
            .join(""),
      ) +
      card(
        "Aplikasi",
        inst
          ? btn("Pasang aplikasi", "inst.prompt()")
          : "Gunakan menu browser → Tambahkan ke layar utama.",
      ) +
      "</div></div>")
  );
}
function restoreTemplate(id) {
  dlg.close();
  document.querySelector("textarea").value = find("ST_Template", id).body;
}
function editUser(id) {
  let x = find("Users", id) || {};
  modal(
    "Akun karyawan",
    form(
      "user",
      field("name", "Nama", x.name) +
        field("email", "Email Google", x.id, "email") +
        sel(
          "role",
          "Peran",
          ["Operator", "Kasir", "Admin", "Owner", "Tablet"],
          x.role,
        ) +
        tick("active", "Aktif", x.active !== false),
    ),
  );
}
let exportRows = [];
function extraReport() {
  let today = d.Queues.filter(
      (q) => (!from || q.day >= from) && (!to || q.day <= to) && match(q),
    ),
    valid = (t) =>
      (!from || localDay3(t) >= from) && (!to || localDay3(t) <= to);
  let buckets = Array.from(
    { length: 24 },
    (_, i) =>
      today.filter(
        (x) => new Date(x.at + (c.offset || 7) * 3600000).getUTCHours() === i,
      ).length,
  );
  let bs = d.Bookings.filter((x) => valid(x.start)),
    msgs = d.AntrianNotif.filter((x) => valid(x.at));
  return (
    "<div class=split>" +
    card(
      "Jam kedatangan • " + zone3(),
      buckets
        .map((n, i) =>
          n
            ? "<div class=row>" +
              i +
              '.00 <progress value="' +
              n +
              '" max="' +
              Math.max(...buckets) +
              '"></progress> ' +
              n +
              "</div>"
            : "",
        )
        .join("") || empty(),
    ) +
    card(
      "Kunjungan dan pesan",
      table("Indikator|Jumlah", [
        ["Booking hadir", bs.filter((x) => x.status === "Hadir").length],
        ["Booking batal", bs.filter((x) => x.status === "Batal").length],
        [
          "Kunjungan berulang",
          today.filter((q) =>
            d.Queues.some(
              (x) => x.customer === q.customer && x.at < q.at && x.paid,
            ),
          ).length,
        ],
        [
          "Pesan diterima penyedia",
          msgs.filter((x) =>
            ["Dikirim", "Diterima penyedia"].includes(x.status),
          ).length,
        ],
        [
          "Pemeriksaan ulang",
          d.Inspections.filter((x) => valid(x.at) && !x.pass).length,
        ],
      ]),
    ) +
    "</div>"
  );
}
function report() {
  let within = (t) =>
      (!from || localDay3(t) >= from) && (!to || localDay3(t) <= to),
    p = d.Payments.filter((x) => within(x.at) && reportMatch3(qby(x.q))),
    qs = d.Queues.filter((x) => within(x.paidAt) && x.paid && reportMatch3(x)),
    prods = qs.filter(
      (x) => d.TransactionItems.filter((r) => r.q === x.id).length > 1,
    ),
    k = d.Commissions.filter(
      (x) => within(x.at) && x.status !== "Batal" && reportMatch3(qby(x.q)),
    );
  exportRows = [
    ["Tanggal", "Invoice", "Kasir", "Metode", "Nominal", "Referensi"],
    ...p.map((x) => [
      dt(x.at),
      qby(x.q).invoice,
      x.by,
      x.method,
      x.amount,
      x.ref || x.original,
    ]),
  ];
  let items = new Map();
  for (let q of qs) {
    let rows = d.TransactionItems.filter((r) => r.q === q.id),
      left = q.total;
    rows.forEach((r, i) => {
      let n =
        i === rows.length - 1
          ? left
          : Math.round((r.qty * r.price * q.total) / q.subtotal);
      left -= n;
      items.set(r.name, (items.get(r.name) || 0) + n);
    });
  }
  return (
    row(
      `<label>Dari <input type=date value="${from}" onchange="from=this.value;content()"></label><label>Sampai <input type=date value="${to}" onchange="to=this.value;content()"></label>` +
        btn("CSV pembayaran", "csv()", "lime") +
        btn("Cetak / PDF", "print()"),
    ) +
    trend3(p) +
    tiles("Penerimaan bersih|Refund|Jasa dengan produk|Komisi periode", [
      rp(sum(p)),
      rp(-sum(p.filter((x) => x.amount < 0))),
      qs.length ? Math.round((100 * prods.length) / qs.length) + "%" : "—",
      rp(sum(k)),
    ]) +
    card(
      "Pembayaran",
      table(
        exportRows[0].join("|"),
        exportRows.slice(1).map((r) => r.map(E)),
      ),
    ) +
    card(
      "Penjualan lunas per item",
      table(
        "Item|Nilai setelah potongan",
        [...items].map(([x, v]) => [E(x), rp(v)]),
      ),
    ) +
    card("Performa tim", ranking()) +
    extraReport()
  );
}
function csv() {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(
      [
        "\ufeff" +
          exportRows
            .map((row) =>
              row
                .map(
                  (x) =>
                    '"' +
                    String(x ?? "")
                      .replace(/^[=+\-@]/, (s) =>
                        typeof x === "number" ? s : "'" + s,
                      )
                      .replaceAll('"', '""') +
                    '"',
                )
                .join(","),
            )
            .join("\r\n"),
      ],
      { type: "text/csv" },
    ),
  );
  a.download = "Pembayaran-" + c.name + ".csv";
  a.click();
}
function ranking() {
  if (level === 4)
    return table(
      "Nama|Selesai",
      d.Rank.map((x) => [E(x.name), x.n]),
    );
  return table(
    "Nama|Selesai|Durasi rata-rata|Rating",
    d.Users.map((x) => {
      let qs = d.Queues.filter(
          (q) =>
            q.team.includes(x.id) &&
            [3, 4].includes(q.stage) &&
            (!from || localDay3(q.finished) >= from) &&
            (!to || localDay3(q.finished) <= to),
        ),
        ratings = (d.Ratings || []).filter((r) => qs.some((q) => q.id === r.q));
      return [
        E(x.name),
        qs.length,
        qs.length
          ? Math.round(
              qs.reduce((n, q) => n + q.finished - q.started, 0) /
                qs.length /
                60000,
            ) + " menit"
          : "—",
        ratings.length
          ? (sum(ratings, "score") / ratings.length).toFixed(1)
          : "—",
      ];
    }).sort((a, b) => b[1] - a[1]),
  );
}
const views = {
  dash: dashboard,
  queue: board,
  settings: setting,
  marketing,
  report: () => filter3() + stats3() + report(),
  commission: comm,
  shift: shiftPage,
  pos: () =>
    card(
      "Pilih kendaraan • tagihan terbuka",
      myShift()
        ? "<div class=grid>" +
            d.Queues.filter((x) => !x.paid && x.stage === 3 && match(x))
              .map((x) =>
                card(
                  E(x.plate),
                  E(x.service) +
                    "<p>" +
                    rp((x.total ?? x.amount) - (x.received || 0)) +
                    "</p>" +
                    act("Bayar", "pos", x.id, "lime"),
                ),
              )
              .join("") +
            "</div>"
        : link("Buka shift", "shift", "lime"),
    ),
  tx: () => card("Semua kunjungan", qtable(reverse(d.Queues))),
  cancel: () =>
    card(
      "Pembatalan dan diskon",
      table(
        "Pelat|Pengaju|Alasan|Nilai|Keputusan",
        reverse(d.Cancellations).map((x) => [
          E(qby(x.q).plate),
          nameOf(x.by),
          E(x.reason),
          rp(x.discount || qby(x.q).received),
          x.status === "Menunggu"
            ? act("Tinjau", "decision", x.id)
            : E(x.status),
        ]),
      ),
    ),
  servicesAdmin: () => catalog("Services"),
  products: () => catalog("Products"),
  bookings: () =>
    card(
      "Arsip baca saja · hubungi pemilik mobil",
      table(
        "Jadwal WIB|Nama|Pelat|Status|Kontak",
        reverse(d.Bookings)
          .filter(match)
          .map((b) => [
            E(b.time),
            E(b.name),
            E(b.plate),
            E(b.status),
            E(b.phone),
          ]),
      ),
    ),
  crm: () =>
    card(
      "Kontak dan member",
      table(
        "Nama|WhatsApp|Poin|Promo|Riwayat",
        d.Customers.filter((m) =>
          (m.phone + m.name).toLowerCase().includes(filter.toLowerCase()),
        ).map((m) => [
          E(m.name),
          E(m.phone),
          saldo(d, m.id),
          m.promo ? "Ya" : "Tidak",
          act("Profil", "contact", m.id),
        ]),
      ),
    ),
  attendance: () =>
    card(
      "Kehadiran",
      form(
        "attend",
        "",
        d.Attendance.some((r) => r.user === u.id && r.day === localDay3())
          ? "Absen pulang"
          : "Absen masuk",
      ) +
        table(
          "Nama|Masuk|Pulang",
          reverse(d.Attendance).map((x) => [
            nameOf(x.user),
            dt(x.at),
            dt(x.end),
          ]),
        ),
    ),
  ranking: () => card("Peringkat", ranking()),
  users: () =>
    card(
      "Karyawan dan hak akses",
      btn("Tambah pengguna", "editUser()", "lime") +
        table(
          "Nama|Email|Peran|Status|Aksi",
          d.Users.map((x) => [
            E(x.name),
            E(x.id),
            x.role,
            x.active ? "Aktif" : "Nonaktif",
            x.id === u.id
              ? "Anda"
              : act("Edit", "editUser", x.id) +
                (x.active && x.role === "Operator"
                  ? act("Atur PIN", "pin32", x.id)
                  : ""),
          ]),
        ),
    ),
  logs: () =>
    card(
      "Cadangan",
      form("backup", "", "Buat cadangan") +
        d.BackupLogs.map(
          (x) => "<p>" + dt(x.at) + " · " + E(x.id) + "</p>",
        ).join(""),
    ) +
    card(
      "Audit",
      table(
        "Waktu|Pengguna|Aksi|Referensi",
        reverse(d.ActivityLogs).map((x) => [
          dt(x.at),
          E(x.by),
          E(x.action),
          E(x.ref),
        ]),
      ),
    ),
};

function channels31() {
  return (
    card(
      "Konfigurasi WhatsApp & email",
      form(
        "channels",
        tick("wa", "Aktifkan notifikasi WhatsApp", c.wa) +
          tick("mail", "Aktifkan email", c.mail) +
          field("web", "Tautan aplikasi untuk pesan hangus", c.web, "url", ""),
        "Simpan kanal",
      ) +
        (demo
          ? "Mode demo tanpa pengiriman"
          : tag(fonnte ? "Token terpasang" : "Token belum diatur") +
            form(
              "secret",
              field("value", "Token Fonnte baru", "", "password"),
              "Simpan token",
            ) +
            btn("Cek koneksi", "run('waCheck')") +
            form(
              "waTest",
              field("phone", "Nomor tujuan tes", "", "tel"),
              "Kirim tes WhatsApp",
            )),
    ) +
    card(
      "Template dan notifikasi otomatis",
      "<p>OTP berjalan langsung dan wajib untuk antrean online. Pesan lain memerlukan kanal aktif.</p>" +
        Object.entries(templates31())
          .map(([id, body]) => {
            let x = find("WhatsAppTemplates", id) || { body, wa: true };
            return (
              "<details><summary>" +
              {
                OTP: "Kode OTP",
                Tiket: "Nomor antrean",
                Tiga: "Pengingat 3 mobil",
                Lewati: "Dilewati sementara",
                Hangus: "Antrean hangus",
                Selesai: "Cuci selesai",
                Struk: "Struk lunas",
              }[id] +
              "</summary>" +
              form(
                "message",
                area("body", "Isi pesan", x.body) +
                  "<p>" +
                  E(body.match(/\{\w+\}/g).join(" ")) +
                  "</p>" +
                  (id === "OTP"
                    ? "<input type=hidden name=wa value=on>"
                    : tick("wa", "WhatsApp", x.wa) +
                      tick("mail", "Email", x.mail)) +
                  btn(
                    "Gunakan teks awal",
                    "this.form.elements.body.value=" + JSON.stringify(body),
                  ) +
                  btn("Pratinjau", "previewMsg31(this.form)"),
                "Simpan",
                { id },
              ) +
              "</details>"
            );
          })
          .join(""),
    )
  );
}
function previewMsg31(f) {
  let vars = {
    toko: c.name,
    otp: "123456",
    nomor: "A-005",
    plat: "B 1234 XY",
    paket: "Reguler",
    tanggal: "12/05",
    nama: "Andi",
    sisa: 3,
    menit: c.grace,
    batas: "10.10",
    link: c.web,
    kode: "OT-005",
    kasir: "Rina",
    item: "Cuci",
    diskon: "Rp0",
    total: "Rp40.000",
    bayar: "Tunai",
  };
  modal(
    "Contoh pesan",
    "<pre>" +
      E(f.elements.body.value.replace(/\{(\w+)\}/g, (_, k) => vars[k] || "")) +
      "</pre>",
  );
}

function pinField32(label) {
  return field(
    "pin",
    label,
    "",
    "password",
    'required inputmode=numeric pattern="[0-9]{6}" maxlength=6 autocomplete=new-password',
  );
}
function pin32(id) {
  modal(
    "PIN tablet • " + nameOf(id),
    form("operatorPin", pinField32("PIN pribadi 6 angka"), "Simpan PIN", {
      id,
    }),
  );
}
function operator32() {
  const tablet = u.role === "Tablet",
    waiting = d.Queues.filter((q) => q.stage === 0),
    active = d.Queues.filter((q) => [1, 2].includes(q.stage)),
    free = !d.busyTeam.includes(u.id);
  const bays = Array.from({ length: c.bays }, (_, k) => k + 1);
  const today = localDay3(),
    summary = tablet
      ? ""
      : card(
          "Halo, " + E(u.name),
          row(
            tag(free ? "Siap bekerja" : "Sedang bertugas", free ? 3 : 1) +
              "<b>" +
              d.Queues.filter(
                (x) => x.day === today && [3, 4].includes(x.stage),
              ).length +
              " mobil selesai</b>",
          ) +
            "<p>Komisi hari ini · " +
            rp(
              sum(
                d.Commissions.filter(
                  (x) => x.status !== "Batal" && localDay3(x.at) === today,
                ),
              ),
            ) +
            "</p>",
        );
  return (
    '<div class="work32">' +
    summary +
    card(
      "Tempat cuci",
      row(
        bays
          .map((n) =>
            tag(
              n + " · " + (d.occupied.includes(n) ? "Terisi" : "Kosong"),
              d.occupied.includes(n) ? 1 : 3,
            ),
          )
          .join(""),
      ),
    ) +
    (active.length
      ? card(
          tablet ? "Pekerjaan aktif" : "Tugas saya",
          active
            .map((q) =>
              row(
                "<b>" +
                  E(q.plate) +
                  "</b> " +
                  status(q) +
                  " · " +
                  q.team.map(nameOf).join(", ") +
                  ' <span data-clock="' +
                  q.started +
                  '"></span>' +
                  act(
                    q.stage === 1 ? "Lanjut ke QC" : "Periksa kendaraan",
                    "job",
                    q.id,
                    "lime",
                  ),
              ),
            )
            .join(""),
        )
      : "") +
    card(
      "Antrean siap dicuci",
      waiting
        .map(
          (q) =>
            '<div class="workRow">' +
            row(tag(q.number) + "<b>" + E(q.plate) + "</b>") +
            E(q.service) +
            " · " +
            E(q.type || "Mobil") +
            "<p>" +
            (q.id === d.first && free
              ? act("Ambil pekerjaan →", "job", q.id, "navy")
              : "Menunggu giliran") +
            "</p></div>",
        )
        .join("") || empty("Belum ada mobil yang siap"),
    ) +
    (tablet
      ? ""
      : card(
          "Riwayat saya",
          reverse(d.Queues.filter((x) => [3, 4].includes(x.stage)))
            .slice(0, 30)
            .map((q) =>
              row(E(q.day) + " · " + E(q.plate) + " · " + E(q.service)),
            )
            .join("") || empty(),
        )) +
    "</div>"
  );
}
function taskForm32(q) {
  if (q.stage > 2 || absent3(q)) return "";
  const tablet = u.role === "Tablet",
    ops = d.Users.filter((x) => x.role === "Operator" && x.active !== false);
  const busy =
    d.busyTeam ||
    d.Queues.filter((x) => [1, 2].includes(x.stage)).flatMap((x) => x.team);
  const occupied =
    d.occupied || d.Queues.filter((x) => x.stage === 1).map((x) => x.bay);
  const bays = Array.from({ length: c.bays }, (_, k) => k + 1).filter(
    (x) => !occupied.includes(x),
  );
  const actors = ops
    .filter((x) =>
      q.stage === 0 ? !busy.includes(x.id) : q.team.includes(x.id),
    )
    .map((x) => [x.id, x.name]);
  const identity = tablet
    ? sel("actor", "Operator", [["", "Pilih nama Anda"], ...actors], "") +
      pinField32(demo ? "PIN demo 123456" : "PIN pribadi")
    : "";
  const extra = { id: q.id, stage: q.stage };
  if (q.stage === 0) {
    if ((d.first || ready31(d)[0]?.id) !== q.id)
      return "<p>Menunggu giliran</p>";
    if (!bays.length || !actors.length)
      return "<p>Menunggu tempat atau operator kosong</p>";
    const pick =
      u.role === "Operator"
        ? "<p>Operator utama · " + E(u.name) + "</p>"
        : tablet
          ? identity
          : sel("actor", "Operator utama", actors);
    return form(
      "stage",
      sel("bay", "Tempat cuci kosong", bays) +
        pick +
        "<p>Rekan pencuci (opsional) · Komisi dibagi rata</p>" +
        actors
          .filter(([id]) => id !== u.id)
          .map(
            ([id, name]) =>
              '<label><input type=checkbox name=mate value="' +
              E(id) +
              '"> ' +
              E(name) +
              "</label>",
          )
          .join(""),
      "Mulai cuci",
      extra,
    );
  }
  if (q.stage === 1)
    return form("stage", identity, "Selesai cuci dan lanjut QC", extra);
  return (
    form(
      "stage",
      tick("clean", "Bodi dan velg bersih") +
        tick("inside", "Kaca dan interior bersih") +
        tick("dry", "Kendaraan sudah kering") +
        identity,
      "Lulus QC dan selesai",
      extra,
    ) +
    (bays.length
      ? "<details><summary>Cuci ulang</summary>" +
        form(
          "stage",
          sel("bay", "Tempat cuci kosong", bays) +
            field("note", "Alasan") +
            identity,
          "Mulai cuci ulang",
          { ...extra, fail: true },
        ) +
        "</details>"
      : "<p>Untuk cuci ulang, tunggu tempat kosong.</p>")
  );
}
document.addEventListener("change", (e) => {
  if (e.target.name !== "actor") return;
  e.target.form.querySelectorAll("[name=mate]").forEach((x) => {
    x.disabled = x.value === e.target.value;
    if (x.disabled) x.checked = false;
  });
});
