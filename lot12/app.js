/* Viewer: picks a home, lifts its pieces on and off, and moves the camera. The homes are built in house.js from plans.js. */
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const stage=$('#stage'),load=$('#load'),small=matchMedia('(max-width:860px)');
// on a phone the model and its controls come first; the home picker and the details follow
const order=()=>small.matches?$('aside').insertBefore($('#g-home'),$('#g-more')):$('aside').prepend($('#g-home'));order();small.addEventListener('change',order);
for(const b of $$('.fold>button'))b.addEventListener('click',()=>b.setAttribute('aria-expanded',String(b.getAttribute('aria-expanded')!=='true')));
if(!window.THREE||!THREE.OrbitControls){load.textContent='The 3D engine did not load. Check your connection and reload the page.';}
else{
const T=THREE,L12=window.LOT12;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches,touch=matchMedia('(pointer: coarse)').matches;
let seed=7;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647,rnd=(a,b)=>a+rand()*(b-a);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mk=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e;};

/* ---------- renderer, scene, camera ---------- */
const renderer=new T.WebGLRenderer({antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
stage.prepend(renderer.domElement);
const el=renderer.domElement,scene=new T.Scene();
const camera=new T.PerspectiveCamera(40,1,.3,130000),controls=new T.OrbitControls(camera,el);
Object.assign(controls,{enableDamping:true,dampingFactor:.09,maxPolarAngle:1.49,minDistance:9,maxDistance:320,screenSpacePanning:false});
const CX=23,CZ=15.5;
// indoors the light is soft and even; outdoors the sun does the work. mood runs from 0 (inside) to 1 (outside) and eases across like eyes adjusting
const DAY={hemi:.74,sun:.5,fill:.3,fill2:.26},EVE={hemi:.6,sun:.3,fill:.2,fill2:.14},DAYOUT={hemi:.66,sun:.98,fill:.10,fill2:.08},EVEOUT={hemi:.52,sun:.52,fill:.08,fill2:.06};let mood=1;const outside={value:1};
const hemi=new T.HemisphereLight(0xeef2f6,0xb0a998,DAY.hemi),sun=new T.DirectionalLight(0xfff1de,DAY.sun),fill=new T.DirectionalLight(0xdfe8f2,DAY.fill),fill2=new T.DirectionalLight(0xfff4e6,DAY.fill2);
sun.target.position.set(CX,0,CZ);fill.position.set(CX+70,14,CZ-60);fill2.position.set(CX-60,10,CZ+80);for(const f of [fill,fill2])f.target.position.set(CX,0,CZ);scene.add(hemi,sun,sun.target,fill,fill.target,fill2,fill2.target);
const sunDay=new T.Vector3(CX-46,92,CZ+56),sunEve=new T.Vector3(CX-110,30,CZ+34);sun.position.copy(sunDay);
sun.castShadow=true;sun.shadow.mapSize.set(touch?2048:4096,touch?2048:4096);Object.assign(sun.shadow.camera,{left:-46,right:46,top:44,bottom:-44,near:1,far:260});sun.shadow.bias=-.0004;sun.shadow.normalBias=.05;
const lights=[];for(let i=0;i<9;i++){const l=new T.PointLight(0xffc88a,0,i<4?24:27,2);l.visible=false;scene.add(l);lights.push(l);}
const M=window.makeKit(Math.min(8,renderer.capabilities.getMaxAnisotropy()));
M.onload=()=>{mirrorDue=true;wake(4);};
// the basement mirror gets its picture the first time someone stands in the basement, and again when the light or furniture changes
let mirrorDue=true,mirrorCam=null;
function takeMirror(){mirrorDue=false;const u=M.looking.uniforms;if(!mirrorCam)mirrorCam=new T.CubeCamera(.1,200,new T.WebGLCubeRenderTarget(touch?384:768,{generateMipmaps:false}));mirrorCam.position.copy(u.at.value);H.mirror.visible=false;mirrorCam.update(renderer,scene);H.mirror.visible=true;u.room.value=mirrorCam.renderTarget.texture;u.on.value=1;}
/* what shiny surfaces reflect: a plain bright room with windows down two sides and a darker floor */
{const es=new T.Scene(),bx=(x,y,z,w,h,d,c)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:new T.Color(c[0],c[1],c[2]),side:T.DoubleSide}));m.position.set(x,y,z);es.add(m);};
  bx(0,0,0,20,9,20,[.50,.48,.45]);bx(0,-4.4,0,19.8,.1,19.8,[.24,.20,.17]);bx(0,4.4,0,19.8,.1,19.8,[.72,.70,.66]);for(let i=-1;i<2;i++){bx(-9.8,.8,i*6,.1,4.6,3.4,[2.3,2.5,2.8]);bx(i*6,.8,9.8,3.2,4.6,.1,[2.3,2.4,2.6]);for(let j=-1;j<2;j++)bx(i*5,4.3,j*5,.7,.06,.7,[5,4.6,4]);}bx(9.7,-1.4,3,.1,4,6,[.16,.14,.13]);
  const pm=new T.PMREMGenerator(renderer);M.setEnv(pm.fromScene(es,.035).texture);pm.dispose();}

/* ---------- scenery: scene.js ---------- */
const SC=window.makeScenery(renderer,scene,{touch,CX,CZ,aniso:Math.min(touch?4:16,renderer.capabilities.getMaxAnisotropy()),onload:()=>{SC.relook();wake(6);}}),ground=SC.ground,setGround=SC.setGround;
renderer.setClearColor(0xb8cbdc,1);
// window glass: clear from inside, dark with the view reflected in it from outside
M.glass.color.set(0x27343a);M.glass.onBeforeCompile=q=>{q.uniforms.look={value:SC.look};q.uniforms.outside=outside;q.uniforms.eve=eveU;q.fragmentShader='uniform samplerCube look;uniform float outside,eve;\n'+q.fragmentShader.replace('#include <output_fragment>',`{vec3 vv=normalize(vViewPosition),nn=normalize(normal);float f=pow(1.-abs(dot(vv,nn)),4.);vec3 r=inverseTransformDirection(reflect(-vv,nn),viewMatrix);vec3 sk=textureCube(look,r).rgb;float k=mix(.10*f,mix(.34,.16,eve)+.6*f,outside);diffuseColor.a=max(diffuseColor.a,k);outgoingLight=mix(outgoingLight,sk,k/max(diffuseColor.a,.001));}\n#include <output_fragment>`);};
const eveU={value:0};M.setOut(SC.look);

