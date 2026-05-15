const fs = require("fs");
const path = require("path");

const distRoot = path.resolve(__dirname, "..", "dist");
const nestedRoot = path.join(distRoot, "apps", "api", "src");

if (!fs.existsSync(nestedRoot)) {
  process.exit(0);
}

for (const entry of fs.readdirSync(nestedRoot)) {
  fs.cpSync(path.join(nestedRoot, entry), path.join(distRoot, entry), {
    force: true,
    recursive: true,
  });
}
