/* ================================================================
   SOLAR EXPLORER — main.js v5  (God-Level Edition)
   AI Voice · Missions · Weather · Satellites · Full Product
   ================================================================ */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const isMobile=/Android|iPhone|iPad|iPod|webOS/i.test(navigator.userAgent)||innerWidth<800;
const isLowEnd=isMobile&&(navigator.hardwareConcurrency||4)<=4;
const STAR_N=isLowEnd?4000:isMobile?7000:14000;
const NEBULA_N=isLowEnd?5:isMobile?10:18;
const PARTICLE_N=isLowEnd?80:isMobile?200:450;
const SAT_N=isLowEnd?4:isMobile?6:12;
const ETEX=isLowEnd?512:isMobile?1024:2048;

/* ================================================================
   1. AUDIO ENGINE
   ================================================================ */
const SFX={ctx:null,master:null,muted:false,
  init(){if(this.ctx)return;this.ctx=new(window.AudioContext||window.webkitAudioContext)();this.master=this.ctx.createGain();this.master.gain.value=.16;this.master.connect(this.ctx.destination);this._drone()},
  _drone(){const m=(f,t,d,v)=>{const o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type=t;o.frequency.value=f;o.detune.value=d;g.gain.value=v;const l=this.ctx.createOscillator(),lg=this.ctx.createGain();l.frequency.value=.03+Math.random()*.04;lg.gain.value=v*.3;l.connect(lg);lg.connect(g.gain);o.connect(g);g.connect(this.master);o.start();l.start()};m(34,'sine',0,.11);m(38,'triangle',10,.06);m(52,'sine',-6,.03)},
  hover(){if(!this.ctx||this.muted)return;const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type='sine';o.frequency.setValueAtTime(950,t);o.frequency.exponentialRampToValueAtTime(1400,t+.07);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.07,t+.01);g.gain.exponentialRampToValueAtTime(.001,t+.09);o.connect(g);g.connect(this.master);o.start();o.stop(t+.1)},
  click(){if(!this.ctx||this.muted)return;const t=this.ctx.currentTime,o=this.ctx.createOscillator(),g=this.ctx.createGain();o.type='triangle';o.frequency.setValueAtTime(240,t);o.frequency.exponentialRampToValueAtTime(40,t+.3);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.22,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.35);o.connect(g);g.connect(this.master);o.start();o.stop(t+.4)},
  toggleMute(){this.muted=!this.muted;if(this.master)this.master.gain.value=this.muted?0:.16;return this.muted}
};

/* ================================================================
   2. AI VOICE (JARVIS MODE)
   ================================================================ */
const Voice={
  enabled:true,speaking:false,
  say(text){
    if(!this.enabled||!('speechSynthesis' in window))return;
    speechSynthesis.cancel();
    const u=new SpeechSynthesisUtterance(text);
    u.rate=.92;u.pitch=.95;u.volume=.8;
    // Pick a nice voice if available
    const voices=speechSynthesis.getVoices();
    const pref=voices.find(v=>v.name.includes('Google UK English Male'))||voices.find(v=>v.lang==='en-GB')||voices.find(v=>v.lang.startsWith('en'))||voices[0];
    if(pref)u.voice=pref;
    const vi=document.getElementById('voice-indicator');
    u.onstart=()=>{this.speaking=true;vi.classList.remove('vi-hidden')};
    u.onend=()=>{this.speaking=false;vi.classList.add('vi-hidden')};
    u.onerror=()=>{this.speaking=false;vi.classList.add('vi-hidden')};
    speechSynthesis.speak(u);
  },
  toggle(){this.enabled=!this.enabled;if(!this.enabled)speechSynthesis.cancel();return this.enabled}
};
// Load voices
if('speechSynthesis' in window)speechSynthesis.onvoiceschanged=()=>speechSynthesis.getVoices();

/* ================================================================
   3. MISSIONS SYSTEM
   ================================================================ */
const MISSIONS=[
  {id:'find_earth',name:'Find Earth',desc:'Click on planet Earth',icon:'🌍',done:false},
  {id:'explore_mars',name:'Visit Mars',desc:'Click on the Red Planet',icon:'🔴',done:false},
  {id:'gas_giant',name:'Meet a Giant',desc:'Click on Jupiter or Saturn',icon:'🪐',done:false},
  {id:'earth_closeup',name:'Earth Close-Up',desc:'Enter Earth Explore Mode',icon:'🛸',done:false},
  {id:'click_sat',name:'Track a Satellite',desc:'Click a satellite in Earth mode',icon:'🛰️',done:false},
  {id:'visit_3',name:'Space Tourist',desc:'Visit at least 3 different planets',icon:'✈️',done:false},
  {id:'visit_all',name:'Grand Tour',desc:'Visit all 8 planets',icon:'🏆',done:false},
];

const visitedPlanets=new Set();
let totalCompleted=0;

function checkMission(id){
  const m=MISSIONS.find(x=>x.id===id);
  if(!m||m.done)return;
  m.done=true;totalCompleted++;
  updateMissionsUI();
  showToast(m.name+' Complete!');
  Voice.say('Mission complete: '+m.name);
}

function updateMissionsUI(){
  const list=document.getElementById('missions-list');
  list.innerHTML='';
  MISSIONS.forEach(m=>{
    const el=document.createElement('div');
    el.className='mission-item'+(m.done?' completed':'');
    el.innerHTML=`<div class="mi-check">${m.done?'✓':m.icon}</div><div class="mi-text"><div class="mi-name">${m.name}</div><div class="mi-desc">${m.desc}</div></div>`;
    list.appendChild(el);
  });
  document.getElementById('mp-fill').style.width=(totalCompleted/MISSIONS.length*100)+'%';
  document.getElementById('mp-text').textContent=totalCompleted+' / '+MISSIONS.length;
}

