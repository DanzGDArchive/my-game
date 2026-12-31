// Jalankan di folder utama repo: node pasang-sprite.js (Node 18+)
const fs = require("fs");
const BASE = "https://media.spritefusion.com/pixel-art-assets/41de6217-4a2c-451c-b248-1e1a685f83c3/";
const SPRITES = {
  "caelan-kecil": "cc518940-e791-4d2c-ac0d-0d28fa8d3991",
  edric: "76c34efa-e7eb-4a8d-81ff-bb639799cdda",
  rowan: "276e03de-1eb7-47a4-abf6-b4383bc73449",
  marta: "40fc9eb6-c5d5-4a64-9b4f-6630da496200",
  prajurit: "ee8acf15-1313-4456-b13f-45f543f7352b"
};
const DRAW = `    if (edricSprite.complete && edricSprite.naturalWidth) {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(edricSprite, x - 30, GROUND - 84, 88, 88);
      if (nearEdric && gameMode === "play") {
        ctx.fillStyle = "#e7ce9d";
        ctx.font = "bold 15px Arial";
        ctx.fillText("E", x + 10, GROUND - 90);
      }
      return;
    }
`;

(async () => {
  if (!fs.existsSync("src/main.js")) throw new Error("Jalankan dari folder utama repo.");
  for (const [name, id] of Object.entries(SPRITES)) {
    const res = await fetch(BASE + id + "/image.png", { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!res.ok) throw new Error("Gagal unduh " + name + ": " + res.status);
    fs.writeFileSync("assets/" + name + ".png", Buffer.from(await res.arrayBuffer()));
    console.log("diunduh:", name);
  }
  let code = fs.readFileSync("src/main.js", "utf8");
  if (code.includes("edricSprite")) return;
  const mark = "  function drawEdric() {";
  const shadow = "Math.PI * 2); ctx.fill();\n";
  const start = code.indexOf(mark);
  let at = code.indexOf(shadow, start);
  if (start < 0 || at < 0) throw new Error("drawEdric tidak cocok; main.js tidak diubah.");
  at += shadow.length;
  code = code.slice(0, at) + DRAW + code.slice(at);
  code = code.replace(mark, '  const edricSprite = new Image();\n  edricSprite.src = "assets/edric.png";\n\n' + mark);
  fs.writeFileSync("src/main.js", code);
  console.log("src/main.js: Edric memakai sprite baru");
})().catch(e => { console.error(e.message); process.exit(1); });
