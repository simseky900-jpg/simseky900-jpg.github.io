{
const $=id=>document.getElementById(id),root=document.documentElement,body=document.body;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=()=>innerWidth<=760;
// Opened by double click (file://) a page may not fetch its own files, so that edition carries them as scripts: name.js calls veri(name, data)
const local=location.protocol==='file:',due=new Map();window.veri=(u,d)=>{due.get(u)?.(d);due.delete(u)};
const getJSON=u=>local?new Promise((ok,no)=>{due.set(u,ok);const s=document.createElement('script');s.src=u+'.js';s.onerror=()=>no(new Error(u));s.onload=()=>s.remove();document.head.append(s)}):fetch(u).then(r=>r.ok?r.json():Promise.reject(new Error(u+' '+r.status)));
const el=(t,a={},...c)=>{const e=Object.assign(document.createElement(t),a);e.append(...c);return e};

/* ---------- tiles ----------
   k/<n>.json are packs of [key, base64] rows; dizin.json says which pack holds "v/14/9509" -> "6141".
   v = vector (MVT), d = elevation (terrarium), b = share of ground that is built. t/ holds the satellite images. */
const index=getJSON('dizin.json'),packs=new Map();index.catch(()=>{});
const bytes=s=>Uint8Array.fromBase64?Uint8Array.fromBase64(s):Uint8Array.from(atob(s),c=>c.charCodeAt());
async function tile(key){
  const i=key.lastIndexOf('/'),n=(await index)[key.slice(0,i)]?.[key.slice(i+1)];if(n===undefined)return null;
  let p=packs.get(n);packs.delete(n);p??=getJSON(`k/${n}.json`).then(a=>new Map(a)).catch(()=>{packs.delete(n);return new Map()});
  packs.set(n,p);if(packs.size>26)packs.delete(packs.keys().next().value);
  const s=(await p).get(key);return s?bytes(s).buffer:null;
}
const solid=(w,c)=>new Promise(r=>{const v=el('canvas');v.width=v.height=w;if(c){const g=v.getContext('2d');g.fillStyle=c;g.fillRect(0,0,w,w)}v.toBlob(b=>r(b.arrayBuffer()))});
const flat=solid(512,'rgb(128,0,0)'),clear=solid(2);
maplibregl.addProtocol('k',async({url})=>{const key=url.slice(4),d=await tile(key);return{data:d||(key[0]==='v'?new ArrayBuffer(0):(await(key[0]==='d'?flat:clear)).slice(0))}});
maplibregl.addProtocol('uydu',async({url})=>{if(local)return{data:(await clear).slice(0)};const r=await fetch(url.slice(7));return{data:r.ok?await r.arrayBuffer():(await clear).slice(0)}});

/* ---------- sun ---------- */
const now=new Date(),day0=Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/864e5-10957.5;   // days from J2000, local date
const rad=Math.PI/180;
function sun(min){                                    // Istanbul time (UTC+3) -> altitude and azimuth over the city
  const d=day0+(min-180)/1440+.0,g=(357.529+.98560028*d)*rad,q=280.459+.98564736*d,l=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*rad,e=23.436*rad;
  const dec=Math.asin(Math.sin(e)*Math.sin(l)),ra=Math.atan2(Math.cos(e)*Math.sin(l),Math.cos(l));
  const H=((280.46062+360.98564737*d+29)*rad-ra),f=41.03*rad;
  const alt=Math.asin(Math.sin(f)*Math.sin(dec)+Math.cos(f)*Math.cos(dec)*Math.cos(H));
  const az=Math.atan2(-Math.sin(H),Math.tan(dec)*Math.cos(f)-Math.sin(f)*Math.cos(H));
  return{alt:alt/rad,az:(az/rad+360)%360};
}
/* Colours of the model at five heights of the sun */
const KEYS=[-9,-3,3,11,24],PAL={
  land:['#2f1e39','#735671','#f4cdb8','#f3ece6','#f6f5f3'],dis:['#22152b','#5b4560','#dcb4a6','#dcd6d2','#dfdedd'],
  sea:['#120d26','#2f3a66','#177088','#14899a','#1597a5'],deep:['#0a0718','#1b2350','#0b3f63','#08506d','#075a76'],
  wave:['#6d5a8f','#a78fb8','#ffd9c4','#c4ecec','#d3f2f1'],green:['#2a2b3a','#5e5e64','#c9b48c','#c3cfb0','#c5d3b4'],
  shade:['#0b0614','#2f1a44','#8a3f63','#6d6073','#77727e'],glow:['#d6217e','#d6417e','#ffffff','#ffffff','#ffffff'],light:['#59406a','#d79aa6','#fff0d9','#ffffff','#ffffff'],
  roof:['#6d4c7c','#a98098','#fbe0cf','#fbf8f4','#ffffff'],cast:['#1d1128','#51395a','#b98389','#c2b8bc','#cbc7ca'],
  road:['#ffd9e8','#ffdfe0','#fff6ec','#ffffff','#ffffff'],edge:['#7a2f5b','#8b5676','#c08a86','#b4acae','#b5b1b4'],
  line:['#ffd3e6','#ffe6ea','#4a2238','#2c2430','#2c2430'],lamp:['#f1dcff','#ffdfe4','#fff0dc','#ffffff','#ffffff'],lab:['#fff2f8','#fff2f8','#17131a','#17131a','#17131a'],halo:['#2a1733d9','#2a1733d9','#fff8f2d9','#fff8f2d9','#fff8f2d9']};
const SKY=[[-14,'#1a1030'],[-7,'#4d2d6b'],[-2,'#b63d78'],[3,'#f39a78'],[9,'#f6d9b8'],[18,'#a9dbe0'],[40,'#5fbccb']];
const hex=h=>[1,3,5,7].map(i=>i<h.length?parseInt(h.slice(i,i+2),16):255);
const mix=(a,b,t)=>{a=hex(a);b=hex(b);const v=a.map((x,i)=>x+(b[i]-x)*t);return`rgba(${v.slice(0,3).map(Math.round)},${(v[3]/255).toFixed(3)})`};
const at=(ks,cs,a)=>{let i=0;while(i<ks.length-2&&a>ks[i+1])i++;return mix(cs[i],cs[i+1],Math.min(1,Math.max(0,(a-ks[i])/(ks[i+1]-ks[i]))))};
const ramp=(a,x,y)=>Math.min(1,Math.max(0,(a-x)/(y-x)));

/* ---------- map ---------- */
const Z=(...s)=>['interpolate',['linear'],['zoom'],...s],E2=(...s)=>['interpolate',['exponential',1.6],['zoom'],...s];
const byClass=(...w)=>['match',['get','c'],0,w[0],1,w[1],2,w[2],3,w[3],4,w[4],5,w[5],w[6]];
const BOX=[27.421875,40.446947,30.234375,41.77131];
/* Phones: full detail while the view rests, and only as much as the device can keep up with while it moves. */
const store={get(k){try{return sessionStorage.getItem(k)}catch{return null}},set(k,v){try{v==null?sessionStorage.removeItem(k):sessionStorage.setItem(k,v)}catch{}}};
const phone=matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<=600||innerWidth<=760;
const died=!!store.get('istanbul-acik'),lost=!!store.get('istanbul-don');store.set('istanbul-acik',1);store.set('istanbul-don',null);   // the last visit never closed: the phone ran out of memory
addEventListener('pagehide',()=>store.set('istanbul-acik',null));addEventListener('pageshow',()=>store.set('istanbul-acik',1));
const full=Math.min(devicePixelRatio,3),LEVEL=phone?[{pr:1.25,tiles:9,trees:3,fine:0},{pr:1.75,tiles:14,trees:6,fine:1},{pr:full,tiles:20,trees:10,fine:2}]:[{pr:1,tiles:18,trees:5,fine:1},{pr:1.25,tiles:26,trees:9,fine:2},{pr:full,tiles:34,trees:12,fine:3}];
const weak=phone&&died;let level=phone?weak?0:1:2;
let back=null;if(died||lost)try{back=JSON.parse(store.get('istanbul-yer'))}catch{}
const width=k=>E2(7,byClass(.8*k,.5*k,0,0,0,0,0),10,byClass(1.7*k,1.3*k,.8*k,.5*k,0,0,0),12,byClass(3*k,2.4*k,1.7*k,1.3*k,.7*k,.3*k,0),14,byClass(6*k,5*k,4*k,3.4*k,2.6*k,1.3*k,.7*k),17,byClass(24*k,22*k,19*k,17*k,14*k,10*k,5*k));
const map=new maplibregl.Map({container:'map',attributionControl:false,maxPitch:72,minZoom:6.6,maxZoom:19.6,dragRotate:true,fadeDuration:180,
  center:[28.9745,41.0135],zoom:small()?14.9:15.35,pitch:66,bearing:24,...back,maxBounds:[[27.3,40.4],[30.6,41.95]],
  canvasContextAttributes:{antialias:devicePixelRatio<1.5},locale:{'Map.Title':'İstanbul semtleri haritası'},
  style:{version:8,sources:{
    v:{type:'vector',tiles:['k://v/{z}/{x}/{y}'],minzoom:7,maxzoom:14,bounds:BOX},
    golge:{type:'raster-dem',tiles:['k://d/{z}/{x}/{y}'],tileSize:512,minzoom:7,maxzoom:11,encoding:'terrarium',bounds:BOX},
    arazi:{type:'raster-dem',tiles:['k://d/{z}/{x}/{y}'],tileSize:512,minzoom:7,maxzoom:11,encoding:'terrarium',bounds:BOX},
    doku:{type:'raster',tiles:['k://b/{z}/{x}/{y}'],tileSize:512,minzoom:7,maxzoom:13,bounds:BOX},
    uydu:{type:'raster',tiles:['uydu://t/{z}/{x}_{y}.webp'],tileSize:2048,minzoom:6,maxzoom:11,bounds:[27.95,40.72,29.97,41.7]},
    cevre:{type:'geojson',data:{type:'FeatureCollection',features:[]},maxzoom:9},
    secim:{type:'geojson',data:{type:'FeatureCollection',features:[]}}},
  layers:[
    {id:'land',type:'background'},
    {id:'maske',type:'fill',source:'v','source-layer':'maske',paint:{'fill-antialias':false}},
    {id:'yesil',type:'fill',source:'v','source-layer':'yesil',paint:{'fill-antialias':false}},
    {id:'relief',type:'hillshade',source:'golge',paint:{'hillshade-method':'standard','hillshade-illumination-anchor':'map'}},
    {id:'es',type:'line',source:'v','source-layer':'es',paint:{'line-width':Z(10,['match',['get','m'],1,.5,.3],14,['match',['get','m'],1,1,.5],17,['match',['get','m'],1,1.6,.8])}},
    {id:'doku',type:'raster',source:'doku',paint:{'raster-fade-duration':150}},
    {id:'dis',type:'fill',source:'cevre',filter:['==',['get','k'],-2],paint:{'fill-antialias':false}},
    {id:'genis',type:'fill',source:'cevre',filter:['==',['get','k'],-1],paint:{'fill-antialias':false}},
    {id:'deniz',type:'fill',source:'v','source-layer':'deniz'},
    ...[0,1,2,3,4].map(k=>({id:'derin'+k,type:'fill',source:'cevre',filter:['==',['get','k'],k],paint:{'fill-opacity':.24,'fill-antialias':false}})),
    {id:'dalga',type:'line',source:'v','source-layer':'dalga',minzoom:9.5,paint:{'line-width':Z(10,.6,14,1.2),'line-opacity':['interpolate',['linear'],['get','k'],0,.75,4,.14]}},
    {id:'uydu',type:'raster',source:'uydu',layout:{visibility:'none'}},
    {id:'su',type:'fill',source:'v','source-layer':'deniz',layout:{visibility:'none'}},
    {id:'kiyi',type:'line',source:'v','source-layer':'kiyi',paint:{'line-width':Z(8,.8,14,2)}},
    {id:'ilce',type:'line',source:'v','source-layer':'ilce',paint:{'line-width':Z(8,.7,14,1.6),'line-dasharray':[5,3],'line-opacity':.6}},
    {id:'isik',type:'line',source:'v','source-layer':'yol',layout:{'line-cap':'round'},paint:{'line-width':width(3.6),'line-blur':width(2.6)}},
    {id:'yolk',type:'line',source:'v','source-layer':'yol',minzoom:11,filter:['<',['get','c'],5],layout:{'line-cap':'butt','line-join':'round'},paint:{'line-width':1,'line-gap-width':width(1)}},
    {id:'yol',type:'line',source:'v','source-layer':'yol',layout:{'line-cap':'round','line-join':'round'},paint:{'line-width':width(1)}},
    {id:'vapur',type:'line',source:'v','source-layer':'ray',filter:['==',['get','c'],3],layout:{visibility:'none','line-cap':'round'},paint:{'line-color':'#fff','line-width':2,'line-dasharray':[.1,3]}},
    {id:'ray0',type:'line',source:'v','source-layer':'ray',filter:['<',['get','c'],3],layout:{visibility:'none','line-join':'round'},paint:{'line-color':'#fff','line-width':Z(10,3,14,7)}},
    {id:'ray',type:'line',source:'v','source-layer':'ray',filter:['<',['get','c'],3],layout:{visibility:'none','line-join':'round'},paint:{'line-color':['match',['get','c'],0,'#17131a',1,'#b3195f','#0b7d8c'],'line-width':Z(10,1.6,14,4)}},
    {id:'sec-f',type:'fill',source:'secim',paint:{'fill-color':'#b3195f','fill-opacity':.1}},
    {id:'sec-0',type:'line',source:'secim',layout:{'line-join':'round'},paint:{'line-color':'#fff','line-width':6,'line-opacity':.85}},
    {id:'sec',type:'line',source:'secim',layout:{'line-join':'round'},paint:{'line-color':'#b3195f','line-width':3}}
  ]}});
map.touchPitch.enable();map.keyboard.enable();
map.getCanvas().setAttribute('aria-label','İstanbul semtleri haritası. Ok tuşlarıyla kaydırın, artı ve eksi ile yakınlaştırın.');

const on={es:false,ilce:true,mah:true,ray:false,uydu:true};
try{Object.assign(on,JSON.parse(localStorage.getItem('istanbul-katman-3')||'{}'))}catch{}
let minute=0,styled=false,bina=null;
const set=(l,p,v)=>map.setPaintProperty(l,p,v);
function light(){
  const s=sun(minute),a=s.alt,c={};for(const k in PAL)c[k]=at(KEYS,PAL[k],(k==='lab'||k==='halo')?(a<0?-9:24):a);
  const night=1-ramp(a,-6,1),lit=Math.max(a,8),dir=a>-4?s.az:(s.az+180)%360;      // below the horizon the moon side lights the model
  for(const k of ['land','sea','lab','halo'])root.style.setProperty('--'+k,c[k]);
  root.classList.toggle('night',a<0);
  $('tag').innerHTML='';$('tag').append(el('b',{textContent:clock(minute)}),a>0?`Güneş ${compass(s.az)}, ${Math.round(a)}° yükseklikte`:a>-6?'Alacakaranlık':'Gece');
  $('hour').setAttribute('aria-valuetext',$('tag').textContent);
  if(!styled)return;
  set('land','background-color',c.land);set('maske','fill-color',c.dis);set('dis','fill-color',c.dis);
  set('yesil','fill-color',c.green);const G=['match',['get','g'],0,.9,.6];set('yesil','fill-opacity',on.uydu?Z(10,G,11.5,0):G);set('uydu','raster-opacity',Z(10,0,11.5,1));
  set('relief','hillshade-illumination-direction',Math.round(dir));set('relief','hillshade-shadow-color',c.shade);set('relief','hillshade-highlight-color',c.light);set('relief','hillshade-accent-color',c.shade);
  set('relief','hillshade-exaggeration',Z(8,.62-.12*night,12,.52-.1*night,15,.34));
  set('es','line-color',c.line);set('es','line-opacity',on.es?Z(10,.13,13,.22,16,.3):0);
  set('doku','raster-opacity',on.uydu?Z(8,.5,10,.4,11.5,0):Z(8,.6-.2*night,11,.44-.06*night,14,.4-.1*night,15.2,.16));
  set('doku','raster-brightness-min',night*.95);
  for(const l of ['genis','deniz'])set(l,'fill-color',c.sea);
  for(let k=0;k<5;k++)set('derin'+k,'fill-color',c.deep);
  set('dalga','line-color',c.wave);set('kiyi','line-color',c.wave);set('ilce','line-color',c.line);
  set('uydu','raster-saturation',.12-.3*night);set('uydu','raster-contrast',.12);set('uydu','raster-brightness-max',(1-.75*night)*(.86-.14*(1-ramp(a,0,16))));set('su','fill-color',Z(10.5,c.sea,13,at([-9,-3,3,11,24],['#0b1126','#25375c','#2d6377','#1d6a7c','#1f7486'],a)));set('su','fill-opacity',Z(11,1,13.5,.82));
  set('isik','line-color',c.glow);set('isik','line-opacity',['*',night,['match',['get','c'],0,.62,1,.5,2,.26,3,.16,.07]]);
  set('yolk','line-color',c.edge);set('yolk','line-opacity',Z(11,.25,13,.8*(1-night*.6)));
  const far=night>.5?c.road:c.line;set('yol','line-color',on.uydu&&night<.5?Z(11,'#fff',14,at([0,12],['#a08a86','#b7b3ab'],a)):Z(10.6,far,11.6,c.road));const dim=k=>['match',['get','c'],0,.95*k,1,.85*k,2,.6*k,3,.42*k,4,.3*k,.2*k];
  set('yol','line-opacity',night>.5?Z(8,dim(.9),13,dim(1),16,.62):Z(8,.36,11,.4,12,1));
  if(on.uydu){set('isik','line-color','#ffa65a');set('isik','line-opacity',['*',night,['match',['get','c'],0,.34,1,.28,2,.18,3,.12,.05]])}
  if(sharp){set('foto','raster-brightness-max',(1-.68*night)*(.98-.12*(1-ramp(a,0,16))));set('foto','raster-saturation',-.05-.25*night);set('foto','raster-contrast',-.04);set('yol','line-opacity',on.uydu?(night>.5?Z(8,.7,12.5,.5,14.5,.12):Z(11,.4,12.5,.12,14,0)):Z(8,.36,11,.4,12,1));set('yolk','line-opacity',on.uydu?0:.6);set('su','fill-opacity',Z(11,1,13.5,.42))}
  if(bina){                                             // the same sun lights the buildings
    const h=Math.max(a,a>-4?5:22)*rad,k=ramp(a,-3,14),L=bina.look,rgb=v=>v.match(/[\d.]+/g).slice(0,3).map(x=>x/255),dusk=1-ramp(a,4,22);
    L.sun=[Math.sin(dir*rad)*Math.cos(h),-Math.cos(dir*rad)*Math.cos(h),Math.sin(h)];
    L.sunC=a>-4?[1.12*k+.10,(1.04-.30*dusk)*k+.05,(.92-.44*dusk)*k+.05]:[.10,.12,.20];
    L.amb=[.21+.43*k,.20+.46*k,.29+.42*k];L.night=night;L.maket=on.uydu?0:1;L.photo=sharp&&on.uydu?1:0;
    L.sea=rgb(c.sea);L.fog=rgb(at(SKY.map(x=>x[0]),SKY.map(x=>x[1]),a));L.shade=[.06,.06,.13,.46*Math.max(.25,k)];map.triggerRepaint();
  }
  map.setSky({'sky-color':c.sea,'horizon-color':c.land,'fog-color':at(SKY.map(x=>x[0]),SKY.map(x=>x[1]),a),'fog-ground-blend':.55,'horizon-fog-blend':.6,'sky-horizon-blend':.7,'atmosphere-blend':0});
}
const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+'.'+String(Math.floor(m%60)).padStart(2,'0');
const compass=a=>['kuzeyde','kuzeydoğuda','doğuda','güneydoğuda','güneyde','güneybatıda','batıda','kuzeybatıda'][Math.round(a/45)%8];
let queued=false;
function setMinute(m){minute=(m+1440)%1440;$('hour').value=minute;place();if(!queued){queued=true;requestAnimationFrame(()=>{queued=false;light()})}}
function place(){const w=$('sky').clientWidth,t=$('tag').offsetWidth,x=17+(w-34)*minute/1435;$('tag').style.left=Math.max(-60,Math.min(w-t-(small()?0:232),x-t/2))+'px'}
{const st=[];for(let m=0;m<=1440;m+=20)st.push(at(SKY.map(x=>x[0]),SKY.map(x=>x[1]),sun(m).alt)+' '+(m/14.4).toFixed(2)+'%');$('sky').style.background=`linear-gradient(90deg,${st})`;
 $('ticks').append(...[3,6,9,12,15,18,21].map(h=>{const e=el('span',{textContent:h+'.00',className:sun(h*60).alt>0?'d':''});e.style.left=`calc(17px + (100% - 34px)*${h/23.92})`;return e}))}
// open two hours before sunset, when the terrain reads best
{let m=1435;while(m>0&&sun(m).alt<0)m-=5;minute=m-165;$('hour').value=minute}

/* ---------- pace ---------- */
{
  let last=0,span=[],rest=0,best=2;const fit=pr=>{pr=Math.min(full,pr);if(Math.abs(map.getPixelRatio()-pr)>.01){map.setPixelRatio(pr);map.redraw()}};
  map.on('movestart',()=>{last=0;clearTimeout(rest);if(level<2)setTimeout(()=>map.isMoving()&&fit(LEVEL[level].pr))});
  map.on('moveend',()=>{clearTimeout(rest);rest=setTimeout(()=>{if(!map.isMoving()&&!body.classList.contains('touring'))fit(full)},260);
    const c=map.getCenter();store.set('istanbul-yer',JSON.stringify({center:[c.lng,c.lat],zoom:map.getZoom(),pitch:map.getPitch(),bearing:map.getBearing()}))});
  map.on('move',()=>{const n=performance.now(),d=n-last;last=n;if(d>1500||d<2)return;span.push(d);if(span.length<45)return;const m=span.sort((a,b)=>a-b)[22];span=[];
    const to=m>45&&level>0?(best=level-1):m<24&&level<best&&!weak?level+1:level;if(to!==level){level=to;setTimeout(()=>{if(map.isMoving()||body.classList.contains('touring'))fit(LEVEL[level].pr);bina?.refresh()})}});
  // A phone may take the graphics memory away while another app is in front: come back to the same place
  const again=()=>{store.set('istanbul-don',1);store.set('istanbul-acik',null);location.reload()};let gone=false;
  map.on('webglcontextlost',()=>{gone=true;if(!document.hidden)setTimeout(again,300)});document.addEventListener('visibilitychange',()=>{if(gone&&!document.hidden)again()});
}

/* ---------- buildings ---------- */
// Sharp photographs come live from Esri where the host page allows other sites; elsewhere the packed Sentinel-2 images stay.
const ESRI='https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/';let sharp=false;
const picture=u=>new Promise((ok,no)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=no;i.src=u});
async function sharpen(){
  try{await Promise.race([picture(ESRI+'14/6141/9510'),new Promise((_,no)=>setTimeout(no,8000))])}catch{return}
  sharp=true;map.addSource('foto',{type:'raster',tiles:[ESRI+'{z}/{y}/{x}'],tileSize:256,minzoom:6,maxzoom:19,bounds:[27.95,40.72,29.97,41.7]});
  map.addLayer({id:'foto',type:'raster',source:'foto',paint:{'raster-fade-duration':200}},'su');
  $('src').append(', Esri, Vantor, Earthstar Geographics');$('esri').hidden=false;layers();bina?.refresh();
}
const photoSize=d=>{if(!sharp)return 256;const z=map.getZoom();return z>16.2&&d<(phone?.55:.75)&&!weak?4096:z>14.6&&d<(phone?1.25:1.6)?2048:1024};
const sheets=new Map();
async function photo(x,y,size){                          // satellite image under one z14 tile
  if(sharp){const n=size/256,z=14+Math.log2(n),c=el('canvas');c.width=c.height=size;const g=c.getContext('2d');let ok=0;
    await Promise.all(Array.from({length:n*n},(_,i)=>{const a=i%n,b=i/n|0;return picture(`${ESRI}${z}/${y*n+b}/${x*n+a}`).then(m=>{g.drawImage(m,a*256,b*256);ok++},()=>{})}));if(!ok)throw 0;return c}
  const k=(x>>3)+'_'+(y>>3);let p=sheets.get(k);if(!p){p=fetch(`t/11/${k}.webp`).then(r=>r.ok?r.blob():Promise.reject()).then(b=>createImageBitmap(b));sheets.set(k,p);p.catch(()=>{});if(sheets.size>4)sheets.delete(sheets.keys().next().value)}
  const im=await p,c=el('canvas');c.width=c.height=256;c.getContext('2d').drawImage(im,(x&7)*256,(y&7)*256,256,256,0,0,256,256);return c;
}
async function buildings(){
  try{const earcut=local?await getJSON('motor/earcut.min.json'):await fetch('motor/earcut.min.js').then(r=>r.text());bina=binaKatmani(map,{tile,photo,photoSize,earcut,simge:SIMGEYER,from:13.4,phone,shadow:phone?weak?2048:3072:4096,level:()=>LEVEL[level]});map.addLayer(bina);window.bina=bina;light();bina.refresh();sharpen()}catch(e){console.warn('bina',e);bina=null}
}