function showToast(text){
  const t=document.getElementById('mission-toast');
  document.getElementById('toast-text').textContent=text;
  t.classList.remove('toast-hidden');
  setTimeout(()=>t.classList.add('toast-hidden'),3500);
}

/* ================================================================
   4. WEATHER SIMULATION
   ================================================================ */
const WEATHER_REGIONS=[
  {city:'New York',icon:'⛅',cond:'Partly Cloudy',temp:'18°C',wind:'15 km/h',humid:'58%',clouds:'40%'},
  {city:'London',icon:'🌧️',cond:'Light Rain',temp:'12°C',wind:'22 km/h',humid:'78%',clouds:'85%'},
  {city:'Tokyo',icon:'☀️',cond:'Clear Sky',temp:'24°C',wind:'8 km/h',humid:'45%',clouds:'10%'},
  {city:'Mumbai',icon:'🌤️',cond:'Haze',temp:'32°C',wind:'12 km/h',humid:'72%',clouds:'30%'},
  {city:'Sydney',icon:'⛅',cond:'Scattered Clouds',temp:'22°C',wind:'18 km/h',humid:'55%',clouds:'45%'},
  {city:'São Paulo',icon:'🌦️',cond:'Showers',temp:'26°C',wind:'10 km/h',humid:'80%',clouds:'70%'},
  {city:'Cairo',icon:'☀️',cond:'Sunny',temp:'35°C',wind:'14 km/h',humid:'22%',clouds:'5%'},
  {city:'Moscow',icon:'🌨️',cond:'Snow Flurries',temp:'-5°C',wind:'20 km/h',humid:'88%',clouds:'90%'},
];
let weatherIdx=0;
function cycleWeather(){
  weatherIdx=(weatherIdx+1)%WEATHER_REGIONS.length;
  const w=WEATHER_REGIONS[weatherIdx];
  document.getElementById('weather-icon').textContent=w.icon;
  document.getElementById('weather-city').textContent=w.city;
  document.getElementById('weather-cond').textContent=w.cond;
  document.getElementById('w-temp').textContent=w.temp;
  document.getElementById('w-wind').textContent=w.wind;
  document.getElementById('w-humid').textContent=w.humid;
  document.getElementById('w-clouds').textContent=w.clouds;
}

/* ================================================================
   5. TEXTURES (compact)
   ================================================================ */
function mkTex(hex,kind,res=512){const S=res,c=document.createElement('canvas');c.width=S;c.height=S;const x=c.getContext('2d');x.fillStyle=hex;x.fillRect(0,0,S,S);const n=kind==='gas'?300:800;for(let i=0;i<n;i++){if(kind==='gas'){x.fillStyle=`rgba(255,255,255,${Math.random()*.04})`;x.fillRect(0,Math.random()*S,S,Math.random()*14+3);x.fillStyle=`rgba(0,0,0,${Math.random()*.05})`;x.fillRect(0,Math.random()*S,S,Math.random()*10+2)}else{x.fillStyle=`rgba(255,255,255,${Math.random()*.04})`;x.beginPath();x.arc(Math.random()*S,Math.random()*S,Math.random()*14+2,0,Math.PI*2);x.fill();x.fillStyle=`rgba(0,0,0,${Math.random()*.06})`;x.beginPath();x.arc(Math.random()*S,Math.random()*S,Math.random()*7+1,0,Math.PI*2);x.fill()}}const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t}

function mkEarth(res){const S=res,c=document.createElement('canvas');c.width=S;c.height=S;const x=c.getContext('2d');const og=x.createLinearGradient(0,0,0,S);og.addColorStop(0,'#0a2a4a');og.addColorStop(.15,'#1a4a6a');og.addColorStop(.5,'#1a5276');og.addColorStop(.85,'#1a4a6a');og.addColorStop(1,'#0a2a4a');x.fillStyle=og;x.fillRect(0,0,S,S);for(let i=0;i<500;i++){x.fillStyle=`rgba(30,100,140,${Math.random()*.05})`;x.beginPath();x.arc(Math.random()*S,Math.random()*S,Math.random()*28+4,0,Math.PI*2);x.fill()}const ct=[{cx:.25,cy:.35,r:.12,n:180},{cx:.65,cy:.3,r:.15,n:220},{cx:.55,cy:.55,r:.08,n:90},{cx:.75,cy:.4,r:.1,n:130},{cx:.85,cy:.35,r:.06,n:70},{cx:.1,cy:.35,r:.1,n:160},{cx:.95,cy:.6,r:.06,n:70},{cx:.15,cy:.55,r:.06,n:55}];ct.forEach(c2=>{for(let i=0;i<c2.n;i++){const a=Math.random()*Math.PI*2,d=Math.random()*c2.r*S,px=c2.cx*S+Math.cos(a)*d,py=c2.cy*S+Math.sin(a)*d;x.fillStyle=Math.random()>.3?`rgba(${30+Math.random()*40|0},${80+Math.random()*60|0},${30+Math.random()*30|0},${.07+Math.random()*.11})`:`rgba(${140+Math.random()*60|0},${130+Math.random()*50|0},${80+Math.random()*40|0},${.05+Math.random()*.09})`;x.beginPath();x.arc(px,py,Math.random()*24+3,0,Math.PI*2);x.fill()}});const ig1=x.createLinearGradient(0,0,0,S*.06);ig1.addColorStop(0,'rgba(230,240,250,.45)');ig1.addColorStop(1,'rgba(230,240,250,0)');x.fillStyle=ig1;x.fillRect(0,0,S,S*.06);const ig2=x.createLinearGradient(0,S*.94,0,S);ig2.addColorStop(0,'rgba(230,240,250,0)');ig2.addColorStop(1,'rgba(230,240,250,.4)');x.fillStyle=ig2;x.fillRect(0,S*.94,S,S*.06);const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t}

