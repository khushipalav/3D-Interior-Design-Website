import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const $=s=>document.querySelector(s), V=(x,y,z)=>new THREE.Vector3(x,y,z);
const clamp=THREE.MathUtils.clamp, smooth=t=>t*t*(3-2*t);
const reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
const PI=Math.PI, H=3.8, S=10;

const ROOMS=[
 {n:'Entry',time:6.5,cell:[0,0],rot:0,doors:'E',walls:['#e8dcc4','#c9d3c0','#d9a58c','#8fa3b0'],
  d:'Light comes in through a brick jaali. A teak bench to take shoes off, a brass bowl for keys, and a floor of Kota stone that stays cool underfoot.'},
 {n:'Living room',time:9,cell:[1,0],rot:0,doors:'WE',walls:['#dfe3d6','#e9d3b0','#a9b8a2','#b8684f'],
  d:'Low seating around a round table, facing the window. The sofa is deep enough to nap on and the floor is left open for guests.'},
 {n:'Kitchen',time:12.5,cell:[2,0],rot:-PI/2,doors:'WN',walls:['#efe7d2','#d7e0dc','#e4b65c','#7f9484'],
  d:'Green cabinets, a stone counter at a comfortable height, open shelves for steel and brass, and an island to chop at.'},
 {n:'Study',time:16,cell:[2,1],rot:0,doors:'SW',walls:['#3f5a66','#d8cdb8','#6d4c5e','#8c9a7b'],
  d:'Afternoon light falls across the desk from the left. A full wall of books, a cane chair and one good lamp.'},
 {n:'Dining',time:18.5,cell:[1,1],rot:0,doors:'EW',walls:['#c97b5a','#e6d7bd','#5f7361','#97372f'],
  d:'Sunset at the long table. Six chairs, woven pendants hung low so faces are lit and the ceiling stays quiet.'},
 {n:'Bedroom',time:22,cell:[0,1],rot:PI/2,doors:'E',walls:['#2f3a63','#cbb9a6','#4f6660','#a5626b'],
  d:'Indigo walls, a low teak bed, handloom cotton and nothing on the floor that you could trip over at night.'}
];
// order of the walk: 0 1 2 then back along the second row
[ROOMS[3],ROOMS[4]]=[ROOMS[3],ROOMS[4]];
Object.assign(ROOMS[3],{n:'Dining',time:16.5,doors:'SW',walls:['#c97b5a','#e6d7bd','#5f7361','#97372f'],d:'A long teak table for six under woven pendants, hung low so faces are lit. A clay wall keeps it warm.'});
Object.assign(ROOMS[4],{n:'Study',time:19,doors:'EW',walls:['#3f5a66','#d8cdb8','#6d4c5e','#8c9a7b'],d:'One good lamp. A full wall of books, a cane chair and a desk that faces the window.'});

/* ---------- textures ---------- */
function tex(w,h,draw,rx=1,ry=1){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry);t.anisotropy=8;return t}
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const speck=(g,w,h,n,a)=>{for(let i=0;i<n;i++){g.fillStyle=`rgba(${rnd()<.5?'0,0,0':'255,255,255'},${rnd()*a})`;g.fillRect(rnd()*w,rnd()*h,1+rnd()*2,1+rnd()*2)}};
const drawStone=(g,w,h)=>{g.fillStyle='#8d958a';g.fillRect(0,0,w,h);for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle=`hsl(${85+rnd()*40} 8% ${50+rnd()*12}%)`;g.fillRect(i*w/4+1,j*h/4+1,w/4-2,h/4-2)}speck(g,w,h,2600,.14)};
const drawWood=(g,w,h)=>{for(let i=0;i<8;i++){g.fillStyle=`hsl(${24+rnd()*8} 48% ${31+rnd()*11}%)`;g.fillRect(0,i*h/8,w,h/8);for(let k=0;k<22;k++){g.strokeStyle=`rgba(40,18,5,${rnd()*.3})`;g.beginPath();const y=i*h/8+rnd()*h/8;g.moveTo(0,y);g.bezierCurveTo(w*.3,y+rnd()*6-3,w*.6,y+rnd()*6-3,w,y);g.stroke()}g.fillStyle='#0004';g.fillRect(0,i*h/8,w,1.5);g.fillRect(rnd()*w,i*h/8,1.5,h/8)}};
const drawPlaster=(g,w,h)=>{g.fillStyle='#f4f4f4';g.fillRect(0,0,w,h);for(let i=0;i<260;i++){const x=rnd()*w,y=rnd()*h,r=8+rnd()*40,q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,`rgba(${rnd()<.5?'170,170,170':'255,255,255'},.18)`);q.addColorStop(1,'#fff0');g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2)}speck(g,w,h,1800,.08)};
const drawCane=(g,w,h)=>{g.fillStyle='#c99a5b';g.fillRect(0,0,w,h);g.strokeStyle='#7d5526';g.lineWidth=3;for(let i=-w;i<w*2;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+h,h);g.moveTo(i,0);g.lineTo(i-h,h);g.stroke()}g.fillStyle='#4a2f12';for(let x=8;x<w;x+=16)for(let y=8;y<h;y+=16){g.beginPath();g.arc(x,y,2.5,0,7);g.fill()}};
const drawCloth=(c)=>(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);for(let i=0;i<w;i+=3){g.fillStyle=`rgba(255,255,255,${rnd()*.09})`;g.fillRect(i,0,1,h);g.fillStyle=`rgba(0,0,0,${rnd()*.09})`;g.fillRect(0,i,w,1)}};
const drawBrass=(g,w,h)=>{const q=g.createLinearGradient(0,0,w,h);['#8c6a22','#f0d48a','#a57f2e','#e4c26d','#7a5a1a'].forEach((c,i)=>q.addColorStop(i/4,c));g.fillStyle=q;g.fillRect(0,0,w,h)};
const rug=(bg,a,b)=>tex(512,384,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);[14,34].forEach((m,i)=>{g.strokeStyle=i?b:a;g.lineWidth=10;g.strokeRect(m,m,w-2*m,h-2*m)});for(let x=90;x<w-60;x+=83)for(let y=90;y<h-60;y+=68){g.fillStyle=(x+y)%2?a:b;g.beginPath();g.moveTo(x,y-24);g.lineTo(x+24,y);g.lineTo(x,y+24);g.lineTo(x-24,y);g.fill()}speck(g,w,h,5000,.12)});
const art=(cols,kind)=>tex(384,480,(g,w,h)=>{g.fillStyle='#efe9da';g.fillRect(0,0,w,h);
 if(kind){g.fillStyle=cols[0];g.beginPath();g.arc(w/2,h*.4,110,PI,0);g.lineTo(w/2+110,h*.85);g.lineTo(w/2-110,h*.85);g.fill();g.fillStyle=cols[1];g.beginPath();g.arc(w/2,h*.42,56,0,7);g.fill();g.fillStyle=cols[2];g.fillRect(40,h*.72,w-80,30)}
 else for(let i=0;i<4;i++){g.fillStyle=cols[i%3];g.beginPath();g.moveTo(0,h*(.35+i*.17));g.bezierCurveTo(w*.3,h*(.15+i*.2),w*.65,h*(.55+i*.14),w,h*(.3+i*.18));g.lineTo(w,h);g.lineTo(0,h);g.fill()}speck(g,w,h,4000,.15)});