/* ---------- names laid on the water ---------- */
function onWater(id,t,lng,lat,w,rot,z0,z1){              // w: width in degrees of longitude, rot: clockwise
  const v=el('canvas'),font=g=>{try{g.fontStretch='expanded'}catch{}g.font='300 150px Mona, Arial'};let g=v.getContext('2d');font(g);
  const tw=g.measureText(t).width,W=v.width=Math.ceil(tw)+20;v.height=200;g=v.getContext('2d');font(g);g.fillStyle='#fff';g.textBaseline='middle';g.fillText(t,10,105);
  const k=Math.cos(lat*rad),H=(w=w||W/200*.0068)*200/W,c=Math.cos(rot*rad),s=Math.sin(rot*rad);
  map.addSource(id,{type:'image',url:v.toDataURL(),coordinates:[[-1,1],[1,1],[1,-1],[-1,-1]].map(([x,y])=>{x*=w/2;y*=H/2;return[lng+x*c+y*s,lat+(-x*s+y*c)*k]})});
  map.addLayer({id,type:'raster',source:id,minzoom:z0,maxzoom:z1,paint:{'raster-opacity':Z(z0,0,z0+.6,.78,z1-.8,.78,z1,0),'raster-fade-duration':0}},'kiyi');
}
async function waterNames(){
  try{await Promise.all([document.fonts.load('300 100px Mona','Marmara'),document.fonts.load('300 100px Mona','ğ')])}catch{}
  onWater('marmara','Marmara Denizi',28.56,40.862,.62,0,7,12.4);onWater('karadeniz','Karadeniz',29.42,41.38,.62,0,7,12.4);
  [...'Boğaziçi'].forEach((ch,i)=>{const t=8.1+[0,1.15,2.3,3.4,4.4,5.2,6,6.9][i]*.72,p=along(t);onWater('b'+i,ch,p[0],p[1],0,head(t)-90,11.6,15.2)});
}