/* ---------- state ---------- */
const NAMES={roof:'Roof',f2:'Second floor',f1:'First floor',base:'Basement'};
let H=null,view='orbit',side=null,shown={},apart=false,showLabels=true,showDims=false,showFurn=true,evening=false,fly=null,busy=0;
const lift={},goalLift={},slide={},goalSlide={};let dirty=8;const wake=(n=8)=>{dirty=Math.max(dirty,n);};
const press=(e,on)=>e.setAttribute('aria-pressed',String(!!on));
const ftin=v=>{let i=Math.round(v*12);return `${Math.floor(i/12)}′${i%12}″`;};
function snap(){window.claude?.hot?.snapshot?.(()=>({unit:H?.home.unit,view,side,shown,apart,showLabels,showDims,showFurn,evening}));}

/* ---------- labels ---------- */
const labelsEl=$('#labels'),labs=[],v3=new T.Vector3(),tmp=new T.Vector3();
function addLabel(name,sub,p,o={}){const b=mk('div',null,'lab'+(o.dim?' dim':''));b.append(mk('b',name));if(sub)b.append(mk('span',sub));labelsEl.append(b);labs.push(Object.assign({el:b,p:new T.Vector3(...p)},o));}
const measure=()=>{for(const l of labs){l.w=l.el.offsetWidth;l.h=l.el.offsetHeight;}wake();};
document.fonts?.ready.then(measure);
const dimG=new T.Group(),dimM=new T.MeshBasicMaterial({color:0x0c1115}),unitG=new T.BoxGeometry(1,1,1);dimG.visible=false;scene.add(dimG);
function seg(a,b,w=.14){const A=new T.Vector3(...a),C=new T.Vector3(...b),d=C.clone().sub(A),n=d.length(),m=new T.Mesh(unitG,dimM);m.scale.set(n,w,w);m.position.copy(A).add(C).multiplyScalar(.5);m.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),d.normalize());dimG.add(m);}
function makeLabels(){for(const l of labs)l.el.remove();labs.length=0;dimG.clear();const {W,D,RZ,top}=H,yd=.2,q=5;
  for(const l of H.labels)addLabel(l.name,l.sub,l.p,{piece:l.piece,out:l.out});
  seg([0,yd,D+q],[W,yd,D+q]);seg([0,yd,D+q-.8],[0,yd,D+q+.8]);seg([W,yd,D+q-.8],[W,yd,D+q+.8]);seg([-6,yd,0],[-6,yd,D]);seg([-6.8,yd,0],[-5.2,yd,0]);seg([-6.8,yd,D],[-5.2,yd,D]);
  seg([-4,0,RZ],[-4,top,RZ]);seg([-4,top,RZ-.8],[-4,top,RZ+.8]);seg([-3.8,top,RZ],[-1.6,top,RZ],.06);
  addLabel('≈ '+ftin(W),'Overall width',[W/2,1.1,D+q],{dim:true,end:['front','back']});addLabel('≈ '+ftin(D),'Overall depth',[-6,1.1,D/2],{dim:true,end:['left','right']});addLabel('≈ '+Math.round(top)+'′','Ground to ridge',[-4,top*.62,RZ],{dim:true,ridge:true});measure();}
const topPiece=()=>H.pieces.find(k=>shown[k]);
function placeLabels(){const w=stage.clientWidth,h=stage.clientHeight,placed=[],tp=topPiece(),list=[...labs.filter(l=>l.dim),...labs.filter(l=>!l.dim)];
  for(const l of list){
    let on=l.dim?showDims&&view!=='walk'&&(!l.ridge||shown.roof)&&!(l.end&&l.end.includes(side)):showLabels&&view!=='walk'&&shown[l.piece]&&(apart?true:tp===l.piece||(l.out&&tp==='roof'));
    if(l.out&&l.piece==='f1'&&!apart&&tp==='f2')on=false;
    if(on){tmp.copy(l.p);if(l.piece)tmp.y+=lift[l.piece]||0;v3.copy(tmp).project(camera);on=v3.z<1&&Math.abs(v3.x)<1.02&&Math.abs(v3.y)<1.02;}
    if(on){const x=(v3.x+1)/2*w,y=(1-v3.y)/2*h,r=[x-l.w/2-3,y-l.h/2-3,x+l.w/2+3,y+l.h/2+3];on=!placed.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]);if(on){placed.push(r);l.el.style.transform=`translate(${x}px,${y}px) translate(-50%,-50%)`;}}
    l.el.style.visibility=on?'visible':'hidden';}}

/* ---------- lifting pieces ---------- */
// a piece with nothing over it lifts straight up; one with pieces still over it slides out from under them, then sinks behind the house
const UP=46,GAP=10,OUTZ=-64,SINK=26;let was={};
function settle(instant){let off=0,first=true;const ks=H.pieces,above=k=>ks.slice(0,ks.indexOf(k)).some(q=>was[q]&&shown[q]);
  for(const k of [...ks].reverse()){const under=above(k),fresh=shown[k]!==!!was[k];if(shown[k]&&!first&&apart)off+=k==='f1'?12:GAP;if(shown[k])first=false;
    if(fresh&&!H.G[k].visible){slide[k]=under?1:0;lift[k]=under||k==='base'?off:off+UP;}
    if(shown[k]){goalLift[k]=off;goalSlide[k]=0;}else if(fresh){goalLift[k]=k==='base'||under?off:off+UP;goalSlide[k]=under&&k!=='base'?1:0;}}
  for(const k of ks)was[k]=shown[k];if(instant||reduce)for(const k of ks){lift[k]=goalLift[k];slide[k]=goalSlide[k];}
  if(H.home.basement&&holed!==!!shown.base){holed=!!shown.base;setGround(holed?H.foot[1]:null);}applyLift();busy=1;wake();}