const std=(o)=>new THREE.MeshStandardMaterial({roughness:.8,...o});
const M={
 stone:std({map:tex(512,512,drawStone,3,3),roughness:.55}),
 wood:std({map:tex(512,512,drawWood,3,3),roughness:.5}),
 teak:std({map:tex(512,512,drawWood),roughness:.45}),
 cane:std({map:tex(128,128,drawCane,3,2)}),
 brass:std({map:tex(64,64,drawBrass),metalness:.55,roughness:.3}),
 ivory:std({map:tex(256,256,drawCloth('#e9e2d0'),2,2)}),
 rust:std({map:tex(256,256,drawCloth('#a84f36'),2,2)}),
 indigo:std({map:tex(256,256,drawCloth('#2d3a6e'),2,2)}),
 ochre:std({map:tex(256,256,drawCloth('#d69a35'),2,2)}),
 sage:std({color:'#6f8467'}),dark:std({color:'#26262b',roughness:.4}),white:std({color:'#f2efe6',roughness:.35}),
 clay:std({color:'#b5603f'}),leaf:std({color:'#3f7048',side:THREE.DoubleSide}),brick:std({color:'#b4664a'})
};
const plaster=tex(512,512,drawPlaster,2,1);

/* ---------- renderer ---------- */
const canvas=$('#gl');
let renderer;
try{renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true})}
catch(e){$('#card p').textContent='This device could not start the 3D view. The rest of the site still works below.';throw e}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.setClearColor('#1c2340');
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(58,1,.1,300);
const hemi=new THREE.HemisphereLight('#fff','#776655',1);scene.add(hemi);
const sun=new THREE.DirectionalLight('#fff',.6);sun.position.set(-12,20,14);scene.add(sun);
const key=new THREE.SpotLight('#fff',60,24,1.25,.6,1.4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.0004;key.shadow.normalBias=.03;scene.add(key,key.target);
const lamps=[0,1].map(()=>{const l=new THREE.PointLight('#ffb866',8,11,1.6);scene.add(l);return l});

/* ---------- builders ---------- */
let G; // current room group
const add=(geo,mat,x,y,z,o={})=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.set(o.rx||0,o.ry||0,o.rz||0);m.castShadow=o.cast!==false;m.receiveShadow=true;(o.to||G).add(m);return m};
const box=(w,h,d,mat,x,y,z,o={})=>add(o.r?new RoundedBoxGeometry(w,h,d,3,o.r):new THREE.BoxGeometry(w,h,d),mat,x,y,z,o);
const cyl=(rt,rb,h,mat,x,y,z,o={})=>add(new THREE.CylinderGeometry(rt,rb,h,o.s||32,1,!!o.open),mat,x,y,z,o);
const ball=(r,mat,x,y,z,o={})=>add(new THREE.SphereGeometry(r,24,16),mat,x,y,z,o);
const blobTex=tex(128,128,(g)=>{const q=g.createRadialGradient(64,64,8,64,64,64);q.addColorStop(0,'rgba(0,0,0,.55)');q.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=q;g.fillRect(0,0,128,128)});
const shade=(x,z,w,d)=>{const m=add(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false}),x,.025,z,{rx:-PI/2,cast:false});m.receiveShadow=false;if(U&&U.g===G)U.shadows.push(m)};
const glow=(c)=>std({color:c,emissive:c,emissiveIntensity:1});
const legs=(x,z,w,d,h,mat=M.teak)=>[-1,1].forEach(a=>[-1,1].forEach(b=>cyl(.05,.035,h,mat,x+a*w/2,h/2,z+b*d/2,{s:10})));
const picture=(x,y,z,w,h,t,o={})=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=o.ry||0;G.add(g);box(w+.12,h+.12,.06,M.teak,0,0,0,{to:g});add(new THREE.PlaneGeometry(w,h),std({map:t}),0,0,.035,{to:g,cast:false})};
function plant(x,z,s=1){shade(x,z,1.3*s,1.3*s);cyl(.3*s,.22*s,.55*s,M.clay,x,.275*s,z);
 const leaf=new THREE.SphereGeometry(.24*s,10,8);for(let i=0;i<22;i++){const a=i*2.4,r=(.15+rnd()*.3)*s;const m=add(leaf,M.leaf,x+Math.cos(a)*r,(.75+rnd()*1.1)*s,z+Math.sin(a)*r,{ry:-a,rz:rnd()-.5,rx:rnd()-.5});m.scale.set(1.2,.12,.6)}}
