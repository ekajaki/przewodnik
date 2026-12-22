#!/usr/bin/env node
/* Kontrola linków przewodnika (R-470). Uruchamia ją co miesiąc workflow „Kontrola linków”, ręcznie: node tools/linki.js
   Sprawdza:
   - linki wewnętrzne (strony miejsc, sitemap, index.html) – czy plik istnieje,
   - linki zewnętrzne z dane.js, index.html, i18n*.js, szukaj-dane.js i stron miejsc – czy strona odpowiada
     i czy nie jest stroną zawieszoną, „domeną na sprzedaż”, błędem bazy danych albo „nie znaleziono”.
   Każdy adres sprawdzany do 3 razy (strony gmin i parafii często chwilowo nie odpowiadają).
   Wynik:
   - ZEPSUTE (404/410, brak domeny, strona zawieszona, domena na sprzedaż, błąd bazy danych) → kod wyjścia 1, mail z GitHuba;
   - NIE ODPOWIADA (błąd serwera 5xx, brak odpowiedzi przy 3 próbach) → ostrzeżenie w raporcie, bez maila;
   - BLOKADA (403/412/429, Facebook 400, weryfikacja „czy jesteś człowiekiem”) → tylko ostrzeżenie: zwykle działa w telefonie,
     a blokuje automaty i serwery spoza Polski;
   - raport: linki-raport.md (w GitHubie także w podsumowaniu przebiegu) z nazwą karty przy każdym adresie. */