let holed=false;
const moving=k=>Math.abs(goalLift[k]-lift[k])>.4||Math.abs(goalSlide[k]-slide[k])>.02;
function applyLift(){for(const k of H.pieces){const g=H.G[k],q=slide[k];g.position.set(0,lift[k]-SINK*q*q*q,OUTZ*q);g.visible=shown[k]||(k!=='base'&&moving(k));}setLights();renderer.shadowMap.needsUpdate=true;}
function stepLift(dt){let on=false;const e=Math.min(1,dt*6.5);for(const k of H.pieces){const d=goalLift[k]-lift[k],q=goalSlide[k]-slide[k];if(Math.abs(d)>.02||Math.abs(q)>.0004){lift[k]+=d*e;slide[k]+=q*e;on=true;}else{lift[k]=goalLift[k];slide[k]=goalSlide[k];}}applyLift();if(!on)busy=0;wake(3);}
function show(set,o={}){for(const k of H.pieces)shown[k]=set.includes(k);settle(o.instant);paintPieces();snap();}
const stackOf=k=>H.pieces.slice(H.pieces.indexOf(k));
function togglePiece(k){shown[k]=!shown[k];settle();paintPieces();peek();snap();}
// opening the house from a low angle raises the camera enough to look in, keeping the direction it faces
function peek(){if(view!=='orbit'||shown.roof||apart)return;const c=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));if(c.phi<.8)return;setSide(null);press($('[data-view=orbit]'),true);flyTo(...frame(new T.Vector3().setFromSphericalCoords(1,.64,c.theta).toArray()));}
function paintPieces(){
  const box=$('#pieces');box.hidden=false;box.textContent='';
  if(view==='walk'){box.append(mk('p','Go to'));for(const [n,t] of [[2,'Second floor'],[1,'First floor'],[0,'Basement'],[9,'Outside']]){if(n!==9&&!H.start[n])continue;const b=mk('button',t,'go');b.dataset.go=n;b.addEventListener('click',()=>goTo(n));box.append(b);}}
  else{box.append(mk('p','Lift on or off'));const on=H.pieces.filter(k=>shown[k]);
    for(const k of H.pieces){const b=mk('button',NAMES[k]);b.dataset.piece=k;press(b,shown[k]);b.disabled=shown[k]&&on.length===1;b.addEventListener('click',()=>{togglePiece(k);$(`#pieces [data-piece=${k}]`)?.focus({preventScroll:true});});box.append(b);}
    const b=mk('button','Pull levels apart');b.id='apart';press(b,apart);b.addEventListener('click',()=>{apart=!apart;settle();paintPieces();const p=view==='top'?null:frame();if(p)flyTo(...p);$('#apart')?.focus({preventScroll:true});snap();});box.append(b);}
  const o=$('#open');o.textContent='';o.style.setProperty('--n',H.pieces.length);
  for(const k of H.pieces){const b=mk('button',k==='roof'?'Whole':k==='f2'?'Second':k==='f1'?'First':'Below'),set=stackOf(k);b.setAttribute('aria-label',k==='roof'?'Whole home':NAMES[k]);press(b,view!=='walk'&&H.pieces.every(q=>shown[q]===set.includes(q)));b.addEventListener('click',()=>openTo(k));o.append(b);}
}
function openTo(k){if(view==='walk')setView('orbit',true);setSide(null);show(stackOf(k));flyTo(...frame());}

/* ---------- camera ---------- */
function boxOf(){const ks=H.pieces.filter(k=>shown[k]),hi={roof:H.top,f2:H.PL,f1:H.F1+9,base:-.4},lo={roof:H.PL,f2:10,f1:0,base:H.BF};return [Math.min(...ks.map(k=>lo[k]+goalLift[k])),Math.max(...ks.map(k=>hi[k]+goalLift[k]))];}
function fit(dir,box,t,pad=1.05){const d=new T.Vector3(...dir).normalize(),up=Math.abs(d.y)>.995?new T.Vector3(0,0,-1):new T.Vector3(0,1,0),r=new T.Vector3().crossVectors(up,d).normalize(),u=new T.Vector3().crossVectors(d,r),tv=Math.tan(T.MathUtils.degToRad(camera.fov/2)),th=tv*camera.aspect;let dist=10;
  for(const x of [box[0],box[3]])for(const y of [box[1],box[4]])for(const z of [box[2],box[5]]){const c=new T.Vector3(x,y,z).sub(t);dist=Math.max(dist,c.dot(d)+Math.abs(c.dot(r))*pad/th,c.dot(d)+Math.abs(c.dot(u))*pad/tv);}
  return [d.multiplyScalar(dist).add(t),t];}
function frame(dir){const [y0,y1]=boxOf(),{W,D}=H,dm=showDims&&view!=='walk',box=[dm?-7.5:-2,Math.max(y0,-10),-2,W+3,y1,D+(dm?6.5:2)],t=new T.Vector3(W/2,(Math.max(y0,0)+y1)/2,D/2);
  if(dir)return fit(dir,box,t,1.04);
  if(side){const d={front:[-1,.08,0],right:[0,.08,1],back:[1,.08,0],left:[0,.08,-1]}[side];return fit(d,box,t);}
  if(view==='top')return fit([0,1,.0008],box,t,1.03);
  const whole=shown.roof;if(whole&&!apart){t.y+=y1*.24;box[1]=0;box[4]=y1*1.42;return fit([-.74,.075,.62],box,t,1.1);}return fit(whole?[-.74,.2,.62]:[-.2,1.05,.78],box,t,whole?1.02:1.04);}
