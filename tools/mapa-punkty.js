#!/usr/bin/env node
/* Punkty i trasy przewodnika dla mapy do chodzenia (mapa-proba/dane-mapy.json).
   Uruchom z katalogu repozytorium po zmianie dane.js i po tools/build-miejsca.js:  node tools/mapa-punkty.js
   Bierze tylko miejsca w zasięgu mapy, które mają opublikowaną stronę w miejsca/ (czyli nie są ukryte w panelu). */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.resolve(__dirname, "..");
const ZAS = [17.436, 54.187, 17.744, 54.367];
const ctx = { console, navigator: { language: "pl", languages: ["pl"] }, location: { search: "", hash: "", href: "" },
  localStorage: { getItem() { return null; }, setItem() {}, removeItem() {} }, document: { currentScript: null, addEventListener() {} }, addEventListener() {} };
ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "dane.js"), "utf8") + "\n;this.__D={ATTR:ATTR,FUN:FUN,FOOD:FOOD,SLEEP:SLEEP,IT:IT,RAIN:RAIN,SHOPS:SHOPS,FUEL:FUEL,TRASA_ROWER:TRASA_ROWER};", ctx, { filename: "dane.js" });
const D = ctx.__D;
/* nazwy po angielsku i niemiecku (te same, co w przewodniku) */
vm.runInContext(fs.readFileSync(path.join(ROOT, "i18n-dane.js"), "utf8"), ctx, { filename: "i18n-dane.js" });
const TL = ctx.DANE_I18N || {};
function norm(s) { return String(s || "").toLowerCase().replace(/ł/g, "l").normalize("NFD").replace(/[̀-ͯ]/g, ""); }
function slug(s) { return norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60); }
const GRUPY = [["ATTR", "zobacz"], ["FUN", "rob"], ["RAIN", "rob"], ["FOOD", "jedz"], ["SLEEP", "spij"], ["IT", "info"], ["SHOPS", "sklep"], ["FUEL", "sklep"]];
const punkty = [], bylo = new Set(); let bezStrony = 0;
for (const [lista, g] of GRUPY) for (const o of D[lista] || []) {
  if (!o.ll || o.ll[1] < ZAS[0] || o.ll[1] > ZAS[2] || o.ll[0] < ZAS[1] || o.ll[0] > ZAS[3]) continue;
  const s = slug(o.n); if (bylo.has(s)) continue;
  if (!fs.existsSync(path.join(ROOT, "miejsca", s + ".html"))) { bezStrony++; continue; }
  bylo.add(s);
  const w = { n: o.n, p: o.p || "", g: g, s: s };
  for (const j of ["en", "de"]) { const t = (TL[j] || {})[o.n]; if (t && t.n) w["n_" + j] = t.n; if (t && t.p) w["p_" + j] = t.p; }
  punkty.push({ type: "Feature", properties: w, geometry: { type: "Point", coordinates: [o.ll[1], o.ll[0]] } });
}
const trasy = [];
const R = D.TRASA_ROWER;
if (R && R.segs) trasy.push({ type: "Feature", properties: { n: "Trasa rowerowa Bytów – Łupawsko", g: "rower" },
  geometry: { type: "MultiLineString", coordinates: R.segs.map((s) => s.ll.map((p) => [p[1], p[0]])) } });
fs.writeFileSync(path.join(ROOT, "mapa-proba", "dane-mapy.json"), JSON.stringify({ punkty: { type: "FeatureCollection", features: punkty }, trasy: { type: "FeatureCollection", features: trasy } }));
const ile = {}; punkty.forEach((f) => { ile[f.properties.g] = (ile[f.properties.g] || 0) + 1; });
console.log("punkty:", punkty.length, JSON.stringify(ile), "| pominięte bez strony:", bezStrony, "| trasy:", trasy.length);

/* Lista plików mapy do zapisania w telefonie (tryb bez zasięgu) — czyta ją sw.js. */
const pliki = []; let bajty = 0;
(function idz(k) { for (const n of fs.readdirSync(k).sort()) { const p = path.join(k, n), st = fs.statSync(p);
  if (st.isDirectory()) { if (n !== "region") idz(p); } /* mapa regionu (23 MB) nie wchodzi do zapisu mapy do chodzenia */ else if (n !== "offline-mapa.json" && n[0] !== ".") { pliki.push(path.relative(ROOT, p).split(path.sep).join("/")); bajty += st.size; } } })(path.join(ROOT, "mapa-proba"));
fs.writeFileSync(path.join(ROOT, "mapa-proba", "offline-mapa.json"), JSON.stringify({ bajty: bajty, pliki: pliki }));
console.log("offline:", pliki.length, "plików,", (bajty / 1e6).toFixed(1), "MB");