/* ---------- places and their lettering ---------- */
const fold=s=>s.toLocaleLowerCase('tr').replace(/ı/g,'i').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const slug=s=>fold(s).replace(/ /g,'-');
const KIND={y:'Yapı',s:'Semt',m:'Mahalle',k:'Köy',h:'Havalimanı',i:'İlçe'};
let P=[],D=[],Y=[],ALL=[],sel=null,mah=null,cuts=null;const byName=new Map();
const GR={c:['Cami','Camiler'],b:['Bizans mirası','Bizans mirası'],s:['Saray, kasır ve çeşme','Saray, kasır ve çeşmeler'],k:['Kule ve hisar','Kuleler ve hisarlar'],m:['Kamu ve kültür yapısı','Garlar, çarşılar, okullar, sahneler'],h:['Kilise ve tarihî bina','Kiliseler ve tarihî binalar'],t:['Stadyum','Stadyumlar'],g:['Gökdelen ve otel','Gökdelenler ve oteller']};
const cls=p=>p.k==='i'?'c':p.k==='m'?'m':p.k==='y'?'s y':'s',text=p=>p.k==='m'?p.n+' Mah.':p.n;
const FROM={0:12.4,1:9.9,2:11.1,3:13.2,4:14.7};
const spot=p=>{                                       // screen point of a name; landmark names float above the roof
  const q=map.project([p.x,p.y]);if(p.k!=='y'||!bina||map.getZoom()<13.5)return q;const b=map.getBearing()*rad,e=map.project([p.x+Math.cos(b)*50/(111320*cosL),p.y-Math.sin(b)*50/110950]);q.y-=(p.v.h+3)*Math.hypot(e.x-q.x,e.y-q.y)/50*Math.sin(map.getPitch()*rad);return q};