function flyTo(p,t,ms=850){if(reduce||ms===0){camera.position.copy(p);controls.target.copy(t);controls.update();fly=null;controls.enabled=view!=='walk';wake();return;}
  const s0=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target)),s1=new T.Spherical().setFromVector3(p.clone().sub(t));if(s1.phi<.01)s1.theta=0;let dth=s1.theta-s0.theta;dth-=Math.round(dth/(2*Math.PI))*2*Math.PI;
  fly={s0,s1,dth,t0:controls.target.clone(),t1:t,s:performance.now(),ms};controls.enabled=false;}
function stepFly(now){let k=Math.min(1,(now-fly.s)/fly.ms);k=k<.5?2*k*k:1-((-2*k+2)**2)/2;const {s0,s1}=fly,sp=new T.Spherical(s0.radius+(s1.radius-s0.radius)*k,Math.max(.0008,s0.phi+(s1.phi-s0.phi)*k),s0.theta+fly.dth*k);
  controls.target.lerpVectors(fly.t0,fly.t1,k);camera.position.setFromSpherical(sp).add(controls.target);camera.lookAt(controls.target);wake(3);if(k>=1){fly=null;controls.enabled=view!=='walk';controls.update();}}
const hints=touch?{orbit:'Drag to turn · pinch to zoom',top:'Pinch to zoom · two fingers to move',walk:'Drag to look · tap where you want to go'}:{orbit:'Drag to turn · scroll to zoom · right-drag to move',top:'Scroll to zoom · right-drag to move',walk:'Drag to look · click where you want to go · WASD or arrow keys, Shift to run · Esc to leave'};
// on a phone the page scrolls past the model until it is tapped; Done, leaving it with the mouse, or scrolling it away lets go
const idle=v=>stage.classList.toggle('idle',v),shield=$('#shield'),done=$('#done');el.tabIndex=-1;
shield.addEventListener('click',()=>{idle(false);el.focus({preventScroll:true});});done.addEventListener('click',()=>idle(true));
stage.addEventListener('mouseleave',e=>{if(!touch&&!e.buttons)idle(true);});new IntersectionObserver(q=>{if(!q[q.length-1].isIntersecting)idle(true);},{threshold:.15}).observe(stage);
const tapHints={orbit:'to explore the home',top:'to move the plan view',walk:'to look around'};
// a choice made further down the page brings the model back into view
function toModel(){if(small.matches&&stage.getBoundingClientRect().top<-60)scrollTo({top:0,behavior:reduce?'auto':'smooth'});}
$('aside').addEventListener('click',e=>{if(e.target.closest('#homes button,#rooms button,#open button,[data-view],[data-side]'))toModel();});
function setSide(k){side=k;for(const b of $$('[data-side]'))press(b,b.dataset.side===k);}
function setView(v,quiet){const was=view;view=v;for(const b of $$('[data-view]'))press(b,b.dataset.view===v&&!side);$('#hintText').textContent=$('#shieldHint').textContent=hints[v];$('#shieldText').textContent=`${touch?'Tap':'Click'} ${tapHints[v]}`;stage.classList.toggle('walking',v==='walk');$('#where').style.display=v==='walk'?'block':'none';
  camera.fov=v==='walk'?66:40;camera.updateProjectionMatrix();lift0();controls.enabled=v!=='walk';controls.minPolarAngle=0;ring.visible=false;path=null;
  if(v==='walk'){fly=null;setSide(null);press($('[data-view=walk]'),true);apart=false;show(H.pieces,{instant:true});goTo(1);}
  else{if(was==='walk'){paintPieces();for(const d of H.doors){d.t=0;d.set(0);}}if(!quiet)flyTo(...frame(),was==='walk'?0:850);}
  wake(20);snap();}
for(const b of $$('[data-view]'))b.addEventListener('click',()=>{setSide(null);setView(b.dataset.view);});
for(const b of $$('[data-side]'))b.addEventListener('click',()=>{setSide(b.dataset.side);if(view==='walk')camera.fov=40;const w=view==='walk';setView('orbit',true);flyTo(...frame(),w?0:850);snap();});
controls.addEventListener('start',()=>{if(!fly&&side){setSide(null);press($('[data-view=orbit]'),true);snap();}});
controls.addEventListener('change',()=>wake(4));
// labels fade while a hand is turning, zooming or dragging the model, and come back once it settles; buttons that move the camera leave them alone
let held=false,calm=0;const letGo=()=>{held=false;clearTimeout(calm);calm=setTimeout(()=>labelsEl.classList.remove('moving'),400);};
controls.addEventListener('start',()=>{held=true;});controls.addEventListener('change',()=>{if(held){clearTimeout(calm);labelsEl.classList.add('moving');}});controls.addEventListener('end',letGo);el.addEventListener('pointercancel',letGo);

