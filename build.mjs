import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
const read = name => readFileSync(new URL(name,import.meta.url),"utf8");
const json = name => JSON.parse(read(name));
const groups = ["skulltulas","hearts","containers","secrets","rewards","beans"];
const entries = groups.flatMap(name => json("data/"+name+".json"));
const languages = ["pt","en","es"];
const categories = ["skulltula","heart","container","secret","quest","upgrade","equipment"];
assert.equal(entries.filter(e=>e.category==="skulltula").length,100);
assert.equal(entries.filter(e=>e.category==="heart").length,36);
assert.equal(entries.filter(e=>e.category==="container").length,8);
assert.equal(new Set(entries.map(e=>e.id)).size,entries.length);
for(const entry of entries){
  assert.match(entry.id,/^[a-z0-9-]+$/);
  assert.ok(categories.includes(entry.category),entry.id);
  assert.ok(["child","adult","both","unknown"].includes(entry.era),entry.id);
  assert.ok(typeof entry.area==="string"&&entry.area.trim(),entry.id);
  assert.equal(new URL(entry.source).protocol,"https:",entry.id);
  for(const language of languages){
    const steps=entry[language];
    assert.ok(Array.isArray(steps)&&[4,5].includes(steps.length),entry.id+" "+language);
    assert.equal(steps.length,entry.en.length,entry.id+" "+language);
    if (["skulltula","heart","container"].includes(entry.category)) {
      assert.equal(steps.length,5,entry.id+" "+language);
    }
    assert.ok(steps.every(text=>typeof text==="string"&&text.trim()),entry.id+" "+language);
  }
}
const mapLinks={...json("data/map-extras.json"),...json("data/map-links.json")};
const areaMaps=json("data/area-maps.json");
const embedAreas=json("data/embed-areas.json");
const embedPoints=json("data/embed-points.json");
const locationPhotos=json("data/location-photos.json");
const ptMapPoints=json("data/pt-map-points.json");
const ptMapViews=json("data/pt-map-views.json");
for(const id of Object.values(embedAreas))assert.match(id,/^[a-z0-9-]+$/);
for(const [id,marker] of Object.entries(embedPoints)){
  assert.ok(entries.some(entry=>entry.id===id),id);
  assert.match(marker,/^[a-z0-9-]+$/);
}
for(const url of Object.values(areaMaps))assert.equal(new URL(url).protocol,"https:");
const ids=new Set(entries.map(entry=>entry.id));
for(const [id,photo] of Object.entries(locationPhotos)){
  assert.ok(ids.has(id),id);
  assert.equal(new URL(photo.url).protocol,"https:",id);
  assert.equal(new URL(photo.source).protocol,"https:",id);
  assert.ok(typeof photo.label==="string"&&photo.label.trim(),id);
}
for(const [id,{x,y,world,floor}] of Object.entries(ptMapPoints)){
  assert.ok(ids.has(id)&&ptMapViews.worlds[world],id);
  assert.ok([x,y].every(value=>Number.isFinite(value)&&value>=0&&value<=100),id);
  assert.ok(typeof floor==="string"&&floor.trim(),id);
}
for(const [id,{image,width,height}] of Object.entries(ptMapViews.worlds)){
  assert.equal(new URL(image).protocol,"https:",id);
  assert.ok([width,height].every(value=>Number.isInteger(value)&&value>0),id);
}
for(const [area,{x,y}] of Object.entries(ptMapViews.areas)){
  assert.ok(embedAreas[area],area);
  assert.ok([x,y].every(value=>Number.isFinite(value)&&value>=0&&value<=100),area);
}
for(const [id,links] of Object.entries(mapLinks)){
  assert.ok(ids.has(id),id);
  assert.ok(Object.keys(links).length>0,id);
  for(const [kind,url] of Object.entries(links)){
    assert.ok(["areaUrl","pointUrl"].includes(kind),id);
    assert.equal(new URL(url).protocol,"https:",id);
  }
}
for(const category of ["skulltula","heart","container"]){
  for(const entry of entries.filter(entry=>entry.category===category)){
    assert.ok(ptMapPoints[entry.id]&&locationPhotos[entry.id],entry.id+" Portuguese pin and location photo");
  }
  const points=entries.filter(entry=>entry.category===category).map(entry=>mapLinks[entry.id]?.pointUrl);
  assert.ok(points.every(Boolean),category+" map coverage");
  assert.equal(new Set(points).size,points.length,category+" map points must be distinct");
  const embedded=entries.filter(entry=>entry.category===category).map(entry=>embedPoints[entry.id]);
  assert.ok(embedded.every(Boolean),category+" embedded map coverage");
  assert.equal(new Set(embedded).size,embedded.length,category+" embedded markers must be distinct");
}
const ui=json("locales.json");
for(const [key,translations] of Object.entries(ui)){
  assert.equal(translations.length,3,key);
  assert.ok(translations.every(text=>typeof text==="string"&&text.trim()),key);
}
const cover="https://edvaldocastro.github.io/zelda-ocarina/hyrule-share.jpg";
const marks=[
  '<meta property="og:image" content="'+cover+'">',
  '<meta property="og:image:width" content="1200">',
  '<meta property="og:image:height" content="630">',
  '<meta property="og:image:type" content="image/jpeg">',
  '<meta name="twitter:card" content="summary_large_image">'
].join("\n");
const html = read("index.template.html")
  .replace("<!--OG_COVER-->",()=>marks)
  .replace("/*STYLE*/",()=>':root{--hero:url("./hyrule-hero.jpg")}\n'+read("styles.css"))
  .replace("/*DATA*/",()=>JSON.stringify({entries,ui,mapLinks,areaMaps,embedAreas,embedPoints,locationPhotos,ptMapPoints,ptMapViews}).replaceAll("<","\\u003c"))
  .replace("/*APP*/",()=>read("app.js").replace(/<\/script/gi,"<\\/script"));
assert.ok(Buffer.byteLength(html.slice(0,html.indexOf("</head>"))) < 300_000);
writeFileSync(new URL("index.html",import.meta.url),html);
console.log(Object.fromEntries(categories.map(category=>[category,entries.filter(entry=>entry.category===category).length])));
console.log("Map links:",Object.values(mapLinks).filter(link=>link.pointUrl).length,"points,",Object.values(mapLinks).filter(link=>link.areaUrl).length,"area links");
console.log("Portuguese map pins:",Object.keys(ptMapPoints).length,"· location screenshots:",Object.keys(locationPhotos).length);