function mkBump(res){const S=res,c=document.createElement('canvas');c.width=S;c.height=S;const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,S,S);const ct=[{cx:.25,cy:.35,r:.12,n:180},{cx:.65,cy:.3,r:.15,n:220},{cx:.55,cy:.55,r:.08,n:90},{cx:.75,cy:.4,r:.1,n:130},{cx:.85,cy:.35,r:.06,n:70},{cx:.1,cy:.35,r:.1,n:160},{cx:.95,cy:.6,r:.06,n:70},{cx:.15,cy:.55,r:.06,n:55}];ct.forEach(c2=>{for(let i=0;i<c2.n;i++){const a=Math.random()*Math.PI*2,d=Math.random()*c2.r*S;x.fillStyle=`rgba(255,255,255,${.04+Math.random()*.09})`;x.beginPath();x.arc(c2.cx*S+Math.cos(a)*d,c2.cy*S+Math.sin(a)*d,Math.random()*20+3,0,Math.PI*2);x.fill()}});return new THREE.CanvasTexture(c)}

function mkSpec(res){const S=res,c=document.createElement('canvas');c.width=S;c.height=S;const x=c.getContext('2d');x.fillStyle='#777';x.fillRect(0,0,S,S);const ct=[{cx:.25,cy:.35,r:.12,n:180},{cx:.65,cy:.3,r:.15,n:220},{cx:.55,cy:.55,r:.08,n:90},{cx:.75,cy:.4,r:.1,n:130},{cx:.85,cy:.35,r:.06,n:70},{cx:.1,cy:.35,r:.1,n:160},{cx:.95,cy:.6,r:.06,n:70},{cx:.15,cy:.55,r:.06,n:55}];ct.forEach(c2=>{for(let i=0;i<c2.n;i++){const a=Math.random()*Math.PI*2,d=Math.random()*c2.r*S;x.fillStyle=`rgba(0,0,0,${.05+Math.random()*.09})`;x.beginPath();x.arc(c2.cx*S+Math.cos(a)*d,c2.cy*S+Math.sin(a)*d,Math.random()*20+3,0,Math.PI*2);x.fill()}});return new THREE.CanvasTexture(c)}

function mkNight(res){const S=res,c=document.createElement('canvas');c.width=S;c.height=S;const x=c.getContext('2d');x.clearRect(0,0,S,S);const ci=[{x:.22,y:.32,r:12,n:35},{x:.24,y:.36,r:10,n:28},{x:.28,y:.34,r:8,n:22},{x:.6,y:.28,r:14,n:40},{x:.65,y:.32,r:12,n:32},{x:.55,y:.45,r:10,n:28},{x:.73,y:.38,r:8,n:18},{x:.85,y:.33,r:6,n:14},{x:.08,y:.32,r:10,n:28},{x:.1,y:.38,r:8,n:22},{x:.04,y:.35,r:6,n:13},{x:.12,y:.52,r:8,n:18},{x:.92,y:.58,r:6,n:10}];ci.forEach(c2=>{for(let i=0;i<c2.n;i++){const a=Math.random()*Math.PI*2,d=Math.random()*c2.r,px=c2.x*S+Math.cos(a)*d,py=c2.y*S+Math.sin(a)*d,b=.3+Math.random()*.7;x.fillStyle=`rgba(255,${200+Math.random()*55|0},${100+Math.random()*80|0},${b*.14})`;x.beginPath();x.arc(px,py,Math.random()*3+.5,0,Math.PI*2);x.fill();x.fillStyle=`rgba(255,${180+Math.random()*75|0},${80+Math.random()*80|0},${b*.035})`;x.beginPath();x.arc(px,py,Math.random()*8+3,0,Math.PI*2);x.fill()}});return new THREE.CanvasTexture(c)}

function mkClouds(res){const S=res,c=document.createElement('canvas');c.width=S;c.height=S;const x=c.getContext('2d');x.clearRect(0,0,S,S);for(let i=0;i<700;i++){x.fillStyle=`rgba(255,255,255,${Math.random()*.045})`;x.beginPath();x.arc(Math.random()*S,Math.random()*S,Math.random()*20+3,0,Math.PI*2);x.fill()}for(let i=0;i<180;i++){x.fillStyle=`rgba(255,255,255,${Math.random()*.025})`;x.fillRect(Math.random()*S,S*.2+Math.random()*S*.6,Math.random()*55+15,Math.random()*7+2)}return new THREE.CanvasTexture(c)}

function mkSun(){const S=1024,c=document.createElement('canvas');c.width=S;c.height=S;const x=c.getContext('2d');const g=x.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);g.addColorStop(0,'#fff8e1');g.addColorStop(.3,'#ffcc00');g.addColorStop(.7,'#ff8800');g.addColorStop(1,'#cc4400');x.fillStyle=g;x.fillRect(0,0,S,S);for(let i=0;i<2500;i++){x.fillStyle=Math.random()>.5?`rgba(255,200,50,${Math.random()*.11})`:`rgba(200,60,0,${Math.random()*.09})`;x.beginPath();x.arc(Math.random()*S,Math.random()*S,Math.random()*9+1,0,Math.PI*2);x.fill()}const t=new THREE.CanvasTexture(c);t.anisotropy=4;return t}

/* ================================================================
   6. SCENE & POST-PROCESSING
   ================================================================ */
const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,innerWidth/innerHeight,.1,6000);
const renderer=new THREE.WebGLRenderer({antialias:!isLowEnd,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,isMobile?1.5:2));
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
renderer.shadowMap.enabled=!isLowEnd;if(renderer.shadowMap.enabled)renderer.shadowMap.type=THREE.PCFSoftShadowMap;
document.getElementById('scene-container').appendChild(renderer.domElement);
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),1.5,.6,.35);
bloom.threshold=.8;bloom.strength=isMobile?1.3:1.8;bloom.radius=.5;composer.addPass(bloom);

