// Prototypy mapy regionu dla przewodnik.lupawsko.com — wspólny kod (S5, audyt 2026-12-08).
// p1.html: styl mapy do chodzenia na danych regionu · p2.html: ciepły styl regionu · p3.html: jedna mapa od regionu po ścieżkę.
// Parametry adresu: l=pl|en|de (język), desen=0|1 (deseń lasu), zrodla=1|2 (P3: jedno archiwum albo dwa źródła), et=0 (bez etykiety),
// kadr=lat,lng,zoomLeaflet (start w zadanym kadrze — do zrzutów).
const BAZA = new URL(".", import.meta.url).href;
const Q = new URLSearchParams(location.search);
export const POLE = [17.58840, 54.27538];                // baza eKajaki = punkt wizytówki Google „ekajaki.pl - Spływy Kajakowe” (decyzja Andrzeja 8.12)
const WIDOK_OKOLICA = [17.47, 54.16, 17.72, 54.385];     // pierwszy widok: Łupawsko i okolice, z Bytowem (decyzja Andrzeja 8.12)
const OKOLICA = [17.436, 54.187, 17.744, 54.367];       // obszar danych szczegółowych 20 × 20 km
// Zasięg kafli regionu na kolejnych poziomach (W, S, E). Północ to morze — domalowujemy je sami aż do POLNOC.
const ZASIEG = { 7: [14.062, 52.483, 19.688], 8: [15.469, 53.331, 19.688], 9: [16.172, 53.749, 18.984], 10: [16.523, 53.749, 18.633], 11: [16.699, 53.853, 18.457], 12: [16.787, 53.904, 18.369] };
const RW = 16.787, RE = 18.369, RS = 53.904, RN = 55.0;  // ramka regionu: zasięg danych poziomu 12 + pas morza na północy
const OTWARCIE = [[16.83, 54.02], [18.01, 54.80]];       // od Ustki po Kościerzynę, od morza po Bytów

const JEZ = (Q.get("l") || "").match(/^(en|de)$/) ? Q.get("l") : "pl";
const TXW = {
  pl: { leg: "Legenda", region: "Cały region", baza: "Baza", okolica: "Okolica", plus: "Przybliż", minus: "Oddal", ja: "Tu jestem", zamknij: "Zamknij", zr: "© OpenStreetMap", rzezba: "rzeźba terenu: GUGiK",
    bazaNapis: "eKajaki · Łupawsko", szukam: "Szukam pozycji…", brakGeo: "Ta przeglądarka nie podaje pozycji.", poza: "Jesteś poza obszarem tej mapy — około {km} km od pola namiotowego.", odmowa: "Telefon nie pozwolił tej stronie odczytać pozycji.", brakPoz: "Nie udało się ustalić pozycji. Spróbuj pod gołym niebem.",
    blad1: "Ta przeglądarka nie potrafi narysować mapy.",
    L: { baza: "Baza eKajaki, Łupawsko", miasto: "miasto", wies: "wieś", eks: "droga ekspresowa", kraj: "droga krajowa", woj: "droga wojewódzka", lok: "droga lokalna", glowna: "droga główna (krajowa, wojewódzka)", lesna: "droga leśna", sciezka: "ścieżka", pomost: "pomost", kolej: "kolej",
      woda: "jezioro, morze", rzeka: "rzeka", las: "las", piasek: "plaża, wydmy", zabud: "zabudowa", pn: "park narodowy", rez: "rezerwat, park krajobrazowy (granica)", granica: "granica gminy, powiatu", rower: "trasa rowerowa z przewodnika", splyw: "spływ kajakowy eKajaki (dotknij linii)", splywK: "Spływ kajakowy eKajaki", rzezba: "cieniowanie rzeźby terenu (tylko 20 km wokół bazy)",
      zobacz: "co zobaczyć", rob: "co robić", jedz: "gdzie zjeść", spij: "nocleg", sklep: "sklep, paliwo", info: "informacja",
      hDrogi: "Drogi", hTeren: "Teren i woda", hMiejsca: "Miejscowości", hPunkty: "Miejsca z przewodnika (od dużego powiększenia)", uw: "Numery na tabliczkach to numery dróg. Miejsca z przewodnika pokazują się dopiero po przybliżeniu okolicy bazy." } },
  en: { leg: "Legend", region: "Whole region", baza: "Base", okolica: "Area", plus: "Zoom in", minus: "Zoom out", ja: "My location", zamknij: "Close", zr: "© OpenStreetMap", rzezba: "terrain: GUGiK",
    bazaNapis: "eKajaki · Łupawsko", szukam: "Finding your location…", brakGeo: "This browser does not provide a location.", poza: "You are outside this map — about {km} km from the campsite.", odmowa: "Your phone did not let this page read your location.", brakPoz: "Could not find your location. Try under open sky.",
    blad1: "This browser cannot draw the map.",
    L: { baza: "eKajaki base, Łupawsko", miasto: "town", wies: "village", eks: "expressway", kraj: "national road", woj: "regional road", lok: "local road", glowna: "main road (national, regional)", lesna: "forest road", sciezka: "path", pomost: "jetty", kolej: "railway",
      woda: "lake, sea", rzeka: "river", las: "forest", piasek: "beach, dunes", zabud: "built-up area", pn: "national park", rez: "nature reserve, landscape park (boundary)", granica: "municipal / county boundary", rower: "cycle route from the guide", splyw: "eKajaki kayak trip (tap the line)", splywK: "eKajaki kayak trip", rzezba: "terrain shading (only 20 km around the base)",
      zobacz: "sights", rob: "things to do", jedz: "food", spij: "accommodation", sklep: "shop, fuel", info: "information",
      hDrogi: "Roads", hTeren: "Land and water", hMiejsca: "Places", hPunkty: "Places from the guide (when zoomed in)", uw: "Numbers on the signs are road numbers. Places from the guide appear only after zooming in near the base." } },
  de: { leg: "Legende", region: "Region", baza: "Basis", okolica: "Umgebung", plus: "Vergrößern", minus: "Verkleinern", ja: "Mein Standort", zamknij: "Schließen", zr: "© OpenStreetMap", rzezba: "Gelände: GUGiK",
    bazaNapis: "eKajaki · Łupawsko", szukam: "Standort wird gesucht…", brakGeo: "Dieser Browser liefert keinen Standort.", poza: "Sie sind außerhalb dieser Karte — etwa {km} km vom Campingplatz entfernt.", odmowa: "Das Telefon hat dieser Seite den Standort nicht erlaubt.", brakPoz: "Der Standort konnte nicht ermittelt werden.",
    blad1: "Dieser Browser kann die Karte nicht darstellen.",
    L: { baza: "eKajaki-Basis, Łupawsko", miasto: "Stadt", wies: "Dorf", eks: "Schnellstraße", kraj: "Landesstraße", woj: "Woiwodschaftsstraße", lok: "Nebenstraße", glowna: "Hauptstraße", lesna: "Waldweg", sciezka: "Pfad", pomost: "Steg", kolej: "Eisenbahn",
      woda: "See, Meer", rzeka: "Fluss", las: "Wald", piasek: "Strand, Dünen", zabud: "Bebauung", pn: "Nationalpark", rez: "Naturschutzgebiet, Landschaftspark (Grenze)", granica: "Gemeinde- / Kreisgrenze", rower: "Radroute aus dem Reiseführer", splyw: "Kajaktour von eKajaki (Linie antippen)", splywK: "Kajaktour von eKajaki", rzezba: "Geländeschummerung (nur 20 km um die Basis)",
      zobacz: "Sehenswertes", rob: "Aktivitäten", jedz: "Essen", spij: "Unterkunft", sklep: "Laden, Tanken", info: "Information",
      hDrogi: "Straßen", hTeren: "Gelände und Wasser", hMiejsca: "Orte", hPunkty: "Orte aus dem Reiseführer (erst beim Heranzoomen)", uw: "Die Zahlen auf den Schildern sind Straßennummern. Orte aus dem Reiseführer erscheinen erst nach dem Heranzoomen." } }
};
const TX = TXW[JEZ];

// ───────────────────────────── kolory ciepłego stylu (z próbek obecnego rysunku: ląd #e8e0c8–#f0e8d0, las #d0d8a8, woda #88c0d8, tabliczka #e07850)
const K = {
  lad: "#f1e8d2", morze: "#93c6dc", woda: "#93c6dc", brzeg: "#5d9cbf", rzeka: "#5d9cbf",
  las: "#cddaa8", lasDes: "#93ab70", laka: "#e3e6c1", bagno: "#d9e4cd", piasek: "#f6e5a6", zabud: "#e5d6bb", budynek: "#c7b393",
  pn: "#4f8a3c",
  eks: "#e9805a", eksO: "#9c4027", gl: "#f2ae63", glO: "#a96a2c", woj: "#f7dc86", wojO: "#b08f3e", pow: "#fffaf0", powO: "#b3a283", lok: "#ffffff", lokO: "#c9bca3",
  lesna: "#8a5a2b", kolej: "#7b7167",
  napis: "#2b2118", obw: "#fbf6e6", napisWoda: "#245f93", obwWoda: "#e6f3f9", napisPark: "#3b6a2c", przys: "#5a4c3c",
  tabl: "#d9603f", tablO: "#fff6e3"
};

