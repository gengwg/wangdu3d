// OSM extract -> compact local-metre city.json (x east, z south, integers in decimetres)
import fs from 'node:fs';
const LAT0=38.7045, LON0=115.1465, KX=111320*Math.cos(LAT0*Math.PI/180), KZ=110996;
const read=f=>JSON.parse(fs.readFileSync(new URL('../data/'+f,import.meta.url))).elements;
const osm={elements:[...new Map([...read('osm.json'),...read('osm-north.json')].map(e=>[e.type+e.id,e])).values()]};
const px=g=>[Math.round((g.lon-LON0)*KX*10),Math.round(-(g.lat-LAT0)*KZ*10)];
const LIM=75000; // 7.5 km
const inside=p=>Math.abs(p[0])<LIM&&Math.abs(p[1])<LIM;
const flat=a=>a.flat();
const area=p=>{let s=0;for(let i=0,j=p.length-1;i<p.length;j=i++)s+=p[j][0]*p[i][1]-p[i][0]*p[j][1];return s/2/100};
const pip=(x,y,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[d,e]=p[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c};
const hash=n=>{n=Math.imul(n^(n>>>15),2246822519);n=Math.imul(n^(n>>>13),3266489917);return((n^(n>>>16))>>>0)/4294967296};
const ways=osm.elements.filter(e=>e.type==='way'&&e.geometry);
const zones=[],roads=[],rails=[],water=[],streams=[],blds=[];
for(const w of ways){
  const t=w.tags,pts=w.geometry.map(px),closed=w.nodes[0]===w.nodes.at(-1);
  if(t.building)continue;
  if(t.highway&&!closed||t.highway&&!t.area){
    if(!pts.some(inside))continue;
    roads.push({c:t.highway,n:t.name||'',o:t.oneway==='yes'?1:0,b:t.bridge?1:t.tunnel?-1:0,ids:w.nodes,p:pts});continue}
  if(t.railway==='rail'){rails.push({n:t.name||'',b:t.bridge?1:0,s:t.service?1:0,p:pts});continue}
  if(t.waterway){streams.push({n:t.name||'',p:pts});continue}
  if(!closed||pts.length<4||!pts.some(inside))continue;
  const ring=pts.slice(0,-1);
  if(t.natural==='water'){water.push(ring);continue}
  const k=t.leisure==='park'||t.leisure==='garden'?'park':t.leisure==='pitch'?'pitch':/townhall|police|courthouse|hospital/.test(t.amenity)?'civic':t.natural==='wood'||t.landuse==='forest'?'wood':t.landuse==='orchard'||t.landuse==='plant_nursery'?'orchard':t.landuse==='farmland'?'farm':t.landuse==='grass'||t.natural==='scrub'?'grass':t.amenity==='parking'?'parking':t.landuse==='residential'?'res':t.landuse==='industrial'?'ind':t.landuse==='commercial'||t.landuse==='retail'?'com':t.landuse==='construction'?'cons':t.amenity==='school'?'school':t.amenity?'civic':null;
  if(k)zones.push({k,n:t.name||'',p:ring});
}
const estates=zones.filter(z=>z.k==='res'&&z.n&&!/村/.test(z.n)),ind=zones.filter(z=>z.k==='ind'),civ=zones.filter(z=>z.k==='school'||z.k==='civic');
const NEW=/城|都|府|港|镇|品|花/;
for(const w of ways){const t=w.tags;if(!t.building)continue;
  const r=w.geometry.map(px).slice(0,-1);if(r.length<3||!r.some(inside))continue;
  let p=r;if(area(p)<0)p=p.slice().reverse();
  const a=Math.abs(area(p)),cx=p.reduce((s,q)=>s+q[0],0)/p.length,cy=p.reduce((s,q)=>s+q[1],0)/p.length,h=hash(w.id);
  if(a<8)continue;
  const est=estates.find(z=>pip(cx,cy,z.p)),inInd=ind.some(z=>pip(cx,cy,z.p)),inCiv=civ.find(z=>pip(cx,cy,z.p))||t.amenity||/院|局|政府/.test(t.name||'');
  // kinds: 0 bungalow 1 walk-up 2 tower 3 shop/other 4 shed 5 civic
  let k,f;
  if(t.building==='apartments'){if(est&&NEW.test(est.n)&&a<1100){k=2;f=[11,11,15,17,18][h*5|0]}else{k=1;f=h<.25?5:6}}
  else if(t.building==='house'){k=0;f=h<.82?1:2}
  else if(inInd||a>1500&&!inCiv){k=4;f=a>1500?3:2}
  else if(inCiv){k=5;f=a>900?5:a>250?(h<.5?4:3):2}
  else{k=3;f=a>700?3:h<.6?2:h<.85?1:3}
  blds.push([k,f,Math.floor(h*1000),...flat(p)]);
}
// node ids shared by 2+ drivable ways become junctions
const use=new Map();for(const r of roads){const m=['footway','path','track','steps'].includes(r.c)?0:1;if(m)r.ids.forEach((id,i)=>use.set(id,(use.get(id)||0)+(i&&i<r.ids.length-1?2:1)))}
const idx=new Map();let ni=0;
for(const r of roads){r.j=[];r.ids.forEach((id,i)=>{const end=!i||i===r.ids.length-1;if((use.get(id)||0)>=3||end){if(!idx.has(id))idx.set(id,ni++);r.j.push(i,idx.get(id),use.get(id)||0)}});delete r.ids;r.p=flat(r.p)}
for(const r of [...rails,...streams])r.p=flat(r.p);for(const z of zones)z.p=flat(z.p);
const places=osm.elements.filter(e=>e.type==='node'&&e.tags?.name&&e.tags.place).map(e=>[e.tags.name,...px(e)]).filter(p=>inside([p[1],p[2]]));
const en={};for(const e of osm.elements){const t=e.tags||{};if(t.name&&t['name:en']&&(t.highway||t.place))en[t.name]=t['name:en']}
const out={origin:[LAT0,LON0],en,roads,rails,streams,water:water.map(flat),zones,blds,places};
fs.writeFileSync(new URL('../site/city.json',import.meta.url),JSON.stringify(out));
const c={};blds.forEach(b=>c[b[0]]=(c[b[0]]||0)+1);
console.log({roads:roads.length,rails:rails.length,water:water.length,streams:streams.length,zones:zones.length,blds:blds.length,kinds:c,nodes:ni,kb:fs.statSync(new URL('../site/city.json',import.meta.url)).size/1024|0});