function pendant(x,y,z,r){cyl(.008,.008,H-y,M.dark,x,(H+y)/2,z,{cast:false});const m=std({map:M.cane.map,side:THREE.DoubleSide});cyl(r*.35,r,r*.9,m,x,y,z,{open:true,cast:false});ball(r*.28,glow('#ffd59a'),x,y-.1,z,{cast:false})}
function lamp(x,y,z){cyl(.12,.16,.06,M.brass,x,y+.03,z);cyl(.02,.02,.45,M.brass,x,y+.28,z);cyl(.16,.26,.3,glow('#f5c98b'),x,y+.6,z,{open:true,cast:false})}
function chair(x,z,ry,seat=M.cane){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;G.add(g);const o={to:g};
 box(.62,.09,.6,seat,0,.55,0,{...o,r:.03});[[-.27,-.26],[.27,-.26],[-.27,.26],[.27,.26]].forEach(p=>cyl(.035,.028,.55,M.teak,p[0],.275,p[1],o));
 [-.27,.27].forEach(px=>cyl(.032,.032,.7,M.teak,px,.9,.27,o));box(.56,.4,.05,M.cane,0,.98,.27,o);box(.66,.08,.08,M.teak,0,1.24,.27,{...o,r:.03})}

/* furniture that arrives when you walk in */
const units=ROOMS.map(()=>[]);
let U=null;
function P(i,type,delay,o={}){const g=new THREE.Group();ROOMS[i].g.add(g);U={g,type,delay,dur:o.dur||(type==='drop'?1.15:.9),dx:o.dx||0,dz:o.dz||0,turn:o.turn||0,shadows:[]};units[i].push(U);G=g}
const outBack=x=>1+2.4*(x-1)**3+1.4*(x-1)**2, outCubic=x=>1-(1-x)**3;
const bounce=x=>x<.72?(x/.72)**2:1-Math.sin((x-.72)/.28*PI)*.05*(1-x)*3;
function place(u,t){const x=clamp((t-u.delay)/u.dur,0,1),g=u.g;g.visible=x>0;
 g.position.set(0,0,0);g.scale.set(1,1,1);g.rotation.set(0,0,0);
 u.shadows.forEach(m=>m.material.opacity=x*x);
 if(x>=1)return;
 const c=u.c;
 if(u.type==='drop')g.position.y=(1-bounce(x))*4.2;
 else if(u.type==='hang')g.position.y=(1-outBack(x))*1.6;
 else if(u.type==='rise')g.position.y=-(1-outBack(x))*(u.top+.1);
 else if(u.type==='slide'){const k=1-outBack(x),a=u.turn*(1-outCubic(x));
  g.rotation.y=a;const cs=Math.cos(a),sn=Math.sin(a);
  g.position.set(c.x-(c.x*cs+c.z*sn)+u.dx*k,0,c.z-(-c.x*sn+c.z*cs)+u.dz*k)}
 else{const k=Math.max(.001,u.type==='roll'?outCubic(x):outBack(x)),ky=u.type==='roll'?1:k,kz=u.type==='roll'?1:k;
  g.scale.set(k,ky,kz);g.position.set(c.x*(1-k),c.y*(1-ky),c.z*(1-kz))}
 // shadows stay on the floor while the piece is in the air
 const lift=g.position.y;u.shadows.forEach(m=>m.position.y=.025-lift)}
const arrange=(i,t)=>units[i].forEach(u=>place(u,t));

/* windows with a sky that follows the clock */
const skies=[];
function windowAt(i,wall,off,w=2.6,h=2){const g=new THREE.Group();G.add(g);
 if(wall==='N')g.position.set(off,2,-4.82);else{g.position.set(-4.82,2,off);g.rotation.y=PI/2}
 const c=document.createElement('canvas');c.width=128;c.height=128;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
 add(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t,toneMapped:false}),0,0,0,{to:g,cast:false});
 skies.push({c,t,i});
 const f={to:g,cast:false};[-1,1].forEach(s=>{box(w+.2,.1,.14,M.teak,0,s*h/2,.02,f);box(.1,h,.14,M.teak,s*w/2,0,.02,f)});box(.05,h,.08,M.teak,0,0,.02,f);box(w,.05,.08,M.teak,0,.3,.02,f);box(w+.4,.08,.3,M.stone,0,-h/2-.06,.1,f);
 // light patch on the floor
 const patch=add(new THREE.PlaneGeometry(w*1.1,2.8),new THREE.MeshBasicMaterial({map:patchTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,opacity:.3}),wall==='N'?off+.6:-2.9,.03,wall==='N'?-2.9:off+.6,{rx:-PI/2,rz:wall==='N'?0:PI/2,cast:false});
 patch.receiveShadow=false;ROOMS[i].patch=patch}
const patchTex=tex(128,128,g=>{g.filter='blur(3px)';g.fillStyle='#fff';[[10,8],[68,8],[10,68],[68,68]].forEach(p=>g.fillRect(p[0],p[1],48,50))});
function paintSky(s){const t=ROOMS[s.i].time,g=s.c.getContext('2d');
 const [a,b]=t<7?['#8fa6d6','#ffc9a0']:t<14?['#6fb5ea','#e6f4fb']:t<17?['#79a9dd','#ffe3a8']:t<20?['#4a4a8c','#ff8a5c']:['#0b1030','#27366b'];
 const q=g.createLinearGradient(0,0,0,128);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,128,128);
 if(t>20){g.fillStyle='#fff';for(let i=0;i<40;i++)g.fillRect(rnd()*128,rnd()*80,1,1);g.beginPath();g.arc(92,30,11,0,7);g.fill()}
 g.fillStyle=t>20?'#08121c':'#3d6b48';for(let i=0;i<14;i++){g.beginPath();g.arc(i*10,126-rnd()*14,12+rnd()*10,0,7);g.fill()}s.t.needsUpdate=true}