// ───────────────────────────── obrazki rysowane w przeglądarce (tabliczki, kropki, deseń lasu) — bez dodatkowych plików
function plotno(w, h, r, rys) {
  const c = document.createElement("canvas"); c.width = Math.round(w * r); c.height = Math.round(h * r);
  const g = c.getContext("2d"); g.scale(r, r); rys(g);
  return g.getImageData(0, 0, c.width, c.height);
}
function zaokr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
const R = 3;
function tarcza(tlo, obrys) {
  const w = 22, h = 18;
  const d = plotno(w, h, R, (g) => { zaokr(g, 1, 1, w - 2, h - 2, 4); g.fillStyle = tlo; g.fill(); g.lineWidth = 1.4; g.strokeStyle = obrys; g.stroke(); });
  return [d, { pixelRatio: R, stretchX: [[6 * R, 16 * R]], stretchY: [[6 * R, 12 * R]], content: [5 * R, 3 * R, 17 * R, 15 * R] }];
}
const OBRAZY = {
  "tarcza-S": () => tarcza("#c8102e", "#ffffff"),          // ekspresowa / autostrada: biały numer na czerwonym
  "tarcza-K": () => tarcza("#c8102e", "#ffffff"),          // krajowa: jak na znakach drogowych
  "tarcza-W": () => tarcza("#ffd200", "#1c1a16"),          // wojewódzka: czarny numer na żółtym
  "tabliczka": () => {                                       // tabliczka bazy z dzióbkiem — nawiązanie do czerwonej tabliczki z rysunku
    const w = 60, h = 34;
    const d = plotno(w, h, R, (g) => {
      g.beginPath(); g.moveTo(w / 2 - 7, 25); g.lineTo(w / 2, 33); g.lineTo(w / 2 + 7, 25); g.closePath(); g.fillStyle = K.tablO; g.fill();
      zaokr(g, 1, 1, w - 2, 26, 7); g.fillStyle = K.tablO; g.fill();
      zaokr(g, 3, 3, w - 6, 22, 5); g.fillStyle = K.tabl; g.fill();
      g.beginPath(); g.moveTo(w / 2 - 4.5, 24.5); g.lineTo(w / 2, 29.5); g.lineTo(w / 2 + 4.5, 24.5); g.closePath(); g.fillStyle = K.tabl; g.fill();
    });
    return [d, { pixelRatio: R, stretchX: [[9 * R, 21 * R], [39 * R, 51 * R]], stretchY: [[9 * R, 19 * R]], content: [9 * R, 6 * R, 51 * R, 22 * R] }];
  },
  "baza-zolta": () => [plotno(28, 28, R, (g) => { g.beginPath(); g.arc(14, 14, 10.5, 0, 7); g.fillStyle = "#f2c230"; g.fill(); g.lineWidth = 3; g.strokeStyle = "#10294f"; g.stroke(); }), { pixelRatio: R }],
  "baza-kropka": () => [plotno(16, 16, R, (g) => { g.beginPath(); g.arc(8, 8, 6.5, 0, 7); g.fillStyle = K.tablO; g.fill(); g.beginPath(); g.arc(8, 8, 4.6, 0, 7); g.fillStyle = K.tabl; g.fill(); }), { pixelRatio: R }],
  "kropka-miasto": () => [plotno(14, 14, R, (g) => { g.beginPath(); g.arc(7, 7, 5.2, 0, 7); g.fillStyle = K.obw; g.fill(); g.lineWidth = 2; g.strokeStyle = K.napis; g.stroke(); g.beginPath(); g.arc(7, 7, 1.7, 0, 7); g.fillStyle = K.napis; g.fill(); }), { pixelRatio: R }],
  "kropka-miasteczko": () => [plotno(12, 12, R, (g) => { g.beginPath(); g.arc(6, 6, 4, 0, 7); g.fillStyle = K.obw; g.fill(); g.lineWidth = 1.8; g.strokeStyle = K.napis; g.stroke(); }), { pixelRatio: R }],
  "kropka-wies": () => [plotno(8, 8, R, (g) => { g.beginPath(); g.arc(4, 4, 3.2, 0, 7); g.fillStyle = K.obw; g.fill(); g.beginPath(); g.arc(4, 4, 2.1, 0, 7); g.fillStyle = K.napis; g.fill(); }), { pixelRatio: R }],
  "las": () => {                                             // deseń lasu: rzadkie drzewka w kolorze o ton ciemniejszym od lasu
    const s = 44;
    const drzewko = (g, x, y, k) => { g.fillStyle = K.lasDes; g.beginPath(); g.moveTo(x, y - 6.5 * k); g.lineTo(x + 3.6 * k, y); g.lineTo(x - 3.6 * k, y); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x, y - 9.5 * k); g.lineTo(x + 2.6 * k, y - 4 * k); g.lineTo(x - 2.6 * k, y - 4 * k); g.closePath(); g.fill(); g.fillRect(x - 0.6 * k, y, 1.2 * k, 2 * k); };
    const lisc = (g, x, y, k) => { g.fillStyle = K.lasDes; g.beginPath(); g.arc(x, y - 5 * k, 3.4 * k, 0, 7); g.fill(); g.fillRect(x - 0.6 * k, y - 2 * k, 1.2 * k, 3.6 * k); };
    return [plotno(s, s, R, (g) => { g.globalAlpha = 0.5; drzewko(g, 9, 14, 0.9); lisc(g, 31, 13, 0.9); drzewko(g, 33, 36, 0.9); lisc(g, 11, 37, 0.9); }), { pixelRatio: R }];
  }
};

