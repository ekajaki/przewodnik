/* Service worker przewodnika: działa bez zasięgu i przy słabym zasięgu (nad jeziorem, w lesie).
   - strona i skrypty: od razu z pamięci telefonu, nowa wersja pobierana w tle (przy słabym zasięgu nic nie czeka),
   - zdjęcia i kafle mapy: osobna, trwała pamięć – NIE kasuje się przy aktualizacji przewodnika,
   - kafle mapy 9–11 (cały region) zapisują się po załadowaniu strony, gdy zasięg jest dobry (strona wysyła „kafle-start”); „Zapisz na offline” dociąga resztę (offline-lista.json),
   - pogoda, IMGW i baza wpisów: sieć z limitem czasu, a bez zasięgu ostatnia kopia. */
var V="przewodnik-20261208o", MEDIA="przewodnik-media",
CORE=["./","index.html","app.js","dane.js","i18n.js","i18n-dane.js","szukaj-dane.js","foto/foto.js","ukryte.json","drogi.js","mapa/mapa-region-800.webp","icons.js","config.js","manifest.webmanifest","vendor/leaflet.js","rozeta.svg","logo-lupawsko.png","favicon.png","favicon.ico","haft.svg","ornament.svg","wzor.svg","rozeta-linia.svg","vendor/leaflet.css","vendor/images/layers.png","vendor/images/layers-2x.png","zrodla-mapy.html"];
var MAPA="przewodnik-mapa";
var KEEP={"przewodnik-tiles-2":1,"przewodnik-ext":1,"przewodnik-mapa":1};KEEP[MEDIA]=1;
self.addEventListener("install",function(e){e.waitUntil(caches.open(V).then(function(c){return Promise.all(CORE.map(function(u){return c.add(new Request(u,{cache:"reload"})).catch(function(){})}))}).then(function(){return self.skipWaiting()}));});
self.addEventListener("activate",function(e){e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k.indexOf("przewodnik-")===0&&k!==V&&!KEEP[k]}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}));});

function trim(name,max){caches.open(name).then(function(c){c.keys().then(function(k){if(k.length>max)Promise.all(k.slice(0,k.length-max).map(function(r){return c.delete(r)}));});});}
function zTimeout(p,ms){return new Promise(function(ok,no){var t=setTimeout(function(){no(new Error("timeout"))},ms);p.then(function(v){clearTimeout(t);ok(v)},function(er){clearTimeout(t);no(er)});});}
function isMedia(u){return u.origin===location.origin&&/\/(foto\/(m\/)?[^/]+\.(jpe?g|png|webp|avif)|mapa\/kafle\/)/i.test(u.pathname);}