/* ---------- shell ---------- */
const ceilings=[];
ROOMS.forEach((R,i)=>{
 R.c=V(R.cell[0]*S,0,-R.cell[1]*S);
 R.wall=std({color:R.walls[0],map:plaster,roughness:.95});
 const shell=new THREE.Group();shell.position.copy(R.c);scene.add(shell);G=shell;
 box(S,.2,S,i===0||i===2?M.stone:M.wood,0,-.1,0,{cast:false});
 ceilings.push(box(S,.1,S,std({color:'#f3efe4'}),0,H+.05,0,{cast:false}));
 for(const [side,x,z,ry] of [['N',0,-4.93,0],['S',0,4.93,0],['W',-4.93,0,PI/2],['E',4.93,0,PI/2]]){
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;shell.add(g);const o={to:g,cast:false};
  if(R.doors.includes(side)){[-1,1].forEach(s=>{box(3.7,H,.14,R.wall,s*3.15,H/2,0,o);box(.12,2.9,.22,M.teak,s*1.3,1.45,0,o)});box(2.6,H-2.9,.14,R.wall,0,(H+2.9)/2,0,o);box(2.72,.12,.22,M.teak,0,2.9,0,o)}
  else{box(S,H,.14,R.wall,0,H/2,0,o)}
 }
 G=new THREE.Group();G.position.copy(R.c);G.rotation.y=R.rot;scene.add(G);R.g=G;
});

/* ---------- furnishing (each room faces local north) ---------- */
const use=i=>{U=null;G=ROOMS[i].g};

use(0);
// brick jaali with light behind
add(new THREE.PlaneGeometry(3.2,2.8),new THREE.MeshBasicMaterial({color:'#ffcf9e',toneMapped:false}),-2.6,1.75,-4.83,{cast:false});
for(let r=0;r<13;r++)for(let c=0;c<7;c++)P(0,'drop',r*.09+c*.02,{dur:.6}),box(.34,.17,.22,M.brick,-4+c*.47+(r%2)*.22,.45+r*.22,-4.68);
P(0,'drop',.5);
shade(1.6,-4.2,3.4,1.4);box(2.8,.14,.8,M.teak,1.6,.52,-4.3,{r:.04});legs(1.6,-4.3,2.5,.55,.46);
P(0,'drop',1.2);
box(.9,.18,.65,M.rust,.8,.68,-4.3,{r:.08});box(.9,.18,.65,M.ochre,1.8,.68,-4.3,{r:.08});
P(0,'pop',1.3);
add(new THREE.CircleGeometry(.75,48),std({color:'#cfe0e4',metalness:.9,roughness:.12}),1.6,2.2,-4.84,{cast:false});add(new THREE.TorusGeometry(.77,.06,12,48),M.brass,1.6,2.2,-4.82);
P(0,'slide',.7,{dx:3});
shade(-4.2,.6,1.4,2.4);box(.6,.9,1.8,M.teak,-4.5,.45,.6,{r:.03});cyl(.32,.2,.18,M.brass,-4.5,.99,.3);ball(.2,M.clay,-4.5,1.12,1.1);
P(0,'pop',1.5);
plant(3.9,-4,1.3);plant(-4,-3.2,.8);
P(0,'roll',0);
add(new THREE.PlaneGeometry(4.4,3.2),std({map:rug('#97372f','#eda63a','#efe9da')}),0,.015,0,{rx:-PI/2,cast:false});
P(0,'hang',1.1);
pendant(0,2.9,-1,.55);P(0,'pop',1.7);
picture(-4.83,2.2,.6,1.1,1.4,art(['#1c2340','#eda63a','#97372f'],1),{ry:PI/2});

use(1);
windowAt(1,'N',-2.3,3,2.1);
P(1,'roll',0);
add(new THREE.PlaneGeometry(5.6,4.4),std({map:rug('#e4dcc6','#1c2340','#a84f36')}),0,.015,-1.4,{rx:-PI/2,cast:false});
P(1,'drop',.35);
shade(.6,-3.6,5,2.2);box(4,.4,1.5,M.teak,.6,.3,-3.8,{r:.05});box(3.9,.35,1.4,M.ivory,.6,.66,-3.75,{r:.15});box(4,.8,.4,M.ivory,.6,1.15,-4.4,{r:.18});
[-1,1].forEach(s=>box(.35,.45,1.4,M.ivory,.6+s*1.95,.98,-3.75,{r:.15}));
P(1,'drop',1.1);
[[-.8,M.rust],[.1,M.ochre],[1.9,M.indigo]].forEach(([x,m])=>box(.7,.6,.22,m,x,1.14,-4.08,{r:.1,rx:-.2,rz:rnd()*.2-.1}));
P(1,'drop',.75);
shade(.5,-1.2,2.4,2.4);cyl(.95,.95,.1,M.teak,.5,.52,-1.2);cyl(.35,.55,.46,M.teak,.5,.24,-1.2);cyl(.22,.13,.16,M.brass,.2,.65,-1.3);box(.5,.08,.36,M.rust,.9,.61,-1,{ry:.4});
P(1,'slide',1.1,{dx:-3.5,turn:2.5});chair(-2.8,-1.2,-1.9);P(1,'slide',1.25,{dx:3,turn:-2.5});chair(3.4,-1.4,1.9);
P(1,'rise',1.5);lamp(3.8,0,-4.1);P(1,'pop',1.6);plant(4,-3,1.1);
P(1,'pop',1.8);
picture(1.4,2.6,-4.83,1.3,1.4,art(['#97372f','#eda63a','#1c2340']));picture(-.1,2.45,-4.83,.9,1.1,art(['#64735f','#d69a35','#1c2340'],1));
P(1,'hang',1.3);
pendant(.5,2.95,-1.2,.6);

