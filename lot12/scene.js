/* Everything outside the walls: sky, the real land around Lot 12 (terrain.js, from USGS surveys), forest, and the yard.
   Units are feet in the same frame as the house: x patio to back, z bedroom side to living side, y up. The land turns under each home so its windows face the way they will on site. */
(function(){
const T=window.THREE;if(!T)return;
// compass direction from the front of each home to its back, read off the site map in the PDFs
const FACING={A:15.5,J:15.5,K:15.5,B:105.5,C:105.5,D:105.5,E:105.5,I:105.5,F:195.5};
const PAD=95,LIMIT=88;

window.makeScenery=function(renderer,scene,{touch,CX,CZ,aniso,onload}){
const L=window.LAND,V3=(x,y,z)=>new T.Vector3(x,y,z),C3=(r,g,b)=>new T.Vector3(r,g,b),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
let seed=41;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647,rnd=(a,b)=>a+rand()*(b-a);

/* ---------- light shared by everything out here ---------- */
const DAY={sunCol:C3(1.0,.92,.76).multiplyScalar(.92),skyCol:C3(.50,.57,.66),gndCol:C3(.27,.25,.18),hazeCol:C3(.66,.76,.86),glowCol:C3(.86,.88,.88),hazeK:2.1e-5},
      EVE={sunCol:C3(1,.52,.25).multiplyScalar(.62),skyCol:C3(.25,.28,.41),gndCol:C3(.13,.12,.13),hazeCol:C3(.40,.37,.48),glowCol:C3(.93,.60,.40),hazeK:2.7e-5};
const U={sunDir:{value:V3(0,1,0)},sunCol:{value:V3()},skyCol:{value:V3()},gndCol:{value:V3()},hazeCol:{value:V3()},glowCol:{value:V3()},hazeK:{value:2e-5},clearTo:{value:new T.Vector4()},gain:{value:1}};   // gain: how bright the outdoors looks, up a little when seen from a room
const LIGHT=`uniform vec3 sunDir,sunCol,skyCol,gndCol,hazeCol,glowCol;uniform float hazeK,gain;
vec3 lit(vec3 a,vec3 n,float sh){return a*(mix(gndCol,skyCol,n.y*.5+.5)+sunCol*max(dot(n,sunDir),0.)*sh);}
vec3 air(vec3 c,vec3 P){vec3 v=P-cameraPosition;float d=length(v);v/=d;float s=pow(max(dot(normalize(v+vec3(0.,.05,0.)),sunDir),0.),5.);vec3 f=1.-exp(-d*hazeK*vec3(.72,.95,1.35));return mix(c,mix(hazeCol,glowCol,s),f)*gain;}
`;
const SHADOW=`#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
float sunShade(){
#if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
 DirectionalLightShadow d=directionalLightShadows[0];vec4 q=vDirectionalShadowCoord[0];
 vec2 e=abs(q.xy/q.w-.5);float edge=smoothstep(.5,.44,max(e.x,e.y));
 return mix(1.,getShadow(directionalShadowMap[0],d.shadowMapSize,d.shadowBias,d.shadowRadius,q),edge);
#else
 return 1.;
#endif
}
vec3 lamps(vec3 a,vec3 n,vec3 vP){vec3 o=vec3(0.);
#if NUM_POINT_LIGHTS > 0
 PointLight p;IncidentLight il;GeometricContext g;g.position=-vP;g.normal=n;g.viewDir=vec3(0.,0.,1.);
 #pragma unroll_loop_start
 for(int i=0;i<NUM_POINT_LIGHTS;i++){p=pointLights[i];getPointLightInfo(p,g,il);o+=il.color*max(dot(n,il.direction),0.);}
 #pragma unroll_loop_end
#endif
return a*o;}
`;
// soft leaf edges use the screen's own smoothing; the picture itself must stay solid, or the page behind shows through
const SOFT={alphaToCoverage:true,blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.ZeroFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,extensions:{derivatives:true}};
const near=(o)=>new T.ShaderMaterial(Object.assign({lights:true},o,{uniforms:Object.assign(T.UniformsUtils.clone(T.UniformsLib.lights),U,o.uniforms||{})}));
const all=new T.Group();all.position.set(CX,0,CZ);scene.add(all);

/* ---------- pictures ---------- */
const cv=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c;};
function canvasTex(c,o={}){const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;return Object.assign(t,o);}
let waiting=0;
function picture(name,px,o){const t=canvasTex(px,o),im=new Image(),u='tex/'+name+'.webp',max=touch?2048:4096;waiting++;
  im.onload=()=>{let src=im;if(im.width>max||(touch&&im.height>1024)){const k=Math.min(max/im.width,touch?1024/im.height:1);src=cv(im.width*k,im.height*k,(g,w,h)=>g.drawImage(im,0,0,w,h));}t.dispose();t.image=src;t.needsUpdate=true;waiting--;onload();};
  im.onerror=()=>{waiting--;};fetch(u).then(r=>r.ok?r.blob():Promise.reject()).then(b=>{im.src=URL.createObjectURL(b);}).catch(()=>{im.src=u;});return t;}
const one=(c)=>cv(4,4,g=>{g.fillStyle=c;g.fillRect(0,0,4,4);});
const land=picture('land',one('rgb(106,113,67)'),{wrapT:T.ClampToEdgeWrapping}),relief=picture('relief',one('rgb(128,128,0)'),{wrapT:T.ClampToEdgeWrapping});
// soft blotches at several sizes, seamless
const blot=canvasTex(cv(256,256,(g,w,h)=>{const oct=[4,8,16,32,64].map(n=>({n,v:Array.from({length:n*n},rand)})),im=g.createImageData(w,h),sm=t=>t*t*(3-2*t);
  const at=(o,x,y)=>{const X=x/w*o.n,Y=y/h*o.n,i=Math.floor(X),j=Math.floor(Y),u=sm(X-i),v=sm(Y-j),q=(a,b)=>o.v[(b%o.n)*o.n+a%o.n];return (q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v;};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let a=0,b=0,s=0,k=1;oct.forEach((o,i)=>{a+=k*at(o,x,y);b+=k*at(o,(x+97)%w,(y+41)%h);s+=k;k*=.6;});const p=(y*w+x)*4;im.data[p]=clamp((a/s-.5)*1.7+.5,0,1)*255;im.data[p+1]=clamp((b/s-.5)*1.7+.5,0,1)*255;im.data[p+2]=rand()*255;im.data[p+3]=255;}g.putImageData(im,0,0);}));
// grass from above: thousands of short blades over thatch
const turf=canvasTex(cv(1024,1024,(g,w,h)=>{g.fillStyle='#4f4f30';g.fillRect(0,0,w,h);g.lineCap='round';
  for(let i=0;i<34000;i++){const x=rand()*w,y=rand()*h,a=rand()*6.28,l=rnd(4,15),t=i/34000,dry=rand()<.24,L=21+t*20+rnd(-5,6);g.strokeStyle=dry?`hsla(${rnd(44,54)},${rnd(22,34)}%,${L+10}%,.75)`:`hsla(${rnd(68,92)},${rnd(20,34)}%,${L}%,.75)`;g.lineWidth=rnd(.8,1.8);
    for(const ox of x>w-18?[0,-w]:[0])for(const oy of y>h-18?[0,-h]:[0]){g.beginPath();g.moveTo(x+ox,y+oy);g.quadraticCurveTo(x+ox+Math.cos(a)*l*.5+rnd(-2,2),y+oy+Math.sin(a)*l*.5+rnd(-2,2),x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l);g.stroke();}}}));
const turfMean=(()=>{const d=cv(32,32,(g,w,h)=>g.drawImage(turf.image,0,0,w,h)).getContext('2d').getImageData(0,0,32,32).data,m=[0,0,0];for(let i=0;i<4096;i+=4)for(let k=0;k<3;k++)m[k]+=d[i+k]/1024/255;return V3(...m);})();
const gravel=canvasTex(cv(512,512,(g,w,h)=>{g.fillStyle='#6d675f';g.fillRect(0,0,w,h);for(let i=0;i<5200;i++){const x=rand()*w,y=rand()*h,r=rnd(3,9)*(1-.35*i/5200),a=rand()*3.14,L=rnd(40,70);for(const ox of [0,x>w-12?-w:0])for(const oy of [0,y>h-12?-h:0]){g.fillStyle='rgba(30,26,22,.45)';g.beginPath();g.ellipse(x+ox+1.2,y+oy+1.6,r,r*.72,a,0,6.3);g.fill();g.fillStyle=`hsl(${rnd(26,44)},${rnd(4,14)}%,${L}%)`;g.beginPath();g.ellipse(x+ox,y+oy,r,r*.72,a,0,6.3);g.fill();}}}));

/* ---------- the land ---------- */
const bytes=s=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;};
const RG=L.rings,NR=RG.length,NS=L.seg,hgt=new Float32Array(NR*NS);
{const u=bytes(L.h),d=new Int16Array(u.buffer);for(let i=0;i<NR;i++){let v=0;for(let j=0;j<NS;j++){v+=d[i*NS+j];hgt[i*NS+j]=v;}}}
const ringOf=r=>{let a=0,b=NR-1;if(r<=RG[0])return 0;if(r>=RG[b])return b;while(b-a>1){const m=(a+b)>>1;if(RG[m]<=r)a=m;else b=m;}return a+(r-RG[a])/(RG[b]-RG[a]);};
// height over a spot given by compass angle (0 to 1) and ring
function heightRing(a,k){const i=Math.min(NR-2,Math.floor(k)),u=k-i,x=((a%1)+1)%1*NS,j=Math.floor(x)%NS,v=x-Math.floor(x),j1=(j+1)%NS;return (hgt[i*NS+j]*(1-v)+hgt[i*NS+j1]*v)*(1-u)+(hgt[(i+1)*NS+j]*(1-v)+hgt[(i+1)*NS+j1]*v)*u;}
const world=new T.Group();all.add(world); // north is -z in here
const heightLocal=(x,z)=>{const r=Math.hypot(x,z);return r<=PAD?0:heightRing(Math.atan2(x,-z)/(Math.PI*2),ringOf(r));};
const GRASS='vec3(.415,.445,.262)';
const TONE=`uniform sampler2D blot;
vec3 tone(vec3 c,vec2 p,float wood){float m=texture2D(blot,p/310.).r,n=texture2D(blot,p/61.+.3).g,k=1.-wood;c*=mix(vec3(1.),vec3(.78,.93,.80),smoothstep(.42,.72,m)*k);return c*mix(vec3(1.),vec3(1.20,1.09,1.03),smoothstep(.5,.85,n)*k*.85);}
`;
const GROUND=TONE+`uniform sampler2D land,relief,turf;uniform vec3 turfMean;
vec3 blades(vec2 p){vec3 a=texture2D(turf,p/7.).rgb,b=texture2D(turf,mat2(.8,.6,-.6,.8)*p/11.3+.37).rgb,c=texture2D(turf,mat2(.4,.916,-.916,.4)*p/47.+.71).rgb;return (a*.42+b*.33+c*.25)/turfMean;}
vec3 meadow(vec3 c,vec2 p,float d,float wood){c=tone(c,p,wood);c*=mix(vec3(1.),blades(p),(.45+.55*exp(-d/240.))*exp(-d/1900.)*(1.-.6*wood));
  float k=exp(-d/6500.);vec3 e=texture2D(blot,p/118.).rgb,f=texture2D(blot,p/27.).rgb;float s1=texture2D(blot,p/410.).b-.5,s2=texture2D(blot,p/1100.+.2).b-.5,s3=texture2D(blot,p/3100.+.6).b-.5;return c*(1.+((e.g-.5)*.42+(f.r-.5)*.40)*k*(1.-.5*wood)+(s1*.34*exp(-d/900.)+s2*.30*exp(-d/2200.))*smoothstep(20.,140.,d)*(1.-wood)+s3*.42*smoothstep(700.,2600.,d)*exp(-d/15000.));}
`;
const landM=new T.ShaderMaterial({uniforms:Object.assign({land:{value:land},relief:{value:relief},blot:{value:blot},turf:{value:turf},turfMean:{value:turfMean}},U),
  vertexShader:`varying vec2 vU;varying vec3 vW;varying mat3 vT;attribute vec2 ring;void main(){vU=ring;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vT=mat3(modelMatrix);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:LIGHT+GROUND+`varying vec2 vU;varying vec3 vW;varying mat3 vT;void main(){float d=length(vW-cameraPosition);vec3 c=texture2D(land,vU).rgb,e=texture2D(relief,vU).rgb;
    vec3 n=vec3(e.r*2.-1.,0.,e.g*2.-1.);n.y=sqrt(max(.05,1.-dot(n,n)));n=normalize(vT*n);float wood=smoothstep(.2,.8,e.b);c=meadow(c,vW.xz,d,wood);
    gl_FragColor=vec4(air(lit(c,n,1.),vW),1.);}`});
{const W=NS+1,pos=new Float32Array(NR*W*3),uv=new Float32Array(NR*W*2),seen=bytes(L.see),see=(i,j)=>{const k=i*NS+j%NS;return seen[k>>3]>>(7-(k&7))&1;},idx=[];
  // the picture's rows follow the same three spans as the rings
  for(let i=0;i<NR;i++)for(let j=0;j<W;j++){const k=i*W+j,a=j/NS*Math.PI*2,r=RG[i];pos[k*3]=Math.sin(a)*r;pos[k*3+1]=hgt[i*NS+j%NS];pos[k*3+2]=-Math.cos(a)*r;uv[k*2]=j/NS+.5/4096;uv[k*2+1]=1-row(r);
    if(i<NR-1&&j<NS&&(see(i,j)||see(i,j+1)||see(i+1,j)||see(i+1,j+1)))idx.push(k,k+1,k+W,k+1,k+W+1,k+W);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('ring',new T.BufferAttribute(uv,2));g.setIndex(idx);const m=new T.Mesh(g,landM);m.frustumCulled=false;world.add(m);landM.side=T.DoubleSide;}
function row(r){const g=(a,b,o,n)=>o+Math.log(r/a)/Math.log(b/a)*n;return (r<600?g(95,600,0,128):r<26000?g(600,26000,128,1600):Math.min(2047,g(26000,104000,1728,319))+0)/2048+.5/2048;}

/* ---------- the yard right around the house ---------- */
const YS=touch?1024:2048,yardC=cv(YS,YS,()=>{}),yardT=canvasTex(yardC,{wrapS:T.ClampToEdgeWrapping,wrapT:T.ClampToEdgeWrapping,flipY:false});
const yardM=near({uniforms:{land:{value:land},relief:{value:relief},blot:{value:blot},turf:{value:turf},turfMean:{value:turfMean},yard:{value:yardT},gravel:{value:gravel}},
  vertexShader:`#include <common>
#include <shadowmap_pars_vertex>
varying vec3 vW,vP;void main(){vec4 worldPosition=modelMatrix*vec4(position,1.);vW=worldPosition.xyz;vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);vec4 mv=viewMatrix*worldPosition;vP=-mv.xyz;gl_Position=projectionMatrix*mv;
#include <shadowmap_vertex>
}`,
  fragmentShader:SHADOW+LIGHT+GROUND+`uniform sampler2D yard,gravel;varying vec3 vW,vP;void main(){float d=length(vW-cameraPosition);vec2 p=vW.xz,q=(p-vec2(${CX.toFixed(1)},${CZ.toFixed(1)}))/${(PAD*2).toFixed(1)}+.5;vec3 y=texture2D(yard,q).rgb;
    vec3 c=meadow(${GRASS},p,d,0.);float n=texture2D(blot,p/11.).g,g=smoothstep(.38,.62,y.r+(n-.5)*.35*step(.02,y.r));vec3 gr=texture2D(gravel,p/3.4).rgb*mix(1.,.94+.2*n,1.);c=mix(c,gr*1.05,g);
    float w=smoothstep(.45,.55,y.g);vec2 f=vec2(abs(fract((p.x+100.)/5.)-.5)*5.,0.);float joint=smoothstep(.0,.05,2.5-f.x);c=mix(c,vec3(.655,.64,.605)*(.90+.16*n)*(.97+.06*texture2D(blot,p*1.7).b)*mix(.55,1.,joint),w);
    vec3 N=vec3(0.,1.,0.);float sh=sunShade();vec3 o=lit(c,N,sh)*(1.-.55*y.b)+lamps(c,normalize((viewMatrix*vec4(N,0.)).xyz),vP);gl_FragColor=vec4(air(o,vW),1.);}`});
const ground=new T.Mesh(new T.BufferGeometry(),yardM);ground.rotation.x=-Math.PI/2;ground.receiveShadow=true;ground.frustumCulled=false;scene.add(ground);
let yardPx=null;
function drawYard(H){const g=yardC.getContext('2d'),k=YS/(PAD*2),X=x=>(x-CX+PAD)*k,Z=z=>(z-CZ+PAD)*k;g.setTransform(1,0,0,1,0,0);g.globalCompositeOperation='source-over';g.fillStyle='#000';g.fillRect(0,0,YS,YS);g.globalCompositeOperation='lighter';g.lineJoin='round';g.lineCap='round';
  const shape=p=>{g.beginPath();p.forEach((q,i)=>g[i?'lineTo':'moveTo'](X(q[0]),Z(q[1])));g.closePath();},parts=[H.foot[1],...H.decks.map(r=>[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]])];
  // crushed stone along the walls, then a walk from the patio that turns to a path across the meadow
  const solo=cv(YS,YS,()=>{}).getContext('2d'),lay=(col,draw,blur=0)=>{solo.setTransform(1,0,0,1,0,0);solo.globalCompositeOperation='source-over';solo.filter='none';solo.fillStyle='#000';solo.fillRect(0,0,YS,YS);solo.fillStyle=solo.strokeStyle=col;solo.lineJoin=solo.lineCap='round';draw(solo);g.filter=blur?`blur(${blur*k}px)`:'none';g.drawImage(solo.canvas,0,0);g.filter='none';};
  const on=(c,p)=>{c.beginPath();p.forEach((q,i)=>c[i?'lineTo':'moveTo'](X(q[0]),Z(q[1])));c.closePath();},pt=H.decks[0],pz=pt?(pt[1]+pt[3])/2:H.D*.7,px=pt?pt[0]:0;
  lay('#f00',c=>{c.lineWidth=4.4*k;for(const p of parts){on(c,p);c.fill();c.stroke();}c.lineWidth=5.4*k;c.beginPath();c.moveTo(X(px-13),Z(pz));c.bezierCurveTo(X(px-30),Z(pz),X(px-36),Z(pz+16),X(px-46),Z(pz+34));c.stroke();const e=c.createLinearGradient(X(px-46),Z(pz+34),X(px-62),Z(pz+62));e.addColorStop(0,'#f00');e.addColorStop(1,'#000');c.strokeStyle=e;c.lineWidth=5*k;c.beginPath();c.moveTo(X(px-46),Z(pz+34));c.lineTo(X(px-62),Z(pz+62));c.stroke();},.25);
  lay('#0f0',c=>{c.fillRect(X(px-14),Z(pz-2.6),14.2*k,5.2*k);const b=H.decks[H.decks.length-1];if(b&&b!==pt&&b[2]>H.W*.6)c.fillRect(X(b[2]-.2),Z((b[1]+b[3])/2-2.2),4.2*k,4.4*k);});
  lay('#00f',c=>{for(const p of parts){on(c,p);c.fill();}},1.5);
  g.globalCompositeOperation='source-over';yardT.needsUpdate=true;
  const s=cv(256,256,(q,w,h)=>q.drawImage(yardC,0,0,w,h)).getContext('2d').getImageData(0,0,256,256).data;yardPx=(x,z)=>{const i=Math.floor((x-CX+PAD)/(PAD*2)*256),j=Math.floor((z-CZ+PAD)/(PAD*2)*256);if(i<0||j<0||i>255||j>255)return 0;const q=(j*256+i)*4;return Math.max(s[q],s[q+1],s[q+2]*.8)/255;};}
function setGround(hole){const s=new T.Shape(),N=NS/2;for(let i=0;i<N;i++){const a=i/N*Math.PI*2;s[i?'lineTo':'moveTo'](CX+Math.cos(a)*(PAD+.4),-CZ+Math.sin(a)*(PAD+.4));}s.closePath();if(hole)s.holes.push(new T.Path(hole.map(p=>new T.Vector2(p[0],-p[1]))));ground.geometry.dispose();ground.geometry=new T.ShapeGeometry(s);}

/* ---------- trees up close: every branch is a leafy card ---------- */
function plant(){const o={p:[],n:[],u:[],a:[],i:[]};let k=0;return {o,
  // a strip along a path: pts [[x,y,z,halfWidthVec,ao]...], u range
  strip(pts,u0,u1,nrm){const s=k;pts.forEach((q,i)=>{const v=i/(pts.length-1);for(const e of [-1,1]){o.p.push(q[0]+q[3][0]*e,q[1]+q[3][1]*e,q[2]+q[3][2]*e);const n=nrm(q,e);o.n.push(...n);o.u.push(e<0?u0:u1,v);o.a.push(q[4]);k++;}if(i<pts.length-1){const b=s+i*2;o.i.push(b,b+1,b+2,b+1,b+3,b+2);}});},
  tube(pts,seg,vs){const s=k;pts.forEach((q,i)=>{for(let j=0;j<=seg;j++){const a=j/seg*Math.PI*2,c=Math.cos(a),d=Math.sin(a);o.p.push(q[0]+c*q[3],q[1],q[2]+d*q[3]);o.n.push(c,.1,d);o.u.push(.78+.2*j/seg,q[1]/vs);o.a.push(q[4]);k++;}if(i<pts.length-1)for(let j=0;j<seg;j++){const b=s+i*(seg+1)+j;o.i.push(b,b+seg+1,b+1,b+1,b+seg+1,b+seg+2);}});},
  geo(){const g=new T.BufferGeometry();for(const [n,q,c] of [['position',o.p,3],['normal',o.n,3],['uv',o.u,2],['ao',o.a,1]])g.setAttribute(n,new T.Float32BufferAttribute(q,c));g.setIndex(o.i);return g;}};}
const norm=v=>{const l=Math.hypot(...v)||1;return v.map(q=>q/l);};
function conifer(o){const t=plant(),{H,R,low,levels,per,rise,droop}=o,lean=rnd(-.012,.012);
  t.tube([[0,-1.5,0,H*.0125,.5],[0,H*.3,0,H*.0095,.55],[0,H*.72,0,H*.0045,.6],[0,H*.97,0,H*.0008,.8]],6,14);
  for(let l=0;l<levels;l++){const f=l/(levels-1),y=H*(low+(1-low)*Math.pow(f,.92)*.985),prof=Math.pow(1-f,.82)*(1-.35*Math.pow(1-Math.min(1,f/.14),2)),n=Math.max(4,Math.round(per*(1-.35*f)));
    for(let b=0;b<n;b++){const a=(b+rnd(-.35,.35))/n*6.283+l*2.4,len=Math.max(H*.014,R*prof*rnd(.6,1.16)),ca=Math.cos(a),sa=Math.sin(a),up=rise+(f-.4)*.75+rnd(-.12,.12),w=Math.max(H*.010,len*rnd(.24,.34)),y0=y+rnd(-.5,.5)*H/levels;
      const at=s=>[ca*len*s,y0+len*(up*s-droop*(1-f*.7)*s*s),sa*len*s],side=[-sa,0,ca];
      for(const roll of [-.55,.55,1.57]){const c=Math.cos(roll),d=Math.sin(roll)*(roll>1?.72:1),hw=[side[0]*w*c,-w*Math.abs(d)*(roll>1?1:.4)*(roll>1?1:Math.sign(roll)),side[2]*w*c];
        t.strip([0,.5,1].map(s=>{const p=at(s);if(roll>1)p[1]-=w*.35;return [p[0],p[1],p[2],hw,(.30+.70*Math.pow(s,.8))*(.72+.28*f)];}),0,.75,(q,e)=>norm([ca*.8+side[0]*e*.35*c,.62+(roll>1?e*-.25:0)+.3*f,sa*.8+side[2]*e*.35*c]));}}}
  t.strip([[0,H*.95,0,[H*.008,0,0],.9],[0,H*1.015,0,[H*.004,0,0],1]],0,.75,()=>[0,1,0]);t.strip([[0,H*.95,0,[0,0,H*.008],.9],[0,H*1.015,0,[0,0,H*.004],1]],0,.75,()=>[0,1,0]);
  const g=t.geo();g.userData={H,R};return g;}
function aspen(o){const t=plant(),{H,R}=o,bend=[rnd(-1.2,1.2),rnd(-1.2,1.2)],ax=y=>{const f=y/H;return [bend[0]*f*f,bend[1]*f*f];};
  t.tube([0,.25,.5,.75,.98].map((f,i)=>{const [x,z]=ax(f*H);return [x,f*H-(i?0:1),z,H*(.0125-.0105*f),.95];}),7,7);
  for(let i=0;i<o.cards;i++){const f=.30+.72*Math.pow(rand(),.8),a=rand()*6.283,prof=Math.sin(Math.PI*Math.min(1,(f-.22)/.86))**.6,r=R*prof*Math.sqrt(rnd(.08,1)),[bx,bz]=ax(f*H),x=bx+Math.cos(a)*r,z=bz+Math.sin(a)*r,y=f*H+rnd(-1,1),s=rnd(1.3,2.3),q=rand()*6.283,ti=rnd(-.8,.8);
    const u=[Math.cos(q)*s,Math.sin(ti)*s*.5,Math.sin(q)*s],v=[-Math.sin(q)*Math.sin(ti)*s,Math.cos(ti)*s,Math.cos(q)*Math.sin(ti)*s],n=norm([x-bx,(f-.55)*H*.35+1.2,z-bz]);
    t.strip([[x-v[0],y-v[1],z-v[2],u,.55+.45*r/R],[x+v[0],y+v[1],z+v[2],u,.68+.32*Math.max(r/R,f)]],0,.75,()=>n);}
  const g=t.geo();g.userData={H,R};return g;}
function shrub(o){const t=plant(),{H,R}=o;for(let i=0;i<o.cards;i++){const a=rand()*6.283,e=Math.pow(rand(),.7),r=R*Math.sqrt(rand())*Math.sqrt(1-e*e*.8),x=Math.cos(a)*r,z=Math.sin(a)*r,y=H*e*.72+H*.1,s=H*rnd(.24,.42),q=rand()*6.283,n=norm([x/R,.35+e,z/R]);
    t.strip([[x,y-s*.7,z,[Math.cos(q)*s,0,Math.sin(q)*s],.4+.35*e],[x+Math.cos(a)*s*.4,y+s*.7,z+Math.sin(a)*s*.4,[Math.cos(q)*s,0,Math.sin(q)*s],.7+.3*e]],0,.75,()=>n);}return t.geo();}

/* leaf pictures: the left three quarters hold a spray of foliage on clear, the right quarter is bark */
const leafTex=c=>{const t=canvasTex(c,{premultiplyAlpha:true,wrapS:T.ClampToEdgeWrapping});return t;};
const barkOn=(g,w,h,base,mark)=>{const x0=w*.76;g.fillStyle=base;g.fillRect(x0,0,w-x0,h);mark(x0,w-x0);};
const needles=leafTex(cv(512,512,(g,w,h)=>{g.lineCap='round';const cx=192,Y=t=>h-4-t*(h-14);
  const spray=(x,y,a,len,lay)=>{const n=Math.ceil(len/3.1),bend=rnd(-.25,.25);let px=x,py=y;for(let i=1;i<=n;i++){const t=i/n,q0=a+bend*t,ox=px,oy=py;px+=Math.cos(q0)*len/n;py+=Math.sin(q0)*len/n;g.strokeStyle='rgba(78,64,46,.85)';g.lineWidth=2.2-1.2*t;g.beginPath();g.moveTo(ox,oy);g.lineTo(px,py);g.stroke();
    for(const s of [-1,1]){const q=q0+s*rnd(.35,1.0),l=rnd(6,12.5)*(1-.3*t),L=19+15*t+rnd(-6,7)+lay*4;g.strokeStyle=`hsl(${rnd(76,112)},${rnd(17,29)}%,${L}%)`;g.lineWidth=rnd(1.2,2);g.beginPath();g.moveTo(px,py);g.lineTo(px+Math.cos(q)*l,py+Math.sin(q)*l);g.stroke();}}};
  for(const lay of [0,1])for(let i=0;i<16;i++){const t=.02+.9*i/16+rnd(-.02,.02),reach=172*Math.pow(Math.sin(Math.PI*Math.min(1,.2+t*.8)),.8)*(1-.35*t)*rnd(.55,1.1);for(const s of [-1,1]){const a=-Math.PI/2+s*rnd(.5,.92);spray(cx,Y(t),a,reach*rnd(.75,1.05),lay);if(rand()<.6)spray(cx+Math.cos(a)*reach*.4,Y(t)+Math.sin(a)*reach*.4,a-s*rnd(.35,.6),reach*rnd(.35,.55),lay);}}
  spray(cx,Y(0),-Math.PI/2,h-20,1);
  barkOn(g,w,h,'#65533f',(x,bw)=>{for(let i=0;i<900;i++){g.fillStyle=rand()<.5?'rgba(24,18,13,.4)':'rgba(160,138,116,.3)';g.fillRect(x+rand()*bw,rand()*h,rnd(2,7),rnd(6,34));}});}));
const leaves=(hue,sat,lit,size,bark)=>leafTex(cv(512,512,(g,w,h)=>{const cx=192,cy=256;g.strokeStyle='rgba(96,84,66,.9)';for(let i=0;i<9;i++){g.lineWidth=2;g.beginPath();g.moveTo(cx,h-60);g.quadraticCurveTo(cx+rnd(-60,60),cy+40,cx+rnd(-150,150),rnd(60,300));g.stroke();}
  for(let i=0;i<360;i++){const a=rand()*6.28,r=172*Math.pow(rand(),.62),x=cx+Math.cos(a)*r*.98,y=cy+Math.sin(a)*r*1.28,t=i/360,s=size*rnd(.7,1.25);g.save();g.translate(x,y);g.rotate(rand()*6.28);g.fillStyle=`hsl(${rnd(...hue)},${rnd(...sat)}%,${lit[0]+(lit[1]-lit[0])*t+rnd(-5,5)}%)`;g.beginPath();g.moveTo(-s,0);g.quadraticCurveTo(-s*.2,-s*.9,s,0);g.quadraticCurveTo(-s*.2,s*.9,-s,0);g.fill();g.restore();}
  barkOn(g,w,h,bark?'#d9d5c8':'#6a5b49',(x,bw)=>{if(bark)for(let i=0;i<46;i++){g.fillStyle=`rgba(38,34,30,${rnd(.35,.9)})`;g.beginPath();g.ellipse(x+rand()*bw,rand()*h,rnd(5,24),rnd(1.5,6),0,0,6.3);g.fill();}});}));
const TREE_V=`#include <common>
#include <shadowmap_pars_vertex>
attribute float ao;uniform vec4 clearTo;varying vec2 vU;varying float vA,vFade;varying vec3 vN,vW,vP,vTint;
void main(){mat4 m=modelMatrix;vTint=vec3(1.);
#ifdef USE_INSTANCING
 m=modelMatrix*instanceMatrix;
#endif
#ifdef USE_INSTANCING_COLOR
 vTint=instanceColor;
#endif
 vU=uv;vA=ao;{vec2 c=cameraPosition.xz,b=(m*vec4(0.,0.,0.,1.)).xz-c,t=clearTo.xz-c;float l=max(length(t),.1),e=dot(b,t)/l,f=abs(b.x*t.y-b.y*t.x)/l;vFade=1.-clearTo.w*step(6.,TALL)*smoothstep(-14.,-4.,e)*smoothstep(l-14.,l-26.,e)*smoothstep(30.,20.,f);}vec4 worldPosition=m*vec4(position,1.);vW=worldPosition.xyz;vN=normalize(mat3(m)*normal);vec3 transformedNormal=normalMatrix*vN;vec4 mv=viewMatrix*worldPosition;vP=-mv.xyz;gl_Position=projectionMatrix*mv;
#include <shadowmap_vertex>
}`;
const CUT=`vec4 cut(sampler2D t,vec2 u){vec4 c=texture2D(t,u);vec2 px=u*512.;float mip=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));float a=c.a*(1.25+mip*.32);float w=max(fwidth(a),.0001);c.rgb/=max(c.a,.003);c.a=clamp((a-.45)/w+.5,0.,1.);return c;}\n`;
const treeMat=(map,glow,tall)=>near({defines:{TALL:tall?'9.':'1.'},side:T.DoubleSide,...SOFT,uniforms:{map:{value:map}},vertexShader:TREE_V,
  fragmentShader:SHADOW+LIGHT+CUT+`uniform sampler2D map;varying vec2 vU;varying float vA,vFade;varying vec3 vN,vW,vP,vTint;void main(){vec4 t=cut(map,vU);t.a*=vFade;if(t.a<.04)discard;bool leaf=vU.x<.755;vec3 c=t.rgb*(leaf?vTint:vec3(1.));vec3 n=normalize(vN);float sh=sunShade();
    vec3 o=lit(c,n,sh)*vA;if(leaf){float b=max(dot(normalize(cameraPosition-vW),-sunDir),0.);o+=c*sunCol*vA*sh*(${glow.toFixed(2)}*(.35+b));}o+=lamps(c,normalize((viewMatrix*vec4(n,0.)).xyz),vP)*vA;gl_FragColor=vec4(air(o,vW),t.a);}`});
const cutDepth=map=>new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map,alphaTest:.45,side:T.DoubleSide});
const kinds={fir:{geo:[conifer({H:58,R:10.2,low:.05,levels:touch?26:34,per:8,rise:.10,droop:.46}),conifer({H:66,R:8.8,low:.08,levels:touch?28:38,per:8,rise:-.02,droop:.34}),conifer({H:62,R:7.6,low:.24,levels:touch?22:29,per:7,rise:.08,droop:.42})],map:needles,mat:treeMat(needles,.12,true)},
  aspen:{geo:[aspen({H:34,R:6.4,cards:touch?170:260}),aspen({H:29,R:5.6,cards:touch?150:220})],map:leaves([74,96],[34,50],[24,50],9,true)},
  sage:{geo:[shrub({H:2.3,R:1.7,cards:46})],map:leaves([72,100],[10,20],[34,58],10,false)},
  bush:{geo:[shrub({H:3.2,R:2.2,cards:52})],map:leaves([84,104],[26,40],[24,46],11,false)}};
for(const k of ['aspen','sage','bush'])kinds[k].mat=treeMat(kinds[k].map,k==='aspen'?.34:.14,k==='aspen');
const m4=(x,y,z,s,r,sy=s)=>new T.Matrix4().compose(V3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(0,r,0)),V3(s,sy,s));

/* ---------- the forest: flat pictures of the same trees, turned to the camera, standing where the aerial photo shows trees ---------- */
const CELLS=6,CW=touch?192:256,CH=touch?384:512,VW=24,VH=70;
const sheet=n=>new T.WebGLRenderTarget(CW*CELLS,CH,{samples:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,anisotropy:4});
const shot=[sheet(),sheet()];
{const cam=new T.OrthographicCamera(-VW/2,VW/2,VH-1,-1,1,200),sc=new T.Scene(),was=[renderer.getRenderTarget(),renderer.getClearColor(new T.Color()),renderer.getClearAlpha(),renderer.shadowMap.enabled];cam.position.set(0,0,90);renderer.setClearColor(0,0);
  shot.forEach((rt,mode)=>{const mat=new T.ShaderMaterial({side:T.DoubleSide,extensions:{derivatives:true},uniforms:{map:{value:needles}},vertexShader:'attribute float ao;varying vec2 vU;varying float vA;varying vec3 vN;void main(){vU=uv;vA=ao;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:CUT+`uniform sampler2D map;varying vec2 vU;varying float vA;varying vec3 vN;void main(){vec4 t=cut(map,vU);if(t.a<.5)discard;gl_FragColor=vec4(${mode?'normalize(vN)*.5+.5':'t.rgb*vA'},1.);}`});
    renderer.setRenderTarget(rt);renderer.autoClear=false;renderer.clear();
    for(let i=0;i<CELLS;i++){const m=new T.Mesh(kinds.fir.geo[i%3],mat);m.rotation.y=i*1.7;sc.add(m);rt.viewport.set(i*CW,0,CW,CH);rt.scissorTest=true;rt.scissor.set(i*CW,0,CW,CH);renderer.setRenderTarget(rt);renderer.render(sc,cam);sc.remove(m);}
    rt.viewport.set(0,0,CW*CELLS,CH);rt.scissorTest=false;mat.dispose();});
  renderer.autoClear=true;renderer.setRenderTarget(was[0]);renderer.setClearColor(was[1],was[2]);}
const [ta,tr,ts]=L.trees.split('|').map(bytes),TA=new Uint16Array(ta.buffer),TR=new Uint16Array(tr.buffer),NT=Math.floor(ts.length*(touch?.6:1)),spots=[];
const forestM=new T.ShaderMaterial({...SOFT,uniforms:Object.assign({col:{value:shot[0].texture},nor:{value:shot[1].texture}},U),
  vertexShader:`attribute vec4 spot;varying vec2 vU;varying vec3 vW,vR,vF;varying vec4 vI;
  void main(){vec4 b=modelMatrix*vec4(spot.xyz,1.);vec3 v=cameraPosition-b.xyz;vec3 f=normalize(vec3(v.x,0.,v.z));vec3 r=vec3(f.z,0.,-f.x);float id=fract(spot.x*.137+spot.z*.071),s=spot.w,down=clamp(v.y/length(v),0.,1.);
   vec3 up=normalize(vec3(0.,1.,0.)-f*down*.45);vec3 w=b.xyz+r*position.x*${VW.toFixed(1)}*s*(.9+.3*fract(id*7.3))*(fract(id*31.)>.5?1.:-1.)+up*(position.y*${VH.toFixed(1)}-1.6)*s;
   vU=vec2((floor(id*5.999)+position.x+.5)/6.,position.y);vW=w;vR=r*(fract(id*31.)>.5?1.:-1.);vF=f;vI=vec4(id,fract(id*17.),position.y,s);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  fragmentShader:LIGHT+`uniform sampler2D col,nor;varying vec2 vU;varying vec3 vW,vR,vF;varying vec4 vI;void main(){vec4 t=texture2D(col,vU);vec2 px=vU*vec2(${(CW*CELLS).toFixed(1)},${CH.toFixed(1)});float mip=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));
    float a=t.a*(1.+mip*.28);float w=max(fwidth(a),.0001);float cov=clamp((a-.42)/w+.5,0.,1.);if(cov<.05)discard;vec3 c=t.rgb/max(t.a,.01),n=texture2D(nor,vU).rgb/max(t.a,.01)*2.-1.;
    c*=mix(vec3(.84,.92,.92),vec3(1.24,1.12,.86),vI.y)*(.72+.42*vI.z)*1.12;n=normalize(vR*n.x+vec3(0.,1.,0.)*n.y+vF*n.z);gl_FragColor=vec4(air(lit(c,n,1.),vW),cov);}`});
{const g=new T.InstancedBufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.5,0,0,.5,0,0,.5,1,0,-.5,1,0],3));g.setIndex([0,1,2,0,2,3]);const q=new Float32Array(NT*4);
  for(let i=0;i<NT;i++){const a=TA[i]/65536,k=TR[i]/65536*NR,r=RG[Math.floor(k)]+(RG[Math.min(NR-1,Math.floor(k)+1)]-RG[Math.floor(k)])*(k%1),s=ts[i]/80,x=Math.sin(a*6.28318)*r,z=-Math.cos(a*6.28318)*r,y=heightRing(a,k);q.set([x,y-.6,z,s],i*4);if(r<1500)spots.push([x,z,s*62]);}
  g.setAttribute('spot',new T.InstancedBufferAttribute(q,4));g.instanceCount=NT;const m=new T.Mesh(g,forestM);m.frustumCulled=false;world.add(m);}