const wants=(p,z)=>p.k==='i'?z<12.4:(z>=FROM[p.t]&&(p.k!=='m'||on.mah));
const size=(p,z)=>p.k==='i'?Math.min(24,12.5+Math.max(0,z-8.2)*3.1):p.k==='m'?13+Math.max(0,z-15):p.t<2?Math.min(18,13.5+Math.max(0,z-10.4)*.9):Math.min(16,13+Math.max(0,z-11.4)*.8);
const pen=el('canvas').getContext('2d'),live=new Map(),layer=$('labels');
const wide=p=>p.wd??=(pen.font=(p.k==='i'?'800':'600')+' 100px Mona, Arial',pen.measureText(text(p)).width/100*(p.k==='i'?1.24:p.k==='m'?.82:1));
function inView(){                                     // ground quadrilateral seen by the camera
  const w=layer.clientWidth,h=layer.clientHeight,q=[[-60,small()?40:10],[w+60,small()?40:10],[w+60,h+40],[-60,h+40]].map(p=>map.unproject(p));
  return(x,y)=>{let r=false;for(let i=0,j=3;i<4;j=i++){const a=q[i],b=q[j];if((a.lat>y)!==(b.lat>y)&&x<(b.lng-a.lng)*(y-a.lat)/(b.lat-a.lat)+a.lng)r=!r}return r};
}
function choose(){
  if(!ALL.length)return;
  const z=map.getZoom(),see=inView(),taken=[],keep=new Set(),H=layer.clientHeight;
  const free=(a,b,c,d)=>{for(const t of taken)if(a<t[2]&&c>t[0]&&b<t[3]&&d>t[1])return false;return true};
  if(body.classList.contains('touring'))taken.push([0,H-170,layer.clientWidth,H]);      // room for the two big names
  const first=sel?[sel]:[];
  for(const p of [...first,...ALL]){
    if(keep.has(p)||(p!==sel&&!wants(p,z))||!see(p.x,p.y))continue;
    const q=spot(p),f=size(p,z),w=wide(p)*f/2+5,h=f*1.2,edge=live.get(p)?.on?0:3,far=q.y<H*.3?5:0;   // looser spacing towards the horizon
    const b=p.k==='i'?[q.x-w,q.y-h/2-2,q.x+w,q.y+h/2+2]:[q.x-w,q.y-h-9,q.x+w,q.y+5];
    if(p!==sel&&!free(b[0]-edge-far,b[1]-edge-far,b[2]+edge+far,b[3]+edge+far))continue;
    taken.push(b);keep.add(p);
    let l=live.get(p);
    if(!l){const e=el('div',{className:'lb '+cls(p)},el('span',{textContent:text(p)}));e.onclick=()=>pick(p,false);layer.append(e);l={e};live.set(p,l)}
    l.on=true;l.e.style.fontSize=f.toFixed(1)+'px';l.e.classList.toggle('on',p===sel);
  }
  for(const[p,l]of live){if(!keep.has(p)){if(l.on){l.on=false;l.off=performance.now()}else if(performance.now()-l.off>400){l.e.remove();live.delete(p)}}}
  move();requestAnimationFrame(()=>{for(const l of live.values())l.e.classList.toggle('in',!!l.on)});
}
function move(){for(const[p,l]of live){const q=spot(p);l.e.style.transform=`translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`}}
let last=0;
map.on('render',()=>{move();const t=performance.now();if(map.isMoving()&&t-last>140){last=t;choose()}});
map.on('idle',choose);map.on('moveend',choose);
map.on('move',()=>{$('north').querySelector('svg').style.transform=`rotate(${-map.getBearing()}deg)`});
map.on('zoomend',()=>{$('zin').disabled=map.getZoom()>=map.getMaxZoom()-.01;$('zout').disabled=map.getZoom()<=map.getMinZoom()+.01});
map.on('pitchend',()=>{const t=map.getPitch()>5;$('tilt').setAttribute('aria-pressed',t)});