/* ═══ Environment ═══ */
function mkStars(){const N=STAR_N,p=new Float32Array(N*3),c=new Float32Array(N*3);for(let i=0;i<N;i++){const r=700+Math.random()*1800,th=Math.random()*Math.PI*2,ph=Math.acos(2*Math.random()-1);p[i*3]=r*Math.sin(ph)*Math.cos(th);p[i*3+1]=r*Math.sin(ph)*Math.sin(th);p[i*3+2]=r*Math.cos(ph);const t=Math.random();c[i*3]=.55+t*.45;c[i*3+1]=.65+t*.35;c[i*3+2]=.85+Math.random()*.15}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));g.setAttribute('color',new THREE.BufferAttribute(c,3));const m=new THREE.Points(g,new THREE.PointsMaterial({size:1.4,vertexColors:true,transparent:true,opacity:.8,sizeAttenuation:true,depthWrite:false}));scene.add(m);return m}
const starfield=mkStars();

function mkNebulae(){const gr=new THREE.Group(),cols=[0x4a1a6b,0x1a3a6b,0x6b1a3a,0x1a5a4a,0x3a2a6b];for(let i=0;i<NEBULA_N;i++){const sz=250+Math.random()*450,cv=document.createElement('canvas');cv.width=128;cv.height=128;const cx=cv.getContext('2d'),co=new THREE.Color(cols[i%cols.length]),gd=cx.createRadialGradient(64,64,0,64,64,64);gd.addColorStop(0,`rgba(${co.r*255|0},${co.g*255|0},${co.b*255|0},.12)`);gd.addColorStop(.4,`rgba(${co.r*255|0},${co.g*255|0},${co.b*255|0},.04)`);gd.addColorStop(1,'rgba(0,0,0,0)');cx.fillStyle=gd;cx.fillRect(0,0,128,128);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(cv),transparent:true,opacity:.2+Math.random()*.1,blending:THREE.AdditiveBlending,depthWrite:false}));sp.scale.set(sz,sz,1);const r=500+Math.random()*900,th=Math.random()*Math.PI*2,ph=Math.acos(2*Math.random()-1);sp.position.set(r*Math.sin(ph)*Math.cos(th),r*Math.sin(ph)*Math.sin(th)*.35,r*Math.cos(ph));gr.add(sp)}scene.add(gr);return gr}
const nebulae=mkNebulae();

function mkParts(){const N=PARTICLE_N,p=new Float32Array(N*3),v=new Float32Array(N*3);for(let i=0;i<N*3;i+=3){p[i]=(Math.random()-.5)*550;p[i+1]=(Math.random()-.5)*220;p[i+2]=(Math.random()-.5)*550;v[i]=(Math.random()-.5)*.015;v[i+1]=(Math.random()-.5)*.007;v[i+2]=(Math.random()-.5)*.015}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));const m=new THREE.Points(g,new THREE.PointsMaterial({size:.5,color:0x8899dd,transparent:true,opacity:.22,blending:THREE.AdditiveBlending,depthWrite:false,sizeAttenuation:true}));scene.add(m);return{mesh:m,vel:v}}
const particles=mkParts();

/* ═══ Sun ═══ */
const sunGrp=new THREE.Group();scene.add(sunGrp);
const sunMat=new THREE.MeshBasicMaterial({map:mkSun()});sunMat.color.multiplyScalar(3.5);
const sunMesh=new THREE.Mesh(new THREE.SphereGeometry(12,64,64),sunMat);sunMesh.name='Sun';sunGrp.add(sunMesh);
function mkCor(r,c,o){const m=new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:o,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false});const me=new THREE.Mesh(new THREE.SphereGeometry(r,32,32),m);sunGrp.add(me);return me}
const c1=mkCor(16,0xff8800,.11),c2=mkCor(21,0xff5500,.05),c3=mkCor(28,0xff3300,.02);
const sunLight=new THREE.PointLight(0xffeedd,4500,2000);if(!isLowEnd){sunLight.castShadow=true;sunLight.shadow.mapSize.set(1024,1024)}sunGrp.add(sunLight);
scene.add(new THREE.AmbientLight(0x1a1a2e,.55));

