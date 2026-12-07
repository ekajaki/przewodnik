#!/usr/bin/env node
/* Nowy numer wersji w jednym ruchu: node tools/wersja.js [numer]
   Bez argumentu: dzisiejsza data (Warszawa) + kolejna litera. Podmienia numer w sw.js i index.html.
   Uruchamiać przed KAŻDĄ publikacją zmian w skryptach, stylach albo danych. */
var fs=require("fs"),path=require("path"),root=path.join(__dirname,"..");
var sw=fs.readFileSync(path.join(root,"sw.js"),"utf8");
var m=sw.match(/przewodnik-(\d{8}[a-z])/); if(!m){console.error("Nie znaleziono numeru wersji w sw.js");process.exit(1);}
var stary=m[1],nowy=process.argv[2];
if(!nowy){
  var d=new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Warsaw"}).format(new Date()).replace(/-/g,"");
  nowy=d+(stary.slice(0,8)===d?String.fromCharCode(stary.charCodeAt(8)+1):"a");
}
if(!/^\d{8}[a-z]$/.test(nowy)){console.error("Zły format numeru: "+nowy);process.exit(1);}
var ile=0;
["sw.js","index.html"].forEach(function(f){
  var p=path.join(root,f),t=fs.readFileSync(p,"utf8"),n=t.split(stary).length-1;
  if(n){fs.writeFileSync(p,t.split(stary).join(nowy));ile+=n;console.log(f+": "+n);}
});
console.log(stary+" -> "+nowy+" ("+ile+" miejsc)");
/* przy każdym wydaniu odśwież punkty i listę plików mapy do chodzenia */
try{require("child_process").execFileSync(process.execPath,[path.join(__dirname,"mapa-punkty.js")],{stdio:"inherit"});}catch(e){console.error("UWAGA: tools/mapa-punkty.js nie powiodło się");process.exit(1);}