/* ---------- outlines (same compact strings as before: zigzag varints on a 2^25 grid) ---------- */
const AB=new Int8Array(128);[...'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'].forEach((c,i)=>AB[c.charCodeAt()]=i);
function rings(s,k){
  const out=[];let i=0;const num=()=>{let v=0,b=0,c;do{c=AB[s.charCodeAt(i++)];v|=(c&31)<<b;b+=5}while(c&32);return v&1?-(v+1)/2:v/2};
  while(i<s.length){const n=num(),r=[];let x=0,y=0;for(let j=0;j<n;j++){x+=num();y+=num();const X=(x*k+2360*8192)/2**25,Y=(y*k+1520*8192)/2**25;r.push([X*360-180,Math.atan(Math.sinh(Math.PI*(1-2*Y)))/rad])}r.push(r[0]);out.push(r)}
  return out;
}
const outline=r=>map.getSource('secim')?.setData({type:'FeatureCollection',features:r?[{type:'Feature',properties:{},geometry:{type:'MultiPolygon',coordinates:r.map(q=>[q])}}]:[]});

/* ---------- choosing a place ---------- */
const cosL=Math.cos(41.05*rad),dist=(a,b)=>Math.hypot((a.x-b.x)*111.32*cosL,(a.y-b.y)*110.95),num=(v,d=0)=>v.toLocaleString('tr',{maximumFractionDigits:d});
const long=m=>m<1000?num(m)+' m':num(m/1000,1)+' km';
const side=s=>s==='Adalar'?'Marmara Denizi':s+' yakası';
const NS='http://www.w3.org/2000/svg',svg=(t,a,...c)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);e.append(...c);return e};
function section(c){                                   // west-east cut through the place, 8 km long, solid ground as in an architect's section
  const s=c[3],W=$('card').clientWidth||352,H=small()?84:112,base=H-20,top=Math.max(60,...s),k=(H-50)/top,X=i=>i/80*W,Y=v=>base-Math.max(0,v)*k-(v<0?0:3);
  const g=svg('svg',{class:'sec',viewBox:`0 0 ${W} ${H}`,role:'img','aria-label':`Batıdan doğuya 8 kilometrelik arazi kesiti. En yüksek nokta ${Math.max(...s)} metre.`});
  g.append(svg('rect',{x:0,y:base,width:W,height:H-base,fill:'var(--sea)'}));
  let run=[];const flush=()=>{if(run.length){const a=X(run[0])-(run[0]?2.2:0),b=X(run.at(-1))+(run.at(-1)<80?2.2:0);
    g.append(svg('path',{d:`M${a} ${H}V${base}`+run.map(i=>`L${X(i).toFixed(1)} ${Y(s[i]).toFixed(1)}`).join('')+`L${b} ${base}V${H}Z`,fill:'var(--ink)'}))}run=[]};
  s.forEach((v,i)=>{if(v<0)flush();else run.push(i)});flush();
  const y=Y(s[40]);g.append(svg('path',{d:`M${W/2} 14V${y}`,stroke:'var(--erg)','stroke-width':2.5,'vector-effect':'non-scaling-stroke'}),svg('circle',{cx:W/2,cy:14,r:5,fill:'var(--erg)'}));
  return g;
}
const X_='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
function unpick(){sel=null;outline();$('card').hidden=true;body.classList.remove('carded');choose();if(location.hash)history.replaceState(null,'',location.pathname+location.search)}
let hand=0;for(const e of['mousedown','touchstart','wheel'])map.on(e,()=>hand++);
function visit(p,bottom,top,pad){                       // stand in front of the building, slightly to one side, the whole of it in the free part of the screen
  const v=p.v,[x0,y0,x1,y1]=v.b,turn={u:0,r:90,l:270}[v.f]??180,side=turn%180,w=side?y1-y0:x1-x0,d=side?x1-x0:y1-y0,pitch=v.p||(v.h>120?58:62),sn=Math.sin(pitch*rad),cs=Math.cos(pitch*rad),c=Math.cos(28*rad),s=Math.sin(28*rad);
  const W=innerWidth-pad.left-pad.right,H=bottom-top-46,D=innerHeight/2/Math.tan(.6435011/2),B=((v.k[2]+turn+180+28)%360),b=B*rad,per=40075016*cosL/512;
  const floor=(x,y)=>{x-=innerWidth/2;y-=innerHeight/2;const g=-y*D/Math.max(D*cs*.25,D*cs+y*sn);return[x*(D+g*sn)/D,g]};   // screen point to the ground plane, in pixels at the centre of the view
  let k=Math.min(W*.80/Math.max(8,w*c+d*s),H*.86/Math.max(7,v.h*sn*1.05+(w*s+d*c)*cs*.95));k=Math.max(2**13.6/per,Math.min(2**19.4/per,k));      // pixels per metre at the building
  const from=(lng,lat,[x,y],m)=>[lng+(x*Math.cos(b)+y*Math.sin(b))/m/(111320*cosL),lat+(y*Math.cos(b)-x*Math.sin(b))/m/110950],mine=hand;
  const aim=rise=>{const f=floor(pad.left+W/2,Math.min(bottom-8,(top+46+bottom)/2+v.h*sn*k/2)+rise*sn*k),m=k*(D+f[1]*sn)/D;return{center:from(p.x,p.y,[-f[0],-f[1]],m),zoom:Math.log2(m*per),bearing:B,pitch}};
  let o=aim(0),n=0;travel(o);
  const high=c=>map.queryTerrainElevation?.(c)||0,t=setInterval(()=>{      // the ground arrives after the flight and lifts the view: aim again
    if(sel!==p||hand!==mine||n>11)return clearInterval(t);if(map.isMoving()||gliding)return;n++;
    const c=map.getCenter(),e=high(c);o=aim(Math.max(-80,Math.min(80,high([p.x,p.y])-e)));
    if(Math.hypot((c.lng-o.center[0])*111320*cosL,(c.lat-o.center[1])*110950)*k>12||Math.abs(map.getZoom()-o.zoom)>.03||Math.abs(map.getCenterElevation()-e)>2)glide({...o,elevation:high(o.center)})},500);
}
async function pick(p,go=true){
  sel=p;close();outline();stop();
  const card=$('card'),x=el('button',{className:'x',type:'button',onclick:unpick,innerHTML:X_});x.setAttribute('aria-label','Kapat');
  const isD=p.k==='i',isY=p.k==='y',near=isY?Y.filter(q=>q!==p).sort((a,b)=>dist(p,a)-dist(p,b)).slice(0,5):isD?P.filter(q=>q.c===p.n&&q.k!=='m'&&q.n!==p.n).sort((a,b)=>a.t-b.t||a.n.localeCompare(b.n,'tr')):P.filter(q=>q!==p&&(p.k==='m'||q.k!=='m')&&q.n!==p.n).sort((a,b)=>dist(p,a)-dist(p,b)).slice(0,5);
  const rows=el('div',{className:'go'},...near.map(q=>{const km=dist(p,q),b=el('button',{type:'button',onclick:()=>pick(q)}),s=svg('svg',{viewBox:'0 0 24 24','aria-hidden':'true'},svg('path',{d:'M12 21V4M6 10l6-6 6 6'}));
    s.style.transform=`rotate(${Math.atan2((q.x-p.x)*cosL,q.y-p.y)/rad}deg)`;b.append(s,text(q),el('small',{textContent:isD?KIND[q.k]:long(Math.round(km*100)*10)}));return b}));
  const head=[x,el('h2',{textContent:p.k==='m'?p.n+' Mahallesi':p.n}),el('p',{textContent:isY?`${GR[p.v.t][0]}, ${p.c}, ${side(byName.get(p.c).side)}`:isD?`${side(p.side)} ilçesi, yaklaşık ${num(Math.round(p.km2))} km²`:`${KIND[p.k]}, ${p.c}, ${side(byName.get(p.c).side)}`})];
  card.replaceChildren(...head,rows,el('a',{href:`https://www.google.com/maps/search/?api=1&query=${p.y.toFixed(5)},${p.x.toFixed(5)}`,target:'_blank',rel:'noopener',textContent:"Google Haritalar'da aç"}));
  if(isD)rows.style.marginTop='14px';
  card.hidden=false;card.scrollTop=0;body.classList.add('carded');body.classList.toggle('yapi',isY);
  if(location.hash!=='#'+p.id)history.replaceState(null,'','#'+p.id);
  const phone=small(),pad=phone?{left:0,right:0,top:130,bottom:card.offsetHeight}:{left:352,right:52,top:0,bottom:0};
  if(isD){outline(p.rings);if(go){const b=new maplibregl.LngLatBounds();p.rings.flat().forEach(c=>b.extend(c));const cam=map.cameraForBounds(b,{padding:{left:pad.left+30,right:pad.right+30,top:pad.top+40,bottom:pad.bottom+40},bearing:map.getBearing(),maxZoom:13.4});if(cam)travel({center:cam.center,zoom:cam.zoom})}}
  else if(isY){if(go)visit(p,phone?card.getBoundingClientRect().top:innerHeight-60,phone?92:0,pad)}
  else if(go)travel({center:[p.x,p.y],zoom:Math.max(map.getZoom(),p.k==='m'?16:15.7),pitch:map.getPitch()>5?64:0,offset:[(pad.left-pad.right)/2,(pad.top-pad.bottom)/2]});
  choose();
  if(isY){const it=(t,v)=>el('div',{},el('dt',{textContent:t}),el('dd',{textContent:v}));rows.before(el('dl',{className:'yp'},it('yapım',p.v.y),...(p.v.m?[it(/Ceneviz|dönemi/.test(p.v.m)?'yapan':'mimar',p.v.m)]:[]),...(p.v.s?[it('yükseklik',num(p.v.s)+' m')]:[])));return}
  if(isD)return;
  cuts??=getJSON('kesit.json').catch(()=>{cuts=null;return[]});
  cuts.then(a=>{const c=a[p.i];if(!c||sel!==p)return;const it=(t,v)=>el('div',{},el('dt',{textContent:t}),el('dd',{textContent:v}));
    rows.before(section(c),el('dl',{},it('rakım',num(c[0])+' m'),it('denize uzaklık',long(c[1])),it('500 m içinde bina',num(c[2]))))});
  if(p.poly){mah??=getJSON('mahalle.json').then(a=>new Map(a)).catch(()=>{mah=null;return new Map()});const r=(await mah).get(p.i);if(r&&sel===p)outline(rings(r,2))}
}
let air=null;                                          // height of the ground under a flying view; the engine leaves it at the start value
map.transformCameraUpdate=({center,elevation})=>{if(air===null)return{};const e=map.queryTerrainElevation(center);if(e!==null)air+=(e-air)*.14;return{elevation:air}};
map.on('moveend',()=>air=null);
const travel=o=>{if(calm){map.easeTo({...o,duration:0,essential:true});return}map.stop();air=map.getCenterElevation();map.flyTo({...o,speed:1.1,curve:1.35,essential:true})};
let gliding=0;
function glide(o,ms=450){                              // short correction that also moves the ground height
  if(calm){map.jumpTo(o);return}const c=map.getCenter(),z=map.getZoom(),e=map.getCenterElevation(),t0=performance.now(),mine=hand,id=++gliding;
  const f=now=>{if(id!==gliding||hand!==mine)return;const t=Math.min(1,Math.max(0,(now-t0)/ms)),k=t*t*(3-2*t),m=(a,b)=>a+(b-a)*k;map.jumpTo({center:[m(c.lng,o.center[0]),m(c.lat,o.center[1])],zoom:m(z,o.zoom),elevation:m(e,o.elevation),bearing:o.bearing,pitch:o.pitch});if(t<1)requestAnimationFrame(f);else gliding=0};requestAnimationFrame(f)}

