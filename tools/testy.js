#!/usr/bin/env node
/* Testy przewodnika przed publikacją (R-470, M12).
   Uruchomienie z katalogu repo:   node tools/testy.js
   Same kontrole plików, bez przeglądarki:   node tools/testy.js --szybkie
   Potrzebny Playwright z Chromium (require('playwright')).

   Pięć scenariuszy na prawdziwej przeglądarce, na lokalnym serwerze z tego katalogu:
     1. start – strona wstaje bez błędów, listy, pobyt, wyszukiwarka, języki, własne czcionki;
     2. bez zasięgu po pierwszej wizycie – przewodnik otwiera się z pamięci telefonu;
     3. bez zasięgu po „Zapisz na offline” – zdjęcia i kafle mapy są w pamięci;
     4. aktualizacja wersji – nowa wersja wchodzi, stara pamięć znika, zapisane zdjęcia zostają;
     5. zawieszona baza – gdy Supabase nie odpowiada, przewodnik i tak pokazuje treść.
   Wszystkie adresy spoza serwera testowego są blokowane, więc wynik nie zależy od internetu.
   Kod wyjścia 0 = wszystko w porządku, 1 = coś nie przeszło (lista na końcu). */
"use strict";
var fs = require("fs"), path = require("path"), http = require("http"), vm = require("vm"), cp = require("child_process");
var ROOT = path.resolve(__dirname, ".."), PORT = +(process.env.PORT_TESTOW || 8776), BASE = "http://localhost:" + PORT + "/";
var SZYBKIE = process.argv.indexOf("--szybkie") >= 0;
var bledy = [], wyniki = [];
function ok(nazwa, warunek, szczegol) {
  wyniki.push((warunek ? "  ✓ " : "  ✗ ") + nazwa + (szczegol ? " — " + szczegol : ""));
  if (!warunek) bledy.push(nazwa + (szczegol ? " — " + szczegol : ""));
  return warunek;
}
function naglowek(t) { wyniki.push("\n" + t); }

/* ---------- kontrole plików ---------- */
function kontrolePlikow() {
  naglowek("Kontrole plików");
  var js = fs.readdirSync(ROOT).filter(function (f) { return /\.js$/.test(f); }).concat(["foto/foto.js", "tools/build-miejsca.js", "tools/drogi.js", "tools/wersja.js"]);
  var zle = js.filter(function (f) {
    if (!fs.existsSync(path.join(ROOT, f))) return false;
    try { cp.execFileSync(process.execPath, ["--check", path.join(ROOT, f)], { stdio: "pipe" }); return false; } catch (e) { return true; }
  });
  ok("składnia " + js.length + " plików .js (node --check)", !zle.length, zle.join(", "));

  var sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  var core = JSON.parse(sw.match(/CORE=(\[[^\]]*\])/)[1]);
  var brak = core.filter(function (u) { return u !== "./" && !fs.existsSync(path.join(ROOT, u)); });
  ok("pliki z listy CORE w sw.js istnieją (" + core.length + ")", !brak.length, brak.join(", "));
  var v = (sw.match(/V="przewodnik-([0-9a-z]+)"/) || [])[1];
  var idx = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  ok("wersja " + v + " zgodna w sw.js i index.html", !!v && idx.indexOf(v) >= 0);

  var lista = JSON.parse(fs.readFileSync(path.join(ROOT, "offline-lista.json"), "utf8")).pliki;
  var brakOff = lista.filter(function (u) { return !fs.existsSync(path.join(ROOT, u)); });
  ok("pliki z offline-lista.json istnieją (" + lista.length + ")", !brakOff.length, brakOff.slice(0, 5).join(", "));

  var ctx = { window: {}, console: console };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "dane.js"), "utf8"), ctx);
  var karty = [].concat(ctx.ATTR || [], ctx.FUN || [], ctx.RAIN || []).map(function (x) { return x.n; });
  ["TOP10", "RAIN5"].forEach(function (k) {
    var L = ctx[k] || [], nie = L.filter(function (x) { return karty.indexOf(x.n) < 0; }).map(function (x) { return x.n; });
    ok(k + " – każda pozycja ma swoją kartę (" + L.length + ")", L.length > 0 && !nie.length, nie.join(", "));
  });

  var mdir = path.join(ROOT, "miejsca"), strony = fs.existsSync(mdir) ? fs.readdirSync(mdir).filter(function (f) { return /\.html$/.test(f); }) : [];
  var zGoogle = strony.filter(function (f) { return /fonts\.(googleapis|gstatic)\.com/.test(fs.readFileSync(path.join(mdir, f), "utf8")); });
  ok("strony miejsc: jest ich " + strony.length + " (min. 400)", strony.length >= 400);
  ok("strony miejsc bez czcionek z Google", !zGoogle.length, zGoogle.slice(0, 5).join(", "));
  var sm = fs.existsSync(path.join(ROOT, "sitemap.xml")) ? fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8") : "";
  ok("sitemap.xml zawiera strony miejsc", (sm.match(/<loc>/g) || []).length >= strony.length);
}

