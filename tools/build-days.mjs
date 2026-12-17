// Writes days.json from the D array in index.html, for the Android widget.
// Run from the repo root: node tools/build-days.mjs
import { readFileSync, writeFileSync } from "node:fs";

const html = readFileSync("index.html", "utf8");
const src = html.slice(html.indexOf("const D=[") + 8, html.indexOf("];\nconst $=") + 1);
const D = Function(`"use strict";return ${src}`)();

const amap = (zh, city, en) => city === "g"
  ? "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(zh || en)
  : "https://uri.amap.com/search?keyword=" + encodeURIComponent(zh) + "&city=" + encodeURIComponent(city) + "&callnative=1";

const days = D.map((x, k) => ({
  n: k + 1,
  date: x.d,
  tz: k === 0 ? "Asia/Bahrain" : "Asia/Shanghai",
  title: x.title,
  route: x.city,
  stay: x.stay ? { en: x.stay[0], zh: x.stay[1], url: amap(x.stay[1], x.stay[2]) } : null,
  steps: x.steps.map(([time, text]) => ({ time, text })),
  places: x.p.map(([type, en, zh, city]) => ({ type, en, zh: city === "g" ? "" : zh, url: amap(zh, city, en) })),
  warn: x.warn ?? null,
  tips: x.tips ?? [],
}));

writeFileSync("days.json", JSON.stringify({ trip: "The Grand Yunnan Adventure", tz: "Asia/Shanghai", days }, null, 1) + "\n");
console.log("days.json:", days.length, "days");