/* ---------- what stands near the house ---------- */
// [kind, x, z, scale]. These are staged: the PDFs do not show a planting plan
const PLANTS=[['fir',92,-40,.92],['fir',108,-22,.74],['fir',80,-62,1.06],['fir',122,-52,1.1],['fir',60,-84,.98],['fir',38,-98,1.12],['fir',146,-8,1],['fir',118,30,.86],['fir',134,58,1.05],['fir',104,84,.95],['fir',72,112,1.02],
  ['fir',-52,-72,1.02],['fir',-78,-48,.86],['fir',-30,-104,1.1],['fir',-112,-30,1.12],['fir',170,-60,1.1],['fir',176,34,1.15],['fir',-150,-76,1.1],['fir',20,150,1.06],['fir',-168,20,1.08],['fir',150,110,1.1],['fir',-20,-150,1.05],['fir',92,-128,1.12],['fir',-128,122,1.05],
  ['aspen',74,-22,1],['aspen',80,-16,.82],['aspen',71,-13,.9],['aspen',70,52,1.02],['aspen',77,57,.86],['aspen',66,60,.92],['aspen',-28,-20,.98],['aspen',-34,-14,.84],['aspen',-24,-28,.9]];
const yard=new T.Group();scene.add(yard);const solids=[],nearTrees=[];
const rockG=[0,1,2].map(()=>{const g=new T.IcosahedronGeometry(1,3),p=g.attributes.position,w=[1,2,3].map(()=>[rnd(1.2,3),rnd(1.2,3),rnd(1.2,3),rand()*6]);for(let i=0;i<p.count;i++){const v=V3(p.getX(i),p.getY(i),p.getZ(i));let d=1;w.forEach((q,k)=>{d+=.13/(k+1)*Math.sin(v.x*q[0]*(k+1)+q[3])*Math.cos(v.z*q[1]*(k+1)+v.y*q[2]+q[3]);});for(const c of [[.7,.5,.5],[-.6,.2,.75],[.1,-.3,-.95],[-.8,.5,-.3]]){const e=v.x*c[0]+v.y*c[1]+v.z*c[2];if(e>.74)d*=.74/e;}v.multiplyScalar(d);p.setXYZ(i,v.x*1.15,v.y*.72,v.z);}g.computeVertexNormals();return g;});
const stoneT=canvasTex(cv(256,256,(g,w,h)=>{g.fillStyle='#8f877b';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){g.fillStyle=`hsla(${rnd(24,46)},${rnd(4,16)}%,${rnd(28,72)}%,.22)`;g.beginPath();g.ellipse(rand()*w,rand()*h,rnd(1,15),rnd(1,6),rnd(-.5,.5),0,6.3);g.fill();}}));
const rockM=near({uniforms:{map:{value:stoneT}},vertexShader:TREE_V.replace('attribute float ao;','').replace(/TALL/,'1.').replace('vA=ao;','vA=.62+.38*smoothstep(-.5,.5,position.y);'),fragmentShader:SHADOW+LIGHT+`uniform sampler2D map;varying float vA;varying vec3 vN,vW,vP;void main(){vec3 n=normalize(vN),b=abs(n);vec3 c=texture2D(map,(b.y>max(b.x,b.z)?vW.xz:(b.x>b.z?vW.zy:vW.xy))/3.).rgb;vec3 o=lit(c,n,sunShade())*vA+lamps(c,normalize((viewMatrix*vec4(n,0.)).xyz),vP);gl_FragColor=vec4(air(o,vW),1.);}`});
const bladeT=leafTex(cv(512,256,(g,w,h)=>{g.lineCap='round';for(let i=0;i<150;i++){const t=i/150,x=w*(.5+(rand()-.5)*.80),l=h*(.35+.6*Math.pow(rand(),.8))*(1-.55*Math.pow(Math.abs(x/w-.5)*2.2,2)),d=rnd(-1,1)*l*.42,dry=rand()<.3,n=8,L=58+t*24+rnd(-8,8);let px=x,py=h+2;for(let k=1;k<=n;k++){const f=k/n,qx=x+d*f*f,qy=h-l*f*(1-.12*f*Math.abs(d/l));g.strokeStyle=dry?`hsl(${rnd(42,52)},${rnd(16,26)}%,${L*(.78+.3*f)}%)`:`hsl(${rnd(66,86)},${rnd(6,18)}%,${L*(.70+.32*f)}%)`;g.lineWidth=(1-f*.8)*rnd(3,4.6);g.beginPath();g.moveTo(px,py);g.lineTo(qx,qy);g.stroke();px=qx;py=qy;}}}));
const tuftG=(()=>{const p=[],u=[],ix=[];for(let i=0;i<3;i++){const a=i*2.094+.2,c=Math.cos(a)*.86,d=Math.sin(a)*.86,k=i*4,o=.16,l=.62;p.push(-c+d*o,0,-d-c*o,c+d*o,0,d-c*o,c*1.12+d*l,1,d*1.12-c*l,-c*1.12+d*l,1,-d*1.12-c*l);u.push(0,0,1,0,1,1,0,1);ix.push(k,k+1,k+2,k,k+2,k+3);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);return g;})();
const grassM=near({side:T.DoubleSide,...SOFT,uniforms:{map:{value:bladeT},blot:{value:blot}},vertexShader:`#include <common>
#include <shadowmap_pars_vertex>
varying vec2 vU;varying float vK;varying vec3 vW,vP,vTint;void main(){mat4 m=modelMatrix*instanceMatrix;float d=length((m*vec4(0.,0.,0.,1.)).xyz-cameraPosition),k=smoothstep(170.,60.,d);vec3 q=position;q.y*=k;vU=uv;vK=k;
 vTint=instanceColor;vec4 worldPosition=m*vec4(q,1.);vW=worldPosition.xyz;vec3 transformedNormal=normalMatrix*vec3(0.,1.,0.);vec4 mv=viewMatrix*worldPosition;vP=-mv.xyz;gl_Position=projectionMatrix*mv;if(k<=0.)gl_Position=vec4(2.,2.,2.,1.);
#include <shadowmap_vertex>
}`,fragmentShader:SHADOW+LIGHT+TONE+`uniform sampler2D map;varying vec2 vU;varying float vK;varying vec3 vW,vP,vTint;void main(){vec4 t=texture2D(map,vU);vec2 px=vU*vec2(512.,256.);float mip=max(0.,.5*log2(max(dot(dFdx(px),dFdx(px)),dot(dFdy(px),dFdy(px)))));float a=t.a*(1.+mip*.35),w=max(fwidth(a),.0001),cov=clamp((a-.4)/w+.5,0.,1.);if(cov<.05)discard;
 vec3 c=tone(${GRASS},vW.xz,0.)*t.rgb/max(t.a,.01)*1.44*vTint*mix(.66,1.08,smoothstep(0.,.7,vU.y));vec3 n=vec3(0.,1.,0.);float sh=sunShade();vec3 o=lit(c,n,sh)+c*sunCol*sh*.10*vU.y+lamps(c,normalize((viewMatrix*vec4(n,0.)).xyz),vP);gl_FragColor=vec4(air(o,vW),cov);}`});