/* ═══ Planet Data ═══ */
const PD=[
  {name:'Mercury',r:.7,d:26,hex:'#a0a0a0',spd:.047,tilt:.01,kind:'rock',type:'Terrestrial',desc:'The smallest planet nearest the Sun. Extreme temperature swings of 600°C+ between day and night sides.',dist:'57.9M km',radius:'2,440 km',mass:'3.30×10²³ kg',temp:'-180 to 430°C',day:'58.6 days',moons:'0',voice:'Mercury, the smallest planet, zips around the Sun in just 88 days. Watch out for the 600 degree temperature swings!'},
  {name:'Venus',r:1.3,d:38,hex:'#dba55a',spd:.035,tilt:.03,kind:'rock',type:'Terrestrial',desc:'Hottest planet — runaway greenhouse effect. Dense CO₂ atmosphere traps extreme heat exceeding 460°C.',dist:'108.2M km',radius:'6,052 km',mass:'4.87×10²⁴ kg',temp:'462°C',day:'243 days',moons:'0',voice:"Venus. Earth's evil twin. At 462 degrees, it's hotter than your oven on max. The atmosphere would crush you flat in seconds."},
  {name:'Earth',r:1.4,d:52,hex:'#2e8bc0',spd:.029,tilt:.00,kind:'earth',type:'Terrestrial',desc:'Our home — the only planet known to support life. Liquid water, magnetic field, and N₂-O₂ atmosphere.',dist:'149.6M km',radius:'6,371 km',mass:'5.97×10²⁴ kg',temp:'15°C',day:'23h 56m',moons:'1',voice:'Earth. Home sweet home. The only known planet with life. Our pale blue dot in the vast cosmic ocean.'},
  {name:'Mars',r:1.0,d:68,hex:'#c1440e',spd:.023,tilt:.03,kind:'rock',type:'Terrestrial',desc:'Hosts Olympus Mons (21.9 km) and Valles Marineris. Evidence of ancient liquid water on its surface.',dist:'227.9M km',radius:'3,390 km',mass:'6.42×10²³ kg',temp:'-65°C',day:'24h 37m',moons:'2',voice:"Mars, the Red Planet. Home to the tallest volcano in the solar system. Humanity's next destination."},
  {name:'Jupiter',r:4.2,d:105,hex:'#c9a76c',spd:.013,tilt:.02,kind:'gas',type:'Gas Giant',desc:'Largest planet — more massive than all others combined. The Great Red Spot has raged for 350+ years.',dist:'778.5M km',radius:'69,911 km',mass:'1.90×10²⁷ kg',temp:'-110°C',day:'9h 56m',moons:'95',voice:"Jupiter. The king of planets. So massive, it could swallow 1300 Earths. That Great Red Spot? It's a storm bigger than our entire planet."},
  {name:'Saturn',r:3.5,d:140,hex:'#e4cc8f',spd:.009,tilt:.04,kind:'gas',type:'Gas Giant',ring:true,desc:"Saturn's rings span 282,000 km but are only ~10m thick. Density less than water.",dist:'1.43B km',radius:'58,232 km',mass:'5.68×10²⁶ kg',temp:'-140°C',day:'10h 42m',moons:'146',voice:"Saturn. The jewel of our solar system. Those rings? They're made of billions of chunks of ice, some tiny, some as big as houses."},
  {name:'Uranus',r:2.1,d:180,hex:'#72c1c8',spd:.006,tilt:.05,kind:'gas',type:'Ice Giant',desc:'Rotates on its side at 97.8° tilt, likely from an ancient collision. Has faint rings and 27 moons.',dist:'2.87B km',radius:'25,362 km',mass:'8.68×10²⁵ kg',temp:'-195°C',day:'17h 14m',moons:'27',voice:"Uranus. The sideways planet. Something massive knocked it over billions of years ago, and it's been rolling around the Sun ever since."},
  {name:'Neptune',r:2.0,d:215,hex:'#3f5fc5',spd:.005,tilt:.02,kind:'gas',type:'Ice Giant',desc:'Strongest winds of any planet at 2,100 km/h. Blue from atmospheric methane.',dist:'4.50B km',radius:'24,622 km',mass:'1.02×10²⁶ kg',temp:'-200°C',day:'16h 6m',moons:'16',voice:'Neptune. The windiest world. Winds here hit over 2000 kilometers per hour. And that brilliant blue? Pure methane magic.'},
];

/* ═══ Create Planets ═══ */
const planets=[];let earthRef=null;
PD.forEach(d=>{
  const isE=d.kind==='earth';
  const mat=isE?new THREE.MeshPhongMaterial({map:mkEarth(ETEX),bumpMap:mkBump(ETEX),bumpScale:.015,specularMap:mkSpec(ETEX),specular:new THREE.Color(0x333333),shininess:15}):new THREE.MeshStandardMaterial({map:mkTex(d.hex,d.kind),roughness:d.kind==='gas'?.25:.7,metalness:.06});
  const mesh=new THREE.Mesh(new THREE.SphereGeometry(d.r,isE?64:48,isE?64:48),mat);mesh.castShadow=!isLowEnd;mesh.receiveShadow=!isLowEnd;mesh.name=d.name;
  const piv=new THREE.Group();piv.rotation.z=Math.random()*Math.PI*2;piv.rotation.x=d.tilt;mesh.position.x=d.d;piv.add(mesh);scene.add(piv);
  let clouds=null,night=null;
  if(isE){const cm=new THREE.MeshStandardMaterial({map:mkClouds(ETEX),transparent:true,opacity:.3,depthWrite:false});clouds=new THREE.Mesh(new THREE.SphereGeometry(d.r*1.015,64,64),cm);clouds.position.x=d.d;piv.add(clouds);const nm=new THREE.MeshBasicMaterial({map:mkNight(ETEX),transparent:true,opacity:.6,blending:THREE.AdditiveBlending,depthWrite:false});night=new THREE.Mesh(new THREE.SphereGeometry(d.r*1.003,64,64),nm);night.position.x=d.d;piv.add(night)}
  if(d.ring){const rg=new THREE.RingGeometry(d.r*1.5,d.r*2.5,64),rm=new THREE.MeshStandardMaterial({color:0xc8b27a,side:THREE.DoubleSide,transparent:true,opacity:.65,roughness:.5});const ring=new THREE.Mesh(rg,rm);ring.rotation.x=-Math.PI/2.2;ring.position.x=d.d;piv.add(ring)}
  const pts=new THREE.EllipseCurve(0,0,d.d,d.d,0,Math.PI*2,false,0).getPoints(180).map(p=>new THREE.Vector3(p.x,0,p.y));scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:0x4466cc,transparent:true,opacity:.04})));
  const gm=new THREE.MeshBasicMaterial({color:0x6088ff,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.BackSide});const glow=new THREE.Mesh(new THREE.SphereGeometry(d.r*1.4,24,24),gm);glow.position.x=d.d;piv.add(glow);
  const e={mesh,pivot:piv,data:d,glow,clouds,night,scale:1};planets.push(e);if(isE)earthRef=e;
});
// Atmos
const am=new THREE.MeshBasicMaterial({color:0x4488ff,transparent:true,opacity:.08,side:THREE.BackSide,blending:THREE.AdditiveBlending,depthWrite:false});const atmos=new THREE.Mesh(new THREE.SphereGeometry(earthRef.data.r*1.12,48,48),am);atmos.position.x=earthRef.data.d;earthRef.pivot.add(atmos);

