import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
const read = name => readFileSync(new URL(name,import.meta.url),"utf8");
const json = name => JSON.parse(read(name));
const groups = ["skulltulas","hearts","secrets","rewards","beans"];
const entries = groups.flatMap(name => json("data/"+name+".json"));
const languages = ["pt","en","es"];
const categories = ["skulltula","heart","secret","quest","upgrade","equipment"];
assert.equal(entries.filter(e=>e.category==="skulltula").length,100);
assert.equal(entries.filter(e=>e.category==="heart").length,36);
assert.equal(new Set(entries.map(e=>e.id)).size,entries.length);
for(const entry of entries){
  assert.match(entry.id,/^[a-z0-9-]+$/);
  assert.ok(categories.includes(entry.category),entry.id);
  assert.ok(["child","adult","both","unknown"].includes(entry.era),entry.id);
  assert.ok(typeof entry.area==="string"&&entry.area.trim(),entry.id);
  assert.equal(new URL(entry.source).protocol,"https:",entry.id);
  for(const language of languages){
    const steps=entry[language];
    assert.equal(steps.length,4,entry.id+" "+language);
    assert.ok(steps.every(text=>typeof text==="string"&&text.trim()),entry.id+" "+language);
  }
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
  .replace("/*DATA*/",()=>JSON.stringify({entries,ui}).replaceAll("<","\\u003c"))
  .replace("/*APP*/",()=>read("app.js").replace(/<\/script/gi,"<\\/script"));
assert.ok(Buffer.byteLength(html.slice(0,html.indexOf("</head>"))) < 300_000);
writeFileSync(new URL("index.html",import.meta.url),html);
console.log(Object.fromEntries(categories.map(category=>[category,entries.filter(entry=>entry.category===category).length])));