/* ---------- serwer testowy ---------- */
var MIME = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".ico": "image/x-icon", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
  ".webp": "image/webp", ".avif": "image/avif", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".geojson": "application/json" };
var wersjaZastepcza = null; /* scenariusz 4: serwer podaje sw.js z inną wersją */
function serwer() {
  return new Promise(function (ok, no) {
    var s = http.createServer(function (req, res) {
      var p = decodeURIComponent(req.url.split("?")[0]);
      if (p.endsWith("/")) p += "index.html";
      var f = path.join(ROOT, p);
      if (f.indexOf(ROOT) !== 0 || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end("brak"); }
      var body = fs.readFileSync(f);
      if (p === "/sw.js" && wersjaZastepcza) body = Buffer.from(body.toString("utf8").replace(/V="przewodnik-[0-9a-z]+"/, 'V="przewodnik-' + wersjaZastepcza + '"'));
      res.writeHead(200, { "Content-Type": MIME[path.extname(f).toLowerCase()] || "application/octet-stream", "Cache-Control": "no-store" });
      res.end(body);
    });
    s.on("error", no);
    s.listen(PORT, "localhost", function () { ok(s); });
  });
}

/* ---------- przeglądarka ---------- */
async function nowyKontekst(browser, sw) {
  var ctx = await browser.newContext({ locale: "pl-PL", serviceWorkers: sw ? "allow" : "block", viewport: { width: 412, height: 900 } });
  ctx.obce = {};
  /* wszystko spoza serwera testowego blokujemy – test nie może zależeć od internetu (ani go obciążać) */
  await ctx.route(function (u) { return u.hostname !== "localhost"; }, function (r) {
    var h = new URL(r.request().url()).hostname; ctx.obce[h] = (ctx.obce[h] || 0) + 1;
    if (ctx.zawieszone && ctx.zawieszone.test(h)) return; /* scenariusz 5: odpowiedź nigdy nie przychodzi */
    return r.abort();
  });
  return ctx;
}
function sluchaj(page) {
  var e = [];
  page.on("pageerror", function (x) { e.push(String(x.message || x).slice(0, 200)); });
  return e;
}
async function swGotowy(page) {
  await page.evaluate(function () { return navigator.serviceWorker.ready; });
  if (!(await page.evaluate(function () { return !!navigator.serviceWorker.controller; }))) await page.reload({ waitUntil: "load" });
  await page.waitForFunction(function () { return !!navigator.serviceWorker.controller; }, null, { timeout: 15000 });
}
async function trescJest(page, ms) {
  try {
    await page.waitForFunction(function () {
      var t = document.querySelectorAll("#top10 li").length, r = document.querySelectorAll("#rain5 li").length;
      return t === 10 && r === 5 && document.querySelectorAll(".card").length > 50;
    }, null, { timeout: ms || 10000 });
    return true;
  } catch (e) { return false; }
}