/* ═══ Satellites ═══ */
const SAT_INFO=[{name:'ISS',purpose:'Crewed research lab orbiting since 1998.',orbit:'LEO',alt:'408 km',op:'NASA/ESA/JAXA'},{name:'Hubble',purpose:'Deep-field space telescope since 1990.',orbit:'LEO',alt:'547 km',op:'NASA/ESA'},{name:'GPS IIF-12',purpose:'Global navigation satellite.',orbit:'MEO',alt:'20,200 km',op:'US Space Force'},{name:'Starlink-4281',purpose:'Broadband internet constellation.',orbit:'LEO',alt:'550 km',op:'SpaceX'},{name:'GOES-18',purpose:'Geostationary weather monitoring.',orbit:'GEO',alt:'35,786 km',op:'NOAA'},{name:'Landsat 9',purpose:'Earth observation and mapping.',orbit:'Sun-sync',alt:'705 km',op:'NASA/USGS'},{name:'TDRS-13',purpose:'Tracking and data relay comms.',orbit:'GEO',alt:'35,786 km',op:'NASA'},{name:'Sentinel-6',purpose:'Sea level monitoring.',orbit:'LEO',alt:'1,336 km',op:'ESA/NASA'},{name:'JWST',purpose:'Infrared observatory at L2.',orbit:'L2 Halo',alt:'1.5M km',op:'NASA/ESA'},{name:'Terra',purpose:'Atmosphere and land observation.',orbit:'Sun-sync',alt:'705 km',op:'NASA'},{name:'Aqua',purpose:'Water cycle observation.',orbit:'Sun-sync',alt:'705 km',op:'NASA'},{name:'NOAA-20',purpose:'Polar weather satellite.',orbit:'Polar',alt:'824 km',op:'NOAA'}];
const sats=[],satGrp=new THREE.Group();scene.add(satGrp);
for(let i=0;i<SAT_N;i++){const sd=SAT_INFO[i%SAT_INFO.length];const b=new THREE.Mesh(new THREE.BoxGeometry(.06,.06,.12),new THREE.MeshStandardMaterial({color:0xcccccc,metalness:.6,roughness:.3}));b.name='sat_'+i;const pg=new THREE.BoxGeometry(.22,.008,.06),pm=new THREE.MeshStandardMaterial({color:0x1a3366,metalness:.4,roughness:.4});b.add(new THREE.Mesh(pg,pm).translateX(-.14));b.add(new THREE.Mesh(pg,pm).translateX(.14));const gc=document.createElement('canvas');gc.width=32;gc.height=32;const gx=gc.getContext('2d'),gg=gx.createRadialGradient(16,16,0,16,16,16);gg.addColorStop(0,'rgba(150,200,255,.5)');gg.addColorStop(1,'rgba(0,0,0,0)');gx.fillStyle=gg;gx.fillRect(0,0,32,32);const stex=new THREE.CanvasTexture(gc);const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:stex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));sp.scale.set(.3,.3,1);b.add(sp);const hg=new THREE.Sprite(new THREE.SpriteMaterial({map:stex,transparent:true,opacity:0,blending:THREE.AdditiveBlending,depthWrite:false}));hg.scale.set(.8,.8,1);b.add(hg);const oR=earthRef.data.r*(1.6+i*.35),spd=.15+Math.random()*.5,ph=Math.random()*Math.PI*2,tl=(Math.random()-.5)*1.4;const sv=new THREE.Group();sv.rotation.x=tl;b.position.x=oR;sv.add(b);sats.push({body:b,pivot:sv,speed:spd,phase:ph,data:sd,hoverGlow:hg,ho:0})}
document.getElementById('sat-count').textContent=SAT_N;

/* ═══ Controls ═══ */
const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.dampingFactor=.06;controls.minDistance=2;controls.maxDistance=900;controls.enablePan=false;controls.enabled=false;

/* ================================================================
   7. STATE & UI WIRING
   ================================================================ */
const ptr=new THREE.Vector2(-10,-10),ray=new THREE.Raycaster();
let hoverP=null,focusP=null,hoverS=null,focusS=null;
let isTrans=false,isPre=true,isDolly=false,explMode=false,earthMode=false;
let tScale=1,drift=0;
const REST=new THREE.Vector3(0,100,280),O=new THREE.Vector3(0,0,0);

const $=id=>document.getElementById(id);
const heroOv=$('hero-overlay'),nav=$('navbar'),sel=$('planet-selector');
const pan=$('planet-panel'),pName=$('panel-name'),pType=$('panel-type'),pDesc=$('panel-desc'),pBar=$('panel-bar');
const fDist=$('fact-dist'),fRad=$('fact-rad'),fMass=$('fact-mass'),fTemp=$('fact-temp'),fDay=$('fact-day'),fMoons=$('fact-moons');
const hTip=$('hover-tip'),tName=$('tip-name'),eBadge=$('explore-badge'),sDraw=$('settings-drawer'),cGlow=$('cursor-glow');
const eHud=$('earth-hud'),eBtn=$('earth-explore-btn'),eBck=$('earth-back-btn');
const sPan=$('sat-panel'),sPanC=$('sat-panel-close');
const mPan=$('missions-panel'),mClose=$('missions-close');
const wPan=$('weather-panel'),zLvl=$('zoom-level');

// Build selector
const psL=$('ps-list');PD.forEach(d=>{const el=document.createElement('div');el.className='ps-item';el.dataset.planet=d.name;el.innerHTML=`<span class="ps-dot" style="background:${d.hex}"></span>${d.name}<span class="check">✓</span>`;psL.appendChild(el)});

// Init missions UI
updateMissionsUI();

if(!isMobile)document.addEventListener('mousemove',e=>{cGlow.style.left=e.clientX+'px';cGlow.style.top=e.clientY+'px'});
window.addEventListener('pointermove',e=>{ptr.x=(e.clientX/innerWidth)*2-1;ptr.y=-(e.clientY/innerHeight)*2+1});

// Start
$('start-btn').addEventListener('click',()=>{SFX.init();SFX.click();heroOv.classList.add('dismissed');isPre=false;isDolly=true;controls.enabled=true;
  Voice.say("Welcome to Solar Explorer. Click any planet to begin your journey through the cosmos.");
  setTimeout(()=>{nav.classList.remove('ui-hidden');if(!isMobile)sel.classList.remove('ui-hidden');sDraw.classList.remove('drawer-hidden')},1200);
  setTimeout(()=>{isDolly=false},5000)});

