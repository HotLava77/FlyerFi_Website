const fs = require("fs");

const raw = fs.readFileSync("pages.txt", "utf-8");

// Split lines
const lines = raw.split("\n");

// Keywords that indicate non-active pages
const excludeKeywords = [
  "Blank pages",
  "error",
  "Failed",
  "not working",
  "inaccurate",
  "Duplicates",
  "not functional",
];

// Keep only real pages (numbered list)
const activePages = lines.filter((line) => {
  const isPage = /^\d+\./.test(line.trim());

  const isBroken = excludeKeywords.some((keyword) =>
    line.toLowerCase().includes(keyword.toLowerCase()),
  );

  return isPage && !isBroken;
});

fs.writeFileSync("active_pages.txt", activePages.join("\n"));

console.log(`✅ ${activePages.length} active pages saved to active_pages.txt`);