/* ---------- search ---------- */
const list=$('list'),q=$('q');let pos=-1;
function item(p){const b=el('button',{type:'button',onclick:()=>{q.value='';pick(p)}},el('b',{textContent:text(p)}));b.setAttribute('role','option');
  if(q.value.trim())b.append(el('small',{textContent:p.k==='i'?'İlçe':(p.k==='s'?'':KIND[p.k]+', ')+p.c}));return b}
function search(){
  const f=fold(q.value);pos=-1;list.replaceChildren();
  if(!f)for(const s of ['Avrupa','Anadolu','Adalar']){const d=D.filter(x=>x.side===s).sort((a,b)=>a.n.localeCompare(b.n,'tr'));list.append(el('h2',{textContent:side(s)}),el('div',{className:'grid'},...d.map(item)))}
  else{const r=[];for(const p of ALL){if(p.t===0&&p.k!=='i')continue;const i=p.f.indexOf(f);if(i>=0)r.push([(p.f===f?0:i===0?1:p.f[i-1]===' '?2:4)*10+(p.k==='i'?0:p.t),p])}
    r.sort((a,b)=>a[0]-b[0]||a[1].n.localeCompare(b[1].n,'tr'));list.append(...r.slice(0,40).map(x=>item(x[1])));
    if(!r.length)list.append(el('p',{textContent:`“${q.value.trim()}” bulunamadı. Yazımı kontrol edin ya da ilçe adıyla deneyin.`}))}
  list.hidden=false;list.scrollTop=0;$('clear').hidden=false;$('card').hidden=true;body.classList.add('searching');q.setAttribute('aria-expanded','true');
}
function works(){                                      // the hundred buildings, by kind
  shut();stop();pos=-1;list.replaceChildren(...Object.entries(GR).flatMap(([t,g])=>{const a=Y.filter(p=>p.v.t===t).sort((a,b)=>a.n.localeCompare(b.n,'tr'));return[el('h2',{textContent:g[1]}),el('div',{className:'tek'},...a.map(p=>{const b=item(p);if(!b.lastChild.matches('small'))b.append(el('small',{textContent:p.c}));return b}))]}));
  list.hidden=false;list.scrollTop=0;$('clear').hidden=false;$('card').hidden=true;body.classList.add('searching');
}
$('imza').onclick=()=>{if(Y.length)works()};
function close(){list.hidden=true;q.value='';$('clear').hidden=true;body.classList.remove('searching');q.setAttribute('aria-expanded','false');q.blur();if(sel)$('card').hidden=false}
q.addEventListener('focus',()=>{q.select();search()});q.addEventListener('input',search);$('clear').onclick=()=>{q.value='';close()};
$('col').addEventListener('keydown',e=>{if(list.hidden)return;const b=[...list.querySelectorAll('button')];
  if(e.key==='Escape')close();
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();b[pos]?.classList.remove('at');pos=(pos+(e.key==='ArrowDown'?1:-1)+b.length)%b.length;b[pos]?.classList.add('at');b[pos]?.scrollIntoView({block:'nearest'})}
  if(e.key==='Enter'&&e.target===q){e.preventDefault();(b[pos]||(q.value.trim()&&b[0]))?.click()}});