/* „Zapisz na offline”: dociąga pliki z listy po kolei, raportuje postęp do strony */
var zapisTrwa=false;
function zapiszLista(filtr,klient){
  if(zapisTrwa)return Promise.resolve();zapisTrwa=true;
  return fetch("offline-lista.json",{cache:"no-cache"}).then(function(r){return r.json()}).then(function(j){
    var L=j.pliki.filter(filtr),i=0,ok=0,gotowe=0;
    return caches.open(MEDIA).then(function(c){
      /* 4 pliki naraz – szybciej przez Wi-Fi, a telefon nie zapycha się setkami zapytań */
      function dalej(){
        if(i>=L.length)return Promise.resolve();
        var u=L[i++];
        return c.match(u).then(function(hit){if(hit){ok++;return;}return fetch(u).then(function(res){if(res.ok){ok++;return c.put(u,res);}}).catch(function(){});})
          .then(function(){gotowe++;if(klient&&gotowe%10===0)klient.postMessage({offline:"postep",i:gotowe,razem:L.length});return dalej();});
      }
      return Promise.all([dalej(),dalej(),dalej(),dalej()]).then(function(){if(klient)klient.postMessage({offline:"koniec",ok:ok,razem:L.length});});
    });
  }).catch(function(){if(klient)klient.postMessage({offline:"blad"});}).then(function(){zapisTrwa=false;});
}
/* Mapa do chodzenia bez zasięgu: na życzenie gościa zapisuje wszystkie pliki z mapa-proba/offline-mapa.json (ok. 10 MB) w osobnej, trwałej pamięci. */
var mapaTrwa=false;
function mapaKlucz(u){var p=u.pathname.replace(/^.*\/mapa-proba\//,"mapa-proba/");return /\/$/.test(p)?p+"index.html":p;}
function mapaStan(klient){return Promise.all([fetch("mapa-proba/offline-mapa.json",{cache:"no-cache"}).then(function(r){return r.json()}).catch(function(){return null}),caches.open(MAPA).then(function(c){return c.keys()})])
  /* bez sieci listy nie ma — wtedy liczy się to, co leży w pamięci */
  .then(function(a){if(klient)klient.postMessage({mapa:"stan",zapisane:a[1].length,razem:a[0]?a[0].pliki.length:a[1].length,bajty:a[0]?a[0].bajty:0});});}
function mapaZapisz(klient){
  if(mapaTrwa)return Promise.resolve();mapaTrwa=true;
  return fetch("mapa-proba/offline-mapa.json",{cache:"no-cache"}).then(function(r){return r.json()}).then(function(j){
    var L=j.pliki,i=0,ok=0,gotowe=0;
    return caches.open(MAPA).then(function(c){
      function dalej(){
        if(i>=L.length)return Promise.resolve();
        var u=L[i++];
        /* zawsze świeża kopia — ponowne „Zapisz” odświeża mapę po zmianach */
        return fetch(u,{cache:"no-cache"}).then(function(res){if(res.status===200){ok++;return c.put(u,res);}}).catch(function(){})
          .then(function(){gotowe++;if(klient&&(gotowe%5===0||gotowe===L.length))klient.postMessage({mapa:"postep",i:gotowe,razem:L.length});return dalej();});
      }
      return Promise.all([dalej(),dalej(),dalej(),dalej()]).then(function(){
        /* plik niepełny = mapa z dziurami; lepiej nie udawać, że jest zapisana */
        if(ok<L.length)return caches.delete(MAPA).then(function(){if(klient)klient.postMessage({mapa:"blad",ok:ok,razem:L.length});});
        if(klient)klient.postMessage({mapa:"koniec",ok:ok,razem:L.length});});
    });
  }).catch(function(){if(klient)klient.postMessage({mapa:"blad"});}).then(function(){mapaTrwa=false;});
}
/* Plik danych mapy jest czytany kawałkami (nagłówek Range) — z zapisanej całości wycinamy żądany zakres. */
function mapaZakres(hit,zakres){
  return hit.blob().then(function(b){
    var m=/bytes=(\d+)-(\d*)/.exec(zakres||""); if(!m)return new Response(b,{status:200,headers:{"Content-Type":"application/octet-stream"}});
    var a=+m[1],k=m[2]===""?b.size-1:Math.min(+m[2],b.size-1);
    return new Response(b.slice(a,k+1),{status:206,statusText:"Partial Content",headers:{"Content-Type":"application/octet-stream","Content-Range":"bytes "+a+"-"+k+"/"+b.size,"Content-Length":String(k-a+1),"Accept-Ranges":"bytes"}});
  });
}
function mapaFetch(e,r,u){
  var klucz=mapaKlucz(u),zakres=r.headers.get("range");
  e.respondWith(caches.open(MAPA).then(function(c){return c.match(klucz).then(function(hit){
    if(!hit)return fetch(r);
    if(zakres)return mapaZakres(hit,zakres);
    /* strona mapy i punkty przewodnika: najpierw sieć (4 s), żeby zmiany docierały; reszta od razu z pamięci */
    if(/(index\.html|dane-mapy\.json)$/.test(klucz))return zTimeout(fetch(r.url,{cache:"no-cache"}),4000).then(function(res){if(res.status===200){c.put(klucz,res.clone());return res;}return hit;}).catch(function(){return hit;});
    return hit;
  });}).catch(function(){return fetch(r);}));
}
self.addEventListener("message",function(e){
  if(e.data==="mapa-zapisz")e.waitUntil(mapaZapisz(e.source));
  if(e.data==="mapa-stan")e.waitUntil(mapaStan(e.source));
  if(e.data==="zapisz-offline")e.waitUntil(zapiszLista(function(){return true},e.source));
  if(e.data==="kafle-start")e.waitUntil(zapiszLista(function(p){return /mapa\/kafle\/(9|10|11)\//.test(p)},null));
  if(e.data==="stan-offline")e.waitUntil(Promise.all([fetch("offline-lista.json").then(function(r){return r.json()}).catch(function(){return {pliki:[]}}),caches.open(MEDIA).then(function(c){return c.keys()})]).then(function(a){e.source.postMessage({offline:"stan",zapisane:a[1].length,razem:a[0].pliki.length});}));
});

self.addEventListener("fetch",function(e){
  var r=e.request; if(r.method!=="GET")return;
  var u=new URL(r.url);
  /* mapa do chodzenia: zapisana w telefonie → z pamięci (także kawałki pliku danych), niezapisana → zwykła sieć */
  if(u.origin===self.location.origin&&u.pathname.indexOf("/mapa-proba/")>=0){if(/offline-mapa\.json$/.test(u.pathname))return;mapaFetch(e,r,u);return;}
  if(u.hostname.endsWith("tile.openstreetmap.org")||u.hostname.endsWith("tile-cyclosm.openstreetmap.fr")){
    /* cudze kafle: zapis tylko pełnych odpowiedzi z kodem 200 (warstwy mają crossOrigin). Odpowiedź „opaque” przeglądarka liczy
       do limitu pamięci po ok. 7 MB za sztukę, dlatego stara pamięć „przewodnik-tiles” jest kasowana przy aktualizacji. */
    e.respondWith(caches.open("przewodnik-tiles-2").then(function(c){return c.match(r).then(function(hit){
      return hit||fetch(r).then(function(res){if(res.status===200&&res.type!=="opaque"){c.put(r,res.clone());trim("przewodnik-tiles-2",1500);}return res;});});}));
    return;
  }
  if(u.hostname==="fonts.googleapis.com"||u.hostname==="fonts.gstatic.com"){
    e.respondWith(caches.open("przewodnik-ext").then(function(c){return c.match(r).then(function(hit){return hit||fetch(r).then(function(res){c.put(r,res.clone());return res;});});}));
    return;
  }
  /* zdjęcia i kafle własnej mapy: najpierw pamięć (trwała), potem sieć */
  if(isMedia(u)){
    e.respondWith(caches.open(MEDIA).then(function(c){return c.match(u.pathname.replace(/^\//,"")).then(function(h){return h||c.match(r);}).then(function(hit){
      return hit||fetch(r).then(function(res){if(res.ok)c.put(u.pathname.replace(/^\//,""),res.clone());return res;});});}));
    return;
  }
  var same=u.origin===location.origin;
  if(same){
    /* strona i skrypty: od razu z pamięci, w tle odświeżenie; bez kopii – sieć (max 8 s), potem strona główna */
    /* świeża kopia wypiera WSZYSTKIE wpisy tego pliku (także bez ?v=) – inaczej ignoreSearch trafiał w starą kopię z instalacji
       i publikacja bez zmiany numeru wersji nie docierała do telefonów, które już miały przewodnik */
    var net=fetch(r.url,{cache:"no-cache",credentials:"same-origin"}).then(function(res){if(res.ok){var cp=res.clone();caches.open(V).then(function(c){
      return c.keys(r,{ignoreSearch:true}).then(function(ks){return Promise.all(ks.filter(function(k){return k.url!==r.url}).map(function(k){return c.delete(k)}));}).then(function(){return c.put(r,cp)});}).catch(function(){});}return res;});
    e.respondWith(caches.open(V).then(function(c){return c.match(r).then(function(h){return h||c.match(r,{ignoreSearch:true});});}).then(function(hit){
      if(hit){e.waitUntil(net.catch(function(){}));return hit;}
      return zTimeout(net,8000).catch(function(){return caches.match(r,{ignoreSearch:true}).then(function(h){return h||caches.match("index.html");});});
    }));
    return;
  }
  /* pogoda, IMGW, baza: sieć z limitem 6 s, potem ostatnia kopia */
  var api=u.hostname==="api.open-meteo.com"||u.hostname.endsWith(".supabase.co")||u.hostname==="danepubliczne.imgw.pl";
  e.respondWith(zTimeout(fetch(r),6000).then(function(res){
    if(res.ok&&api){var cp=res.clone();caches.open("przewodnik-ext").then(function(c){c.put(r,cp)});}
    return res;
  }).catch(function(){return caches.match(r).then(function(hit){return hit||Response.error();});}));
});