const dark=new T.ShaderMaterial({uniforms:{opacity:{value:.4},clearTo:U.clearTo,map:{value:canvasTex(cv(128,256,(g,w,h)=>{const d=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=1-y/h,k=Math.abs(x/w-.5)*2,e=t<.1?.10:.86*(1-(t-.1)/.9)+.03,soft=.06+.30*t,a=clamp((e-k)/soft+.5,0,1)*(1-t*.35);d.data[(y*w+x)*4+3]=255*a*Math.min(1,(1-t)*12)*Math.min(1,t*30);}g.putImageData(d,0,0);}),{wrapS:T.ClampToEdgeWrapping,wrapT:T.ClampToEdgeWrapping})}},side:T.DoubleSide,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8,
  vertexShader:'attribute vec2 foot;uniform vec4 clearTo;varying vec2 vU;varying float vF;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vec2 c=cameraPosition.xz,b=(modelMatrix*vec4(foot.x,0.,foot.y,1.)).xz-c,t=clearTo.xz-c;float l=max(length(t),.1),e=dot(b,t)/l,f=abs(b.x*t.y-b.y*t.x)/l;vF=(1.-clearTo.w*smoothstep(-14.,-4.,e)*smoothstep(l-14.,l-26.,e)*smoothstep(30.,20.,f))*exp(-length(w.xyz-cameraPosition)/2600.);gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'uniform sampler2D map;uniform float opacity;varying vec2 vU;varying float vF;void main(){gl_FragColor=vec4(.02,.03,.04,texture2D(map,vU).a*opacity*vF);}'});
let shadowMesh=null,turn=0,lastH=null,eve=false;
const toLocal=(x,z)=>{const c=Math.cos(turn),s=Math.sin(turn),X=x-CX,Z=z-CZ;return [X*c-Z*s,X*s+Z*c];},heightAt=(x,z)=>heightLocal(...toLocal(x,z));
function layShadows(){if(shadowMesh){all.remove(shadowMesh);shadowMesh.geometry.dispose();}
  const d=U.sunDir.value,l=Math.hypot(d.x,d.z),dx=-d.x/l,dz=-d.z/l,run=Math.min(2.4,l/d.y),p=[],u=[],ix=[],ft=[],c=Math.cos(turn),s=Math.sin(turn),list=[...spots.map(([x,z,h])=>[x*c+z*s,-x*s+z*c,h]),...nearTrees.map(([x,z,h])=>[x-CX,z-CZ,h])];
  for(const [x,z,h] of list){const w=h*.19,k=p.length/3,n=4;for(let i=0;i<=n;i++)for(const e of [-1,1]){const t=i/n*h*run-h*.04,X=x+dx*t-dz*w*e,Z=z+dz*t+dx*w*e;p.push(X,heightLocal(X*c-Z*s,X*s+Z*c)+.35+Math.hypot(X,Z)*.0012,Z);u.push(e*.5+.5,.01+.98*i/n);ft.push(x,z);if(i<n&&e<0){const q=k+i*2;ix.push(q,q+1,q+2,q+1,q+3,q+2);}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setAttribute('foot',new T.Float32BufferAttribute(ft,2));g.setIndex(ix);shadowMesh=new T.Mesh(g,dark);shadowMesh.frustumCulled=false;all.add(shadowMesh);}
function plantYard(H){yard.traverse(o=>{if(o.isInstancedMesh)o.dispose();});yard.clear();solids.length=nearTrees.length=0;seed=977;const lots=new Map(),col=new T.Color(),put=(key,geo,mat,m,c,depth,cast=true)=>{let q=lots.get(key);if(!q)lots.set(key,q={geo,mat,depth,cast,m:[],c:[]});q.m.push(m);q.c.push(c);};
  const free=(x,z,r)=>{for(let i=0;i<8;i++)if(yardPx(x+Math.cos(i*.785)*r,z+Math.sin(i*.785)*r)>.15)return false;return yardPx(x,z)<.15;};
  PLANTS.forEach(([k,x,z,s],i)=>{const q=kinds[k],n=(i*7)%q.geo.length,g=q.geo[n];if(k!=='fir'&&!free(x,z,5))return;const y=heightAt(x,z),b=rnd(.88,1.14),close=Math.hypot(x-CX,z-CZ)<62;put(k+n+(close?'c':''),g,q.mat,m4(x,y-.2,z,s*rnd(.95,1.08),rand()*6.28,s),new T.Color(b*rnd(.94,1.1),b,b*rnd(.82,1)),q.map,close);solids.push([x,z,k==='fir'?1.6*s:.7]);if(!close)nearTrees.push([x,z,g.userData.H*s]);});
  // low planting and stones in and along the crushed stone border, clear of doors and the walk
  const door=(x,z)=>H.doors.some(d=>Math.hypot(d.x-x,d.z-z)<5)||(H.decks[0]&&x<H.decks[0][0]+1&&Math.abs(z-(H.decks[0][1]+H.decks[0][3])/2)<5),edge=[];
  for(let i=0;i<900&&edge.length<40;i++){const x=rnd(-16,H.W+10),z=rnd(-8,H.D+8),v=yardPx(x,z);if(v>.3&&v<.95&&!H.levels(x,z).some(l=>l[0]>0)&&free0(x,z)&&!door(x,z)&&edge.every(e=>Math.hypot(e[0]-x,e[1]-z)>3.4))edge.push([x,z]);}
  function free0(x,z){return !H.levels(x+1.3,z).some(l=>l[0]>0)&&!H.levels(x-1.3,z).some(l=>l[0]>0)&&!H.levels(x,z+1.3).some(l=>l[0]>0)&&!H.levels(x,z-1.3).some(l=>l[0]>0);}
  edge.forEach(([x,z],i)=>{if(i%4===3){const s=rnd(.7,1.35);put('rock'+i%3,rockG[i%3],rockM,m4(x,s*.22,z,s,rand()*6.28),new T.Color(1,1,1));if(s>1)solids.push([x,z,s*.8]);}else{const k=i%2?'sage':'bush',s=k==='sage'?rnd(.7,1.15):rnd(.55,.95);put(k,kinds[k].geo[0],kinds[k].mat,m4(x,-.05,z,s,rand()*6.28),new T.Color(rnd(.9,1.1),1,rnd(.85,1.05)),kinds[k].map);}});
  for(let i=0;i<34;i++){const a=rand()*6.283,r=rnd(46,150),x=CX+Math.cos(a)*r,z=CZ+Math.sin(a)*r;if(r<PAD&&!free(x,z,3))continue;const y=heightAt(x,z);const cs=r<62,ck=cs?'':'f';if(i%5===4){const s=rnd(1,2.6);put('rock'+i%3+ck,rockG[i%3],rockM,m4(x,y+s*.12,z,s,rand()*6.28),new T.Color(1,1,1),null,cs);solids.push([x,z,s*.95]);}else put('sage'+ck,kinds.sage.geo[0],kinds.sage.mat,m4(x,y-.1,z,rnd(.8,1.5),rand()*6.28),new T.Color(rnd(.9,1.1),1,rnd(.9,1.1)),kinds.sage.map,cs);}
  const N=touch?10000:32000;for(let i=0;i<N;i++){const a=rand()*6.283,r=9+122*Math.pow(rand(),.64),x=CX+Math.cos(a)*r,z=CZ+Math.sin(a)*r;if(r<PAD&&yardPx(x,z)>.12)continue;const patch=.5+.5*Math.sin(x*.11+Math.sin(z*.07)*2)*Math.cos(z*.13+x*.03),b=rnd(.88,1.13);
    put('tuft',tuftG,grassM,m4(x,heightAt(x,z)-.04,z,rnd(.42,.95),rand()*6.28,rnd(.32,.72)*(.65+.75*patch)),new T.Color(b*rnd(.96,1.08),b,b*rnd(.9,1.04)),null,false);}
  for(const q of lots.values()){const im=new T.InstancedMesh(q.geo,q.mat,q.m.length);q.m.forEach((m,i)=>{im.setMatrixAt(i,m);im.setColorAt(i,q.c[i]);});im.frustumCulled=false;im.castShadow=q.cast;im.receiveShadow=true;if(q.depth)im.customDepthMaterial=cutDepth(q.depth);yard.add(im);}}

/* ---------- sky ---------- */
const skyRT=[0,1].map(()=>new T.WebGLRenderTarget(touch?1536:3072,touch?384:768,{generateMipmaps:false,wrapS:T.RepeatWrapping}));let skyFor=[null,null];
const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{sunDir:U.sunDir,eve:{value:0},hor:U.hazeCol,glow:U.glowCol},vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 vU;uniform vec3 sunDir,hor,glow;uniform float eve;
  float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
  float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<7;i++){s+=a*n(p);p=mat2(1.62,1.18,-1.18,1.62)*p+3.1;a*=.5;}return s;}
  float cumulus(vec2 p){float w=fbm(p*.7+7.);return smoothstep(.50,.78,fbm(p+w*.9)*.75+w*.35);}
  void main(){float az=vU.x*6.2831853,el=pow(vU.y,1.6)*1.5708;vec3 d=vec3(cos(az)*cos(el),sin(el),sin(az)*cos(el));float s=max(dot(d,sunDir),0.),low=exp(-d.y*5.5),mid=exp(-d.y*1.7);
   vec3 top=mix(vec3(.20,.38,.66),vec3(.075,.105,.25),eve),m=mix(vec3(.40,.60,.83),vec3(.27,.28,.40),eve);vec3 c=mix(top,m,mid);c=mix(c,mix(hor,glow,pow(s,5.)),low);c+=glow*pow(s,mix(60.,14.,eve))*mix(.20,.28,eve);c+=vec3(1.,.95,.85)*smoothstep(.99955,.99985,s)*mix(1.,.55,eve);
   vec2 p=d.xz/(d.y+.10);float cl=cumulus(p*1.05+vec2(2.3,.7))*smoothstep(.02,.16,d.y)*smoothstep(1.05,.35,d.y),cs=cumulus(p*1.05+vec2(2.3,.7)+sunDir.xz*.16);float ci=smoothstep(.45,.95,fbm(p*vec2(.55,2.1)+11.))*.42*smoothstep(.05,.4,d.y);
   vec3 lightC=mix(vec3(1.,.99,.97),glow*1.02,eve),darkC=mix(vec3(.62,.68,.77),vec3(.27,.25,.36),eve);vec3 cc=mix(lightC,darkC,clamp(cs*.95-.08,0.,1.));c=mix(c,mix(c,lightC,.75),ci);c=mix(c,mix(cc,mix(hor,glow,pow(s,5.)),low*.7),cl*.9);
   c+=(h(gl_FragCoord.xy)-.5)/200.;gl_FragColor=vec4(c,1.);}`}));
const domeM=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{map:{value:null},gain:U.gain},vertexShader:'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
  fragmentShader:'varying vec3 vD;uniform sampler2D map;uniform float gain;void main(){vec3 d=normalize(vD);float el=asin(clamp(d.y,0.,1.))/1.5708,u=atan(d.z,d.x)/6.2831853;vec2 g=vec2(u<0.?u+1.:u,pow(el,1./1.6));gl_FragColor=vec4(textureLod(map,vec2(g.x,clamp(g.y,.001,.999)),0.).rgb*mix(1.,gain,.6),1.);}'});
const dome=new T.Mesh(new T.BoxGeometry(2,2,2,12,12,12),domeM);dome.frustumCulled=false;dome.renderOrder=-5;scene.add(dome);scene.background=null;
function paintSky(i){const key=U.sunDir.value.toArray().map(v=>v.toFixed(3)).join();if(skyFor[i]!==key){skyFor[i]=key;const s=new T.Scene();s.add(quad);quad.frustumCulled=false;quad.material.uniforms.eve.value=i;const w=renderer.getRenderTarget();renderer.setRenderTarget(skyRT[i]);renderer.render(s,new T.Camera());renderer.setRenderTarget(w);}domeM.uniforms.map.value=skyRT[i].texture;}

/* ---------- a picture of the view, for the windows to reflect ---------- */
const lookRT=new T.WebGLCubeRenderTarget(touch?256:512,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),lookCam=new T.CubeCamera(4,120000,lookRT);let lookDue=true;
function takeLook(hide){if(!lookDue||waiting)return false;lookDue=false;const v=hide.map(o=>o.visible);hide.forEach(o=>{o.visible=false;});const y=yard.visible,gn=U.gain.value;U.gain.value=1;lookCam.position.set(CX,9,CZ);lookCam.update(renderer,scene);hide.forEach((o,i)=>{o.visible=v[i];});yard.visible=y;U.gain.value=gn;return true;}

/* ---------- controls for app.js ---------- */
function setLight(e,sunFrom){eve=!!e;const q=e?EVE:DAY;for(const k in q)if(k==='hazeK')U.hazeK.value=q[k];else U[k].value.copy(q[k]);U.sunDir.value.copy(sunFrom).normalize();dark.uniforms.opacity.value=e?.34:.44;paintSky(e?1:0);if(lastH)layShadows();lookDue=true;}
function setHome(H){lastH=H;turn=(FACING[H.home.unit]-90)*Math.PI/180;world.rotation.y=turn;world.updateMatrixWorld(true);drawYard(H);plantYard(H);layShadows();lookDue=true;}
return {ground,setGround,setHome,setLight,takeLook,look:lookRT.texture,solids,heightAt,LIMIT,facing:u=>FACING[u],U,landM,forestM,yard,world,relook(){lookDue=true;},get waiting(){return waiting;}};
};
})();
