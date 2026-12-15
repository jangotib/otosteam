let ticket = "";
function receipt(id, first = false) {
  let q = qby(id),
    width = Number(localStorage.widthOto || 32);
  let split = (s) =>
    String(s).match(new RegExp(".{1," + width + "}", "g")) || [""];
  let data = {
    toko: c.name,
    alamat: c.address,
    nota: q.invoice,
    plat: q.plate,
    item:
      d.TransactionItems.filter((x) => x.q === id)
        .map((x) => x.qty + " × " + x.name + " " + rp(x.price * x.qty))
        .join("\n") +
      "\nDiskon " +
      rp(q.discount) +
      "\nPoin " +
      rp(q.redeem),
    total: rp(q.total),
    bayar:
      d.Payments.filter((x) => x.q === id)
        .map((x) => x.method + " " + rp(x.amount))
        .join("\n") +
      "\nKembali " +
      rp(q.change) +
      "\n" +
      dt(q.paidAt || q.at) +
      "\nKasir " +
      (q.cashier || u.name),
    status: q.stage === 5 ? "DIBATALKAN" : q.paid ? "LUNAS" : "BELUM LUNAS",
  };
  ticket = d.ST_Template.at(-1)
    .body.replace(/\{(\w+)\}/g, (_, k) => data[k] || "")
    .split("\n")
    .map((line) => {
      if (line === "[=]") return "=".repeat(width);
      if (line === "[-]") return "-".repeat(width);
      if (line.startsWith("[LR]")) {
        let [l, r = ""] = line.slice(4).split("||");
        return l + " ".repeat(Math.max(1, width - l.length - r.length)) + r;
      }
      let center = line.startsWith("[C]");
      return split(line.replace(/^\[C\]/, ""))
        .map((x) =>
          center ? " ".repeat(Math.floor((width - x.length) / 2)) + x : x,
        )
        .join("\n");
    })
    .join("\n");
  ticket += (first ? "" : "\nCETAK ULANG") + "\nPowered by Kang JO";
  modal(
    "Pratinjau struk",
    (img3(brand.thermal)
      ? '<img width="85" style="filter:grayscale(1)" src="' +
        img3(brand.thermal) +
        '">'
      : "") +
      `<label>Kertas<select onchange="localStorage.widthOto=this.value;receipt(activeQ)"><option value=32>58 mm</option><option value=48 ${width === 48 ? "selected" : ""}>80 mm</option></select></label><style>@page{margin:0} @media print{.ticket{font-size:${width === 48 ? 9 : 9.5}pt;width:${width === 48 ? 80 : 58}mm}}</style><pre class=ticket>${E(ticket)}</pre>` +
      row(
        btn("Cetak / PDF", "print()", "lime") +
          btn("Bluetooth", "ble()") +
          btn("RawBT", "raw()") +
          btn("PNG", "pngTicket()") +
          btn(
            "WhatsApp",
            "window.open('https://wa.me/?text='+encodeURIComponent(ticket))",
          ),
      ),
  );
  activeQ = id;
}
function bytes() {
  return new TextEncoder().encode(
    "\x1b@" + ticket.replace(/[^\x20-\x7E\n]/g, " ") + "\n\n\n\x1dV\x00",
  );
}
function raw() {
  if (!/Android/.test(navigator.userAgent)) return print();
  location.href =
    "intent:base64," +
    btoa(String.fromCharCode(...bytes())) +
    "#Intent;scheme=rawbt;package=ru.a402d.rawbtprinter;end;";
}
async function ble() {
  if (!navigator.bluetooth) return print();
  try {
    let ids = [0xffe0, 0xff00, 0x18f0, "49535343-fe7d-4ae5-8fa9-9fafd205e455"];
    let printer = await navigator.bluetooth.requestDevice({
        acceptAllDevices: true,
        optionalServices: ids,
      }),
      server = await printer.gatt.connect();
    for (let s of await server.getPrimaryServices())
      for (let ch of await s.getCharacteristics()) {
        let no = ch.properties.writeWithoutResponse;
        if (no || ch.properties.write) {
          let buf = bytes();
          for (let i = 0; i < buf.length; i += 20) {
            await ch[
              no ? "writeValueWithoutResponse" : "writeValueWithResponse"
            ](buf.slice(i, i + 20));
            await new Promise((ok) => setTimeout(ok, 25));
          }
          server.disconnect();
          return;
        }
      }
    throw Error();
  } catch (e) {
    if (
      confirm(
        "Bluetooth tidak selesai. Periksa hasil cetak. Buka dialog cetak?",
      )
    )
      print();
  }
}
function pngTicket() {
  let cv = document.createElement("canvas"),
    lines = ticket.split("\n");
  cv.width = Number(localStorage.widthOto || 32) * 15 + 40;
  cv.height = lines.length * 32 + 40;
  let ctx = cv.getContext("2d");
  ctx.fillStyle = "white";
  ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.font = "24px monospace";
  ctx.fillStyle = "black";
  lines.forEach((x, i) => ctx.fillText(x, 20, 40 + i * 32));
  let a = document.createElement("a");
  a.href = cv.toDataURL();
  a.download = "Struk.png";
  a.click();
}