$('speed-range').addEventListener('input',e=>{tScale=parseFloat(e.target.value)});
$('bright-range').addEventListener('input',e=>{renderer.toneMappingExposure=parseFloat(e.target.value)});
$('sound-toggle').addEventListener('click',()=>{const m=SFX.toggleMute();$('sound-toggle').textContent=m?'🔇':'🔊'});
$('snd-check').addEventListener('change',e=>{if(!e.target.checked&&!SFX.muted)SFX.toggleMute();if(e.target.checked&&SFX.muted)SFX.toggleMute();$('sound-toggle').textContent=SFX.muted?'🔇':'🔊'});
$('voice-toggle').addEventListener('click',()=>{const en=Voice.toggle();$('voice-toggle').classList.toggle('active-icon',en);$('voice-toggle').textContent=en?'🗣️':'🤐'});

function togExpl(){explMode=!explMode;document.body.classList.toggle('explore-active',explMode);eBadge.classList.toggle('badge-hidden',!explMode);if(explMode&&focusP)closePan()}
$('explore-toggle').addEventListener('click',togExpl);

document.querySelectorAll('.nav-link').forEach(b=>{b.addEventListener('click',()=>{
  if(b.dataset.action==='home'){closePan();retSys()}
  if(b.dataset.action==='explore')togExpl();
  if(b.dataset.action==='missions'){mPan.classList.toggle('missions-hidden');pan.classList.add('panel-hidden')}
  if(b.dataset.action==='planets'&&!isMobile)sel.classList.toggle('ui-hidden');
})});

mClose.addEventListener('click',()=>mPan.classList.add('missions-hidden'));

psL.addEventListener('click',e=>{const it=e.target.closest('.ps-item');if(!it)return;const p=planets.find(p=>p.data.name===it.dataset.planet);if(p)focusPlanet(p)});

window.addEventListener('keydown',e=>{if(e.key==='Escape'){if(earthMode)exitEarth();else if(explMode)togExpl();else if(focusP)closePan()}});

window.addEventListener('click',()=>{if(isPre||isDolly||explMode)return;if(earthMode){if(hoverS&&!focusS)focusSat(hoverS);return}if(hoverP&&!focusP)focusPlanet(hoverP)});

function focusPlanet(p){
  SFX.click();focusP=p;isTrans=true;
  pName.textContent=p.data.name;pType.textContent=p.data.type;pDesc.textContent=p.data.desc;
  pBar.style.background=`linear-gradient(90deg,${p.data.hex},transparent)`;
  fDist.textContent=p.data.dist;fRad.textContent=p.data.radius;fMass.textContent=p.data.mass;
  fTemp.textContent=p.data.temp;fDay.textContent=p.data.day;fMoons.textContent=p.data.moons;
  pan.classList.remove('panel-hidden');mPan.classList.add('missions-hidden');hTip.classList.add('tip-hidden');
  eBtn.style.display=p.data.name==='Earth'?'block':'none';
  psL.querySelectorAll('.ps-item').forEach(el=>{el.classList.toggle('selected',el.dataset.planet===p.data.name)});
  Voice.say(p.data.voice);
  // Track visited
  visitedPlanets.add(p.data.name);
  psL.querySelectorAll('.ps-item').forEach(el=>{if(visitedPlanets.has(el.dataset.planet))el.classList.add('visited')});
  // Mission checks
  if(p.data.name==='Earth')checkMission('find_earth');
  if(p.data.name==='Mars')checkMission('explore_mars');
  if(p.data.name==='Jupiter'||p.data.name==='Saturn')checkMission('gas_giant');
  if(visitedPlanets.size>=3)checkMission('visit_3');
  if(visitedPlanets.size>=8)checkMission('visit_all');
}

function closePan(){SFX.click();focusP=null;isTrans=true;pan.classList.add('panel-hidden');psL.querySelectorAll('.ps-item').forEach(el=>el.classList.remove('selected'))}
function retSys(){if(earthMode)exitEarth();focusP=null;isTrans=true;pan.classList.add('panel-hidden')}

$('panel-close').addEventListener('click',closePan);
$('panel-back').addEventListener('click',closePan);

function focusSat(s){SFX.click();focusS=s;$('sat-name').textContent=s.data.name;$('sat-purpose').textContent=s.data.purpose;$('sat-orbit').textContent=s.data.orbit;$('sat-alt').textContent=s.data.alt;$('sat-op').textContent=s.data.op;sPan.classList.remove('sat-panel-hidden');Voice.say(s.data.name+'. '+s.data.purpose);checkMission('click_sat')}
sPanC.addEventListener('click',()=>{focusS=null;sPan.classList.add('sat-panel-hidden')});

/* ═══ Earth Mode ═══ */
eBtn.addEventListener('click',()=>{SFX.click();enterEarth()});
eBck.addEventListener('click',()=>{SFX.click();exitEarth()});

function enterEarth(){
  earthMode=true;pan.classList.add('panel-hidden');
  if(!isMobile)sel.classList.add('ui-hidden');
  sDraw.classList.add('drawer-hidden');eHud.classList.remove('earth-hud-hidden');wPan.classList.remove('weather-hidden');
  sats.forEach(s=>satGrp.add(s.pivot));
  controls.minDistance=1.5;controls.maxDistance=15;controls.dampingFactor=.03;controls.rotateSpeed=.3;
  Voice.say("Entering Earth close-up mode. You can see satellites orbiting overhead. Click one to identify it.");
  checkMission('earth_closeup');
  // Start weather cycle
  weatherInterval=setInterval(cycleWeather,4000);
}