map.on('mousedown',()=>{if(!list.hidden)close();shut()});map.on('touchstart',()=>{if(!list.hidden)close();shut()});

/* ---------- flight up the Bosphorus ---------- */
const PATH=[[28.9925,41.00748],[28.99535,41.01266],[28.99848,41.01983],[29.00369,41.02728],[29.01212,41.03386],[29.02232,41.03974],[29.03222,41.046],[29.04025,41.05327],[29.04606,41.06121],[29.05066,41.06916],[29.05496,41.07681],[29.05849,41.08443],[29.06069,41.09238],[29.06333,41.10058],[29.06833,41.10885],[29.07398,41.11712],[29.0759,41.1254],[29.07264,41.13368],[29.06778,41.14195],[29.06521,41.1502],[29.06605,41.15834],[29.07032,41.16615],[29.07706,41.17362],[29.08507,41.18098],[29.09426,41.18837],[29.10397,41.19601],[29.11286,41.20402],[29.12047,41.21219],[29.12701,41.22001],[29.13187,41.22641]];
const along=t=>{t=Math.max(0,Math.min(PATH.length-1.001,t));const i=Math.floor(t),u=t-i,g=k=>PATH[Math.max(0,Math.min(PATH.length-1,k))];
  return[0,1].map(d=>{const a=g(i-1)[d],b=g(i)[d],c=g(i+1)[d],e=g(i+2)[d];return .5*(2*b+(c-a)*u+(2*a-5*b+4*c-e)*u*u+(3*b-a-3*c+e)*u**3)})};
