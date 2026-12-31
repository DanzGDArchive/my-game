const fs = require("fs");
const path = require("path");

const root = path.resolve(__dirname, "..");
const output = path.join(root, "www");

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(output, { recursive: true });

for (const item of ["index.html", "style.css", "src", "assets"]) {
  const from = path.join(root, item);
  const to = path.join(output, item);

  if (!fs.existsSync(from)) {
    throw new Error("Missing web asset: " + item);
  }

  fs.cpSync(from, to, { recursive: true });
}

console.log("Web assets copied to www/");