use(2);
windowAt(2,'N',1.4,2.6,1.5);
shade(0,-4,9,2.2);for(let i=0;i<8;i++){const x=-4+i*1.14;P(2,'rise',i*.09);box(1.1,.86,1,M.sage,x,.45,-4.35,{r:.02});box(.3,.04,.04,M.brass,x,.75,-3.83)}
P(2,'drop',.85);
box(9.3,.09,1.15,M.white,0,.93,-4.3,{r:.02});
P(2,'drop',1.15);
box(1,.03,.7,M.dark,-2.3,.99,-4.3);[[-2.55,-4.45],[-2.05,-4.45],[-2.55,-4.15],[-2.05,-4.15]].forEach(p=>add(new THREE.TorusGeometry(.13,.025,8,24),M.brass,p[0],1.02,p[1],{rx:PI/2}));
P(2,'hang',1.2);
box(1.4,.5,.6,M.brass,-2.3,2.75,-4.55,{r:.05});box(.4,.9,.35,M.brass,-2.3,3.4,-4.65);
P(2,'slide',1.3,{dx:-2});
for(const y of [2.05,2.75]){box(2.2,.08,.45,M.teak,-4,y,-4.65);for(let i=0;i<4;i++)cyl(.14,.14,.2+rnd()*.25,i%2?M.brass:M.white,-4.8+i*.5+.15,y+.2,-4.65)}
P(2,'drop',1.5);
cyl(.03,.03,.35,M.brass,1.4,1.15,-4.6);box(.04,.04,.3,M.brass,1.4,1.33,-4.47);
P(2,'drop',.5);
shade(.3,-.9,4,2.2);box(3,.9,1.2,M.teak,.3,.45,-.9,{r:.03});box(3.3,.1,1.4,M.white,.3,.95,-.9,{r:.03});
P(2,'drop',1.55);
cyl(.42,.25,.22,M.clay,1,1.11,-.9);for(let i=0;i<7;i++)ball(.11,i%2?M.ochre:M.rust,1+Math.cos(i)*.2,1.23+(i%3)*.04,-.9+Math.sin(i)*.18);
box(.8,.05,.5,M.teak,-.5,1.03,-.9);
[-.7,.3,1.3].forEach((x,k)=>{P(2,'slide',1.1+k*.18,{dz:3});cyl(.28,.28,.09,M.cane,x,.72,.25);cyl(.045,.06,.68,M.teak,x,.34,.25);cyl(.2,.22,.04,M.teak,x,.03,.25)});
[-.5,1.1].forEach((x,k)=>{P(2,'hang',1.4+k*.15);pendant(x,2.6,-.9,.4)});
P(2,'slide',.4,{dx:2.5});shade(4.3,-.8,1.6,2.2);box(1,2.6,1.6,M.sage,4.4,1.3,-1.2,{r:.04});box(.04,1.2,.06,M.brass,3.87,1.5,-.6);P(2,'pop',1.8);plant(-4,.6,1);

use(3);
windowAt(3,'N',-2.2,2.8,2.1);
P(3,'roll',0);
add(new THREE.PlaneGeometry(6,3.8),std({map:rug('#64735f','#efe9da','#eda63a')}),0,.015,-1.6,{rx:-PI/2,cast:false});
P(3,'drop',.35);
shade(0,-1.7,5,2.8);box(4,.13,1.6,M.teak,0,.9,-1.7,{r:.05});[-1.5,1.5].forEach(x=>box(.2,.84,1.1,M.teak,x,.42,-1.7,{r:.04}));
[-1.25,0,1.25].forEach((x,k)=>{P(3,'slide',.9+k*.16,{dz:-2.2,turn:1.2});chair(x,-2.8,PI);P(3,'slide',1+k*.16,{dz:3.2,turn:-1.2});chair(x,-.6,0);P(3,'drop',1.7+k*.1,{dur:.7});[-2.15,-1.25].forEach(z=>cyl(.26,.22,.04,M.white,x,.99,z))});
P(3,'drop',2,{dur:.8});
cyl(.18,.12,.5,M.clay,0,1.22,-1.7);for(let i=0;i<9;i++)ball(.09,M.ochre,Math.cos(i*2)*.22,1.6+rnd()*.35,-1.7+Math.sin(i*2)*.2);
[-1.2,0,1.2].forEach((x,i)=>{P(3,'hang',1.3+i*.18);pendant(x,2.3+(i%2)*.2,-1.7,.42)});
P(3,'rise',.6);
shade(2.2,-4.3,3.8,1.2);box(3.4,.9,.7,M.teak,2.2,.55,-4.45,{r:.03});for(let i=0;i<3;i++)box(1,.6,.03,M.cane,1.1+i*1.1,.55,-4.09);
P(3,'drop',1.6);lamp(3.5,1,-4.45);ball(.25,M.brass,1,1.25,-4.45);P(3,'pop',1.5);picture(2.2,2.45,-4.83,2,1.3,art(['#eda63a','#97372f','#1c2340']));P(3,'pop',1.8);plant(4,-2.8,1.2);

use(4);
windowAt(4,'N',-2.6,2.4,2);
P(4,'rise',0);box(4.4,3.3,.08,M.teak,2,1.75,-4.82,{cast:false});for(let r=0;r<5;r++){const y=.2+r*.68;P(4,'rise',0);box(4.4,.07,.45,M.teak,2,y,-4.6);let x=-.1;while(x<3.95){const w=.07+rnd()*.09,h=.34+rnd()*.22;P(4,'slide',.8+r*.12+x*.12,{dz:2.5,dur:.55});if(rnd()<.9)box(w,h,.3,[M.rust,M.indigo,M.ochre,M.sage,M.ivory][rnd()*5|0],x,y+h/2+.035,-4.6);else{ball(.13,M.brass,x+.1,y+.17,-4.6);x+=.2}x+=w+.012}}
P(4,'rise',0);[-.2,2,4.2].forEach(x=>box(.07,3.3,.45,M.teak,x,1.75,-4.6));
P(4,'pop',.1);
add(new THREE.CircleGeometry(2.2,48),std({map:rug('#1c2340','#eda63a','#efe9da')}),-1,.015,-1.6,{rx:-PI/2,cast:false});
P(4,'drop',.45);
shade(-2.4,-3,3.2,1.8);box(2.6,.1,1.1,M.teak,-2.4,.9,-3.2,{r:.02});legs(-2.4,-3.2,2.3,.85,.86);
P(4,'drop',1.3);
box(.8,.5,.04,M.dark,-2.4,1.28,-3.45);box(.8,.03,.4,M.dark,-2.4,.98,-3.1);lamp(-3.4,.95,-3.35);cyl(.08,.07,.16,M.clay,-1.6,1.03,-3);
P(4,'slide',1.2,{dz:3.5,turn:4});chair(-2.3,-2.1,.25);
P(4,'drop',.8);
shade(1.6,-1.2,2.2,2.2);box(1.5,.4,1.4,M.rust,1.6,.45,-1.2,{r:.18,ry:-.6});box(1.5,1,.35,M.rust,2,.95,-.7,{r:.15,ry:-.6+PI});
P(4,'rise',1.4);
cyl(.4,.4,.06,M.brass,.3,.55,-1.2);cyl(.03,.03,.52,M.brass,.3,.27,-1.2);P(4,'pop',1.7);plant(4,-2.6,1.1);P(4,'pop',1.85);plant(-4.1,-4,1.2);
P(4,'hang',1.4);
pendant(.2,2.85,-2,.55);