const head=t=>{const a=along(t-1.2),b=along(t+1.6);return Math.atan2((b[0]-a[0])*cosL,b[1]-a[1])/rad};
let tour=0;
function banks(t){                                     // nearest known place on each shore
  const c=along(t),h=head(t)*rad,near={};
  for(const p of P){if(p.t>1||p.k!=='s')continue;const dx=(p.x-c[0])*111.32*cosL,dy=(p.y-c[1])*110.95,f=dx*Math.sin(h)+dy*Math.cos(h),r=dx*Math.cos(h)-dy*Math.sin(h);
    if(f<-.4||f>1.6||Math.abs(r)>2.2)continue;const s=byName.get(p.c).side==='Anadolu'?'r':'l',d=Math.abs(f-.5)+Math.abs(r)*.7;if(!near[s]||d<near[s][0])near[s]=[d,p]}
  $('t-l').textContent=near.l?.[1].n||'';$('t-r').textContent=near.r?.[1].n||'';
}
const frame=t=>({center:along(t+.6),bearing:head(t),pitch:68,zoom:(small()?14.4:14.9)});
async function fly(){
  unpick();shut();close();const id=++tour;body.classList.add('touring');$('tour').hidden=false;banks(0);$('stop').focus({preventScroll:true});
  if(calm){for(let t=0;t<PATH.length-1&&id===tour;t+=3){map.jumpTo(frame(t));banks(t);await new Promise(r=>setTimeout(r,4500))}if(id===tour)stop();return}
  map.flyTo({...frame(0),duration:3200,essential:true});await new Promise(r=>map.once('moveend',r));if(id!==tour)return;
  let t=0,prev=performance.now(),lb=0;
  const step=n=>{if(id!==tour)return;const dt=Math.min(60,n-prev);prev=n;t+=dt/1000*.42*Math.min(1,t*1.5+.25);map.jumpTo(frame(t));if(n-lb>500){lb=n;banks(t)}if(t>=PATH.length-2)stop();else requestAnimationFrame(step)};requestAnimationFrame(step);
}
function stop(){if(!body.classList.contains('touring'))return;tour++;body.classList.remove('touring');$('tour').hidden=true;map.stop();place();choose()}
$('fly').onclick=fly;$('stop').onclick=stop;addEventListener('keydown',e=>{if(e.key==='Escape')stop()});

/* ---------- controls ---------- */
$('zin').onclick=()=>map.zoomIn({duration:calm?0:350});$('zout').onclick=()=>map.zoomOut({duration:calm?0:350});
$('north').onclick=()=>map.easeTo({bearing:0,duration:calm?0:600});
$('tilt').onclick=()=>{const t=map.getPitch()>5;map.easeTo({pitch:t?0:64,duration:calm?0:900})};
const whole=()=>map.cameraForBounds([[27.97,40.80],[29.96,41.59]],{padding:small()?{left:10,right:10,top:150,bottom:40}:{left:370,right:70,top:20,bottom:50},bearing:0});
$('home').onclick=()=>{const c=whole();if(c)travel({center:c.center,zoom:c.zoom,bearing:0,pitch:0})};
function shut(){$('layers').hidden=true;$('lay').setAttribute('aria-expanded','false')}
$('lay').onclick=()=>{const h=$('layers').hidden=!$('layers').hidden;$('lay').setAttribute('aria-expanded',String(!h))};
function layers(){
  if(styled){const v=(l,s)=>map.setLayoutProperty(l,'visibility',s?'visible':'none');v('ilce',on.ilce);for(const l of ['ray','ray0','vapur'])v(l,on.ray);v('uydu',on.uydu);v('su',on.uydu);if(sharp)v('foto',on.uydu);for(const l of ['dalga','derin0','derin1','derin2','derin3','derin4'])v(l,!on.uydu)}
  $('g-maket').setAttribute('aria-pressed',!on.uydu);$('g-uydu').setAttribute('aria-pressed',on.uydu);
  light();choose();try{localStorage.setItem('istanbul-katman-3',JSON.stringify(on))}catch{}
}
for(const k of ['es','ilce','mah','ray']){$('l-'+k).checked=on[k];$('l-'+k).onchange=e=>{on[k]=e.target.checked;layers()}}
$('g-maket').onclick=()=>{on.uydu=false;layers()};$('g-uydu').onclick=()=>{on.uydu=true;layers()};
let playing=0;
const pause=()=>{playing=0;$('play').setAttribute('aria-pressed','false');$('play').setAttribute('aria-label','Günü oynat')};
$('hour').addEventListener('input',e=>{pause();setMinute(+e.target.value)});
$('play').onclick=()=>{if(playing){pause();return}const id=playing=performance.now();$('play').setAttribute('aria-pressed','true');$('play').setAttribute('aria-label','Günü duraklat');let p=id;
  const step=n=>{if(playing!==id)return;if(n-p>(calm?900:45)){setMinute(minute+(calm?60:Math.min(200,n-p)*.05));p=n}requestAnimationFrame(step)};requestAnimationFrame(step)};
addEventListener('resize',place);

/* ---------- start ---------- */
light();place();document.fonts?.ready.then(()=>{for(const p of ALL)delete p.wd;place();choose()});
map.on('style.load',()=>{styled=true;map.setTerrain({source:'arazi',exaggeration:1.5});light();layers();waterNames();buildings();
  getJSON('cevre.json').then(d=>map.getSource('cevre').setData(d)).catch(()=>{})});
map.on('error',e=>console.warn(e.error?.message||e));
function route(){const id=location.hash.slice(1),p=id&&ALL.find(p=>p.id===id);if(p&&p!==sel)pick(p)}
const ready=new Promise(r=>map.once('style.load',r));
Promise.all([getJSON('ilceler.json'),getJSON('semtler.json')]).then(async([a,b])=>{
  const area=r=>{let s=0;for(let i=0;i<r.length-1;i++)s+=(r[i+1][0]-r[i][0])*rad*(2+Math.sin(r[i][1]*rad)+Math.sin(r[i+1][1]*rad));return s*6371.0088**2/2};
  D=a.map(([n,s,x,y,g])=>{const r=rings(g,4);return{n,c:n,k:'i',t:-1,side:s,x,y,rings:r,km2:Math.abs(r.reduce((t,q)=>t+area(q),0)),id:slug(n),f:fold(n)}});D.forEach(d=>byName.set(d.n,d));
  P=b.map(([n,c,k,t,x,y,poly],i)=>({n,c,k,t,i,poly,x,y,id:slug(c+' '+n),f:fold(n)}));
  // big districts first, so the crowded centre does not push them out
  Y=Object.entries(SIMGEYER).map(([id,v])=>({n:v.n,c:v.c,k:'y',t:4,x:v.k[0],y:v.k[1],v,id:'yapi-'+id,f:fold(v.n)}));
  ALL=[...D.slice().sort((p,q)=>(q.n==='Fatih')-(p.n==='Fatih')||q.km2-p.km2),...P.filter(p=>p.k!=='m'),...Y,...P.filter(p=>p.k==='m')];
  choose();await ready;route();addEventListener('hashchange',route);
}).catch(()=>{$('card').hidden=false;$('card').replaceChildren(el('h2',{textContent:'Semtler yüklenemedi'}),el('p',{textContent:'Bağlantınızı kontrol edip sayfayı yenileyin.'}))});
window.harita=map;
}