async function s1(browser) {
  naglowek("1. Start");
  var ctx = await nowyKontekst(browser, false), page = await ctx.newPage(), e = sluchaj(page);
  await page.goto(BASE, { waitUntil: "load" });
  ok("treść: 10 miejsc, 5 pewniaków na deszcz, karty", await trescJest(page));
  ok("blok pobytu z „Najbliżej”", await page.evaluate(function () { return !!document.querySelector("#stay ul.near li"); }));
  await page.fill("#gsearch", "zamek");
  ok("wyszukiwarka: „zamek” daje wyniki", await page.waitForFunction(function () { var r = document.getElementById("search-res"); return r && !r.hidden && r.querySelectorAll("a,button,.card,li").length > 0; }, null, { timeout: 5000 }).then(function () { return true; }, function () { return false; }));
  await page.fill("#gsearch", "wifi");
  ok("wyszukiwarka: „wifi” odsyła do pobytu", await page.waitForFunction(function () { return !!document.querySelector("#search-res [data-stayjump]"); }, null, { timeout: 5000 }).then(function () { return true; }, function () { return false; }));
  await page.fill("#gsearch", "");
  for (var lang of ["en", "de", "pl"]) {
    await page.click('.langs button[data-lang="' + lang + '"]');
    await page.waitForTimeout(300);
    ok("język " + lang.toUpperCase() + ": strona przełączona i listy pełne", await page.evaluate(function (l) { return document.documentElement.lang === l && document.querySelectorAll("#top10 li").length === 10; }, lang));
  }
  await page.evaluate(function () { return document.fonts.ready; });
  var fz = await page.evaluate(function () { var z = Array.from(document.fonts).filter(function (f) { return f.status === "loaded"; }).map(function (f) { return f.family.replace(/["']/g, ""); }); return z.indexOf("Plus Jakarta Sans") >= 0 && z.indexOf("Fraunces") >= 0 ? true : Array.from(document.fonts).map(function (f) { return f.family + ":" + f.status; }).join(","); });
  ok("własne czcionki wczytane", fz === true, fz === true ? "" : String(fz).slice(0, 300));
  ok("brak zapytań do Google Fonts", !Object.keys(ctx.obce).some(function (h) { return /fonts\.(googleapis|gstatic)/.test(h); }), Object.keys(ctx.obce).join(", "));
  ok("brak błędów JavaScript", !e.length, e.slice(0, 3).join(" | "));
  await ctx.close();
}

async function s2(browser) {
  naglowek("2. Bez zasięgu po pierwszej wizycie");
  var ctx = await nowyKontekst(browser, true), page = await ctx.newPage(), e = sluchaj(page);
  await page.goto(BASE, { waitUntil: "load" });
  await swGotowy(page);
  await page.waitForTimeout(1500);
  await ctx.setOffline(true);
  await page.reload({ waitUntil: "load" }).catch(function () {});
  ok("przewodnik otwiera się bez sieci", await trescJest(page));
  await page.evaluate(function () { location.hash = "deszcz"; });
  ok("widok „Deszcz” działa bez sieci", await page.waitForFunction(function () { var v = document.getElementById("v-deszcz"); return v && v.classList.contains("on") && v.querySelectorAll(".card").length > 0; }, null, { timeout: 5000 }).then(function () { return true; }, function () { return false; }));
  ok("czcionki z pamięci (bez sieci)", await page.evaluate(function () { return document.fonts.ready.then(function () { return document.fonts.check('16px "Plus Jakarta Sans"'); }); }));
  ok("brak błędów JavaScript", !e.length, e.slice(0, 3).join(" | "));
  await ctx.close();
}

async function s3(browser) {
  naglowek("3. Bez zasięgu po „Zapisz na offline”");
  var ctx = await nowyKontekst(browser, true), page = await ctx.newPage(), e = sluchaj(page);
  await page.goto(BASE, { waitUntil: "load" });
  await swGotowy(page);
  var przycisk = await page.waitForSelector("[data-offsave]", { state: "attached", timeout: 10000 }).then(function () { return true; }, function () { return false; });
  ok("przycisk „Zapisz na offline” jest", przycisk);
  if (przycisk) await page.evaluate(function () { document.querySelector("[data-offsave]").click(); });
  var gotowe = await page.waitForFunction(function () { var el = document.getElementById("offl"); return el && /Gotowe/.test(el.textContent); }, null, { timeout: 120000 }).then(function () { return true; }, function () { return false; });
  ok("komunikat „Gotowe” po zapisie", gotowe);
  var lista = JSON.parse(fs.readFileSync(path.join(ROOT, "offline-lista.json"), "utf8")).pliki;
  var w = await page.evaluate(function () { return caches.open("przewodnik-media").then(function (c) { return c.keys(); }).then(function (k) { return k.length; }); });
  ok("w pamięci telefonu " + w + " z " + lista.length + " plików", w >= lista.length * 0.98);
  await ctx.setOffline(true);
  var probki = [lista.find(function (u) { return /kafle/.test(u); }), lista.find(function (u) { return /^foto\//.test(u); }), lista[lista.length - 1]].filter(Boolean);
  var odczyt = await page.evaluate(function (L) { return Promise.all(L.map(function (u) { return fetch(u).then(function (r) { return r.ok; }, function () { return false; }); })); }, probki);
  ok("kafel mapy i zdjęcia czytają się bez sieci", odczyt.every(Boolean), probki.filter(function (u, i) { return !odczyt[i]; }).join(", "));
  await page.reload({ waitUntil: "load" }).catch(function () {});
  ok("przewodnik otwiera się bez sieci", await trescJest(page));
  ok("brak błędów JavaScript", !e.length, e.slice(0, 3).join(" | "));
  await ctx.close();
}

async function s4(browser) {
  naglowek("4. Aktualizacja wersji");
  var ctx = await nowyKontekst(browser, true), page = await ctx.newPage(), e = sluchaj(page);
  await page.goto(BASE, { waitUntil: "load" });
  await swGotowy(page);
  /* znacznik w trwałej pamięci zdjęć – ma przetrwać aktualizację */
  await page.evaluate(function () { return caches.open("przewodnik-media").then(function (c) { return c.put("/test-znacznik", new Response("x")); }); });
  var przed = await page.evaluate(function () { return caches.keys(); });
  wersjaZastepcza = "99999999test";
  await page.evaluate(function () { return navigator.serviceWorker.getRegistration().then(function (r) { return r.update(); }); });
  var nowa = await page.waitForFunction(function () { return caches.keys().then(function (k) { return k.indexOf("przewodnik-99999999test") >= 0; }); }, null, { timeout: 20000, polling: 500 }).then(function () { return true; }, function () { return false; });
  ok("nowa wersja zainstalowana", nowa);
  await page.waitForTimeout(1500);
  var po = await page.evaluate(function () { return caches.keys(); });
  var stare = przed.filter(function (k) { return /^przewodnik-\d{8}/.test(k); });
  ok("stara pamięć strony usunięta (" + stare.join(", ") + ")", stare.length > 0 && stare.every(function (k) { return po.indexOf(k) < 0; }), po.join(", "));
  ok("zapisane zdjęcia i mapa zostały", await page.evaluate(function () { return caches.open("przewodnik-media").then(function (c) { return c.match("/test-znacznik"); }).then(function (r) { return !!r; }); }));
  await page.reload({ waitUntil: "load" });
  ok("strona działa po aktualizacji", await trescJest(page));
  ok("brak błędów JavaScript", !e.length, e.slice(0, 3).join(" | "));
  wersjaZastepcza = null;
  await ctx.close();
}

async function s5(browser) {
  naglowek("5. Zawieszona baza (Supabase nie odpowiada)");
  var ctx = await nowyKontekst(browser, false); ctx.zawieszone = /supabase\.co$/;
  var page = await ctx.newPage(), e = sluchaj(page), t0 = Date.now();
  await page.goto(BASE, { waitUntil: "domcontentloaded", timeout: 15000 });
  var jest = await trescJest(page, 6000);
  ok("treść widać mimo zawieszonej bazy (" + ((Date.now() - t0) / 1000).toFixed(1) + " s)", jest);
  ok("zapytanie do bazy faktycznie poszło i wisi", !!Object.keys(ctx.obce).filter(function (h) { return /supabase\.co$/.test(h); }).length, Object.keys(ctx.obce).join(", "));
  ok("wyszukiwarka działa", await page.fill("#gsearch", "kajak").then(function () { return page.waitForFunction(function () { var r = document.getElementById("search-res"); return r && !r.hidden; }, null, { timeout: 5000 }); }).then(function () { return true; }, function () { return false; }));
  ok("brak błędów JavaScript", !e.length, e.slice(0, 3).join(" | "));
  await ctx.close().catch(function () {});
}

(async function () {
  kontrolePlikow();
  if (!SZYBKIE) {
    var pw;
    try { pw = require("playwright"); } catch (e) { ok("Playwright dostępny", false, "zainstaluj: npm i playwright && npx playwright install chromium"); }
    if (pw) {
      var srv = await serwer(), browser = await pw.chromium.launch();
      for (var s of [s1, s2, s3, s4, s5]) {
        try { await s(browser); } catch (er) { ok(s.name + " – przerwany", false, String(er.message || er).split("\n")[0]); }
      }
      await browser.close(); srv.close();
    }
  }
  console.log(wyniki.join("\n"));
  console.log(bledy.length ? "\n✗ NIE PRZESZŁO: " + bledy.length + "\n - " + bledy.join("\n - ") : "\n✓ Wszystko przeszło.");
  process.exit(bledy.length ? 1 : 0);
})();