use(5);
windowAt(5,'N',-3.1,2,2);
P(5,'roll',0);
add(new THREE.PlaneGeometry(6,4.6),std({map:rug('#d8cdb8','#97372f','#2f3a63')}),.6,.015,-1.8,{rx:-PI/2,cast:false});
P(5,'drop',.35,{dur:1.3});
shade(.8,-2.8,4.8,4.4);box(3.4,.35,3.9,M.teak,.8,.28,-2.8,{r:.05});box(3.2,.35,3.6,M.ivory,.8,.6,-2.7,{r:.14});
P(5,'drop',1.35);box(3.26,.14,2,M.indigo,.8,.8,-1.9,{r:.06});box(3.3,.1,.55,M.ochre,.8,.88,-1.5,{r:.04});
[-.75,.75].forEach((x,k)=>{P(5,'drop',1.75+k*.15,{dur:.8});box(1.25,.26,.65,M.ivory,.8+x,.9,-4.05,{r:.12,rx:.25});box(.8,.45,.2,M.rust,.8+x*.7,1.02,-3.6,{r:.09,rx:-.25})});
P(5,'rise',.15);
box(3.8,1.7,.16,M.teak,.8,.95,-4.75,{r:.05});for(let i=0;i<3;i++)box(1,.9,.05,M.cane,-.3+i*1.1,1.25,-4.65);
[-1.6,3.2].forEach((x,k)=>{P(5,'slide',1.1+k*.15,{dx:k?2:-2.5});shade(x,-4.3,1.3,1.3);box(.8,.55,.7,M.teak,x,.3,-4.35,{r:.04});lamp(x,.58,-4.35)});
P(5,'pop',2);
picture(.8,2.8,-4.83,2.4,.9,art(['#eda63a','#a5626b','#2f3a63']));
P(5,'slide',.7,{dx:2.5});shade(4,-1.6,1.6,2.8);box(1,3,2.4,M.teak,4.45,1.5,-1.8,{r:.03});for(const z of [-2.4,-1.2])box(.03,2.6,.9,M.cane,3.93,1.5,z);
P(5,'pop',1.9);plant(-4,-1.4,1.3);
skies.forEach(paintSky);
U=null;
// remember where each piece belongs, then start with every room empty
scene.updateMatrixWorld(true);
units.forEach((list,i)=>list.forEach(u=>{const b=new THREE.Box3().setFromObject(u.g),inv=ROOMS[i].g.matrixWorld.clone().invert();b.applyMatrix4(inv);u.c=b.getCenter(new THREE.Vector3());u.top=b.max.y}));
const clocks=ROOMS.map(()=>-1), DONE=3.4;

/* ---------- notes on objects (local coordinates) ---------- */
const PINS=[
 [[[-2.6,1.8,-4.5],'Brick jaali','A pierced brick screen lets in light and air while keeping the street out of sight.'],[[1.6,.9,-4.1],'Teak bench','Seat for shoes, with cushions in handloom cotton.']],
 [[[.6,1.2,-3.6],'Deep sofa','1.4 m deep on a teak plinth, with loose covers that can be washed.'],[[.5,.7,-1.2],'Round table','No corners to knock into, and everyone is the same distance from the chai.'],[[-2.8,1,-1.2],'Cane chair','Hand-woven seat and back that breathe in summer.']],
 [[[-2.3,1.1,-4.3],'Hob and hood','The hood sits close above the flame to catch oil and spice before they spread.'],[[.3,1.1,-.9],'Island','Prep space on top, drawers below, three stools on the near side.']],
 [[[0,1.1,-1.7],'Six-seat table','Solid teak, oiled rather than varnished so scratches can be rubbed out.'],[[2.2,1,-4.1],'Cane sideboard','Woven doors let stored linen stay aired.']],
 [[[2,2.2,-4.4],'Library wall','Five shelves, sized for paperbacks and a few brass pieces.'],[[-2.4,1.3,-3.2],'Desk','Set near the window so the screen does not face the glare.']],
 [[[.8,1.1,-2.2],'Low teak bed','Sits close to the floor, which makes the ceiling feel taller.'],[[3.9,1.8,-1.8],'Cane wardrobe','Ventilated doors help clothes through the monsoon.']]
];
const note=$('#note');let openPin=null;
const pins=PINS.flatMap((list,i)=>list.map(([p,title,text])=>{const el=document.createElement('button');el.className='pin';el.textContent='+';el.setAttribute('aria-label',title);document.body.append(el);
 const pin={i,el,p:V(...p).applyAxisAngle(V(0,1,0),ROOMS[i].rot).add(ROOMS[i].c),title,text};
 el.onclick=()=>{openPin=pin;note.querySelector('h3').textContent=title;note.querySelector('p').textContent=text;note.hidden=false};return pin}));
note.querySelector('button').onclick=()=>{note.hidden=true;openPin=null};

