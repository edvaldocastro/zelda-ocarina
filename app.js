const {entries, ui} = JSON.parse(document.querySelector("#data").textContent);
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
let page = "explore", opened = "", previousPage = "explore", limit = 30;
const main = document.querySelector("#main");
const language = document.querySelector("#language");
const t = key => ui[key]?.[languages.indexOf(state.lang)] || key;
const guide = entry => entry[state.lang.slice(0,2)];
const esc = value => String(value ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
const norm = value => value.normalize("NFD").replace(/\p{M}/gu,"").toLowerCase();
const allAreas = [...new Set(entries.map(entry => entry.area))].sort();
const cats = ["skulltula","heart","secret","quest","upgrade","equipment"].filter(key=>entries.some(entry=>entry.category===key));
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
  "Lon Lon Ranch":["Rancho Lon Lon","Rancho Lon Lon"],
  "Forest Temple":["Templo da Floresta","Templo del Bosque"],
  "Fire Temple":["Templo do Fogo","Templo del Fuego"],
  "Water Temple":["Templo da Água","Templo del Agua"],
  "Shadow Temple":["Templo das Sombras","Templo de las Sombras"],
  "Spirit Temple":["Templo do Espírito","Templo del Espíritu"],
  "Gerudo Valley":["Vale Gerudo","Valle Gerudo"],
  "Zora's Domain":["Domínio Zora","Región de los Zora"],
  "Zora Domain":["Domínio Zora","Región de los Zora"],
  "Goron City":["Cidade Goron","Ciudad Goron"]
};
const name = area => nicknames[area]?.[state.lang === "pt-BR" ? 0 : state.lang === "es-ES" ? 1 : -1] || area;
const matched = entry => {
  const searchable = norm([entry.area,name(entry.area),t(entry.category),entry.id,...(state.spoilers ? [guide(entry)[0]] : guide(entry))].join(" "));
  return (region===null||page!=="map"||anchors[region][0].test(entry.area)) && (!state.area || entry.area===state.area) &&
    (!state.category || entry.category===state.category) &&
    (!state.era || [state.era,"both"].includes(entry.era)) &&
    (!state.status || state.done.includes(entry.id)===(state.status==="done")) &&
    (page!=="favourites"||state.favourites.includes(entry.id)) &&
    searchable.includes(norm(state.query.trim()));
};
const select = (field, values, names=values.map(t)) =>
  '<label>'+t(({area:"where",status:"progress"})[field]||field)+'<select data-filter="'+field+'"><option value="">'+t("all")+'</option>'+
  values.map((value,i)=>'<option value="'+esc(value)+'" '+(state[field]===value?'selected':'')+'>'+esc(names[i])+'</option>').join("")+'</select></label>';
const tag = e => [t(e.category),name(e.area),t(e.era),e.night?t("night"):""].filter(Boolean).map(esc).join(" · ");
function list(){
  const visible = entries.filter(matched);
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
 [/kokiri|deku tree|forest temple|lost woods|sacred forest/i,"Kokiri Forest","3 / 4"]
];
function atlas(){
 const nodes = anchors.map(([re,area,pos],i) =>
  '<button style="grid-area:'+pos+'" data-action="area" data-region="'+i+'" aria-pressed="'+(region===i)+'">'+esc(name(area))+
  '<small>'+entries.filter(e=>re.test(e.area)).length+'</small></button>').join("");
 return '<p class="hint">'+t("atlasNote")+'</p><div class="atlas">'+nodes+'</div>'+
 (region!==null?'<div class="filters">'+select("area",allAreas.filter(a=>anchors[region][0].test(a)),allAreas.filter(a=>anchors[region][0].test(a)).map(name))+'</div>':'');
}
let region=null;
function explore(){
 const metrics = [["skulltula",entries.filter(e=>e.category==="skulltula")],["heart",entries.filter(e=>e.category==="heart")],["allCount",entries]];
 main.innerHTML=
 (page==="explore"?'<div class="hero"><span class="kicker">OCARINA OF TIME · SWITCH 2</span><h1>'+t("hero")+'</h1><p>'+t("intro")+'</p></div><div class="metrics">'+
 metrics.map(([label,group])=>'<div><b>'+group.filter(e=>state.done.includes(e.id)).length+' / '+group.length+'</b>'+t(label)+'</div>').join("")+'</div>':
 '<h1>'+t(page)+'</h1>')+
 (page==="map"?atlas():"")+
  '<div class="filters"><label>'+t("search")+'<input type="search" id="query" value="'+esc(state.query)+'"></label>'+
 select("category",cats)+select("area",allAreas,allAreas.map(name))+select("era",["child","adult"])+select("status",["done","pending"])+
 '<button data-action="clear">'+t("clear")+'</button></div><div id="results"></div>';
 list();
}
let revealed=false;
function detail(e){
 const [title,arrival,action,requirements] = guide(e);
 const done=state.done.includes(e.id);
 main.innerHTML='<a href="#'+previousPage+'">'+t("back")+'</a><article class="panel"><div class="line"><small class="tag">'+tag(e)+'</small>'+fav(e)+'</div><h1>'+esc(title)+'</h1>'+
 '<h2>'+t("arrival")+'</h2><p>'+esc(arrival)+'</p>'+
 (revealed||!state.spoilers?'<ol><li><b>'+t("requires")+'</b><br>'+esc(requirements)+'</li><li><b>'+t("action")+'</b><br>'+esc(action)+'</li></ol>':
 '<button data-action="reveal">'+t("reveal")+'</button>')+
 '<p class="line"><button class="primary" data-action="done" data-id="'+e.id+'">'+(done?"✓ "+t("undo"):t("mark"))+'</button><a href="#map/'+e.id+'">'+t("map")+' ↗</a><a href="'+esc(e.source)+'" target="_blank" rel="noopener noreferrer">'+t("source")+' ↗</a></p></article>';
}
function render(){
 document.documentElement.lang=state.lang;
 language.value=state.lang;
 language.setAttribute("aria-label",t("language"));
 document.querySelector("#nav").innerHTML=["explore","map","favourites"].map(p=>'<a href="#'+p+'" '+(page===p&&!opened?'aria-current="page"':'')+'>'+t(p)+'</a>').join("");
 document.querySelector("#credits").innerHTML=esc(t("fans"))+" "+esc(t(storage?"storage":"storageFail"))+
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
   if(to.startsWith("map/")){
     const entry=byId[to.slice(4)];
     if(entry){
       const index=anchors.findIndex(([re])=>re.test(entry.area));
       region=index < 0 ? null : index;
       Object.assign(state,{query:"",category:"",era:"",status:"",area:entry.area});
     }
   }
 }
 limit=30;revealed=false;render();window.scrollTo(0,0);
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
 if(action==="more"){limit+=30;list();return;}
 if(action==="reveal")revealed=true;
 if(action==="fav"&&Object.hasOwn(byId,id))toggle("favourites",id);
 if(action==="done"&&Object.hasOwn(byId,id))toggle("done",id);
 if(action==="clear"){Object.assign(state,{query:"",area:"",category:"",era:"",status:""});region=null;limit=30;}
 if(action==="area"){region=Number(button.dataset.region);state.area="";limit=30;}
 save();render();
 if(action==="area")document.querySelector("#results").scrollIntoView({block:"start"});
});
window.addEventListener("hashchange",navigate);
navigate();