"use strict";
var fs = require("fs"), path = require("path"), vm = require("vm");
var ROOT = path.resolve(__dirname, ".."), RAPORT = path.join(ROOT, "linki-raport.md");
var UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
var POMIN = /supabase\.co|open-meteo|imgw\.pl\/api|api\/weather|tile|schema\.org|w3\.org|fonts\.(googleapis|gstatic)|mapy\.(cz|com)\/fnc|google\.[a-z.]+\/maps|maps\.google|wa\.me|openstreetmap\.org\/(directions|#)|cdnjs\.cloudflare/;
var ZEPSUTA_TRESC = /strona zawieszona|konto na serwerze zosta[łl]o zablokowane|account (has been )?suspended|domena (jest )?na sprzeda|domain (is )?for sale|this domain (is|may be) (for sale|parked)|b[łl][ąa]d bazy danych|error establishing a database connection|hosting (wygas|zosta[łl] zawieszony)/i;
var NIE_MA_TRESC = /<title[^>]*>[^<]*(404|nie znaleziono|page not found|not found)[^<]*</i;
var BLOKADA_TRESC = /cierpliwo[śs]ci\.\.\.|prosz[ęe] czeka[ćc] na weryfikacj|one moment, please|checking your browser|just a moment|verify you are human/i;

/* ---------- zbieranie ---------- */
var zrodla = {}; /* adres → nazwy kart / pliki */
function dodaj(u, skad) {
  u = u.replace(/&amp;/g, "&").replace(/[.,;)]+$/, "");
  if (/…|\$\{|\{[a-z]|["'+]$/.test(u) || POMIN.test(u)) return;
  try { var p = new URL(u); } catch (e) { return; }
  if (p.hostname === "przewodnik.lupawsko.com") return;
  ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "date_from", "date_to", "nocleg", "lang", "od", "noce"].forEach(function (k) { p.searchParams.delete(k); });
  p.hash = "";
  var k = p.toString();
  (zrodla[k] = zrodla[k] || new Set()).add(skad);
}
var RE = /https?:\/\/[^"'\s<>)\\]+/g;
var ctx = { console: console }; ctx.window = ctx; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "dane.js"), "utf8"), ctx);
Object.keys(ctx).forEach(function (zb) {
  if (zb === "window") return;
  var v = ctx[zb], L = Array.isArray(v) ? v : (v && typeof v === "object" ? Object.values(v) : []);
  L.forEach(function (x) {
    var s; try { s = JSON.stringify(x); } catch (e) { return; }
    (s && s.match(RE) || []).forEach(function (u) { dodaj(u, zb + ": " + (x && (x.n || x.t) || "?")); });
  });
});
["index.html", "i18n.js", "i18n-dane.js", "szukaj-dane.js", "app.js"].forEach(function (f) {
  if (fs.existsSync(path.join(ROOT, f))) (fs.readFileSync(path.join(ROOT, f), "utf8").match(RE) || []).forEach(function (u) { dodaj(u, f); });
});
var MDIR = path.join(ROOT, "miejsca"), strony = fs.readdirSync(MDIR).filter(function (f) { return /\.html$/.test(f); });
strony.forEach(function (f) { (fs.readFileSync(path.join(MDIR, f), "utf8").match(RE) || []).forEach(function (u) { dodaj(u, "miejsca/" + f); }); });

/* ---------- linki wewnętrzne ---------- */
var wew = new Set(), brakWew = [];
strony.map(function (f) { return "miejsca/" + f; }).concat(["index.html", "sitemap.xml"]).forEach(function (f) {
  var t = fs.readFileSync(path.join(ROOT, f), "utf8"), m, re = /(?:href="|src="|<loc>)(?:https:\/\/przewodnik\.lupawsko\.com)?(\/[^"<#?]*)/g;
  while ((m = re.exec(t))) wew.add(m[1] + "\u0000" + f);
});
var spr = {};
wew.forEach(function (w) {
  var p = w.split("\u0000")[0], f = w.split("\u0000")[1];
  if (!(p in spr)) { var d = path.join(ROOT, p); spr[p] = fs.existsSync(d) && (fs.statSync(d).isFile() || fs.existsSync(path.join(d, "index.html"))) || fs.existsSync(d + ".html"); }
  if (!spr[p]) brakWew.push(p + " (w " + f + ")");
});

/* ---------- sprawdzanie zewnętrznych ---------- */
async function raz(u) {
  var ac = new AbortController(), t = setTimeout(function () { ac.abort(); }, 25000);
  try {
    var r = await fetch(u, { redirect: "follow", signal: ac.signal, headers: { "User-Agent": UA, "Accept": "text/html,*/*;q=0.8", "Accept-Language": "pl,en;q=0.8" } });
    var body = "";
    if (/html|text/.test(r.headers.get("content-type") || "")) body = (await r.text()).slice(0, 300000); else r.body && r.body.cancel();
    return { kod: r.status, url: r.url, body: body };
  } catch (e) {
    var c = e.cause && (e.cause.code || e.cause.message) || e.name || String(e);
    return { kod: 0, blad: String(c).slice(0, 80) };
  } finally { clearTimeout(t); }
}
function ocen(r) {
  if (r.kod === 0) return /ENOTFOUND/.test(r.blad) ? ["ZEPSUTE", "domena nie istnieje"] : /HEADERS_OVERFLOW/.test(r.blad) ? ["OK", "(odpowiada, za duże nagłówki dla automatu)"] : ["NIE ODPOWIADA", "brak odpowiedzi (" + r.blad + ")"];
  var tyt = ((r.body.match(/<title[^>]*>([^<]{0,100})/i) || [])[1] || "").trim();
  if (ZEPSUTA_TRESC.test(r.body.slice(0, 60000))) return ["ZEPSUTE", "strona zawieszona / błąd bazy / domena na sprzedaż: „" + tyt + "”"];
  if (r.kod === 404 || r.kod === 410 || (r.kod < 400 && NIE_MA_TRESC.test(r.body))) return ["ZEPSUTE", "nie ma strony (" + r.kod + ") „" + tyt + "”"];
  if (r.kod === 403 || r.kod === 412 || r.kod === 429 || (r.kod === 400 && /facebook\.com/.test(r.url || "")) || BLOKADA_TRESC.test(r.body.slice(0, 20000))) return ["BLOKADA", "blokada automatów (" + r.kod + ")"];
  if (r.kod >= 500) return ["NIE ODPOWIADA", "błąd serwera " + r.kod];
  if (r.kod >= 400) return ["ZEPSUTE", "błąd " + r.kod];
  return ["OK", tyt];
}
async function sprawdz(u) {
  var w;
  for (var i = 0; i < 3; i++) {
    var r = await raz(u); w = ocen(r);
    if (w[0] === "OK") break;
    await new Promise(function (ok) { setTimeout(ok, 3000 * (i + 1)); });
  }
  return w;
}

(async function () {
  var adresy = Object.keys(zrodla).sort(), wynik = {}, i = 0, domeny = {};
  /* jedna domena = jedna kolejka z przerwą, inaczej strony gmin odpowiadają „429 za dużo zapytań” */
  adresy.forEach(function (u) { var h = new URL(u).hostname; (domeny[h] = domeny[h] || []).push(u); });
  var kolejki = Object.values(domeny);
  async function watek() { while (i < kolejki.length) { var K = kolejki[i++]; for (var j = 0; j < K.length; j++) { if (j) await new Promise(function (ok) { setTimeout(ok, 2500); }); wynik[K[j]] = await sprawdz(K[j]); } } }
  await Promise.all([watek(), watek(), watek(), watek(), watek(), watek(), watek(), watek()]);
  var zle = adresy.filter(function (u) { return wynik[u][0] === "ZEPSUTE"; }), cisza = adresy.filter(function (u) { return wynik[u][0] === "NIE ODPOWIADA"; }), blok = adresy.filter(function (u) { return wynik[u][0] === "BLOKADA"; });
  function wiersz(u) { return "| " + u + " | " + wynik[u][1].replace(/\|/g, "/") + " | " + Array.from(zrodla[u]).filter(function (s) { return !/^miejsca\//.test(s); }).concat(Array.from(zrodla[u]).filter(function (s) { return /^miejsca\//.test(s); }).slice(0, 2)).join("; ").replace(/\|/g, "/") + " |"; }
  var d = new Date().toLocaleString("pl-PL", { timeZone: "Europe/Warsaw" });
  var md = ["# Kontrola linków przewodnika — " + d, "",
    "Zewnętrzne: **" + adresy.length + "** · zepsute: **" + zle.length + "** · nie odpowiada: **" + cisza.length + "** · blokada automatów: **" + blok.length + "** · wewnętrzne: **" + Object.keys(spr).length + "**, brakujące: **" + brakWew.length + "**"];
  if (zle.length) { md.push("", "## ✗ Zepsute — do poprawy w dane.js (potem przebudowa stron miejsc)", "", "| Adres | Co się dzieje | Gdzie |", "|---|---|---|"); md.push.apply(md, zle.map(wiersz)); }
  if (brakWew.length) md.push("", "## ✗ Brakujące strony wewnętrzne", "", brakWew.map(function (s) { return "- " + s; }).join("\n"));
  if (cisza.length) { md.push("", "## ⚠ Nie odpowiada (błąd serwera albo brak odpowiedzi przy 3 próbach) — często chwilowe; jeśli wraca co miesiąc, poprawić", "", "| Adres | Co się dzieje | Gdzie |", "|---|---|---|"); md.push.apply(md, cisza.map(wiersz)); }
  if (blok.length) { md.push("", "## ⚠ Blokada automatów — zwykle działa w telefonie; sprawdzić ręcznie, jeśli powtarza się co miesiąc", "", "| Adres | Co się dzieje | Gdzie |", "|---|---|---|"); md.push.apply(md, blok.map(wiersz)); }
  if (!zle.length && !brakWew.length) md.push("", "✓ Brak linków na pewno zepsutych (ostrzeżenia wyżej, jeśli są, sprawdzić przy okazji).");
  var tekst = md.join("\n") + "\n";
  fs.writeFileSync(RAPORT, tekst);
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, tekst);
  console.log(tekst);
  process.exit(zle.length || brakWew.length ? 1 : 0);
})();