/* ---------- camera path ---------- */
ROOMS.forEach(R=>{const up=V(0,1,0);R.eye=V(-2.5,2.25,4.3).applyAxisAngle(up,R.rot).add(R.c);R.look=V(.3,1.15,-2.2).applyAxisAngle(up,R.rot).add(R.c)});
const paths=ROOMS.slice(1).map((b,i)=>{const a=ROOMS[i],door=a.c.clone().add(b.c).multiplyScalar(.5).setY(1.95),n=b.c.clone().sub(a.c).normalize().multiplyScalar(1.3);
 return{curve:new THREE.CatmullRomCurve3([a.eye,door.clone().sub(n),door.clone().add(n),b.eye],false,'centripetal'),ahead:door.clone().addScaledVector(n,3).setY(1.4)}});
function pose(p,eye,look){const i=Math.min(Math.floor(p),4),f=smooth(clamp((p-i-.18)/.64,0,1)),a=ROOMS[i],b=ROOMS[i+1],P=paths[i];
 P.curve.getPoint(f,eye);
 if(f<.4)look.lerpVectors(a.look,P.ahead,smooth(f/.4));else if(f<.6)look.copy(P.ahead);else look.lerpVectors(P.ahead,b.look,smooth((f-.6)/.4))}

/* ---------- UI ---------- */
const tour=$('#tour'),card=$('#card'),sw=card.querySelector('.sw'),body=document.body;
const top0=()=>tour.offsetTop, span=()=>tour.offsetHeight-innerHeight;
const goto=i=>{setDoll(false);scrollTo({top:top0()+span()*clamp(i,0,5)/5,behavior:reduce?'auto':'smooth'})};
let room=-1;
function paint(i,c){ROOMS[i].wall.color.set(c);ROOMS[i].colour=c;[...sw.querySelectorAll('button')].forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===c))}
function setRoom(i){if(i===room)return;room=i;const R=ROOMS[i];
 card.querySelector('h1').textContent=i?R.n:'Come on in';
 card.querySelector('p').textContent=(i?'':'You are at the door of Aangan House. Scroll to walk through six rooms and watch each one furnish itself. ')+R.d;
 sw.querySelectorAll('button').forEach(b=>b.remove());
 R.walls.forEach((c,k)=>{const b=document.createElement('button');b.style.background=c;b.dataset.c=c;b.setAttribute('aria-label','Wall colour '+(k+1));b.setAttribute('aria-pressed',c===(R.colour||R.walls[0]));b.onclick=()=>paint(i,c);sw.append(b)});
 $('#prev').disabled=i===0;$('#next').textContent=i===5?'See all rooms':'Next room';
 document.querySelectorAll('#plan2d g').forEach((g,k)=>g.classList.toggle('on',k===i));
 note.hidden=true;openPin=null}
$('#next').onclick=()=>room===5?$('#rooms').scrollIntoView():goto(room+1);
$('#prev').onclick=()=>goto(room-1);
$('#again').onclick=()=>{clocks[room]=0};
const NS='http://www.w3.org/2000/svg';
ROOMS.forEach((R,i)=>{const g=document.createElementNS(NS,'g'),x=3+R.cell[0]*60,y=R.cell[1]?3:45;
 g.innerHTML=`<rect x="${x}" y="${y}" width="60" height="42"/><text x="${x+30}" y="${y+25}">${R.n.replace(' room','')}</text>`;
 g.setAttribute('tabindex',0);g.setAttribute('role','button');g.setAttribute('aria-label',R.n);g.onclick=()=>goto(i);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();goto(i)}};$('#plan2d').append(g)});

let doll=false,orbit=.35;
function setDoll(v){doll=v;body.classList.toggle('dollmode',v);const b=$('#doll');b.setAttribute('aria-pressed',v);b.textContent=v?'Back inside':'Whole house';ceilings.forEach(c=>c.visible=!v);$('#hint').textContent=v?'Drag to turn the house. Tap a room on the plan to enter.':'Scroll to walk. Drag to look. Tap the dots.'}
$('#doll').onclick=()=>{if(!doll&&body.classList.contains('away'))scrollTo({top:0,behavior:'instant'});setDoll(!doll)};

let lookX=0,lookY=0,drag=null;
addEventListener('pointerdown',e=>{if(!e.target.closest('button,a,input,select,textarea,#card,#dial,#note,.sheet'))drag=[e.clientX,e.clientY]});
addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY];if(doll)orbit-=dx*.006;else{lookX=clamp(lookX+dx*.006,-1.1,1.1);lookY=clamp(lookY+dy*.004,-.4,.4)}});
['pointerup','pointercancel'].forEach(n=>addEventListener(n,()=>drag=null));

let W=0,Hh=0;
function size(){W=innerWidth;Hh=innerHeight;renderer.setSize(W,Hh,false);camera.aspect=W/Hh;
 camera.fov=W<820?74:58;
 // keep the room clear of the text card
 if(W>820)camera.setViewOffset(W,Hh,-170,0,W,Hh);else camera.setViewOffset(W,Hh,0,Hh*.2,W,Hh);
 camera.updateProjectionMatrix()}
addEventListener('resize',size);size();

/* ---------- light by hour ---------- */
const MOOD=[['#ffd9c0','#ffb48a',.85,35,6],['#ffffff','#fff1d6',1.25,45,3],['#ffffff','#ffffff',1.35,45,2],['#ffe6c4','#ffc27a',1,48,7],['#b9b4e0','#ff9a66',.65,42,11],['#8e9be0','#8ea2ff',.45,24,12]];
const c1=new THREE.Color(),c2=new THREE.Color();
function light(p){const i=Math.min(Math.floor(p),4),f=smooth(clamp(p-i,0,1)),a=MOOD[i],b=MOOD[i+1],mix=k=>a[k]+(b[k]-a[k])*f;
 hemi.color.set(a[0]).lerp(c1.set(b[0]),f);hemi.intensity=doll?1.6:mix(2);
 sun.color.set(a[1]).lerp(c2.set(b[1]),f);sun.intensity=doll?1.2:mix(2)*.35;
 key.color.copy(sun.color).lerp(c1.set('#fff'),.45);key.intensity=doll?0:mix(3);
 const n=Math.round(p),R=ROOMS[n];
 key.position.set(R.c.x+1.5,H-.15,R.c.z+1.5);key.target.position.set(R.c.x-.5,0,R.c.z-1.5);
 [i,i+1].forEach((r,k)=>{const l=lamps[k],Q=ROOMS[r];l.position.set(Q.c.x,2.3,Q.c.z).add(V(0,0,-2.4).applyAxisAngle(V(0,1,0),Q.rot));l.intensity=doll?0:MOOD[r][4]});
 if(doll){hemi.color.set('#ffffff');sun.color.set('#fff3e0')}
 renderer.setClearColor(doll?'#aebfa9':'#1c2340');
 ROOMS.forEach((Q,k)=>{if(Q.patch){Q.patch.material.color.set(MOOD[k][1]);Q.patch.material.opacity=k===5?.12:.22}})}

