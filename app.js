const {entries, ui, mapLinks, areaMaps, embedAreas, embedPoints, locationPhotos, ptMapPoints, ptMapViews} = JSON.parse(document.querySelector("#data").textContent);
const byId = Object.fromEntries(entries.map(entry => [entry.id, entry]));
const languages = ["pt-BR", "en-GB", "es-ES"];
const state = {
  lang: ({pt:"pt-BR",en:"en-GB",es:"es-ES"})[navigator.language.split("-")[0]] || "pt-BR",
  done: [], favourites: [], spoilers: true,
  query:"", area:"", category:"", era:"", status:""
};
const key = "hyrule.oot.switch2.v1";
let storage = true;
try { Object.assign(state, JSON.parse(localStorage.getItem(key))); }
catch { storage = false; }
if (!languages.includes(state.lang)) state.lang = "pt-BR";
const save = () => {
  try { localStorage.setItem(key,JSON.stringify(state)); }
  catch { storage = false; }
};
let page = "explore", opened = "", previousPage = "explore", limit = 30, mapFocus = "";
const main = document.querySelector("#main");
const language = document.querySelector("#language");
const t = (key,lang=state.lang) => ui[key]?.[languages.indexOf(lang)] || key;
const guide = (entry,lang=state.lang) => entry[lang.slice(0,2)];
const esc = value => String(value ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const norm = value => value.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
const areaAliases = {
  "Hyrule Castle Town":"Castle Town", "Kakariko Graveyard":"Graveyard",
  "Gerudo's Fortress":"Gerudo Fortress", "Evil Desert Colossus":"Desert Colossus",
  "Zora Domain":"Zora's Domain", "Zora Fountain":"Zora's Fountain", "Zora River":"Zora's River"
};
const areaOf = entry => areaAliases[entry.area] || entry.area;
state.area = areaAliases[state.area] || state.area;
const allAreas = [...new Set(entries.map(areaOf))].sort();
const cats = ["skulltula","heart","container","secret","quest","upgrade","equipment"].filter(key=>entries.some(entry=>entry.category===key));
const nicknames = {
  "Kokiri Forest":["Floresta Kokiri","Bosque Kokiri"],
  "Lost Woods":["Bosque Perdido","Bosque Perdido"],
  "Hyrule Field":["Campo de Hyrule","Llanura de Hyrule"],
  "Kakariko Village":["Vila Kakariko","Aldea Kakariko"],
  "Lake Hylia":["Lago Hylia","Lago de Hylia"],
  "Death Mountain":["Montanha da Morte","Montaña de la Muerte"],
  "Death Mountain Trail":["Trilha da Montanha da Morte","Sendero de la Montaña de la Muerte"],
  "Death Mountain Crater":["Cratera da Montanha da Morte","Cráter de la Montaña de la Muerte"],
  "Hyrule Castle":["Castelo de Hyrule","Castillo de Hyrule"],
  "Castle Town":["Cidade do Castelo","Ciudadela de Hyrule"],
  "Hyrule Castle Town":["Cidade do Castelo","Ciudadela de Hyrule"],
  "Castle Town & Hyrule Castle":["Cidade e Castelo de Hyrule","Ciudadela y Castillo de Hyrule"],
  "Inside the Deku Tree":["Interior da Árvore Deku","Interior del Gran Árbol Deku"],
  "Graveyard":["Cemitério","Cementerio"],
  "Kakariko Graveyard":["Cemitério de Kakariko","Cementerio de Kakariko"],
  "Bottom of the Well":["Fundo do Poço","Fondo del Pozo"],
  "Dodongo's Cavern":["Caverna dos Dodongos","Cueva de los Dodongos"],
  "Desert Colossus":["Colosso do Deserto","Coloso del Desierto"],
  "Ganondorf’s Castle":["Castelo de Ganondorf","Castillo de Ganondorf"],
  "Gerudo Fortress":["Fortaleza Gerudo","Fortaleza Gerudo"],
  "Haunted Wasteland":["Deserto Assombrado","Desierto Encantado"],
  "Ice Cavern":["Caverna de Gelo","Caverna de Hielo"],
  "Jabu-Jabu's Belly":["Barriga de Jabu-Jabu","Tripa de Jabu-Jabu"],
  "Sacred Forest Meadow":["Prado da Floresta Sagrada","Pradera del Bosque Sagrado"],
  "Sacred Grove":["Bosque Sagrado","Arboleda Sagrada"],
  "Lon Lon Ranch":["Rancho Lon Lon","Rancho Lon Lon"],
  "Forest Temple":["Templo da Floresta","Templo del Bosque"],
  "Fire Temple":["Templo do Fogo","Templo del Fuego"],
  "Water Temple":["Templo da Água","Templo del Agua"],
  "Shadow Temple":["Templo das Sombras","Templo de las Sombras"],
  "Spirit Temple":["Templo do Espírito","Templo del Espíritu"],
  "Gerudo Valley":["Vale Gerudo","Valle Gerudo"],
  "Zora's Domain":["Domínio Zora","Región de los Zora"],
  "Zora Domain":["Domínio Zora","Región de los Zora"],
  "Zora's Fountain":["Fonte Zora","Fuente de los Zora"],
  "Zora's River":["Rio Zora","Río Zora"],
  "Goron City":["Cidade Goron","Ciudad Goron"]
};
const name = (area,lang=state.lang) => nicknames[area]?.[lang === "pt-BR" ? 0 : lang === "es-ES" ? 1 : -1] || area;
const worldMap = "https://questfern.com/oot/guides/interactive-map/";
const embeddedMap = "https://zeldacollection.de/en/walkthroughs/ocarina-of-time-switch-2/interactive-map/";
const mapDialog = document.querySelector("#map-viewer");
const mapFrame = document.querySelector("#interactive-map-frame");
const atlasMapView = document.querySelector("#atlas-map-view");
const mapLanguage = document.querySelector("#map-language");
const mapDetailMode = document.querySelector("#map-detail-mode");
const mapText = key => t(key,mapLanguage.value);
const portuguese = "pt-BR";
const mappedEntries = entries.filter(entry=>ptMapPoints[entry.id]);
const mappedAreas = [...new Set(mappedEntries.map(areaOf))].sort((a,b)=>name(a,portuguese).localeCompare(name(b,portuguese),portuguese));
let mapEntry, mapArea="", mapCategory="", mapFloor="", mapZoom=1, mapDetailed=false;
const mapsByArea = new Map(Object.entries(areaMaps));
for(const entry of entries){
 const url=mapLinks[entry.id]?.areaUrl;
 if(url&&!mapsByArea.has(areaOf(entry)))mapsByArea.set(areaOf(entry),url);
}
const externalLink = (url, label) => '<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>';
const markerNumber = entry => ["skulltula","heart","container"].includes(entry.category) ? String(Number(entry.id.split("-")[1])) : "";
const markerIcon = entry => ["heart","container"].includes(entry.category) ? "♥" : entry.category === "skulltula" ? "✦" : "◆";
function mapButton(entry){
 const area = entry && (embedAreas[entry.area] || embedAreas[areaOf(entry)]);
 const label = entry && embedPoints[entry.id] ? "insideMap" : area ? "insideArea" : "interactiveMap";
 return '<button type="button" class="map-launch" aria-haspopup="dialog" data-action="map-open"'+(entry?' data-id="'+entry.id+'"':'')+'>'+t(label)+'</button>';
}
function setMapTarget(entry){
 mapEntry=entry;
 const area=entry && areaOf(entry);
 mapArea=mappedAreas.includes(area)?area:"";
 mapFloor=entry?ptMapPoints[entry.id]?.floor || "":"";
 mapCategory="";
 mapZoom=1;
}
function renderMap(){
 const lang=mapLanguage.value;
 const local=lang===portuguese&&!mapDetailed;
 document.querySelector("#map-viewer-title").textContent = mapEntry ? guide(mapEntry,lang)[0] : mapText("worldMap");
 document.querySelector("#map-world").textContent = mapText("worldMap");
 document.querySelector("#map-close").textContent = mapText("closeMap");
 const credit=document.querySelector("#map-credit");
 credit.textContent = mapText(local?"mapScheme":"mapProvider");
 if(local)credit.insertAdjacentHTML("beforeend"," "+externalLink(embeddedMap,"ZeldaCollection")+
   " · "+externalLink("https://zelda.mtwildwood.net/pt-br/map/","Ocarina of Time Remake Wiki"));
 mapLanguage.setAttribute("aria-label",mapText("mapLanguage"));
 mapDetailMode.hidden=lang!==portuguese;
 mapDetailMode.textContent=mapText(local?"referenceMap":"mapInPortuguese");
 atlasMapView.hidden=!local;
 mapFrame.hidden=local;
 if(local){
   mapFrame.removeAttribute("src");
   renderAtlasMap();
   return;
 }
 const url = new URL(lang==="es-ES"?"https://zeldacollection.de/es/guias/ocarina-of-time-switch-2/mapa/":embeddedMap);
 const marker = (mapEntry && (embedPoints[mapEntry.id] || embedAreas[mapEntry.area] || embedAreas[areaOf(mapEntry)])) || embedAreas[mapArea];
 if(marker)url.searchParams.set("zc_oot_switch2_marker",marker);
 url.hash = "interaktive-karte";
 mapFrame.title = mapText("interactiveMap");
 mapFrame.src = url.href;
}
function openMap(entry){
 mapLanguage.value=state.lang;
 mapDetailed=false;
 setMapTarget(entry);
 renderMap();
 if(!mapDialog.open)mapDialog.showModal();
}
document.querySelector("#map-close").addEventListener("click",()=>mapDialog.close());
document.querySelector("#map-world").addEventListener("click",()=>{setMapTarget();renderMap();});
mapLanguage.addEventListener("change",()=>{mapDetailed=false;renderMap();});
mapDetailMode.addEventListener("click",()=>{mapDetailed=!mapDetailed;renderMap();});
mapDialog.addEventListener("close",()=>{if(!mapDialog.open)mapFrame.removeAttribute("src");});
function mapActions(entry){
 const {pointUrl,areaUrl=mapsByArea.get(areaOf(entry))}=mapLinks[entry.id] || {};
 const links = [pointUrl && externalLink(pointUrl,t("pointMap")),areaUrl && externalLink(areaUrl,t("areaMap"))].filter(Boolean).join("");
 return '<div class="line map-links">'+mapButton(entry)+'</div>'+
  (links ? '<details class="map-sources"><summary>'+t("externalMaps")+'</summary><div class="line">'+links+
    '</div><small class="subtle">'+t("mapExternal")+'</small></details>' : "");
}
const matched = entry => {
  const area=areaOf(entry);
  const searchable = norm([entry.area,area,name(area),t(entry.category),entry.id,...(state.spoilers ? guide(entry).slice(0,2) : guide(entry))].join(" "));
  return (region===null||page!=="map"||anchors[region][0].test(area)) && (!state.area || area===state.area) &&
    (!state.category || entry.category===state.category) &&
    (!state.era || [state.era,"both"].includes(entry.era)) &&
    (!state.status || state.done.includes(entry.id)===(state.status==="done")) &&
    (page!=="favourites"||state.favourites.includes(entry.id)) &&
    searchable.includes(norm(state.query.trim()));
};
const select = (field, values, names=values.map(value=>t(value))) =>
  '<label>'+t(({area:"where",status:"progress"})[field]||field)+'<select data-filter="'+field+'"><option value="">'+t("all")+'</option>'+
  values.map((value,i)=>'<option value="'+esc(value)+'" '+(state[field]===value?'selected':'')+'>'+esc(names[i])+'</option>').join("")+'</select></label>';
const tag = e => [t(e.category),name(areaOf(e)),t(e.era),e.night?t("night"):""].filter(Boolean).map(esc).join(" · ");
function list(){
  const visible = entries.filter(matched);
  if(page==="map")localPoints(visible);
  document.querySelector("#results").innerHTML =
    '<p class="subtle" role="status">'+visible.length+' · '+t("entries")+'</p>'+
    (visible.length?'<div class="grid">'+visible.slice(0,limit).map(entry => {
      const completed = state.done.includes(entry.id);
      return '<article class="card"><small class="tag">'+tag(entry)+'</small><h3>'+esc(guide(entry)[0])+'</h3>'+
      (completed?'<span class="check">✓ '+t("done")+'</span>':'')+
      '<div class="line"><a href="#'+entry.id+'">'+t("view")+'</a>'+fav(entry)+'</div></article>';
    }).join("")+'</div>':'<p>'+t("none")+'</p>')+
    (visible.length>limit?'<button class="more" data-action="more">'+t("more")+'</button>':'');
}
function fav(e){
 const active=state.favourites.includes(e.id);
 return '<button class="fav" data-action="fav" data-id="'+e.id+'" aria-pressed="'+active+'" aria-label="'+t(active?"remove":"save")+'">'+(active?"♥":"♡")+'</button>';
}
const anchors = [
 [/castle|market|guard house|ganon|temple of time/i,"Hyrule Castle","1 / 3"],
 [/death mountain|dodongo|goron|fire temple/i,"Death Mountain","1 / 4"],
 [/gerudo|haunted wasteland|desert|spirit temple/i,"Gerudo Valley","2 / 1"],
 [/field|ranch/i,"Hyrule Field","2 / 3"],
 [/kakariko|graveyard|shadow temple|well/i,"Kakariko Village","2 / 4"],
 [/zora|jabu|ice cavern/i,"Zora's Domain","2 / 5"],
 [/lake|water temple|fishing/i,"Lake Hylia","3 / 2"],
 [/kokiri|deku tree|forest temple|lost woods|sacred forest|sacred grove/i,"Kokiri Forest","3 / 4"]
];
function atlas(){
 const nodes = anchors.map(([re,area,pos],i) =>
  '<button style="grid-area:'+pos+'" data-action="area" data-region="'+i+'" aria-pressed="'+(region===i)+'">'+esc(name(area))+
  '<small>'+entries.filter(e=>re.test(areaOf(e))).length+'</small></button>').join("");
 return '<div class="atlas-heading"><h1>'+t("worldMap")+'</h1>'+mapButton()+'</div>'+
 '<p class="hint">'+t("atlasNote")+'</p><div class="atlas" aria-label="'+t("worldMap")+'">'+nodes+'</div>';
}
function renderAtlasMap(){
 const options=(values,current,label)=>values.map(value=>'<option value="'+esc(value)+'"'+(value===current?' selected':'')+'>'+esc(label(value))+'</option>').join("");
 const localEntries=mappedEntries.filter(entry=>areaOf(entry)===mapArea);
 const floors=[...new Set(localEntries.map(entry=>ptMapPoints[entry.id].floor || ""))].sort((a,b)=>a.localeCompare(b,"pt-BR",{numeric:true}));
 const categories=cats.filter(category=>localEntries.some(entry=>entry.category===category));
 const points=localEntries.filter(entry=>(ptMapPoints[entry.id].floor||"")===mapFloor&&(!mapCategory||entry.category===mapCategory));
 const pins=points.map(entry=>{
   const {x,y}=ptMapPoints[entry.id];
   const title=guide(entry,portuguese)[0];
   return '<button class="atlas-pin" type="button" data-map-item="'+entry.id+'" style="left:'+x+'%;top:'+y+'%" aria-pressed="'+(mapEntry?.id===entry.id)+'" aria-label="'+esc(title)+'" title="'+esc(title)+'">'+
    '<span aria-hidden="true">'+markerIcon(entry)+'</span> '+esc(markerNumber(entry)||title)+(state.done.includes(entry.id)?" ✓":"")+'</button>';
 }).join("");
 const areas=mappedAreas.map(area=>{
   const point=ptMapViews.areas[area];
   if(!point)return "";
   const title=name(area,portuguese);
   return '<button class="atlas-pin atlas-area-pin" type="button" data-map-area="'+esc(area)+'" style="left:'+point.x+'%;top:'+point.y+'%" aria-label="'+esc(title)+'" title="'+esc(title)+'">◆</button>';
 }).join("");
 const world=localEntries.find(entry=>ptMapPoints[entry.id].floor===mapFloor);
 const view=ptMapViews.worlds[world?ptMapPoints[world.id].world:"overworld"];
 atlasMapView.innerHTML='<div class="atlas-map-controls">'+
   '<label>'+mapText("where")+'<select id="atlas-map-area">'+options(["",...mappedAreas],mapArea,area=>area?name(area,portuguese):mapText("worldMap"))+'</select></label>'+
   (floors.length>1||floors[0]?'<label>'+mapText("mapFloor")+'<select id="atlas-map-floor">'+options(floors,mapFloor,floor=>floor||mapText("ground"))+'</select></label>':"")+
   (categories.length?'<label>'+mapText("category")+'<select id="atlas-map-category">'+options(["",...categories],mapCategory,category=>mapText(category||"all"))+'</select></label>':"")+
   (points.length?'<label>'+mapText("mapMarker")+'<select id="atlas-map-marker">'+options(["",...points.map(entry=>entry.id)],mapEntry?.id||"",id=>id?guide(byId[id],portuguese)[0]:mapText("chooseMarker"))+'</select></label>':"")+
   '<div class="atlas-map-zoom"><button type="button" data-map-zoom="out" aria-label="'+mapText("zoomOut")+'">−</button><button type="button" data-map-zoom="reset" aria-label="'+mapText("zoomReset")+'">100%</button><button type="button" data-map-zoom="in" aria-label="'+mapText("zoomIn")+'">+</button></div>'+
   '</div><div class="atlas-map-scroll" tabindex="0" aria-label="'+esc(name(mapArea,portuguese)||mapText("worldMap"))+'">'+
   '<div class="atlas-map-surface" style="aspect-ratio:'+view.width+'/'+view.height+'"><img class="atlas-map-image" src="'+esc(view.image)+'" alt="" referrerpolicy="no-referrer">'+(mapArea?pins:areas)+'</div></div>'+
   '<p class="atlas-map-unavailable subtle" hidden>'+mapText("mapImageUnavailable")+'</p>'+
   (mapEntry?'<div class="atlas-map-selection"><p>'+esc(guide(mapEntry,portuguese)[1])+'</p><a id="atlas-map-guide" href="#'+mapEntry.id+'">'+mapText("view")+'</a></div>':"");
 resizeAtlasMap();
 const selected=atlasMapView.querySelector('[aria-pressed="true"]');
 if(selected)atlasMapView.querySelector(".atlas-map-scroll").scrollTop=selected.offsetTop-selected.parentElement.clientHeight/3;
}
atlasMapView.addEventListener("error",event=>{
 if(!event.target.matches(".atlas-map-image"))return;
 event.target.hidden=true;
 atlasMapView.querySelector(".atlas-map-unavailable").hidden=false;
},true);
function resizeAtlasMap(){
 atlasMapView.querySelector(".atlas-map-surface").style.setProperty("--map-scale",mapZoom);
 atlasMapView.querySelector('[data-map-zoom="reset"]').textContent=Math.round(mapZoom*100)+"%";
 atlasMapView.querySelector('[data-map-zoom="out"]').disabled=mapZoom===1;
 atlasMapView.querySelector('[data-map-zoom="in"]').disabled=mapZoom===3;
}
function chooseMapArea(area){
 setMapTarget();
 mapArea=area;
 const first=mappedEntries.find(entry=>areaOf(entry)===area);
 mapFloor=ptMapPoints[first?.id]?.floor||"";
}
atlasMapView.addEventListener("change",event=>{
 const {id,value}=event.target;
 if(id==="atlas-map-area")chooseMapArea(value);
 else if(id==="atlas-map-floor"){mapFloor=value;mapEntry=undefined;}
 else if(id==="atlas-map-category"){mapCategory=value;mapEntry=undefined;}
 else if(id==="atlas-map-marker")mapEntry=byId[value];
 else return;
 renderMap();
 if(id==="atlas-map-marker"&&value)atlasMapView.querySelector('[aria-pressed="true"]')?.scrollIntoView({block:"nearest",inline:"nearest"});
 document.getElementById(id)?.focus();
});
atlasMapView.addEventListener("click",event=>{
 const button=event.target.closest("button");
 if(event.target.id==="atlas-map-guide"){mapDialog.close();return;}
 if(!button)return;
 if(button.dataset.mapArea){
   chooseMapArea(button.dataset.mapArea);
   renderMap();
   document.querySelector("#atlas-map-area").focus();
 } else if(button.dataset.mapItem){
   mapEntry=byId[button.dataset.mapItem];
   const {scrollLeft,scrollTop}=atlasMapView.querySelector(".atlas-map-scroll");
   renderMap();
   atlasMapView.querySelector(".atlas-map-scroll").scrollTo(scrollLeft,scrollTop);
   atlasMapView.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
 } else if(button.dataset.mapZoom){
   const action=button.dataset.mapZoom;
   mapZoom=action==="reset"?1:Math.max(1,Math.min(3,mapZoom+(action==="in" ? .25 : -.25)));
   resizeAtlasMap();
 }
});
let region=null;
function localPoints(visible){
 const container=document.querySelector("#area-points");
 if((!state.area&&region===null)||!visible.length){container.innerHTML="";return;}
 const areaLabel = state.area ? name(state.area) : name(anchors[region][1]);
 const entry = visible.find(item=>item.id===mapFocus) || visible[0];
 const groups=Object.groupBy(visible,item=>item.category);
 const buttons=Object.entries(groups).map(([category,items])=>
  '<div class="marker-group"><h3>'+t(category)+'</h3><div class="marker-grid">'+items.map(item=>
    '<button data-action="map-point" data-id="'+item.id+'" aria-pressed="'+(entry.id===item.id)+'" aria-label="'+esc(guide(item)[0])+'">'+
    '<span aria-hidden="true">'+markerIcon(item)+'</span> '+esc(markerNumber(item)||guide(item)[0])+(state.done.includes(item.id)?' ✓':'')+'</button>').join("")+'</div></div>').join("");
 container.innerHTML='<section class="local-map"><h2>'+t("areaPoints")+' · '+esc(areaLabel)+'</h2><p class="subtle">'+t("pointPicker")+'</p>'+
  buttons+'<article class="local-spot"><small class="tag">'+tag(entry)+'</small><h3>'+esc(guide(entry)[0])+'</h3><p>'+
  esc(guide(entry)[1])+'</p><div class="line"><a href="#'+entry.id+'">'+t("view")+'</a></div>'+mapActions(entry)+'</article></section>';
}
function explore(){
 const metrics = [["skulltula",entries.filter(e=>e.category==="skulltula")],["heart",entries.filter(e=>e.category==="heart")],["allCount",entries]];
 const areas=page==="map"&&region!==null?allAreas.filter(area=>anchors[region][0].test(area)):allAreas;
 main.innerHTML=
 (page==="explore"?'<div class="hero"><span class="kicker">OCARINA OF TIME · SWITCH 2</span><h1>'+t("hero")+'</h1><p>'+t("intro")+'</p></div><div class="metrics">'+
 metrics.map(([label,group])=>'<div><b>'+group.filter(e=>state.done.includes(e.id)).length+' / '+group.length+'</b>'+t(label)+'</div>').join("")+'</div>':
 page==="map"?"":'<h1>'+t(page)+'</h1>')+
 (page==="map"?atlas():"")+
  '<div class="filters"><label>'+t("search")+'<input type="search" id="query" value="'+esc(state.query)+'"></label>'+
 select("category",cats)+select("area",areas,areas.map(area=>name(area)))+select("era",["child","adult"])+select("status",["done","pending"])+
 '<button data-action="clear">'+t("clear")+'</button></div>'+(page==="map"?'<div id="area-points"></div>':'')+'<div id="results"></div>';
 list();
}
let revealed=false;
function locationPhoto(entry){
 const photo=locationPhotos[entry.id];
 if(!photo)return "";
 const label=t("locationPhoto")+" · "+guide(entry)[0]+" · "+name(areaOf(entry));
 return '<figure class="location-photo"><a href="'+esc(photo.url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+esc(t("openPhoto"))+'">'+
 '<img src="'+esc(photo.url)+'" loading="lazy" decoding="async" referrerpolicy="no-referrer" alt="'+esc(label)+'"></a>'+
 '<p class="subtle" hidden>'+t("photoUnavailable")+'</p><figcaption>'+esc(t("locationPhoto"))+' · '+externalLink(photo.source,photo.label)+'</figcaption></figure>';
}
main.addEventListener("error",event=>{
 const figure=event.target.closest(".location-photo");
 if(!figure||event.target.tagName!=="IMG")return;
 event.target.parentElement.hidden=true;
 figure.querySelector("p").hidden=false;
},true);
function detail(e){
 const [title,arrival,action,requirements,collect] = guide(e);
 const done=state.done.includes(e.id);
 const steps=[[t("requires"),requirements],[t("arrival"),arrival]];
 if(collect&&e.category==="heart")steps.push([t("landmark"),collect]);
 steps.push([t("action"),action]);
 if(collect&&e.category!=="heart")steps.push([t("collect"),collect]);
 const show=revealed||!state.spoilers;
 main.innerHTML='<a href="#'+previousPage+'">'+t("back")+'</a><article class="panel"><div class="line"><small class="tag">'+tag(e)+'</small>'+fav(e)+'</div><h1>'+esc(title)+'</h1>'+
 (show?'<ol class="guide-steps">'+steps.map(([heading,body])=>'<li><h2>'+heading+'</h2><p>'+esc(body)+'</p></li>').join("")+'</ol>'+locationPhoto(e):
 '<h2>'+t("arrival")+'</h2><p>'+esc(arrival)+'</p><button data-action="reveal">'+t("reveal")+'</button>')+
 '<section class="detail-map"><h2>'+t("where")+' · '+esc(name(areaOf(e)))+'</h2>'+
 '<div class="line"><a href="#map/'+e.id+'">'+t("localAtlas")+'</a></div>'+(mapActions(e)||'<p class="subtle">'+t("markerUnavailable")+'</p>')+'</section>'+
 '<p class="line"><button class="primary" data-action="done" data-id="'+e.id+'">'+(done?"✓ "+t("undo"):t("mark"))+'</button>'+externalLink(e.source,t("source"))+'</p></article>';
}
function render(){
 document.documentElement.lang=state.lang;
 language.value=state.lang;
 language.setAttribute("aria-label",t("language"));
 document.querySelector("#nav").innerHTML=["explore","map","favourites"].map(p=>'<a href="#'+p+'" '+(page===p&&!opened?'aria-current="page"':'')+'>'+t(p)+'</a>').join("");
 document.querySelector("#credits").innerHTML=esc(t("fans"))+" "+esc(t(storage?"storage":"storageFail"))+
 ' '+externalLink(worldMap,t("worldExternal"))+
 ' <a href="https://www.nintendo.com/us/whatsnew/its-time-experience-the-legend-of-zelda-ocarina-of-time-reborn-exclusively-for-nintendo-switch-2/">'+t("official")+'</a>'+
 ' <label><input id="spoilers" type="checkbox" '+(state.spoilers?'checked':'')+'> '+t("spoiler")+'</label>';
 if(opened)detail(byId[opened]);else explore();
}
function navigate(){
 const to=location.hash.slice(1);
 if(Object.hasOwn(byId,to)){if(!opened)previousPage=page;opened=to;}
 else{
   opened="";
   page=["map","favourites"].includes(to)||to.startsWith("map/") ? to.split("/")[0] : "explore";
   region=null;
   mapFocus="";
   if(to.startsWith("map/")){
     const entry=byId[to.slice(4)];
     if(entry){
       mapFocus=entry.id;
       const index=anchors.findIndex(([re])=>re.test(areaOf(entry)));
       region=index < 0 ? null : index;
       Object.assign(state,{query:"",category:"",era:"",status:"",area:areaOf(entry)});
     }
   }
 }
 limit=30;revealed=false;render();
 if(mapFocus&&!opened)document.querySelector("#area-points")?.scrollIntoView({block:"start"});
 else window.scrollTo(0,0);
}
function toggle(k,id){state[k]=state[k].includes(id)?state[k].filter(value=>value!==id):[...state[k],id];}
document.addEventListener("input",e=>{if(e.target.id!=="query")return;state.query=e.target.value;limit=30;save();list();});
document.addEventListener("change",e=>{
 const target=e.target;
 if(target.id==="language")state.lang=target.value;
 else if(target.id==="spoilers")state.spoilers=target.checked;
 else if(target.dataset.filter){state[target.dataset.filter]=target.value;if(target.dataset.filter==="area"&&region!==null&&!anchors[region][0].test(state.area))region=null;limit=30;}
 else return;
 save();render();
});
document.addEventListener("click",e=>{
 const button=e.target.closest("[data-action]");
 if(!button)return;
 const {action,id}=button.dataset;
 if(action==="map-open"){openMap(Object.hasOwn(byId,id)?byId[id]:undefined);return;}
 if(action==="more"){limit+=30;list();return;}
 if(action==="map-point"&&Object.hasOwn(byId,id)){
   mapFocus=id;
   localPoints(entries.filter(matched));
   document.querySelector('[data-action="map-point"][data-id="'+id+'"]')?.focus({preventScroll:true});
   return;
 }
 if(action==="reveal")revealed=true;
 if(action==="fav"&&Object.hasOwn(byId,id))toggle("favourites",id);
 if(action==="done"&&Object.hasOwn(byId,id))toggle("done",id);
 if(action==="clear"){Object.assign(state,{query:"",area:"",category:"",era:"",status:""});region=null;limit=30;}
 if(action==="area"){region=Number(button.dataset.region);state.area="";mapFocus="";limit=30;}
 save();render();
 if(action==="area")document.querySelector("#area-points").scrollIntoView({block:"start"});
});
window.addEventListener("hashchange",navigate);
navigate();