// ───────────────────────────── STYL 1: mapa do chodzenia (bez zmian względem mapa-proba/index.html, tylko źródło i język jako parametry)
function stylChodzenia(o) {
  const { layers, namedFlavor } = window.basemaps;
  const f = Object.assign({}, namedFlavor("light"), {
    background: "#f4f1e8", earth: "#f4f1e8", water: "#a9d3ee",
    wood_a: "#cfe6c3", wood_b: "#c3dfb6", park_a: "#cfe6c3", park_b: "#c3dfb6", scrub_a: "#dcebcf", scrub_b: "#d3e6c4",
    buildings: "#d9cfc0", minor_a: "#ffffff", minor_b: "#ffffff", minor_casing: "#c9c2b4", minor_service: "#ffffff", minor_service_casing: "#cfc8ba",
    major: "#ffe9a8", major_casing_late: "#d6b65a", major_casing_early: "#d6b65a", pier: "#5b4636"
  });
  const SZER = (a, b) => ["interpolate", ["exponential", 1.5], ["zoom"], 12, a, 18, b];
  const S = o.src;
  const wlasne = [
    { id: "lesne_tlo", type: "line", source: S, "source-layer": "roads", minzoom: 12, filter: ["all", ["==", "kind", "path"], ["==", "kind_detail", "track"]],
      layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": SZER(1.6, 9), "line-opacity": .85 } },
    { id: "lesne", type: "line", source: S, "source-layer": "roads", minzoom: 12, filter: ["all", ["==", "kind", "path"], ["==", "kind_detail", "track"]],
      layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#8a5a2b", "line-width": SZER(.8, 5) } },
    { id: "sciezki_tlo", type: "line", source: S, "source-layer": "roads", minzoom: 13, filter: ["all", ["in", "kind", "path", "other"], ["!in", "kind_detail", "track", "pier", "sidewalk"]],
      paint: { "line-color": "#ffffff", "line-width": SZER(1.4, 7), "line-opacity": .8 } },
    { id: "sciezki", type: "line", source: S, "source-layer": "roads", minzoom: 13, filter: ["all", ["in", "kind", "path", "other"], ["!in", "kind_detail", "track", "pier", "sidewalk"]],
      paint: { "line-color": "#8a5a2b", "line-width": SZER(.7, 3.5), "line-dasharray": [2.2, 1.6] } },
    { id: "chodniki", type: "line", source: S, "source-layer": "roads", minzoom: 15, filter: ["==", "kind_detail", "sidewalk"], paint: { "line-color": "#b9b2a4", "line-width": SZER(.4, 2) } }
  ];
  const styl = [];
  for (const l of layers(S, f, { lang: "pl" })) {
    if (l.id === "roads_other") { styl.push(...wlasne); continue; }
    if (l.id === "landuse_park") {
      l.paint["fill-color"] = ["case", ["in", ["get", "kind"], ["literal", ["protected_area", "national_park", "nature_reserve"]]], "rgba(0,0,0,0)",
        ["in", ["get", "kind"], ["literal", ["forest", "wood"]]], "#c3dfb6", ["in", ["get", "kind"], ["literal", ["scrub", "grassland", "grass", "park", "cemetery"]]], "#dcebcf", ["==", ["get", "kind"], "sand"], "#efe6c8", "#e9e5d8"];
      styl.push(l);
      styl.push({ id: "rezerwaty", type: "line", source: S, "source-layer": "landuse", minzoom: 11, filter: ["==", "kind", "nature_reserve"],
        paint: { "line-color": "#2f7d4f", "line-width": 1.6, "line-dasharray": [3, 2], "line-opacity": .8 } });
      continue;
    }
    if (l.id === "water" && o.cien && !styl.some((x) => x.id === "cien")) styl.push({ id: "cien", type: "raster", source: "cien", paint: { "raster-opacity": o.cienKrycie || ["interpolate", ["linear"], ["zoom"], 12, .85, 16, .5], "raster-fade-duration": 0 } });
    if (l.id === "buildings") l.paint = { "fill-color": "#b9a98f", "fill-opacity": .9 };
    if (l.id === "roads_pier") l.paint["line-width"] = SZER(1, 7);
    if (l.id === "roads_labels_minor") l.minzoom = 14;
    // Mapa regionu: kafle poziomów 7–8 niosą podpisy z obwodu kaliningradzkiego pisane cyrylicą; styl prosiłby dla nich o plik krojów,
    // którego w przewodniku nie ma (odpowiedź 404). Pomijamy je — to jedyna zmiana względem stylu mapy do chodzenia.
    if (o.region && l.type === "symbol" && l.filter) l.filter = (typeof l.filter[1] === "string" || l.filter[0] === "in") && !Array.isArray(l.filter[1]) ? ["all", l.filter, ["!has", "script"], ["!has", "script2"], ["!has", "script3"]] : ["all", l.filter, ["!", ["any", ["has", "script"], ["has", "script2"], ["has", "script3"]]]];
    styl.push(l);
  }
  return styl;
}

// ───────────────────────────── STYL 2: ciepły styl regionu (własny, treść dobrana do powiększenia, napisy o stałej wielkości ≥ 12 px)
// Powiększenia w komentarzach: skala MapLibre (Leaflet = MapLibre + 1).
function stylCieply(o) {
  const S = o.src, P = o.pref || "", DOD = "dod";
  const PRZES = 1;                                      // dane poziomu n pojawiają się przy powiększeniu n (kafel wektorowy w MapLibre ma zawsze 512 px — sprawdzone, 256 odrzuca)
  const Z = (n) => n + PRZES;
  const lw = (a) => ["interpolate", ["exponential", 1.5], ["zoom"], 7.5, a[0], 10, a[1], 12, a[2], 14, a[3], 16, a[4], 18, a[5]];
  const ob = (a) => lw(a.map((v) => v + (v < 2 ? 1.1 : v < 4 ? 1.5 : 2)));
  const POLY = ["==", ["geometry-type"], "Polygon"], LINIA = ["==", ["geometry-type"], "LineString"];
  const kind = (...k) => ["in", ["get", "kind"], ["literal", k]];
  const det = (...k) => ["in", ["get", "kind_detail"], ["literal", k]];
  const L = [], NAP = [];
  const d = (l) => { l.id = P + l.id; if (o.minzoom && !(l.minzoom > o.minzoom)) l.minzoom = o.minzoom; return l; };
  const w = (id, typ, warstwa, filter, paint, layout, extra) => { const l = Object.assign({ id, type: typ, source: S, "source-layer": warstwa, paint }, extra || {}); if (filter) l.filter = filter; if (layout) l.layout = layout; L.push(d(l)); };

  if (!o.bezTla) {
    L.push({ id: P + "tlo", type: "background", paint: { "background-color": K.lad } });
    L.push({ id: P + "morze_tlo", type: "fill", source: DOD, filter: ["==", ["get", "t"], "morze_tlo"], paint: { "fill-color": K.morze } });
  }
  w("lad", "fill", "earth", ["all", POLY, kind("earth")], { "fill-color": K.lad });
  // użytkowanie: spokojnie — las, piasek, zabudowa; łąki i mokradła dopiero z bliska
  w("zabudowa", "fill", "landuse", kind("residential", "industrial", "commercial", "retail", "school", "hospital", "university", "college", "kindergarten", "railway"), { "fill-color": K.zabud, "fill-opacity": ["interpolate", ["linear"], ["zoom"], 7.5, .55, 11, .8, 14, .5] }, null, null);
  w("laki", "fill", "landuse", kind("meadow", "grassland", "grass", "scrub", "park", "cemetery", "allotments", "garden", "village_green", "recreation_ground", "golf_course", "pitch", "playground"), { "fill-color": K.laka, "fill-opacity": .8 }, null, { minzoom: Z(10) });
  w("bagna", "fill", "landuse", kind("wetland"), { "fill-color": K.bagno }, null, { minzoom: Z(9) });
  w("lasy", "fill", "landuse", kind("forest", "wood"), { "fill-color": K.las });
  if (o.desen) w("lasy_desen", "fill", "landuse", kind("forest", "wood"), { "fill-pattern": "las", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 8, 0, 8.6, .9, 14, .9, 15.5, .5] }, null, { minzoom: 8 });
  w("piasek", "fill", "landuse", kind("sand", "beach"), { "fill-color": K.piasek });
  // park narodowy: delikatne tło + pas wzdłuż granicy; rezerwaty i parki krajobrazowe: tylko linia
  w("pn_tlo", "fill", "landuse", kind("national_park"), { "fill-color": "#9fca6e", "fill-opacity": .3 });
  w("pn_obrys", "line", "landuse", kind("national_park"), { "line-color": K.pn, "line-width": ["interpolate", ["linear"], ["zoom"], 7.5, 1, 12, 1.6], "line-opacity": .85 });
  if (o.cien) L.push({ id: P + "cien", type: "raster", source: "cien", minzoom: 11, paint: { "raster-opacity": ["interpolate", ["linear"], ["zoom"], 11, 0, 12, .6, 16, .45], "raster-fade-duration": 0 } });
  const GLOWNE = ["Łupawa", "Słupia", "Łeba", "Wieprza", "Wda", "Brda", "Radunia", "Reda", "Bukowina", "Skotawa", "Bytowa", "Kamienica"];
  L.push({ id: P + "rzeki_dod", type: "line", source: DOD, maxzoom: Z(8), filter: ["==", ["get", "t"], "rzeka"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": K.rzeka, "line-width": 1.2 } });
  w("rzeki", "line", "water", ["all", LINIA, kind("river", "canal", "stream")], { "line-color": K.rzeka, "line-width": ["interpolate", ["exponential", 1.4], ["zoom"], 9, ["match", ["get", "name"], GLOWNE, 1.3, .6], 12, ["match", ["get", "name"], GLOWNE, 2.4, 1.2], 16, ["match", ["get", "name"], GLOWNE, 6, 3]] }, { "line-cap": "round", "line-join": "round" }, { minzoom: Z(8) });
  w("woda", "fill", "water", POLY, { "fill-color": K.woda });
  w("rezerwaty", "line", "landuse", kind("nature_reserve"), { "line-color": K.pn, "line-width": 1.3, "line-dasharray": [3, 2], "line-opacity": .75 }, null, { minzoom: Z(9.5) });
  w("budynki", "fill", "buildings", null, { "fill-color": K.budynek, "fill-opacity": .9 }, null, { minzoom: 12.5 });
  // kolej pod drogami
  w("kolej", "line", "roads", ["all", kind("rail"), det("rail")], { "line-color": K.kolej, "line-width": ["interpolate", ["linear"], ["zoom"], 9, 1.4, 14, 2.6] }, null, { minzoom: Z(10) });
  w("kolej_kreski", "line", "roads", ["all", kind("rail"), det("rail")], { "line-color": "#ffffff", "line-width": ["interpolate", ["linear"], ["zoom"], 9, .7, 14, 1.4], "line-dasharray": [4, 4] }, null, { minzoom: Z(10) });
  // drogi leśne i ścieżki — jak w mapie do chodzenia (te same kolory, żeby obie mapy mówiły tym samym językiem)
  const SZ12 = (a, b) => ["interpolate", ["exponential", 1.5], ["zoom"], 12, a, 18, b];
  const LESNE = ["all", kind("path"), det("track")], SCIEZKI = ["all", kind("path", "other"), ["!", det("track", "pier", "sidewalk")]];
  w("lesne_tlo", "line", "roads", LESNE, { "line-color": "#ffffff", "line-width": SZ12(1.6, 9), "line-opacity": ["interpolate", ["linear"], ["zoom"], 11.3, 0, 12, .85] }, { "line-cap": "round", "line-join": "round" }, { minzoom: Math.max(Z(11), 11.3) });
  w("lesne", "line", "roads", LESNE, { "line-color": K.lesna, "line-width": SZ12(.8, 5), "line-opacity": ["interpolate", ["linear"], ["zoom"], 11.3, .55, 12, 1] }, { "line-cap": "round", "line-join": "round" }, { minzoom: Math.max(Z(11), 11.3) });
  w("sciezki_tlo", "line", "roads", SCIEZKI, { "line-color": "#ffffff", "line-width": SZ12(1.4, 7), "line-opacity": .8 }, null, { minzoom: 13 });
  w("sciezki", "line", "roads", SCIEZKI, { "line-color": K.lesna, "line-width": SZ12(.7, 3.5), "line-dasharray": [2.2, 1.6] }, null, { minzoom: 13 });
  w("chodniki", "line", "roads", det("sidewalk"), { "line-color": "#b9b2a4", "line-width": SZ12(.4, 2) }, null, { minzoom: 15 });
  w("pomosty", "line", "roads", det("pier"), { "line-color": "#5b4636", "line-width": SZ12(1, 7) }, null, { minzoom: 12 });
  // drogi: najpierw wszystkie obrysy, potem wypełnienia (od najniższej klasy)
  const KL = [
    ["lok", ["all", kind("minor_road"), ["!", det("service")]], [0, .5, 1.1, 2.4, 5, 10], K.lok, K.lokO, Z(11)],
    ["pow", ["all", kind("major_road"), det("tertiary", "tertiary_link")], [.7, 1.1, 1.8, 3.2, 6, 12], K.pow, K.powO, 9],
    ["woj", ["all", kind("major_road"), det("secondary", "secondary_link")], [1.2, 1.8, 2.6, 4.2, 7, 14], K.woj, K.wojO, Z(8)],
    ["gl", ["all", kind("major_road"), det("trunk", "primary", "trunk_link", "primary_link")], [1.7, 2.3, 3.1, 5, 8, 16], K.gl, K.glO, 0],
    ["eks", kind("highway"), [2.1, 2.7, 3.5, 5.5, 9, 18], K.eks, K.eksO, 0]
  ];
  const kon = { "line-cap": "round", "line-join": "round" };
  L.push({ id: P + "drogi_dod_obrys", type: "line", source: DOD, maxzoom: Z(8), filter: ["all", ["==", ["get", "t"], "droga"], ["==", ["get", "k"], "W"]], layout: kon, paint: { "line-color": K.wojO, "line-width": ob(KL[2][2]) } });
  w("serwis", "line", "roads", ["all", kind("minor_road"), det("service")], { "line-color": K.lokO, "line-width": SZ12(.5, 5) }, kon, { minzoom: 13 });
  for (const [id, fil, sz, , kolO, mz] of KL) w("drogi_" + id + "_obrys", "line", "roads", fil, { "line-color": kolO, "line-width": ob(sz) }, kon, mz ? { minzoom: mz } : null);
  L.push({ id: P + "drogi_dod", type: "line", source: DOD, maxzoom: Z(8), filter: ["all", ["==", ["get", "t"], "droga"], ["==", ["get", "k"], "W"]], layout: kon, paint: { "line-color": K.woj, "line-width": lw(KL[2][2]) } });
  for (const [id, fil, sz, kol, , mz] of KL) w("drogi_" + id, "line", "roads", fil, { "line-color": kol, "line-width": lw(sz) }, kon, mz ? { minzoom: mz } : null);

  // ── napisy (kolejność: od najmniej ważnych; warstwy późniejsze mają pierwszeństwo przy układaniu)
  // Uwaga: próg powiększenia w FILTRZE liczy się na poziomie kafla (liczba całkowita: 9 znaczy „od powiększenia 9,0”);
  // próg ułamkowy działa tylko w „minzoom” warstwy. Dlatego rangi nakładki (r) mają progi całkowite.
  const de2 = (font) => ["case", ["all", ["has", "name:de"], ["!=", ["get", "name:de"], ["get", "name"]]],
    ["format", ["get", "name"], {}, "\n", {}, ["get", "name:de"], { "font-scale": .86, "text-font": ["literal", [font]] }], ["get", "name"]];
  const NAZWA = (font) => JEZ === "de" ? de2(font) : ["get", "name"];
  const NAZWA1 = JEZ === "pl" ? ["get", "name"] : ["coalesce", ["get", "name:" + JEZ], ["get", "name"]];
  const NDOD = JEZ === "pl" ? ["get", "n"] : ["coalesce", ["get", "n_" + JEZ], ["get", "n"]];
  const halo = (kol, obw, sz) => ({ "text-color": kol, "text-halo-color": obw, "text-halo-width": sz || 1.8, "text-halo-blur": .2 });
  const n = (id, zrodloWarstwa, filter, layout, paint, extra) => { const l = Object.assign({ id, type: "symbol", source: zrodloWarstwa ? S : DOD, layout, paint }, extra || {}); if (zrodloWarstwa) l["source-layer"] = zrodloWarstwa; if (filter) l.filter = filter; NAP.push(zrodloWarstwa ? d(l) : Object.assign(l, { id: P + id })); };
  const MOJE_JEZ = ["Łebsko", "Gardno", "Jasień", "Wdzydze", "Jezioro Żarnowieckie", "Sarbsko", "Jezioro Raduńskie Dolne", "Jezioro Raduńskie Górne", "Mausz", "Jezioro Gowidlińskie", "Jezioro Bobięcińskie Wielkie"];

  n("rzeki_nazwy", "water", ["all", LINIA, kind("river", "canal", "stream"), ["has", "name"]],
    { "symbol-placement": "line", "symbol-spacing": 300, "text-field": ["get", "name"], "text-font": ["Lora Medium Italic"], "text-size": 13.5, "text-letter-spacing": .06, "text-max-angle": 40, "text-padding": 4 },
    halo(K.napisWoda, K.obw, 1.6), { minzoom: 13 });
  n("rezerwaty_nazwy", "pois", ["all", kind("nature_reserve", "protected_area"), [">=", ["get", "min_zoom"], 12], ["has", "name"]],
    { "text-field": NAZWA1, "text-font": ["Lora Medium Italic"], "text-size": 12.5, "text-max-width": 8, "text-padding": 6, "symbol-sort-key": ["get", "min_zoom"] },
    halo(K.napisPark, K.obw, 1.6), { minzoom: Z(11) });
  const JEZN = JEZ === "pl" ? ["case", ["==", ["slice", ["get", "name"], 0, 8], "Jezioro "], ["concat", "Jez. ", ["slice", ["get", "name"], 8]], ["get", "name"]] : NAZWA1;
  const KONIEC = (pole, t) => ["==", ["slice", pole, ["max", 0, ["-", ["length", pole], t.length]]], t];
  const TYLKO_DE = ["any", KONIEC(["get", "name"], "see"), KONIEC(["get", "name"], "teich")];   // w danych OSM kilka jeziorek ma w polu „name” nazwę niemiecką
  n("jeziora_nazwy", "pois", ["all", kind("water"), ["has", "name"], ["!", ["in", ["get", "name"], ["literal", MOJE_JEZ]]], ...(JEZ === "de" ? [] : [["!", TYLKO_DE]])],
    { "text-field": JEZN, "text-font": ["Lora Medium Italic"], "text-size": ["interpolate", ["linear"], ["zoom"], 10, 12.5, 14, 14], "text-max-width": 6, "text-padding": 5, "symbol-sort-key": ["get", "min_zoom"] },
    halo(K.napisWoda, K.obwWoda, 1.5), { minzoom: Z(10) });
  n("przysiolki", "places", ["all", kind("locality"), det("hamlet", "isolated_dwelling", "locality")],
    { "text-field": ["get", "name"], "text-font": ["Lora Medium"], "text-size": ["interpolate", ["linear"], ["zoom"], 11.5, 12, 15, 13.5], "text-max-width": 7, "text-padding": 4 },
    halo(K.przys, K.obw, 1.6), { minzoom: 11.6 });
  n("dzielnice", "places", kind("neighbourhood", "macrohood"),
    { "text-field": ["get", "name"], "text-font": ["Lora Medium"], "text-size": 12.5, "text-max-width": 7, "text-padding": 4, "text-letter-spacing": .04 },
    halo(K.przys, K.obw, 1.6), { minzoom: 12.5 });
  const GMINY = ["literal", o.gminy || []];
  // wsie przy bazie i nad jeziorem: przy ciasnocie wygrywają z sąsiadami (audyt 8.12: „Soszyca” przegrywała ze „Strugą”, wieś Jasień znikała)
  const PIERWSZE = ["Jasień", "Soszyca", "Łupawsko"];
  const WIES_W = ["any", ["in", ["get", "name"], GMINY], [">=", ["coalesce", ["get", "population_rank"], 0], 5]];   // siedziby gmin i duże wsie
  const kropka = (ikona, promien) => ({ "icon-image": ikona, "icon-allow-overlap": false, "text-variable-anchor": ["left", "right", "top", "bottom", "top-left", "bottom-left"], "text-radial-offset": promien, "text-justify": "auto" });
  n("wsie", "places", ["all", kind("locality"), det("village"), ["!", WIES_W]],
    Object.assign({ "text-field": ["get", "name"], "text-font": ["Lora Medium"], "text-size": ["interpolate", ["linear"], ["zoom"], 10, 12.5, 13, 14.5], "text-max-width": 7, "text-padding": 5, "symbol-sort-key": ["case", ["in", ["get", "name"], ["literal", PIERWSZE]], 0, 1] }, kropka("kropka-wies", .45)),
    halo(K.napis, K.obw), { minzoom: 10 });
  // nazwy rzek z nakładki stoją NAD zwykłymi wsiami w kolejności układania: wsie leżą nad rzekami i inaczej zawsze by wygrywały (sprawdzone: przy 11–13 nie zostawał żaden podpis rzeki)
  n("rzeki_nazwy_dod", null, ["all", ["==", ["get", "t"], "rzeka_n"], ["any", ["==", ["get", "r"], 1], ["all", ["<=", ["get", "r"], 3], [">=", ["zoom"], 10]], ["all", ["==", ["get", "r"], 4], [">=", ["zoom"], 11]], [">=", ["zoom"], 12]]],
    { "text-field": ["get", "n"], "text-font": ["Lora Medium Italic"], "text-size": ["interpolate", ["linear"], ["zoom"], 8, 12.5, 12, 14], "text-letter-spacing": .08, "text-rotate": ["get", "kat"], "text-rotation-alignment": "map", "text-padding": 6, "symbol-sort-key": ["get", "r"] },
    halo(K.napisWoda, K.obw, 1.7), { maxzoom: 13 });
  // numery dróg: z kafli od poziomu, na którym dane je mają; niżej z nakładki
  const ST = ["get", "shield_text"];
  const tarczaIk = (pole) => ["case", ["in", ["slice", pole, 0, 1], ["literal", ["A", "S"]]], "tarcza-S", ["<=", ["length", pole], 2], "tarcza-K", "tarcza-W"];
  const tarczaLay = (pole, odst) => ({ "symbol-placement": "line", "symbol-spacing": odst, "icon-image": tarczaIk(pole), "icon-text-fit": "both", "icon-text-fit-padding": [1.5, 4, 1.5, 4], "icon-rotation-alignment": "viewport", "text-rotation-alignment": "viewport",
    "text-field": pole, "text-font": ["Noto Sans Medium"], "text-size": 12, "text-padding": 10, "icon-padding": 10 });
  const tarczaPaint = (pole) => ({ "text-color": ["case", ["all", [">=", ["length", pole], 3], ["!", ["in", ["slice", pole, 0, 1], ["literal", ["A", "S"]]]]], "#1c1a16", "#ffffff"] });
  n("drogi_numery", "roads", ["all", kind("highway", "major_road"), ["has", "shield_text"], ["!", ["has", "is_link"]], ["<=", ["length", ST], 4]], tarczaLay(ST, 260), tarczaPaint(ST), { minzoom: Z(10) });
  n("drogi_numery_dod", null, ["all", ["==", ["get", "t"], "droga"], ["any", [">=", ["zoom"], 9], ["!=", ["get", "k"], "W"], ["in", ["get", "ref"], ["literal", ["210", "211", "212", "213", "214", "228", "209", "235"]]]]],
    tarczaLay(["get", "ref"], 230), tarczaPaint(["get", "ref"]), { maxzoom: Z(10) });
  n("ulice", "roads", ["all", kind("minor_road", "major_road"), ["has", "name"]],
    { "symbol-placement": "line", "text-field": ["get", "name"], "text-font": ["Noto Sans Regular"], "text-size": 12, "text-padding": 4 }, halo("#5a4c3c", "#ffffff", 1.4), { minzoom: 14 });
  n("wsie_wazne", "places", ["all", kind("locality"), det("village"), WIES_W],
    Object.assign({ "text-field": ["get", "name"], "text-font": ["Lora Bold"], "text-size": ["interpolate", ["linear"], ["zoom"], 9, 12.5, 13, 15], "text-max-width": 7, "text-padding": 5 }, kropka("kropka-wies", .45)),
    halo(K.napis, K.obw), { minzoom: Z(9) });
  n("parki_nazwy", null, ["all", ["==", ["get", "t"], "park"], ["any", ["==", ["get", "r"], 1], [">=", ["zoom"], 9]]],
    { "text-field": NDOD, "text-font": ["Lora Medium Italic"], "text-size": ["interpolate", ["linear"], ["zoom"], 8, 13, 12, 15], "text-max-width": 9, "text-letter-spacing": .03, "text-padding": 6, "symbol-sort-key": ["get", "r"] },
    halo(K.napisPark, K.obw, 1.8));
  n("jeziora_dod", null, ["all", ["==", ["get", "t"], "jezioro"], ["any", ["==", ["get", "r"], 1], [">=", ["zoom"], 9]]],
    { "text-field": NDOD, "text-font": ["Lora Medium Italic"], "text-size": ["interpolate", ["linear"], ["zoom"], 8, 12.5, 12, 15], "text-max-width": 5, "text-padding": 4, "symbol-sort-key": ["get", "r"], "text-variable-anchor": ["center", "top", "bottom", "left", "right"], "text-radial-offset": .9 },
    halo(K.napisWoda, K.obwWoda, 1.6));
  const KOTWY = ["case", ["==", ["get", "kot"], "bottom"], ["literal", ["bottom", [0, -.45], "right", [-.45, 0], "left", [.45, 0], "top", [0, .45]]], ["literal", ["left", [.45, 0], "right", [-.45, 0], "top", [0, .45], "bottom", [0, -.45]]]];
  n("wsie_dod", null, ["all", ["==", ["get", "t"], "wies"], ["any", ["==", ["get", "r"], 1], [">=", ["zoom"], 9]]],
    { "icon-image": "kropka-wies", "text-field": ["get", "n"], "text-font": ["Lora Bold"], "text-size": 12.5, "text-max-width": 7, "text-padding": 4, "text-variable-anchor-offset": KOTWY, "text-justify": "auto", "symbol-sort-key": ["get", "r"] },
    halo(K.napis, K.obw), { maxzoom: Z(9) });
  n("morze_nazwa", null, ["all", ["==", ["get", "t"], "morze"], ["any", ["==", ["get", "r"], 1], [">=", ["zoom"], 9]]],
    { "text-field": NDOD, "text-font": ["Lora Medium Italic"], "text-size": ["interpolate", ["linear"], ["zoom"], 7.5, 15, 11, 18], "text-letter-spacing": .28, "text-max-width": 30, "text-padding": 10, "symbol-sort-key": ["get", "r"] },
    halo("#2f6f9e", "#bfe0ee", 1.4));
  n("miasteczka", "places", ["all", kind("locality"), det("town"), ["!", ["has", "script"]]],
    Object.assign({ "text-field": NAZWA("Lora Medium Italic"), "text-font": ["Lora Bold"], "text-size": ["interpolate", ["linear"], ["zoom"], 7.5, ["case", [">=", ["get", "population"], 10000], 15, 14], 12, ["case", [">=", ["get", "population"], 10000], 18, 16]], "text-max-width": 7, "text-padding": 4,
      "symbol-sort-key": ["-", 0, ["coalesce", ["get", "population"], 0]], "icon-image": "kropka-miasteczko", "text-justify": "auto",
      "text-variable-anchor-offset": ["case", ["in", ["get", "name"], ["literal", ["Kościerzyna", "Kartuzy", "Żukowo", "Wejherowo", "Reda", "Rumia", "Puck", "Władysławowo"]]], ["literal", ["right", [-.5, 0], "left", [.5, 0], "top", [0, .5], "bottom", [0, -.5]]], ["literal", ["left", [.5, 0], "right", [-.5, 0], "top", [0, .5], "bottom", [0, -.5]]]] }),
    halo(K.napis, K.obw, 2));
  n("miasta", "places", ["all", kind("locality"), det("city"), ["!", ["has", "script"]]],
    Object.assign({ "text-field": NAZWA("Lora Medium Italic"), "text-font": ["Lora Bold"], "text-size": ["interpolate", ["linear"], ["zoom"], 7.5, 17, 12, 20], "text-max-width": 7, "text-padding": 4, "text-letter-spacing": .02,
      "symbol-sort-key": ["-", 0, ["coalesce", ["get", "population"], 0]] }, kropka("kropka-miasto", .55)),
    halo(K.napis, K.obw, 2.2));
  return { geom: L, napisy: NAP };
}

// Baza: kropka w miejscu pola + czerwona tabliczka z podpisem (stała wielkość, zawsze na wierzchu, inne napisy ją omijają).
function warstwyBazy(styl) {
  if (styl === "chodzenia") return [{ id: "baza_napis", type: "symbol", source: "baza", layout: { "icon-image": "baza-zolta", "icon-allow-overlap": true, "text-field": TX.bazaNapis, "text-font": ["Noto Sans Medium"], "text-size": 13, "text-anchor": "top", "text-offset": [0, 1.15], "text-allow-overlap": true, "text-ignore-placement": false }, paint: { "text-color": "#10294f", "text-halo-color": "#ffffff", "text-halo-width": 2 } }];
  return [
    { id: "baza_kropka", type: "symbol", source: "baza", layout: { "icon-image": "baza-kropka", "icon-allow-overlap": true, "icon-ignore-placement": true } },
    { id: "baza_napis", type: "symbol", source: "baza", layout: { "icon-image": "tabliczka", "icon-text-fit": "both", "icon-text-fit-padding": [4, 7, 10, 7], "text-field": TX.bazaNapis, "text-font": ["Lora Bold"], "text-size": 13, "text-anchor": "bottom", "text-offset": [0, -1.2], "icon-allow-overlap": true, "text-allow-overlap": true }, paint: { "text-color": "#ffffff" } }
  ];
}

// ───────────────────────────── legenda (prawdziwa zawartość: dokładnie te linie i znaki, które rysuje dany styl)
const lin = (kol, sz, obr, kreski) => `<svg viewBox="0 0 46 24">${obr ? `<line x1="2" y1="12" x2="44" y2="12" stroke="${obr}" stroke-width="${sz + 2.2}" stroke-linecap="round"/>` : ""}<line x1="2" y1="12" x2="44" y2="12" stroke="${kol}" stroke-width="${sz}" stroke-linecap="${kreski ? "butt" : "round"}"${kreski ? ` stroke-dasharray="${kreski}"` : ""}/></svg>`;
const pole = (kol, obr, extra) => `<svg viewBox="0 0 46 24"><rect x="4" y="3" width="38" height="18" rx="4" fill="${kol}" stroke="${obr || "none"}" stroke-width="1.2"/>${extra || ""}</svg>`;
const tabl = (tlo, kol, t) => `<svg viewBox="0 0 46 24"><rect x="8" y="3" width="30" height="18" rx="4" fill="${tlo}" stroke="${kol}" stroke-width="1.3"/><text x="23" y="16.5" text-anchor="middle" font="600 12px system-ui" font-size="12" font-weight="600" fill="${kol}">${t}</text></svg>`;
const kolo = (kol) => `<svg viewBox="0 0 46 24"><circle cx="23" cy="12" r="7" fill="${kol}" stroke="#fff" stroke-width="2"/><circle cx="23" cy="12" r="8" fill="none" stroke="rgba(16,41,79,.35)" stroke-width="1"/></svg>`;
function legenda(cfg) {
  const T = TX.L, c = cfg.styl === "cieply", r = [];
  const W = (svg, t) => `<div class="w">${svg}<span>${t}</span></div>`;
  if (c) r.push(W(`<svg viewBox="0 0 46 24"><rect x="3" y="2" width="40" height="15" rx="5" fill="${K.tablO}"/><rect x="5" y="4" width="36" height="11" rx="3.5" fill="${K.tabl}"/><path d="M19 15l4 6 4-6z" fill="${K.tabl}"/></svg>`, T.baza));
  else r.push(W(`<svg viewBox="0 0 46 24"><circle cx="23" cy="12" r="8" fill="#f2c230" stroke="#10294f" stroke-width="3"/></svg>`, T.baza));
  r.push(`<h3>${T.hDrogi}</h3>`);
  if (c) {
    r.push(W(lin(K.eks, 4, K.eksO), T.eks + " " + tabl("#c8102e", "#ffffff", "S6").replace("<svg", '<svg style="flex:0 0 40px;width:40px;vertical-align:middle"')));
    r.push(W(lin(K.gl, 3.4, K.glO), T.kraj + " " + tabl("#c8102e", "#ffffff", "20").replace("<svg", '<svg style="flex:0 0 40px;width:40px;vertical-align:middle"')));
    r.push(W(lin(K.woj, 3, K.wojO), T.woj + " " + tabl("#ffd200", "#1c1a16", "212").replace("<svg", '<svg style="flex:0 0 40px;width:40px;vertical-align:middle"')));
    r.push(W(lin(K.pow, 2.2, K.powO), T.lok));
    r.push(W(lin(K.lesna, 1.6), T.lesna));
    if (cfg.szczegoly) { r.push(W(lin(K.lesna, 1.6, null, "5 3.5"), T.sciezka)); r.push(W(lin("#5b4636", 4), T.pomost)); }
    r.push(W(`<svg viewBox="0 0 46 24"><line x1="2" y1="12" x2="44" y2="12" stroke="${K.kolej}" stroke-width="3"/><line x1="2" y1="12" x2="44" y2="12" stroke="#fff" stroke-width="1.6" stroke-dasharray="5 5"/></svg>`, T.kolej));
  } else {
    r.push(W(lin("#ffffff", 3.4, "#c9c2b4"), T.eks));
    r.push(W(lin("#ffe9a8", 3, "#d6b65a"), T.glowna));
    r.push(W(lin("#ffffff", 2, "#c9c2b4"), T.lok));
    r.push(W(lin("#8a5a2b", 1.6), T.lesna));
    if (cfg.szczegoly) { r.push(W(lin("#8a5a2b", 1.6, null, "5 3.5"), T.sciezka)); r.push(W(lin("#5b4636", 4), T.pomost)); }
    r.push(W(lin("#a7b1b3", 1.6, null, "2 4"), T.kolej));
  }
  if (cfg.szczegoly) r.push(W(lin("#1a73e8", 2.6, "#ffffff", "6 4"), T.rower));
  if (cfg.szczegoly) r.push(W(lin("#0b8a94", 3, "#ffffff"), T.splyw));
  r.push(`<h3>${T.hTeren}</h3>`);
  if (c) {
    r.push(W(pole(K.woda, K.brzeg), T.woda)); r.push(W(lin(K.rzeka, 2.4), T.rzeka));
    r.push(W(pole(K.las, null, cfg.desen ? `<path d="M14 16l3-7 3 7zM27 16l3-7 3 7z" fill="${K.lasDes}" opacity=".6"/>` : ""), T.las));
    r.push(W(pole(K.piasek), T.piasek)); r.push(W(pole(K.zabud), T.zabud));
    r.push(W(`<svg viewBox="0 0 46 24"><rect x="4" y="3" width="38" height="18" rx="4" fill="#a9cf7c" fill-opacity=".25" stroke="${K.pn}" stroke-width="1.6"/><rect x="7" y="6" width="32" height="12" rx="2" fill="none" stroke="${K.pn}" stroke-opacity=".25" stroke-width="4"/></svg>`, T.pn));
    r.push(W(`<svg viewBox="0 0 46 24"><rect x="4" y="3" width="38" height="18" rx="4" fill="none" stroke="${K.pn}" stroke-width="1.4" stroke-dasharray="4 3"/></svg>`, T.rez));
  } else {
    r.push(W(pole("#a9d3ee"), T.woda)); r.push(W(lin("#a9d3ee", 2.4), T.rzeka)); r.push(W(pole("#c3dfb6"), T.las)); r.push(W(pole("#efe6c8"), T.piasek));
    r.push(W(`<svg viewBox="0 0 46 24"><rect x="4" y="3" width="38" height="18" rx="4" fill="none" stroke="#2f7d4f" stroke-width="1.6" stroke-dasharray="4 3"/></svg>`, T.rez));
    r.push(W(lin("#adadad", 1, null, "4 2"), T.granica));
  }
  if (cfg.cien) r.push(W(`<svg viewBox="0 0 46 24"><defs><linearGradient id="gc" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#9aa39a"/></linearGradient></defs><rect x="4" y="3" width="38" height="18" rx="4" fill="url(#gc)"/></svg>`, T.rzezba));
  if (c) {
    r.push(`<h3>${T.hMiejsca}</h3>`);
    r.push(W(`<svg viewBox="0 0 46 24"><circle cx="23" cy="12" r="5" fill="${K.obw}" stroke="${K.napis}" stroke-width="2"/></svg>`, T.miasto));
    r.push(W(`<svg viewBox="0 0 46 24"><circle cx="23" cy="12" r="3.4" fill="${K.obw}"/><circle cx="23" cy="12" r="2.3" fill="${K.napis}"/></svg>`, T.wies));
  }
  if (cfg.szczegoly) {
    r.push(`<h3>${T.hPunkty}</h3>`);
    for (const [k, kol] of [["zobacz", "#2f7d4f"], ["rob", "#e07b1a"], ["jedz", "#c8402f"], ["spij", "#7a4fb3"], ["sklep", "#4b6a8a"]]) r.push(W(kolo(kol), T[k]));
  }
  r.push(`<p>${T.uw}</p>`);
  return r.join("");
}

// ───────────────────────────── start
export async function uruchom(cfg) {
  cfg = Object.assign({ styl: "cieply", dane: "region", desen: false, szczegoly: false, cien: false, maxZoom: 13.5, minZoom: 7.5, tytul: "" }, cfg);
  if (Q.get("desen")) cfg.desen = Q.get("desen") === "1";
  if (Q.get("zrodla") === "2" && cfg.dane === "razem") cfg.dane = "dwa";
  if (Q.get("styl")) cfg.styl = Q.get("styl") === "chodzenia" ? "chodzenia" : "cieply";
  document.documentElement.lang = JEZ;
  const el = document.getElementById("map");
  document.body.insertAdjacentHTML("beforeend", `
    <div id="et"${Q.get("et") === "0" ? ' style="display:none"' : ""}><b>${cfg.tytul}</b></div>
    <div id="kat" role="group"></div>
    <div id="info" role="status"></div>
    <div id="dol"><button id="b-leg" class="g">${TX.leg}</button><button id="b-region">${TX.region}</button><button id="b-baza">${cfg.szczegoly ? TX.baza : TX.okolica}</button></div>
    <div id="ster">
      <button id="b-ja" aria-label="${TX.ja}"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="1.6" fill="#10294f"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg></button>
      <button id="b-plus" aria-label="${TX.plus}"><svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg></button>
      <button id="b-minus" aria-label="${TX.minus}"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button>
    </div>
    <div id="zr"><a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">${TX.zr}</a>${cfg.cien ? " · " + TX.rzezba : ""}</div>
    <div id="leg" role="dialog" aria-label="${TX.leg}"><header><h2>${TX.leg}</h2><button id="leg-x" aria-label="${TX.zamknij}">×</button></header><div id="leg-t"></div></div>
    <div id="karta"><button id="k-x" aria-label="${TX.zamknij}">×</button><div class="g"><i id="k-i"></i><span id="k-g"></span></div><h2 id="k-n"></h2><p id="k-p"></p><div id="k-l"></div><button id="k-o" hidden></button></div>
    <div id="blad"><p><b>${TX.blad1}</b></p></div>`);
  const $ = (id) => document.getElementById(id);
  try {
    const ml = await import("./maplibre-gl.mjs");
    const { Protocol } = window.pmtiles;
    const protocol = new Protocol({ errorOnMissingTile: true });
    // Brak kafla w archiwum zgłaszamy jak odpowiedź 404 — wtedy źródło „sparse” rysuje w tym miejscu kafel niższego poziomu.
    ml.addProtocol("pmtiles", async (p, ac) => { try { return await protocol.tile(p, ac); } catch (e) { if (e && /Tile not found/.test(e.message)) throw new ml.AJAXError(404, "Not Found", p.url, new Blob()); throw e; } });

    const dod = await (await fetch(BAZA + "dodatki.json")).json();
    const PLIK = { region: "region-z12.pmtiles", razem: "region-i-okolica.pmtiles", dwa: "region-z12.pmtiles" }[cfg.dane];
    const zrodla = {
      protomaps: { type: "vector", url: "pmtiles://" + BAZA + "dane/" + PLIK, attribution: "", ...(cfg.dane === "razem" ? { sparse: true } : {}) },
      dod: { type: "geojson", data: dod, buffer: 256, tolerance: 0.25 },
      baza: { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "Point", coordinates: POLE } } }
    };
    if (cfg.dane === "dwa") {
      zrodla.szcz = { type: "vector", url: "pmtiles://" + BAZA + "dane/lupawsko-20km.pmtiles", minzoom: 13, bounds: OKOLICA };
      const o = OKOLICA; zrodla.maska = { type: "geojson", data: { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [[[o[0], o[1]], [o[2], o[1]], [o[2], o[3]], [o[0], o[3]], [o[0], o[1]]]] } } };
    }
    if (cfg.cien) zrodla.cien = { type: "raster", tiles: [BAZA + "cien/{z}/{x}/{y}.webp"], tileSize: 256, minzoom: 10, maxzoom: 13, bounds: OKOLICA };
    if (cfg.szczegoly) zrodla.wyspy = { type: "geojson", data: WYSPY };

    let warstwy;
    const ZSZ = 13;                              // od tego powiększenia rysują się dane szczegółowe (wariant dwóch źródeł)
    if (cfg.styl === "chodzenia") {
      warstwy = stylChodzenia({ src: "protomaps", region: true, cien: cfg.cien, cienKrycie: ["interpolate", ["linear"], ["zoom"], 11, 0, 12, .85, 16, .5] });
      if (!cfg.szczegoly) warstwy = warstwy.filter((l) => l.id !== "pois");
    } else if (cfg.dane === "dwa") {
      const o = OKOLICA, POZA = ["any", ["<", ["zoom"], ZSZ], ["!", ["within", { type: "Polygon", coordinates: [[[o[0], o[1]], [o[2], o[1]], [o[2], o[3]], [o[0], o[3]], [o[0], o[1]]]] }]]];
      const a = stylCieply({ src: "protomaps", desen: cfg.desen, gminy: dod.gminy });
      const b = stylCieply({ src: "szcz", pref: "s_", desen: cfg.desen, gminy: dod.gminy, cien: false, bezTla: true, minzoom: ZSZ });
      for (const l of a.napisy) if (l["source-layer"]) l.filter = l.filter ? ["all", l.filter, POZA] : POZA;
      const sNap = b.napisy.filter((l) => l["source-layer"]);          // napisy z nakładki tylko raz
      warstwy = [...a.geom, { id: "maska", type: "fill", source: "maska", minzoom: ZSZ, paint: { "fill-color": K.lad } }, ...b.geom,
        ...(cfg.cien ? [{ id: "cien", type: "raster", source: "cien", minzoom: 11, paint: { "raster-opacity": ["interpolate", ["linear"], ["zoom"], 11, 0, 12, .6, 16, .45], "raster-fade-duration": 0 } }] : []), ...a.napisy, ...sNap];
    } else {
      const a = stylCieply({ src: "protomaps", desen: cfg.desen, gminy: dod.gminy, cien: cfg.cien });
      warstwy = [...a.geom, ...a.napisy];
    }
    if (cfg.szczegoly) warstwy.push({ id: "wyspy_nazwy", type: "symbol", source: "wyspy", minzoom: 12.5, filter: ["any", ["==", ["get", "w"], 1], [">=", ["zoom"], 13.6]],
      layout: { "text-field": ["get", "n"], "text-font": [cfg.styl === "cieply" ? "Lora Medium Italic" : "Noto Sans Italic"], "text-size": ["interpolate", ["linear"], ["zoom"], 12.5, 12, 16, 14], "text-max-width": 5, "text-padding": 2 },
      paint: { "text-color": "#2f5a2a", "text-halo-color": "#ffffff", "text-halo-width": 1.6 } });
    warstwy.push(...warstwyBazy(cfg.styl));

    window.__styl = { zrodla, warstwy };
    const TSP = 0;
    const zak = (v, a, b) => a > b ? (a + b) / 2 : Math.max(a, Math.min(b, v));
    const poziom = (z) => ZASIEG[Math.max(7, Math.min(12, Math.floor(z + TSP)))];
    const poludnie = (z) => Math.max(poziom(z)[1], RS - 0.2 * zak(9 - z, 0, 1));   // przy widoku całego regionu wolno zejść nieco niżej na południe
    const pol = (z, lat) => { const k = Math.cos(lat * Math.PI / 180), mpp = 78271.517 * k / Math.pow(2, z); return [(el.clientWidth / 2 * mpp) / (111320 * k), (el.clientHeight / 2 * mpp) / 110574]; };
    // Najmniejsze powiększenie, przy którym ekran (także szeroki) nie wystaje poza dane rysowanego poziomu.
    const minZoomEkranu = () => {
      let ok = 12;
      for (let z = 12; z >= cfg.minZoom - 1e-6; z -= 0.05) {
        const zs = poziom(z), [dLng, dLat] = pol(z, 54.45), S = poludnie(z), sx = (RW + RE) / 2, sy = (S + RN) / 2;
        if (!((RE - RW >= 2 * dLng || (sx - dLng >= zs[0] && sx + dLng <= zs[2])) && (RN - S >= 2 * dLat || sy - dLat >= zs[1]))) break;
        ok = z;
      }
      return Math.max(cfg.minZoom, Math.round(ok * 100) / 100);
    };
    let minZ = minZoomEkranu();
    const ogranicz = (c, zoom) => {
      // Widok trzyma się ramki regionu; gdy ekran jest od niej większy — ustawia się na jej środku. Nigdy nie widać pustego pola „za mapą”.
      const z = zak(zoom, minZ, cfg.maxZoom), [dLng, dLat] = pol(z, c.lat), S = poludnie(z);
      return { center: new ml.LngLat(zak(c.lng, RW + dLng, RE - dLng), zak(c.lat, S + dLat, RN - dLat)), zoom: z };
    };
    const map = window.map = new ml.Map({
      container: el, center: [17.42, 54.41], zoom: 7.9, minZoom: minZ, maxZoom: cfg.maxZoom, attributionControl: false, dragRotate: false, pitchWithRotate: false, touchPitch: false,
      transformConstrain: ogranicz, fadeDuration: Q.get("kadr") ? 0 : 300,
      style: { version: 8, glyphs: BAZA + "fonts/{fontstack}/{range}.pbf", ...(cfg.styl === "chodzenia" ? { sprite: BAZA + "sprites/light" } : {}), sources: zrodla, layers: warstwy }
    });
    map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation && map.keyboard.disableRotation();
    const dodajObraz = (id) => { const g = OBRAZY[id]; if (g && !map.hasImage(id)) { const [d, opt] = g(); map.addImage(id, d, opt); } };
    map.once("styledata", () => { for (const id in OBRAZY) dodajObraz(id); });
    map.on("styleimagemissing", (e) => dodajObraz(e.id));
    const bledy = window.__bledy = [];
    map.on("error", (e) => { const m = e && e.error ? (e.error.message || String(e.error)) : String(e); if (!/Not Found|Tile not found/.test(m)) { bledy.push(m); console.warn("mapa:", m); } });

    // widok otwarcia: od Ustki po Kościerzynę, morze u góry, baza w środku; ?kadr=lat,lng,zoomLeaflet do zrzutów
    const kadr = (Q.get("kadr") || "").split(",").map(Number);
    const otworz = (anim) => map.fitBounds(WIDOK_OKOLICA, { padding: { top: 50, bottom: 70, left: 0, right: 0 }, animate: !!anim, maxZoom: 12 });
    if (kadr.length === 3 && kadr.every((x) => isFinite(x))) map.jumpTo({ center: [kadr[1], kadr[0]], zoom: kadr[2] - 1 }); else otworz(false);

    map.addControl(new ml.ScaleControl({ unit: "metric", maxWidth: 110 }), "bottom-left");

    // sterowanie
    const info = $("info"); let infoT = 0;
    const powiedz = (t) => { info.textContent = t; info.style.display = "block"; clearTimeout(infoT); infoT = setTimeout(() => { info.style.display = "none"; }, 8000); };
    $("b-plus").onclick = () => map.zoomIn(); $("b-minus").onclick = () => map.zoomOut();
    const stanZoom = () => { $("b-plus").disabled = map.getZoom() >= cfg.maxZoom - 0.01; $("b-minus").disabled = map.getZoom() <= minZ + 0.01; };
    map.on("zoom", stanZoom); stanZoom();
    $("b-region").onclick = () => map.flyTo({ center: [(RW + RE) / 2, 54.35], zoom: minZ });
    map.on("resize", () => { minZ = minZoomEkranu(); map.setMinZoom(minZ); });
    $("b-baza").onclick = () => map.flyTo({ center: POLE, zoom: cfg.szczegoly ? 14.5 : 11 });
    $("leg-t").innerHTML = legenda(cfg);
    $("b-leg").onclick = () => $("leg").classList.toggle("o"); $("leg-x").onclick = () => $("leg").classList.remove("o");
    map.on("movestart", () => $("leg").classList.remove("o"));
    let sledz = null, ja = null, pierwszy = true;
    const km = (a, b) => { const r = Math.PI / 180, x = (b[0] - a[0]) * r * Math.cos((a[1] + b[1]) / 2 * r), y = (b[1] - a[1]) * r; return Math.sqrt(x * x + y * y) * 6371; };
    const stop = () => { if (sledz !== null) navigator.geolocation.clearWatch(sledz); sledz = null; $("b-ja").classList.remove("on"); };
    $("b-ja").onclick = () => {
      if (!navigator.geolocation) { powiedz(TX.brakGeo); return; }
      if (sledz !== null && ja) { map.flyTo({ center: ja.getLngLat(), zoom: Math.max(map.getZoom(), 11) }); return; }
      pierwszy = true; $("b-ja").classList.add("on"); powiedz(TX.szukam);
      sledz = navigator.geolocation.watchPosition((p) => {
        const tu = [p.coords.longitude, p.coords.latitude];
        if (tu[0] < RW || tu[0] > RE || tu[1] < RS || tu[1] > 54.85) { stop(); if (ja) { ja.remove(); ja = null; } powiedz(TX.poza.replace("{km}", Math.round(km(tu, POLE)))); return; }
        if (!ja) { const e = document.createElement("div"); e.className = "ja"; ja = new ml.Marker({ element: e }).setLngLat(tu).addTo(map); } else ja.setLngLat(tu);
        if (pierwszy) { pierwszy = false; info.style.display = "none"; map.flyTo({ center: tu, zoom: Math.max(map.getZoom(), 11) }); }
      }, (e) => { stop(); powiedz(e.code === 1 ? TX.odmowa : TX.brakPoz); }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
    };

    // punkty i trasy przewodnika — tylko w mapie „od regionu po ścieżkę” i dopiero od dużego powiększenia (mapa startuje bez pinezek)
    if (cfg.szczegoly) map.on("load", async () => {
      try {
        const dm = await (await fetch(BAZA + "dane-mapy.json")).json();
        const DUZA = (t) => t.charAt(0).toUpperCase() + t.slice(1), T = TX.L;
        const GR = { zobacz: ["#2f7d4f", DUZA(T.zobacz)], rob: ["#e07b1a", DUZA(T.rob)], jedz: ["#c8402f", DUZA(T.jedz)], spij: ["#7a4fb3", DUZA(T.spij)], sklep: ["#4b6a8a", DUZA(T.sklep)], info: ["#1a73e8", DUZA(T.info)] };
        // w przewodniku (ramka, ?w=1): punkty i kategorie podaje strona przewodnika — te same, co na listach, z uwzględnieniem panelu
        const TW = { pl: ["W pobliżu", "Otwórz w przewodniku", "Brak miejsc w promieniu 8 km"], en: ["Nearby", "Open in the guide", "No places within 8 km"], de: ["In der Nähe", "Im Reiseführer öffnen", "Keine Orte im Umkreis von 8 km"] }[JEZ];
        let osadzona = false, KATY = ["zobacz", "rob", "jedz", "spij", "sklep"];
        if (Q.get("w") === "1" && window.parent !== window) {
          const od = await new Promise((res) => { const h = (ev) => { if (ev.origin === location.origin && ev.data && ev.data.mapaR === "punkty") { removeEventListener("message", h); res(ev.data); } };
            addEventListener("message", h); try { parent.postMessage({ mapaR: "gotowa" }, location.origin); } catch (e) {} setTimeout(() => res(null), 4000); });
          if (od && od.lista && od.kat) { osadzona = true; for (const k in GR) delete GR[k]; od.kat.forEach((c) => { GR[c.k] = [c.col, c.n]; }); KATY = od.kat.map((c) => c.k);
            dm.punkty = { type: "FeatureCollection", features: od.lista.map((o) => ({ type: "Feature", properties: { n: o.n, p: o.p, g: o.g, i: o.i }, geometry: { type: "Point", coordinates: [o.ll[1], o.ll[0]] } })) }; }
        }
        if (Q.get("et") === "0") document.body.classList.add("bez-et");
        const KOLOR = ["match", ["get", "g"]]; for (const k in GR) KOLOR.push(k, GR[k][0]); KOLOR.push("#10294f");
        const NAZWA = JEZ === "pl" ? ["get", "n"] : ["coalesce", ["get", "n_" + JEZ], ["get", "n"]];
        map.addSource("trasy", { type: "geojson", data: dm.trasy }); map.addSource("punkty", { type: "geojson", data: dm.punkty });
        const pod = "baza_kropka" in map.style._layers ? "baza_kropka" : "baza_napis";
        const podNapisy = (warstwy.find((l) => l.type === "symbol") || { id: pod }).id;      // trasy rysują się POD napisami mapy
        // spływy eKajaki: ślady tras jednodniowych i odcinków rzek z panelu (migracja 186), uproszczone do ok. 10 m
        try { map.addSource("splywy", { type: "geojson", data: await (await fetch(BAZA + "splywy.json")).json() });
          map.addLayer({ id: "splywy_tlo", type: "line", source: "splywy", minzoom: 8, layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": ["interpolate", ["linear"], ["zoom"], 8, 3.5, 13, 6.5], "line-opacity": .85 } }, podNapisy);
          map.addLayer({ id: "splywy", type: "line", source: "splywy", minzoom: 8, layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#0b8a94", "line-width": ["interpolate", ["linear"], ["zoom"], 8, 1.8, 13, 3.6] } }, podNapisy);
        } catch (e) { console.warn("splywy:", e); }
        map.addLayer({ id: "trasy_tlo", type: "line", source: "trasy", minzoom: 11, layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": 5, "line-opacity": ["interpolate", ["linear"], ["zoom"], 11, 0, 11.8, .8] } }, podNapisy);
        map.addLayer({ id: "trasy", type: "line", source: "trasy", minzoom: 11, paint: { "line-color": "#1a73e8", "line-width": 2.6, "line-dasharray": [2.5, 1.5], "line-opacity": ["interpolate", ["linear"], ["zoom"], 11, 0, 11.8, 1] } }, podNapisy);
        // punkty: kółka nad napisami mapy, jak w mapie do chodzenia. Próba „punkty jako znaki, które napisy omijają” (sprawdzona 2026-12-08)
        // chowała całe nazwy wsi leżących w tym samym miejscu (Orle, Soszyca) — gorzej niż przysłonięta litera, więc zostają kółka.
        map.addLayer({ id: "punkty", type: "circle", source: "punkty", minzoom: 11.6,
          paint: { "circle-color": KOLOR, "circle-radius": ["interpolate", ["linear"], ["zoom"], 11.6, 4, 14, 7.5, 17, 10], "circle-stroke-color": "#ffffff", "circle-stroke-width": 2, "circle-opacity": ["interpolate", ["linear"], ["zoom"], 11.6, 0, 12, 1], "circle-stroke-opacity": ["interpolate", ["linear"], ["zoom"], 11.6, 0, 12, 1] } }, pod);
        map.addLayer({ id: "punkty_nazwy", type: "symbol", source: "punkty", minzoom: 13.2,
          layout: { "text-field": NAZWA, "text-font": ["Noto Sans Medium"], "text-size": 12, "text-offset": [0, 1.1], "text-anchor": "top", "text-max-width": 9, "text-optional": true },
          paint: { "text-color": "#10294f", "text-halo-color": "#ffffff", "text-halo-width": 1.6 } }, pod);
        const karta = $("karta");
        // kategorie: po wybraniu jednej jej punkty widać od razu, na każdym powiększeniu (decyzja Andrzeja 8.12); bez wyboru — jak dotąd, dopiero z bliska
        let wybrana = null;
        const R0 = map.getPaintProperty("punkty", "circle-radius"), O0 = map.getPaintProperty("punkty", "circle-opacity");
        const kat = $("kat"); kat.innerHTML = KATY.map((k) => `<button data-k="${k}" aria-pressed="false"><i style="background:${GR[k][0]}"></i>${GR[k][1]}</button>`).join("");
        kat.onclick = (ev) => { const b = ev.target.closest("button"); if (!b) return;
          wybrana = wybrana === b.dataset.k ? null : b.dataset.k; karta.style.display = "none"; zaznacz(null);
          kat.querySelectorAll("button").forEach((x) => { const on = x.dataset.k === wybrana; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
          const f = wybrana ? ["==", ["get", "g"], wybrana] : null;
          map.setFilter("punkty", f); map.setFilter("punkty_nazwy", f);
          map.setLayerZoomRange("punkty", wybrana ? 7 : 11.6, 24);
          map.setPaintProperty("punkty", "circle-radius", wybrana ? ["interpolate", ["linear"], ["zoom"], 8, 5.5, 14, 8, 17, 10] : R0);
          map.setPaintProperty("punkty", "circle-opacity", wybrana ? 1 : O0); map.setPaintProperty("punkty", "circle-stroke-opacity", wybrana ? 1 : O0);
        };
        const kO = $("k-o"), kL = $("k-l"); kO.textContent = TW[1];
        const otworz = (i) => { try { parent.postMessage({ mapaR: "otworz", i: i }, location.origin); } catch (e) {} };
        kO.onclick = () => otworz(+kO.dataset.i);
        kL.onclick = (ev) => { const b = ev.target.closest("button"); if (b) otworz(+b.dataset.i); };
        const pokaz = (kol, grupa, nazwa, opis, i, lista) => { $("k-i").style.background = kol; $("k-g").textContent = grupa; $("k-n").textContent = nazwa; $("k-n").style.display = nazwa ? "" : "none"; $("k-p").textContent = opis || "";
          kO.hidden = !(osadzona && i != null); if (i != null) kO.dataset.i = i; kL.innerHTML = lista || ""; karta.style.display = "block"; };
        map.addSource("dotyk", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
        map.addLayer({ id: "dotyk", type: "circle", source: "dotyk", paint: { "circle-radius": 7, "circle-color": "#a8462e", "circle-stroke-color": "#ffffff", "circle-stroke-width": 3 } });
        const zaznacz = (ll) => map.getSource("dotyk").setData({ type: "FeatureCollection", features: ll ? [{ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: ll } }] : [] });
        $("k-x").onclick = () => { karta.style.display = "none"; zaznacz(null); };
        map.on("click", (e) => {
          const pole = [[e.point.x - 14, e.point.y - 14], [e.point.x + 14, e.point.y + 14]];
          const fs = map.getZoom() < 11.6 && !wybrana ? [] : map.queryRenderedFeatures(pole, { layers: ["punkty"] });
          if (fs.length) { const wl = fs[0].properties, g = GR[wl.g] || ["#10294f", ""]; zaznacz(null); pokaz(g[0], g[1], wl["n_" + JEZ] || wl.n, wl["p_" + JEZ] || wl.p || "", osadzona ? wl.i : null); return; }
          const sp = map.getLayer("splywy") ? map.queryRenderedFeatures(pole, { layers: ["splywy"] }) : [];
          if (sp.length) { const dz = [...new Set(sp.filter((f) => f.properties.t === "dzien").map((f) => f.properties.n))], rz = [...new Set(sp.filter((f) => f.properties.t !== "dzien").map((f) => f.properties.n))];
            zaznacz(null); pokaz("#0b8a94", T.splywK, (dz.length ? dz : rz).join(" · "), dz.length ? rz.join(" · ") : "", null); return; }
          if (!osadzona) { karta.style.display = "none"; return; }
          // dotknięcie pustego miejsca: „W pobliżu” — najbliższe miejsca przewodnika (wybranej kategorii albo wszystkich), najpierw do 4 km, potem do 8 km
          const tu = [e.lngLat.lng, e.lngLat.lat], wsz = dm.punkty.features.filter((f) => !wybrana || f.properties.g === wybrana).map((f) => ({ f: f, d: km(tu, f.geometry.coordinates) })).sort((a, b) => a.d - b.d);
          let bl = wsz.filter((r) => r.d <= 4); if (bl.length < 3) bl = wsz.filter((r) => r.d <= 8);
          const odl = (d) => (d < 1 ? Math.round(d * 10) * 100 + " m" : (Math.round(d * 10) / 10).toString().replace(".", JEZ === "en" ? "." : ",") + " km");
          const es = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
          zaznacz(tu); pokaz("#a8462e", TW[0], "", bl.length ? "" : TW[2], null, bl.slice(0, 12).map((r) => { const w = r.f.properties, g = GR[w.g] || ["#10294f", ""];
            return `<button data-i="${w.i}"><i style="background:${g[0]}"></i><span><b>${es(w.n)}</b><small>${es(g[1])} · ${odl(r.d)}</small></span></button>`; }).join(""));
        });
      } catch (e) { console.warn("punkty:", e); }
    });

    // gotowość i pomiar napisów (do zrzutów i raportu)
    window.__t0 = performance.timeOrigin; window.__gotowe = false;
    map.once("idle", () => { window.__gotowe = true; window.__czasIdle = Math.round(performance.now()); });
    window.__pomiar = () => {
      const ids = map.getStyle().layers.filter((l) => l.type === "symbol").map((l) => l.id);
      const W = el.clientWidth, H = el.clientHeight, fs = map.queryRenderedFeatures([[0, 0], [W, H]], { layers: ids }), wid = new Map();
      for (const f of fs) {
        const lay = f.layer.layout || {}; let tf = lay["text-field"]; let rozm = lay["text-size"], skala = 1;
        if (tf && typeof tf === "object" && tf.sections) { skala = Math.min(...tf.sections.filter((s) => s.text && s.text.trim()).map((s) => s.scale || 1), 1); tf = tf.sections.map((s) => s.text).join(""); }
        if (tf == null || tf === "") continue;
        const klucz = f.layer.id + "|" + tf;
        if (!wid.has(klucz)) wid.set(klucz, { w: f.layer.id, t: String(tf).replace(/\n/g, " / "), px: Math.round(rozm * skala * 100) / 100, font: (lay["text-font"] || []).join(",") });
      }
      return [...wid.values()];
    };
  } catch (e) { $("blad").style.display = "flex"; console.error(e); window.__bladStartu = String(e && e.stack || e); }
}

// Nazwy wysp jeziora Jasień — te same, co w mapie do chodzenia.
const WYSPY = {"type":"FeatureCollection","features":[{"type":"Feature","properties":{"n":"Wyspa owcza","w":1},"geometry":{"type":"Point","coordinates":[17.59336,54.26984]}},{"type":"Feature","properties":{"n":"Wyspa z ogonem","w":0},"geometry":{"type":"Point","coordinates":[17.60209,54.27398]}},{"type":"Feature","properties":{"n":"Szósta wyspa","w":0},"geometry":{"type":"Point","coordinates":[17.60804,54.27083]}},{"type":"Feature","properties":{"n":"Ostatnia wyspa","w":0},"geometry":{"type":"Point","coordinates":[17.60896,54.27376]}},{"type":"Feature","properties":{"n":"Wyspa kormoranów","w":1},"geometry":{"type":"Point","coordinates":[17.60424,54.27715]}},{"type":"Feature","properties":{"n":"Wyspa z kutrem","w":1},"geometry":{"type":"Point","coordinates":[17.60655,54.28225]}},{"type":"Feature","properties":{"n":"Pierwsza wyspa","w":0},"geometry":{"type":"Point","coordinates":[17.61282,54.29627]}},{"type":"Feature","properties":{"n":"Druga wyspa","w":0},"geometry":{"type":"Point","coordinates":[17.61458,54.29847]}}]};