/* ---------- show and hide ---------- */
function setLights(){lights.forEach((l,i)=>{const src=i<4?H.lamps[i]&&{p:H.lamps[i],k:i<2?'f1':H.pieces.includes('f2')?'f2':'f1'}:H.inner[i-4]&&{p:H.inner[i-4],k:H.inner[i-4][3]};l.intensity=evening&&src&&shown[src.k]?(i<4?1.2:.95):0;if(src)l.position.set(src.p[0],src.p[1]+(lift[src.k]||0),src.p[2]);});}
const mix=(a,b,t)=>a+(b-a)*t,colA=new T.Color(),colB=new T.Color();
const lift0=()=>{const a=evening?EVE:DAY,b=evening?EVEOUT:DAYOUT,w=view==='walk',m=mood;hemi.intensity=mix(a.hemi*(w?1.1:1),b.hemi,m);sun.intensity=mix(a.sun,b.sun,m);fill.intensity=mix(a.fill,b.fill,m);fill2.intensity=mix(a.fill2,b.fill2,m);outside.value=m;SC.U.gain.value=w&&!evening?mix(1.32,1,m):1;
  hemi.color.set(evening?(w?0xcdbcae:0x9aa0cc):w?0xf6f0e7:0xeef2f6).lerp(colA.set(evening?0x8088b8:0xdfe9f6),m);hemi.groundColor.set(evening?(w?0x7a6450:0x4a443e):w?0xb5aa99:0xb0a998).lerp(colB.set(evening?0x4a4144:0x8d8a72),m);
  M.glass.opacity=evening?mix(.22,.5,m):mix(.07,.52,m);}; // a little more bounce light indoors
const OUTDOOR=/^(Outside|Covered|.*landing|.*[Bb]alcony|.*[Dd]eck|.*[Pp]atio)/;let moodGoal=1;
const wantMood=()=>view==='walk'?(OUTDOOR.test(H.where(pos.x,pos.y,feet))?1:0):shown.roof&&!apart?1:.25;
function stepMood(dt,now){const g=wantMood();if(g!==moodGoal){moodGoal=g;}if(Math.abs(mood-moodGoal)>.004){mood+=(moodGoal-mood)*(reduce||now?1:1-Math.exp(-dt*5));if(Math.abs(mood-moodGoal)<=.004)mood=moodGoal;lift0();wake(3);}}
function setEvening(v){evening=v;mirrorDue=true;press($('#t-eve'),v);for(const l of lights)l.visible=v;eveU.value=v?1:0;
  lift0();sun.color.set(v?0xff9a5c:0xfff1de);sun.position.copy(v?sunEve:sunDay);SC.setLight(v,sun.position.clone().sub(sun.target.position));
  M.glass.emissive.set(v?0xffb35e:0);M.glass.emissiveIntensity=v?.75:0;M.dimEnv(v?.5:1);M.halo.opacity=v?1:.6;M.daylight.opacity=v?.12:1;M.lens.color.set(v?0xffe9c4:0xfffaf0);M.shade.emissive.set(v?0xc79a62:0x3a352b);M.drape.emissive.set(v?0x241f1a:0x2c2a26);M.ember.emissive.set(v?0xff6a1f:0x3a1c0a);M.bulb.color.set(v?0xfff1cc:0x8a8378);M.glow.emissive.set(v?0xffd9a0:0x4a4030);dimM.color.set(v?0xffffff:0x0c1115);
  if(H)setLights();renderer.shadowMap.needsUpdate=true;wake();snap();}
function setFurn(v){showFurn=v;mirrorDue=true;press($('#t-fur'),v);if(H)for(const k in H.F)H.F[k].visible=v;renderer.shadowMap.needsUpdate=true;wake();snap();}
function setLabels(v){showLabels=v;press($('#t-lab'),v);wake();snap();}
function setDims(v){showDims=v;dimG.visible=v;press($('#t-dim'),v);if(H&&!fly&&(side||view==='top'))flyTo(...frame());wake();snap();}
$('#t-lab').addEventListener('click',()=>setLabels(!showLabels));$('#t-dim').addEventListener('click',()=>setDims(!showDims));$('#t-fur').addEventListener('click',()=>setFurn(!showFurn));$('#t-eve').addEventListener('click',()=>setEvening(!evening));