let weatherInterval=null;
function exitEarth(){
  earthMode=false;eHud.classList.add('earth-hud-hidden');wPan.classList.add('weather-hidden');
  sPan.classList.add('sat-panel-hidden');focusS=null;
  if(!isMobile)sel.classList.remove('ui-hidden');sDraw.classList.remove('drawer-hidden');
  sats.forEach(s=>{if(s.pivot.parent)s.pivot.parent.remove(s.pivot)});
  controls.minDistance=18;controls.maxDistance=900;controls.dampingFactor=.06;controls.rotateSpeed=1;
  isTrans=true;focusP=null;
  if(weatherInterval){clearInterval(weatherInterval);weatherInterval=null}
}

/* ================================================================
   8. ANIMATION LOOP
   ================================================================ */
const clock=new THREE.Clock();
function animate(){
  requestAnimationFrame(animate);const dt=clock.getDelta(),t=clock.getElapsedTime();
  starfield.rotation.y=t*.002;starfield.material.opacity=.76+Math.sin(t*.3)*.04;
  nebulae.rotation.y=t*.001;
  if(!isLowEnd){const pp=particles.mesh.geometry.attributes.position.array,pv=particles.vel;for(let i=0;i<pp.length;i+=3){pp[i]+=pv[i];pp[i+1]+=pv[i+1];pp[i+2]+=pv[i+2];if(Math.abs(pp[i])>275)pv[i]*=-1;if(Math.abs(pp[i+1])>110)pv[i+1]*=-1;if(Math.abs(pp[i+2])>275)pv[i+2]*=-1}particles.mesh.geometry.attributes.position.needsUpdate=true}
  const pu=Math.sin(t*1.8)*.13;sunMesh.scale.setScalar(1+Math.sin(t*2.5)*.02);sunMesh.rotation.y=t*.04;sunMat.color.setHex(0xffcc33);sunMat.color.multiplyScalar(3.2+pu);c1.scale.setScalar(1+Math.sin(t*1.5)*.05);c2.scale.setScalar(1+Math.sin(t*1.2+1)*.07);c3.scale.setScalar(1+Math.sin(t*.9+2)*.09);
  const gs=earthMode?.1:1;planets.forEach(p=>{p.pivot.rotation.y-=p.data.spd*tScale*dt*16*gs;p.mesh.rotation.y+=.007*tScale*gs;if(p.clouds)p.clouds.rotation.y+=.0015*tScale;if(p.night)p.night.rotation.y=p.mesh.rotation.y});

  if(isPre){camera.position.x=Math.sin(t*.04)*700;camera.position.y=180+Math.sin(t*.02)*45;camera.position.z=Math.cos(t*.04)*700;camera.lookAt(O)}
  else if(isDolly){camera.position.lerp(REST,.02);controls.target.lerp(O,.03)}
  else if(earthMode&&earthRef){const wp=new THREE.Vector3();earthRef.mesh.getWorldPosition(wp);controls.target.lerp(wp,.04);const cd=camera.position.distanceTo(wp);if(cd>8)zLvl.textContent='FAR';else if(cd>4)zLvl.textContent='MID';else zLvl.textContent='CLOSE';if(isTrans){const of=new THREE.Vector3(earthRef.data.r*3,earthRef.data.r*1.2,earthRef.data.r*4);camera.position.lerp(wp.clone().add(of),.03);if(cd<earthRef.data.r*6)isTrans=false}satGrp.position.copy(wp);sats.forEach(s=>{s.pivot.rotation.y=t*s.speed+s.phase});
    ray.setFromCamera(ptr,camera);const sb=sats.map(s=>s.body);const sh=ray.intersectObjects(sb,true);let ns=null;if(sh.length>0){ns=sats.find(s=>s.body===sh[0].object||s.body===sh[0].object.parent)||null}if(ns!==hoverS){if(ns)SFX.hover();hoverS=ns}sats.forEach(s=>{const ih=s===hoverS;s.ho+=(ih?.5:0-s.ho)*.12;s.hoverGlow.material.opacity=s.ho});if(hoverS)document.body.classList.add('hovering-sat');else{document.body.classList.remove('hovering-sat');if(!focusS)sPan.classList.add('sat-panel-hidden')}
  }else if(focusP){const wp=new THREE.Vector3();focusP.mesh.getWorldPosition(wp);controls.target.lerp(wp,.06);camera.position.lerp(wp.clone().add(new THREE.Vector3(focusP.data.r*5,focusP.data.r*3,focusP.data.r*6)),.06)}
  else if(isTrans){controls.target.lerp(O,.04);camera.position.lerp(REST,.04);if(controls.target.distanceTo(O)<1)isTrans=false}
  else{drift+=dt*.1;camera.position.x+=Math.sin(drift)*.01;camera.position.y+=Math.cos(drift*.7)*.005}

  if(!isPre&&!isDolly&&!focusP&&!explMode&&!earthMode){ray.setFromCamera(ptr,camera);const h=ray.intersectObjects(planets.map(p=>p.mesh));let nh=h.length>0?(planets.find(p=>p.mesh===h[0].object)||null):null;if(nh!==hoverP){if(nh)SFX.hover();hoverP=nh}planets.forEach(p=>{const ih=p===hoverP;p.scale+=((ih?1.18:1)-p.scale)*.1;p.mesh.scale.setScalar(p.scale);p.glow.material.opacity+=((ih?.25:0)-p.glow.material.opacity)*.1});if(hoverP){document.body.classList.add('hovering-planet');tName.textContent=hoverP.data.name;hTip.classList.remove('tip-hidden')}else{document.body.classList.remove('hovering-planet');hTip.classList.add('tip-hidden')}}
  else if(!earthMode){hoverP=null;document.body.classList.remove('hovering-planet');hTip.classList.add('tip-hidden');planets.forEach(p=>{p.scale+=(1-p.scale)*.1;p.mesh.scale.setScalar(p.scale);p.glow.material.opacity+=(0-p.glow.material.opacity)*.1})}
  controls.update();composer.render();
}
animate();
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight)});
