
const fs = require("fs");
const path = require("path");

const assets = ["fonts", "templates"];

for (const asset of assets) {
  const source = path.join(__dirname, "../src/app", asset);
  const destination = path.join(__dirname, "../dist/app", asset);

  if (fs.existsSync(source)) {
    fs.cpSync(source, destination, {
      recursive: true,
    });

    console.log(`Copied ${asset} successfully`);
  }
}