/* ---------- walking ---------- */
const pos=new T.Vector2(),K={};let feet=1,eye=6.5,yaw=0,pitch=0,path=null,whereT=0;const EYE=5.4,RAD=.55;
const ring=new T.Mesh(new T.RingGeometry(.45,.62,32),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.visible=false;scene.add(ring);
const hits=(x,z,y,r=RAD)=>H.solids.some(s=>x>s.x0-r&&x<s.x1+r&&z>s.z0-r&&z<s.z1+r&&s.y1>y+1&&s.y0<y+5.2&&(showFurn||s.tag!=='furn'))||SC.solids.some(t=>Math.hypot(x-t[0],z-t[1])<t[2]+r);
function stand(x,z,y){let b=null;if(Math.hypot(x-CX,z-CZ)>SC.LIMIT)return null;for(const [h] of H.levels(x,z))if(Math.abs(h-y)<1.2&&(b===null||Math.abs(h-y)<Math.abs(b-y)))b=h;return b;}
function step(x,z,y,r){const h=stand(x,z,y);return h===null||hits(x,z,h,r)?null:h;}
function move(dx,dz){let ok=false;let h=step(pos.x+dx,pos.y,feet);if(h!==null){pos.x+=dx;feet=h;ok=true;}h=step(pos.x,pos.y+dz,feet);if(h!==null){pos.y+=dz;feet=h;ok=true;}return ok;}
function goTo(n){const s=n===9?{x:-15,z:H.D*.75,yaw:-1.35,y:0}:H.start[n];pos.set(s.x,s.z);feet=s.y;eye=feet+EYE;yaw=s.yaw;pitch=-.04;path=null;pace=0;ring.visible=false;wake(30);}
// small steps, so a fast walk still stops at walls
function walk(dx,dz){const n=Math.ceil(Math.hypot(dx,dz)/.35);for(let i=0;i<n;i++)if(!move(dx/n,dz/n))break;}
// shortest way there on a half-foot grid, through doors and up the stairs, then pulled straight where nothing is in the way
function route(x1,z1,y1){const st=.5,key=(i,j,y)=>i+','+j+','+Math.round(y/3),far=(x,z,y)=>{const a=Math.abs(x-x1),c=Math.abs(z-z1);return Math.max(a,c)+.414*Math.min(a,c)+Math.abs(y-y1)*3;},b=[Math.min(pos.x,x1,-2)-6,Math.min(pos.y,z1,-2)-6,Math.max(pos.x,x1,H.W+2)+6,Math.max(pos.y,z1,H.D+2)+6];
  const heap=[],push=n=>{let i=heap.length;heap.push(n);while(i){const p=(i-1)>>1;if(heap[p].f<=n.f)break;heap[i]=heap[p];i=p;}heap[i]=n;},pop=()=>{const top=heap[0],n=heap.pop();if(heap.length){let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1].f<heap[c].f)c++;if(heap[c].f>=n.f)break;heap[i]=heap[c];i=c;}heap[i]=n;}return top;};
  const first={i:Math.round(pos.x/st),j:Math.round(pos.y/st),y:feet,g:0,from:null};first.f=far(pos.x,pos.y,feet);const seen=new Map([[key(first.i,first.j,feet),0]]);push(first);let best=first,bd=1e9;
  for(let n=0;heap.length&&n<60000;n++){const q=pop(),x=q.i*st,z=q.j*st,d=Math.hypot(x-x1,z-z1)+Math.abs(q.y-y1)*3;if(q.g>seen.get(key(q.i,q.j,q.y))+1e-6)continue;if(d<bd){bd=d;best=q;if(d<.5)break;}
    for(const [a,c] of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]){const nx=x+a*st,nz=z+c*st;if(nx<b[0]||nx>b[2]||nz<b[1]||nz>b[3])continue;const h=step(nx,nz,q.y,RAD+.02);if(h===null)continue;const k=key(q.i+a,q.j+c,h),g=q.g+(a&&c?st*1.414:st);if(seen.has(k)&&seen.get(k)<=g+1e-6)continue;if(a&&c&&(step(nx,z,q.y)===null||step(x,nz,q.y)===null))continue;seen.set(k,g);push({i:q.i+a,j:q.j+c,y:h,g,f:g+far(nx,nz,h),from:q});}}
  const p=[];for(let q=best;q.from;q=q.from)p.push([q.i*st,q.j*st,q.y]);p.reverse();
  const clear=(a,c)=>{const n=Math.ceil(Math.hypot(c[0]-a[0],c[1]-a[1])/.3);let y=a[2];for(let i=1;i<=n;i++){const h=step(a[0]+(c[0]-a[0])*i/n,a[1]+(c[1]-a[1])*i/n,y,RAD+.02);if(h===null)return false;y=h;}return Math.abs(y-c[2])<.3;};
  const o=[];let at=[pos.x,pos.y,feet];for(let i=0;i<p.length;){let j=i;while(j+1<p.length&&j-i<90&&clear(at,p[j+1]))j++;o.push(p[j]);at=p[j];i=j+1;}return o;}
// feet per second on foot, and with Shift held; a long clicked route goes quicker
const PACE=17,RUN=30;let pace=0,hx=0,hz=0,going=PACE;
function stepWalk(dt,now){
  if(K.tl)yaw+=2.3*dt;if(K.tr)yaw-=2.3*dt;const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);
  let mx=0,mz=0;if(K.f){mx+=fx;mz+=fz;}if(K.b){mx-=fx;mz-=fz;}if(K.r){mx+=rx;mz+=rz;}if(K.l){mx-=rx;mz-=rz;}
  const keys=!!(mx||mz);if(keys){path=null;ring.visible=false;const n=Math.hypot(mx,mz);hx=mx/n;hz=mz/n;}
  // ease in and out over a tenth of a second or so
  const want=keys?(K.run?RUN:PACE):path?going:0;pace+=(want-pace)*(reduce?1:1-Math.exp(-dt*13));if(!want&&pace<.4)pace=0;
  if(path){let left=pace*dt;while(left>0&&path.length){const [x,z,y]=path[0],dx=x-pos.x,dz=z-pos.y,d=Math.hypot(dx,dz);if(d<=left){pos.set(x,z);feet=y;path.shift();left-=d;}else{const s=Math.min(left,.6);pos.x+=dx/d*s;pos.y+=dz/d*s;const h=stand(pos.x,pos.y,feet);if(h!==null)feet=h;left-=s;hx=dx/d;hz=dz/d;}}
    if(!path.length){path=null;pace=0;ring.visible=false;}}
  else if(pace)walk(hx*pace*dt,hz*pace*dt);
  eye+=(feet+EYE-eye)*Math.min(1,dt*13);
  if(pace||path||K.tl||K.tr||Math.abs(feet+EYE-eye)>.005)wake(3);
  for(const d of H.doors){const near=Math.hypot(d.x-pos.x,d.z-pos.y)<7.5&&Math.abs(d.y-feet)<3?1:0;d.t=d.t||0;if(Math.abs(near-d.t)>.004){d.t+=(near-d.t)*Math.min(1,dt*(reduce?60:13));d.set(d.t);wake(3);}}
  camera.position.set(pos.x,eye,pos.y);camera.rotation.set(pitch,yaw,0,'YXZ');
  if(now-whereT>200){whereT=now;const t=H.where(pos.x,pos.y,feet);if($('#where').textContent!==t)$('#where').textContent=t;const lv=feet<-2?0:t==='Outside'?9:feet>10?2:1;for(const b of $$('#pieces .go'))b.setAttribute('aria-current',String(+b.dataset.go===lv));}}