/* ---------- pictures for the room list and materials ---------- */
function snapshots(){units.forEach((l,i)=>arrange(i,DONE));const grid=$('#rooms .grid'),oldSize=[W,Hh];
 renderer.setSize(640,480,false);const cam=new THREE.PerspectiveCamera(62,4/3,.1,100);
 ROOMS.forEach((R,i)=>{light(i);cam.position.copy(R.eye);cam.lookAt(R.look);renderer.render(scene,cam);
  const b=document.createElement('button');b.innerHTML=`<img alt="${R.n}"><h3>${R.n}</h3>`;b.querySelector('img').src=canvas.toDataURL('image/jpeg',.85);b.onclick=()=>goto(i);grid.append(b);
  $('#fr').add(new Option(R.n))});
 units.forEach((l,i)=>arrange(i,0));size()}
[['Kota stone',drawStone,'Cool, hard-wearing and quietly green-grey.'],['Teak',drawWood,'For furniture that is repaired, not replaced.'],['Cane',drawCane,'Lets air move through doors and chair backs.'],['Lime plaster',(g,w,h)=>{drawPlaster(g,w,h);g.globalCompositeOperation='multiply';g.fillStyle='#e3d9c4';g.fillRect(0,0,w,h)},'A breathing wall finish with a soft, uneven depth.'],['Brass',drawBrass,'Small amounts that catch lamp light.']].forEach(([n,f,d])=>{
 const div=document.createElement('div'),c=document.createElement('canvas');c.width=c.height=256;f(c.getContext('2d'),256,256);div.append(c);div.insertAdjacentHTML('beforeend',`<h3>${n}</h3><p>${d}</p>`);$('.mats').append(div)});

$('#f').onsubmit=e=>{e.preventDefault();const v=id=>$('#'+id).value.trim();
 $('#out pre').textContent=`Design brief${v('fn')?' for '+v('fn'):''}\nRoom: ${v('fr')}\nSize: ${v('fs')?v('fs')+' sq ft':'to be measured'}\nFeeling: ${v('fm')}\nMust do: ${v('ft')||'to be discussed'}\nWall colour picked in the tour: ${(ROOMS.find(r=>r.n===v('fr')).colour)||ROOMS.find(r=>r.n===v('fr')).walls[0]}`;
 $('#out').hidden=false;$('#copy').textContent='Copy brief'};
$('#copy').onclick=()=>navigator.clipboard.writeText($('#out pre').textContent).then(()=>$('#copy').textContent='Copied',()=>$('#copy').textContent='Select the text above to copy');

/* ---------- loop ---------- */
setRoom(0);snapshots();
let cur=0,dk=0,last=performance.now();const eye=V(),look=V(),dEye=V(),dLook=V(10,0,-5),tmp=V();
function frame(){requestAnimationFrame(frame);
 const now=performance.now(),dt=Math.min((now-last)/1000,.1);last=now;
 const away=$('#rooms').getBoundingClientRect().top<Hh*.55;body.classList.toggle('away',away);
 if($('#rooms').getBoundingClientRect().top<=0)return;
 const target=clamp((scrollY-top0())/span(),0,1)*5;
 cur=reduce?Math.round(target):cur+(target-cur)*.09;if(Math.abs(target-cur)<.001)cur=target;
 if(scrollY>40)$('#hint').style.opacity=doll?1:0;else $('#hint').style.opacity=1;
 setRoom(Math.round(cur));light(cur);pose(cur,eye,look);
 if(!drag){lookX*=.96;lookY*=.96}
 tmp.copy(look).sub(eye).applyAxisAngle(V(0,1,0),lookX);tmp.y+=lookY*4;look.copy(eye).add(tmp);
 dk=reduce?+doll:dk+(+doll-dk)*.08;
 if(dk>.001){const r=W<820?62:33;dEye.set(10+Math.sin(orbit)*r*.72,r*.78,-5+Math.cos(orbit)*r*.72);eye.lerp(dEye,smooth(Math.min(dk,1)));look.lerp(dLook,smooth(Math.min(dk,1)))}
 // a room fills as you step through its door, and empties once you are well past
 ROOMS.forEach((R,i)=>{const d=Math.abs(cur-i);
  if(reduce||doll)clocks[i]=DONE;else if(clocks[i]<0){if(d<.42)clocks[i]=0}else if(d>.95)clocks[i]=-1;else clocks[i]=Math.min(DONE,clocks[i]+dt);
  arrange(i,Math.max(0,clocks[i]))});
 camera.position.copy(eye);camera.lookAt(look);camera.updateMatrixWorld();
 renderer.render(scene,camera);
 const settled=Math.abs(cur-Math.round(cur))<.16&&!doll&&clocks[room]>2.4;
 for(const P of pins){tmp.copy(P.p).project(camera);const x=(tmp.x+1)/2*W,y=(1-tmp.y)/2*Hh;
  const show=!away&&settled&&P.i===room&&tmp.z<1&&x>(W>820?410:15)&&x<W-15&&y>70&&y<(W>820?Hh-20:Hh*.54);
  P.el.style.display=show?'block':'none';P.el.style.left=x+'px';P.el.style.top=y+'px';
  if(openPin===P){note.style.left=clamp(x+22,10,W-250)+'px';note.style.top=clamp(y-30,70,Hh-200)+'px';if(!show){note.hidden=true;openPin=null}}}
}
frame();
