const fs = require("node:fs");
const path = require("node:path");

module.exports = {
  experimental: { cpus: 1 },
  poweredByHeader: false,
  env: {
    NEXT_PUBLIC_HAS_WORDMARK: String(fs.existsSync(path.join(__dirname, "public/chrishelle.png"))),
  },
};