const ray=new T.Raycaster(),ndc=new T.Vector2();let pd=null;
el.addEventListener('pointerdown',e=>{wake();pd={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,drag:false};if(view==='walk')el.setPointerCapture(e.pointerId);});
el.addEventListener('pointermove',e=>{if(!pd||e.pointerId!==pd.id)return;if(!pd.drag&&Math.hypot(e.clientX-pd.x,e.clientY-pd.y)>6)pd.drag=true;if(pd.drag&&view==='walk'){yaw+=(e.clientX-pd.lx)*.0045;pitch=clamp(pitch-(e.clientY-pd.ly)*.0045,-1.25,1.25);wake(3);}pd.lx=e.clientX;pd.ly=e.clientY;});
el.addEventListener('pointerup',e=>{if(!pd||e.pointerId!==pd.id)return;const click=!pd.drag;pd=null;if(click&&view==='walk')tap(e);});
el.addEventListener('pointercancel',()=>{pd=null;});
function tap(e){const r=el.getBoundingClientRect();ndc.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(ndc,camera);let h=ray.intersectObjects([H.group,ground],true).find(q=>!q.object.material.transparent&&q.distance>.4);
  if(!h){if(!OUTDOOR.test(H.where(pos.x,pos.y,feet)))return;const d=ray.ray.direction,l=Math.hypot(d.x,d.z)||1;h={point:new T.Vector3(pos.x+d.x/l*50,0,pos.y+d.z/l*50)};}
  {const a=h.point.x-CX,b=h.point.z-CZ,l=Math.hypot(a,b);if(l>SC.LIMIT-2){h.point.x=CX+a/l*(SC.LIMIT-2);h.point.z=CZ+b/l*(SC.LIMIT-2);}}
  const ls=H.levels(h.point.x,h.point.z).map(l=>l[0]).filter(y=>y<=h.point.y+.6),y=ls.length?Math.max(...ls):feet;const p=route(h.point.x,h.point.z,y);if(!p.length)return;path=p;{let l=0,a=[pos.x,pos.y];for(const q of p){l+=Math.hypot(q[0]-a[0],q[1]-a[1]);a=q;}going=clamp(12+l*.28,PACE,RUN);}const g=p[p.length-1];ring.position.set(g[0],g[2]+.07,g[1]);ring.visible=true;wake();}
el.addEventListener('wheel',e=>{if(view!=='walk')return;e.preventDefault();const d=clamp(-e.deltaY*.02,-1.8,1.8);walk(-Math.sin(yaw)*d,-Math.cos(yaw)*d);wake();},{passive:false});
const keymap={KeyW:'f',ArrowUp:'f',KeyS:'b',ArrowDown:'b',KeyA:'l',KeyD:'r',ArrowLeft:'tl',ArrowRight:'tr',KeyQ:'tl',KeyE:'tr'};
addEventListener('keydown',e=>{if(view!=='walk'||e.metaKey||e.ctrlKey||e.altKey)return;if(e.code==='Escape'){setView('orbit');return;}K.run=e.shiftKey;const k=keymap[e.code];if(k){K[k]=true;e.preventDefault();wake();}});
addEventListener('keyup',e=>{K.run=e.shiftKey;const k=keymap[e.code];if(k)K[k]=false;});addEventListener('blur',()=>{for(const k in K)K[k]=false;});

/* ---------- picking a home ---------- */
const OUT={J:'Grey-brown corrugated siding on the bedroom wing, dark brown lap on the living side, timber posts and brackets.',D:'Light grey board and batten upstairs, dark brown lap beside it, brown corrugated siding around the whole first floor.',F:'Grey board and batten on the bedroom wing, dark brown lap on the living side, a timber truss in the gable.',B:'Greige board and batten on the bedroom wing, dark brown lap on the living side, a timber truss over the porch.',C:'Grey lap on the gable wing, brown lap around the corner window and on the entry side.'};OUT.E=OUT.J;
const short=n=>n.replace('The ','');
for(const h of L12.homes){const b=mk('button');b.dataset.unit=h.unit;b.append(mk('b',h.unit),mk('span',short(h.plan.name)));b.setAttribute('aria-label',`Unit ${h.unit}, ${h.plan.name}`);b.addEventListener('click',()=>{pick(h.unit);});$('#homes').append(b);}
function pick(u,o={}){
  const h=L12.homes.find(q=>q.unit===u)||L12.homes.find(q=>q.unit==='A');const keep=H&&!o.fresh?topPiece():null;
  if(H){scene.remove(H.group);H.dispose();}
  H=window.buildHome(h,M);mirrorDue=true;scene.add(H.group);for(const d of H.doors)d.t=0;for(const k in H.F)H.F[k].visible=showFurn;
  holed=false;setGround(null);SC.setHome(H);was={};apart=!!o.apart;
  for(const b of $$('#homes button'))press(b,b.dataset.unit===h.unit);
  $('#eyebrow').textContent=`Big Sky Quarry · Lot 12, Unit ${h.unit}`;$('#plan').textContent=h.plan.name;$('#foot').textContent=`Lot 12, Unit ${h.unit}`;
  $('#s-beds').textContent=h.beds;$('#s-baths').textContent=h.baths;$('#s-sf').textContent=h.sf;$('#s-price').textContent=h.price;
  $('#finish').textContent=`${L12.FIN[h.fin].name} finishes.${h.ups?' Upgrades: '+h.ups[0].toLowerCase()+h.ups.slice(1)+'.':''}`;
  const rm=$('#rooms');rm.textContent='';for(const f of H.pieces.includes('f2')?[1,2]:[1]){rm.append(mk('p',f===1?'First floor':'Second floor','lbl'));
    for(const r of h.plan.floors[f].rooms){const b=mk('button');b.append(mk('span',r[0]),mk('i',r[1]));b.addEventListener('click',()=>look(f,r));rm.append(b);}}
  if(h.basement){rm.append(mk('p','Basement','lbl'));const b=mk('button');b.append(mk('span','Finished basement'),mk('i','1,278 sq ft'));b.addEventListener('click',()=>openTo('base'));rm.append(b);}
  const dl=$('#outside');dl.textContent='';const row=(t,v,d)=>{const q=mk('div');q.append(mk('dt',t),mk('dd',v));if(d)q.append(mk('dd',d,'d'));dl.append(q);};
  for(const f of H.pieces.includes('f2')?[1,2]:[1])for(const r of h.plan.floors[f].out)row(r[0],r[1]||'On the plan');
  row('Footprint',`≈ ${ftin(H.W)} × ${ftin(H.D)}`,H.pieces.includes('f2')?'The outline of the upper level. The first floor sits back behind the patio.':'');row('Height',`≈ ${Math.round(H.top)}′`,'Ground to ridge, read from the elevations.');row('Roofs','8:12 · 3:12','A shingled gable over the bedroom wing, a shed roof over the other side.');if(h.key==='C')dl.lastChild.lastChild.textContent='A shingled gable over the living wing, a shed roof over the other side.';row('Siding','Two finishes',OUT[h.key]);if(h.key==='D')dl.lastChild.children[1].textContent='Three finishes';
  
  $('#about').textContent=`Modeled from the floor plan, elevations, rendering and finish pages in the 12${h.unit} design presentation. Room sizes are the plan’s own labels. Walls, doors, cabinets and fixtures are placed from the drawings. Sizes marked ≈ are measured from them, to within about six inches on the footprint and a foot on heights. Ceilings are modeled flat at nine feet. The furniture, art, curtains, light fittings and heating units are modeled from photos of a finished model home, not from this home’s own presentation.${h.basement?' The finished basement is shown as one open room arranged from those photos, because the presentation gives its size and no plan. Its stair is not drawn.':''} The land, ridges and forest are real: they come from USGS elevation surveys and aerial photography, with the home turned the way the site map in the presentation shows it. The spot within the neighborhood is estimated from that map. The grass, planting, path and trees within about 350 feet are staged, and roads, neighboring homes and other buildings are left out.${h.garage?' The presentation lists a detached garage without drawing it, so it is not modeled.':''}`;
  const set=o.shown&&H.pieces.some(k=>o.shown[k])?H.pieces.filter(k=>o.shown[k]):keep&&keep!=='roof'?stackOf(H.pieces.includes(keep)?keep:'f1'):H.pieces;
  for(const k of ['roof','f2','f1','base']){lift[k]=goalLift[k]=slide[k]=goalSlide[k]=0;delete shown[k];}
  show(set,{instant:true});makeLabels();if(evening)setLights();
  if(view==='walk')setView('walk');else if(!o.quiet){flyTo(...frame(),o.instant?0:700);}
  wake(20);snap();}
function look(f,r){setSide(null);if(view!=='orbit')setView('orbit',true);press($('[data-view=orbit]'),true);const k='f'+f;show(stackOf(k));const t=new T.Vector3(H.X(f,r[2]),(f===2?H.F2:H.F1)+1+goalLift[k],H.Z(f,r[3])),s=/Living/.test(r[0])?13:8.5;flyTo(...fit([-.12,1.1,.62],[t.x-s,t.y-1,t.z-s*.72,t.x+s,t.y+6,t.z+s*.72],t));}

/* ---------- resize and loop ---------- */
function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;const was=camera.aspect;measure();renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(H&&view!=='walk'&&!fly&&Math.abs(was-camera.aspect)>.02)flyTo(...frame(),0);wake(10);}
let last=performance.now();
function tick(now){const dt=Math.min(.05,(now-last)/1000);last=now;
  if(busy)stepLift(dt);if(fly)stepFly(now);stepMood(dt);
  if(view==='walk')stepWalk(dt,now);else if(!fly){controls.update();const t=controls.target;t.set(clamp(t.x,-40,H.W+40),clamp(t.y,-10,60),clamp(t.z,-40,H.D+40));}
  if(dirty>0){dirty--;if(mirrorDue&&H.mirror&&view==='walk'&&feet<-5&&showFurn)takeMirror();SC.takeLook([H.group,dimG,ring]);SC.U.clearTo.value.set(controls.target.x,controls.target.y,controls.target.z,view==='walk'?0:1);renderer.render(scene,camera);placeLabels();}
  requestAnimationFrame(tick);}

/* ---------- start, and keep the view across reloads ---------- */
function start(d){d=d||{};
  const hash=location.hash.slice(1).toUpperCase(),u=L12.homes.some(h=>h.unit===hash)?hash:d.unit||'A';
  setLabels(d.showLabels??!small.matches);setFurn(d.showFurn!==false);setDims(!!d.showDims);setEvening(!!d.evening);
  pick(u,{fresh:true,quiet:true,shown:d.shown,apart:d.apart});new ResizeObserver(resize).observe(stage);resize();
  if(['front','right','back','left'].includes(d.side))setSide(d.side);setView(['top','walk'].includes(d.view)?d.view:'orbit',true);if(view!=='walk')flyTo(...frame(),0);
  renderer.shadowMap.needsUpdate=true;load.remove();shield.hidden=false;requestAnimationFrame(tick);}
addEventListener('hashchange',()=>{const u=location.hash.slice(1).toUpperCase();if(L12.homes.some(h=>h.unit===u)&&u!==H.home.unit)pick(u);});
window.LOT12.app={SC,settleMood(){stepMood(0,1);},takeMirror,pick,show,setView,setSide,flyTo,frame,goTo,route,step,stepWalk,keys:K,follow(p){path=p;going=RUN;},get walking(){return !!path;},setFurn,setEvening,setDims,setLabels,openTo,look,camera,controls,scene,renderer,wake,get home(){return H;},get at(){return {x:pos.x,z:pos.y,feet,yaw};},set at(v){pos.set(v.x,v.z);feet=v.feet;eye=feet+EYE;if(v.yaw!=null)yaw=v.yaw;if(v.pitch!=null)pitch=v.pitch;wake(20);},set apart(v){apart=v;settle(true);paintPieces();}};
window.claude?.hot?.ready?window.claude.hot.ready(start):start(window.claude?.hot?.data??{});
}
}
