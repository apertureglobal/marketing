/* Builds one home, inside and out, from its entry in plans.js. Units are feet: x patio to back, z bedroom side to living side, y up.
   Everything is sorted into liftable pieces: base (basement), f1, f2, roof. A piece owns whatever sits above the ceiling below it. */
(function(){
const T=window.THREE;if(!T)return;
let seed=7;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647,rnd=(a,b)=>a+rand()*(b-a);

/* ---------- materials ---------- */
window.makeKit=function(aniso){
  let kit;const envd=[];
  function cvs(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;return t;}
  const specks=(g,w,h,n,a,fw,fh)=>{g.globalAlpha=a;for(let k=0;k<n;k++){g.fillStyle=rand()<.5?'#000':'#fff';g.fillRect(rand()*w,rand()*h,fw(),fh());}g.globalAlpha=1;};
  const shade=(g,L)=>{g.fillStyle=L>0?`rgba(255,255,255,${L})`:`rgba(0,0,0,${-L})`;};
  const std=(c,o={})=>new T.MeshStandardMaterial(Object.assign({color:c,roughness:.85,metalness:0},o));
  const tex=(t,ftx,fty=ftx,o={})=>{t.repeat.set(1/ftx,1/fty);return std(0xffffff,Object.assign({map:t},o));};
  const memo=new Map(),once=(k,f)=>{if(!memo.has(k))memo.set(k,f());return memo.get(k);};
  // image textures load in the background: a plain tone shows until each one arrives
  const files=new Map();
  function img(name,ft,fty=ft){let f=files.get(name);if(!f){files.set(name,f={list:[],im:new Image()});f.im.onload=()=>{f.ok=true;for(const t of f.list){t.dispose();t.image=f.im;t.needsUpdate=true;}kit.onload&&kit.onload();};const u='tex/'+name+'.webp';fetch(u).then(r=>r.ok?r.blob():Promise.reject()).then(b=>{f.im.src=URL.createObjectURL(b);}).catch(()=>{f.im.src=u;});}
    let t=f.list[0];if(t){t=t.clone();t.repeat.set(1/ft,1/fty);if(f.ok)t.needsUpdate=true;}else{t=cvs(4,4,g=>{g.fillStyle='#dcdcdc';g.fillRect(0,0,4,4);});t.repeat.set(1/ft,1/fty);if(f.ok){t.image=f.im;t.needsUpdate=true;}}
    f.list.push(t);return t;}
  /* maps textures by position, so a box of any size shows them at true size in feet.
     turn: run the pattern the other way, up: run it upright on the sides, sheen: soft glow at glancing angles, room: darken toward floor and ceiling */
  function real(m,o={}){m.customProgramCacheKey=()=>'real'+JSON.stringify(o);m.onBeforeCompile=s=>{
      s.vertexShader=(o.room?'varying float vH;\n':'')+s.vertexShader.replace('#include <uv_vertex>',`{vec4 wp=vec4(position,1.);vec3 wn=normal;
        #ifdef USE_INSTANCING
          wp=instanceMatrix*wp;wn=mat3(instanceMatrix)*wn;
        #endif
        vec3 an=abs(wn);bool lid=an.y>=max(an.x,an.z);vec2 q=lid?wp.xz:(an.x>an.z?wp.zy:wp.xy);${o.up?'if(!lid)q=q.yx;':''}${o.turn?'q=q.yx;':''}
        ${o.long?`
        #ifdef USE_INSTANCING
          {vec3 L=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)),pl=position*L;vec3 am=abs(normal);float o1=fract(dot(instanceMatrix[3].xyz,vec3(.37,.71,.53)))*7.;
          if(L.y>=max(L.x,L.z))q=vec2(pl.y,am.x>.5?pl.z:pl.x);else if(L.x>=L.z)q=vec2(pl.x,am.y>.5?pl.z:pl.y);else q=vec2(pl.z,am.y>.5?pl.x:pl.y);q+=vec2(o1*1.7,o1);}
        #endif`:''}
        #ifdef USE_UV
          vUv=(uvTransform*vec3(q,1.)).xy;
        #endif
        ${o.room?'vH=wp.y;':''}}`);
      let f=s.fragmentShader;
      if(o.room)f='varying float vH;\n'+f.replace('#include <color_fragment>','#include <color_fragment>\n{float h=vH<0.?vH+9.4:(vH<10.6?vH-1.:vH-11.67);diffuseColor.rgb*=(1.-.15*exp(-max(h,0.)*1.5))*(1.-.17*exp(-max(9.-h,0.)*1.3));}');
      if(o.sheen)f=f.replace('#include <output_fragment>',`{float e=1.-abs(dot(normalize(normal),normalize(vViewPosition)));outgoingLight+=diffuseColor.rgb*${o.sheen.toFixed(2)}*e*e*e+vec3(${(o.sheen*.05).toFixed(3)})*e*e*e;}\n#include <output_fragment>`);
      if(o.rim)f=f.replace('#include <output_fragment>','{float e=1.-abs(dot(normalize(normal),normalize(vViewPosition)));diffuseColor.a=.16+.8*e*e;}\n#include <output_fragment>');
      s.fragmentShader=f;};return m;}
  const dye=(c,mean)=>{const k=new T.Color(c);k.r/=mean;k.g/=mean;k.b/=mean;return k;};
  const shiny=(m,k)=>{m.userData.env=k;m.envMapIntensity=k;envd.push(m);if(kit&&kit.env)m.envMap=kit.env;return m;};
  const cloth=(c,file='weave',o={})=>{const q={weave:[.845,.55,.006],boucle:[.73,.8,.02],velvet:[.794,3.2,0],knit:[.788,1.5,.03]}[file],t=img(file,o.ft||q[1]);const m=std(dye(c,q[0]),{map:t,roughness:1});if(q[2]&&!o.flat){m.bumpMap=t;m.bumpScale=q[2];}if(o.side)m.side=o.side;if(o.glow)m.emissive=new T.Color(o.glow);return real(m,{sheen:o.sheen,turn:o.turn});};
  const timbered=(c,rough=.5,env=.3,o={})=>shiny(real(std(dye(c,.89),{map:img('grain',3.2,1.6),roughness:rough}),Object.assign({up:true},o)),env);
  const boards=c=>std(dye(c,.893),{map:img('oak',10,8.75),roughness:.52});
  /* outdoor surfaces are drawn twice, as color and as height; the height becomes a relief map so ribs, laps and shingles catch the sun */
  const Q=matchMedia('(pointer: coarse)').matches?512:1024,outs=[],hue=(c,l,s=0,h=0)=>{const k=new T.Color(c),q={};k.getHSL(q);return `hsl(${((q.h*360+h)%360+360)%360},${Math.max(0,Math.min(100,(q.s+s)*100))}%,${Math.max(2,Math.min(98,(q.l+l)*100))}%)`;};
  function skin(ftx,fty,depth,draw,o={}){const a=document.createElement('canvas'),b=document.createElement('canvas');a.width=b.width=a.height=b.height=Q;const g=a.getContext('2d'),t=b.getContext('2d'),u=Q/1024;g.scale(u,u);t.scale(u,u);t.fillStyle='#808080';t.fillRect(0,0,1024,1024);draw(g,t);
    const src=t.getImageData(0,0,Q,Q).data,im=t.createImageData(Q,Q),H=(x,y)=>src[(((y+Q)%Q)*Q+(x+Q)%Q)*4],k=depth*Q/ftx/255/2;
    for(let y=0;y<Q;y++)for(let x=0;x<Q;x++){const nx=-(H(x+1,y)-H(x-1,y))*k,ny=(H(x,y+1)-H(x,y-1))*k*ftx/fty,l=1/Math.hypot(nx,ny,1),p=(y*Q+x)*4;im.data[p]=(nx*l*.5+.5)*255;im.data[p+1]=(ny*l*.5+.5)*255;im.data[p+2]=(l*.5+.5)*255;im.data[p+3]=255;}
    t.setTransform(1,0,0,1,0,0);t.putImageData(im,0,0);const mk=c=>{const x=new T.CanvasTexture(c);x.wrapS=x.wrapT=T.RepeatWrapping;x.anisotropy=aniso;x.repeat.set(1/ftx,1/fty);return x;};
    const m=std(0xffffff,Object.assign({map:mk(a),normalMap:mk(b)},o.mat||{}));m.userData.out=o.env||.2;outs.push(m);return m;}
  // fine long streaks along a board, and the odd knot
  const streaks=(g,x,y,w,h,n,a,down)=>{for(let i=0;i<n;i++){const L=rnd(.12,.6),t=rnd(1,2.4),dk=rand()<.6;g.fillStyle=dk?`rgba(20,12,6,${a*rnd(.4,1)})`:`rgba(255,232,205,${a*rnd(.25,.7)})`;if(down)g.fillRect(x+rand()*(w-t),y+rand()*h*(1-L),t,h*L);else g.fillRect(x+rand()*w*(1-L),y+rand()*(h-t),w*L,t);}};
  const siding={
    corr:c=>skin(4,4,.075,(g,t)=>{const n=12,s=1024/n;for(let i=0;i<n;i++){const x=i*s,gr=t.createLinearGradient(x,0,x+s,0);for(let k=0;k<=12;k++){const v=Math.round(128+120*Math.cos(k/12*Math.PI*2));gr.addColorStop(k/12,`rgb(${v},${v},${v})`);}t.fillStyle=gr;t.fillRect(x,0,s+1,1024);
        const g2=g.createLinearGradient(x,0,x+s,0);g2.addColorStop(0,hue(c,.075));g2.addColorStop(.5,hue(c,-.03));g2.addColorStop(1,hue(c,.075));g.fillStyle=g2;g.fillRect(x,0,s+1,1024);}
      for(let i=0;i<240;i++){g.fillStyle=rand()<.5?'rgba(0,0,0,.05)':'rgba(255,250,240,.045)';g.fillRect(rand()*1024,rand()*900,rnd(2,14),rnd(80,700));}
      g.fillStyle='rgba(0,0,0,.4)';g.fillRect(0,0,3,1024);t.fillStyle='#303030';t.fillRect(0,0,4,1024);for(const y of [130,642])for(let i=0;i<n;i+=2){const x=(i+1)*s-s;g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.arc(x+2,y+2,5,0,6.3);g.fill();g.fillStyle=hue(c,.12);g.beginPath();g.arc(x,y,4,0,6.3);g.fill();}},{mat:{roughness:.52,metalness:.18},env:.55}),
    bb:c=>skin(4.5,4.5,.07,(g,t)=>{const n=4,s=256;t.fillStyle='#606060';t.fillRect(0,0,1024,1024);for(let i=0;i<n;i++){const x=i*s;g.fillStyle=hue(c,rnd(-.022,.022));g.fillRect(x,0,s,1024);streaks(g,x,0,s,1024,120,.055,true);
      const bw=34;g.fillStyle='rgba(0,0,0,.20)';g.fillRect(x+bw,0,7,1024);g.fillStyle=hue(c,.03);g.fillRect(x,0,bw,1024);streaks(g,x,0,bw,1024,26,.06,true);g.fillStyle='rgba(0,0,0,.12)';g.fillRect(x,0,2,1024);t.fillStyle='#e8e8e8';t.fillRect(x+2,0,bw-4,1024);streaks(t,x+bw,0,s-bw,1024,60,.10,true);}},{mat:{roughness:.86},env:.16}),
    lap:c=>skin(4,4,.075,(g,t)=>{const n=8,s=128;for(let i=0;i<n;i++){const y=i*s;let x=-rnd(0,700);while(x<1024){const w=rnd(640,1100);g.save();g.beginPath();g.rect(x,y,w,s);g.clip();g.fillStyle=hue(c,rnd(-.035,.045),rnd(-.03,.05),rnd(-3,4));g.fillRect(x,y,w,s);streaks(g,x,y,w,s,150,.17);
          if(rand()<.5){const kx=x+rnd(80,w-80),ky=y+rnd(30,95);for(let r=11;r>1;r-=2.5){g.strokeStyle=`rgba(18,9,4,${.16+.03*(11-r)})`;g.lineWidth=2;g.beginPath();g.ellipse(kx,ky,r*2.4,r,0,0,6.3);g.stroke();}}g.restore();g.fillStyle='rgba(8,5,3,.65)';g.fillRect(x-1,y,3,s-6);t.fillStyle='#202020';t.fillRect(x-1,y,3,s);x+=w;}
        const gr=t.createLinearGradient(0,y,0,y+s);gr.addColorStop(0,'rgba(70,70,70,.92)');gr.addColorStop(.93,'rgba(235,235,235,.92)');gr.addColorStop(.95,'rgba(20,20,20,1)');gr.addColorStop(1,'rgba(10,10,10,1)');t.fillStyle=gr;t.fillRect(0,y,1024,s);streaks(t,0,y,1024,s*.92,90,.13);
        const sh=g.createLinearGradient(0,y,0,y+s);sh.addColorStop(0,'rgba(0,0,0,.36)');sh.addColorStop(.12,'rgba(0,0,0,.05)');sh.addColorStop(.9,'rgba(255,245,230,.05)');sh.addColorStop(.945,'rgba(0,0,0,.55)');sh.addColorStop(1,'rgba(0,0,0,.6)');g.fillStyle=sh;g.fillRect(0,y,1024,s);}},{mat:{roughness:.7},env:.2})};
  // laminated shingles: two layers of tabs of uneven width, with a shadow under each course
  const shingles=c=>skin(8,8,.06,(g,t)=>{const n=17,s=1024/n;for(let r=0;r<n;r++){const y=r*s;g.fillStyle=hue(c,-.035);g.fillRect(0,y,1024,s+1);t.fillStyle='#505050';t.fillRect(0,y,1024,s+1);let x=-rnd(0,60);while(x<1024){const w=rnd(38,104),up=rand()<.56,L=(up?.03:-.012)+rnd(-.035,.045);for(const ox of x+w>1024?[0,-1024]:[0]){g.fillStyle=hue(c,L,rnd(-.02,.02),rnd(-6,6));g.fillRect(x+ox,y,w-1,s);t.fillStyle=up?'#c4c4c4':'#808080';t.fillRect(x+ox,y,w-1.5,s-2);if(up){g.fillStyle='rgba(0,0,0,.28)';g.fillRect(x+ox+w-2,y+3,3,s-3);}}x+=w;}
      const gr=g.createLinearGradient(0,y,0,y+s);gr.addColorStop(0,'rgba(0,0,0,.5)');gr.addColorStop(.16,'rgba(0,0,0,.08)');gr.addColorStop(1,'rgba(255,255,255,.05)');g.fillStyle=gr;g.fillRect(0,y,1024,s);t.fillStyle='rgba(0,0,0,.65)';t.fillRect(0,y+s-3,1024,3);}
    for(let i=0;i<26000;i++){const b=rand()<.5;g.fillStyle=b?'rgba(0,0,0,.17)':'rgba(255,246,232,.12)';const x=rand()*1024,y=rand()*1024;g.fillRect(x,y,2,2);if(i%3===0){t.fillStyle=b?'rgba(0,0,0,.2)':'rgba(255,255,255,.2)';t.fillRect(x,y,2,2);}}},{mat:{roughness:.95},env:.1});
  // boards seen from below or as flat trim: tongue and groove, five inches wide
  const tongue=(c,em)=>real(skin(3.33,3.33,.03,(g,t)=>{for(let i=0;i<8;i++){const y=i*128;g.fillStyle=hue(c,rnd(-.03,.03),0,rnd(-3,3));g.fillRect(0,y,1024,128);streaks(g,0,y,1024,128,110,.12);g.fillStyle='rgba(0,0,0,.55)';g.fillRect(0,y,1024,4);t.fillStyle='#101010';t.fillRect(0,y,1024,6);}},{mat:{roughness:.8,emissive:new T.Color(em)},env:.08}));
  const rough=(c,ft,d)=>real(skin(ft,ft,d,(g,t)=>{g.fillStyle=c;g.fillRect(0,0,1024,1024);for(let i=0;i<9000;i++){const b=rand()<.5,x=rand()*1024,y=rand()*1024,r=rnd(1,5);g.fillStyle=b?'rgba(30,26,20,.10)':'rgba(255,252,244,.10)';g.beginPath();g.arc(x,y,r*2,0,6.3);g.fill();t.fillStyle=b?'rgba(0,0,0,.14)':'rgba(255,255,255,.14)';t.fillRect(x,y,r,r);}},{mat:{roughness:.96},env:.1}));
  const lines=(g,c,lw)=>{g.strokeStyle=c;g.lineWidth=lw;};
  const tiles={
    big:c=>tex(cvs(256,256,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);for(let i=0;i<2;i++)for(let j=0;j<4;j++){shade(g,rnd(-.04,.04));g.fillRect(((i+(j%2)*.5)*128)%256,j*64,128,64);}lines(g,'rgba(60,50,45,.3)',2);
      for(let j=0;j<4;j++){g.beginPath();g.moveTo(0,j*64+1);g.lineTo(w,j*64+1);g.stroke();for(let i=0;i<2;i++){const x=((i+(j%2)*.5)*128)%256;g.beginPath();g.moveTo(x,j*64);g.lineTo(x,j*64+64);g.stroke();}}}),4),
    brick:c=>tex(cvs(256,256,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);for(let j=0;j<8;j++)for(let i=0;i<3;i++){const x=(i-(j%2)*.5)*128;shade(g,rnd(-.1,.1));g.fillRect(x+1,j*32+1,126,30);}lines(g,'rgba(220,215,205,.25)',2);
      for(let j=0;j<8;j++){g.strokeRect(-(j%2)*64,j*32,128,32);g.strokeRect(128-(j%2)*64,j*32,128,32);}}),2.4),
    stack:c=>tex(cvs(256,256,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);for(let j=0;j<4;j++)for(let i=0;i<4;i++){shade(g,rnd(-.09,.07));g.fillRect(i*64,j*64,64,64);}lines(g,'rgba(90,80,70,.28)',2);for(let i=0;i<4;i++){g.strokeRect(i*64,-2,64,260);g.beginPath();g.moveTo(0,i*64);g.lineTo(256,i*64);g.stroke();}}),1.6,3.2),
    herring:c=>tex(cvs(256,256,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);lines(g,'rgba(80,75,68,.3)',2);for(let y=-64;y<320;y+=32)for(let x=0;x<256;x+=64){shade(g,rnd(-.07,.07));g.beginPath();g.moveTo(x,y);g.lineTo(x+32,y+32);g.lineTo(x+32,y+64);g.lineTo(x,y+32);g.fill();g.stroke();
      shade(g,rnd(-.07,.07));g.beginPath();g.moveTo(x+64,y);g.lineTo(x+32,y+32);g.lineTo(x+32,y+64);g.lineTo(x+64,y+32);g.fill();g.stroke();}}),1.2),
    hex:c=>hexes(c,1.1),hexbig:c=>hexes(c,3),
    picket:c=>tex(cvs(256,256,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);lines(g,'rgba(235,235,232,.5)',3);for(let j=-1;j<3;j++)for(let i=0;i<5;i++){const x=i*64-(j&1?32:0),y=j*112;shade(g,rnd(-.08,.08));g.beginPath();g.moveTo(x,y+24);g.lineTo(x+32,y);g.lineTo(x+64,y+24);g.lineTo(x+64,y+112);g.lineTo(x+32,y+136);g.lineTo(x,y+112);g.closePath();g.fill();g.stroke();}}),1.3,1.14*1.3),
    mosaic:c=>tex(cvs(256,256,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);for(let j=0;j<8;j++)for(let i=0;i<8;i++){shade(g,rnd(-.12,.03));g.fillRect(i*32+1,j*32+1,30,30);}}),1.5),
    arab:c=>tex(cvs(256,256,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);lines(g,'rgba(120,112,102,.45)',3);for(let j=-1;j<5;j++)for(let i=-1;i<5;i++){const x=i*64+(j&1?32:0),y=j*64;g.beginPath();g.moveTo(x+32,y-12);g.bezierCurveTo(x+34,y+12,x+66,y+10,x+64,y+32);g.bezierCurveTo(x+66,y+54,x+34,y+52,x+32,y+76);g.bezierCurveTo(x+30,y+52,x-2,y+54,x,y+32);g.bezierCurveTo(x-2,y+10,x+30,y+12,x+32,y-12);shade(g,rnd(-.05,.06));g.fill();g.stroke();}}),1.5)};
  function hexes(c,ft){return tex(cvs(256,222,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);lines(g,'rgba(90,82,75,.32)',2.5);const r=42.7,dx=r*1.5,dy=74;for(let i=-1;i<6;i++)for(let j=-1;j<5;j++){const x=i*dx*1,y=j*dy+(i&1?37:0);shade(g,rnd(-.06,.05));g.beginPath();for(let k=0;k<6;k++){const a=k*Math.PI/3;g.lineTo(x+r*Math.cos(a),y+r*Math.sin(a));}g.closePath();g.fill();g.stroke();}}),ft,ft*.867);}
  const decking=()=>skin(4,4,.03,(g,t)=>{for(let i=0;i<8;i++){const y=i*128;let x=-rnd(0,900);while(x<1024){const w=rnd(900,1500),l=rnd(47,55);g.save();g.beginPath();g.rect(x,y,w,128);g.clip();g.fillStyle=`hsl(${rnd(26,33)},${rnd(9,15)}%,${l}%)`;g.fillRect(x,y,w,128);streaks(g,x,y,w,128,170,.13);g.restore();g.fillStyle='rgba(12,9,6,.6)';g.fillRect(x,y,3,128);x+=w;}g.fillStyle='rgba(14,11,8,.85)';g.fillRect(0,y,1024,7);t.fillStyle='#0a0a0a';t.fillRect(0,y,1024,9);streaks(t,0,y+9,1024,119,60,.12);}},{mat:{roughness:.82},env:.14});
  function card(a,pip){return std(0xffffff,{roughness:.6,map:cvs(300,560,(g,w,h)=>{g.fillStyle='#f3f1ec';g.fillRect(0,0,w,h);g.fillStyle='#17171a';g.textAlign='center';for(const r of [0,1]){g.save();if(r){g.translate(w,h);g.rotate(Math.PI);}g.font='600 46px Georgia,serif';g.fillText(a,38,56);g.font='34px Georgia,serif';g.fillText(pip,38,92);g.restore();}g.font='190px Georgia,serif';g.globalAlpha=.9;g.fillText(pip,w/2,h/2+62);g.globalAlpha=1;g.strokeStyle='#17171a';g.lineWidth=1.5;g.beginPath();g.ellipse(w/2,h/2,104,150,0,0,6.3);g.stroke();})});}
  kit={
    setOut(t){for(const m of outs){m.envMap=t;m.envMapIntensity=m.userData.out;m.needsUpdate=true;}},setEnv(t){kit.env=t;for(const m of envd){m.envMap=t;m.needsUpdate=true;}},dimEnv(k){for(const m of envd)m.envMapIntensity=m.userData.env*k;},
    side:(k,c)=>once(k+c,()=>siding[k](c)),tile:(k,c)=>once('t'+k+c,()=>tiles[k](c)),planks:c=>once('p'+c,()=>shiny(boards(c),.34)),treads:c=>once('pt'+c,()=>shiny(real(boards(c)),.3)),
    col:(c,o)=>once('c'+c+(o?JSON.stringify(o):''),()=>std(c,o)),
    shingle:c=>once('s'+c,()=>shingles(c)),
    quartz:c=>once('q'+c,()=>shiny(real(std(dye(c,1),{map:img('quartz',6.5),roughness:.2})),.42)),
    deck:once('deck',decking),
    paint:real(std(0xf3ecdf,{roughness:.94,bumpMap:img('plaster',5.5),bumpScale:.0065}),{room:true}),base:std(0xf8f6f1,{roughness:.55}),cap:std(0x2b2a25,{roughness:1}),
    ceil:real(std(0xf4f0e7,{roughness:1,emissive:0x514e47,bumpMap:img('plaster',5.5),bumpScale:.007})),
    door:std(0xf6f4ef,{roughness:.5}),frame:std(0x1f1f1f,{roughness:.45}),soffit:tongue('#544639',0x120e0b),wood:tongue('#a37c50',0x1a1209),
    glass:std(0xb9d2e2,{roughness:.08,metalness:.1,transparent:true,opacity:.34,depthWrite:false}),clear:std(0xd5e4ea,{roughness:.05,transparent:true,opacity:.2,depthWrite:false}),
    timber:real(std(dye('#b88a55',.89),{map:img('grain',3.2,1.6),roughness:.78}),{long:true}),concrete:rough('#aca79d',5,.02),metal:std(0x1e1f21,{roughness:.45,metalness:.3}),steel:shiny(std(0xb9bdc0,{roughness:.32,metalness:.45}),.6),dark:std(0x222325,{roughness:.4}),
    white:shiny(std(0xf7f6f3,{roughness:.3}),.22),deckSide:std(0x6f675d,{roughness:.9}),bulb:new T.MeshBasicMaterial({color:0x8a8378}),glow:std(0xfff4de,{emissive:0x4a4030}),
    mirror:shiny(std(0xd3dbdd,{roughness:.04,metalness:.92}),1.05),
    /* the wall mirror in Unit A's basement: a picture of the room taken from the mirror, bent to the room's walls. app.js takes the picture */
    looking:new T.ShaderMaterial({uniforms:{room:{value:null},on:{value:0},at:{value:new T.Vector3()},lo:{value:new T.Vector3()},hi:{value:new T.Vector3()}},vertexShader:'varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader:'uniform samplerCube room;uniform float on;uniform vec3 at,lo,hi;varying vec3 vW;void main(){vec3 d=normalize(vW-cameraPosition);d.z=-d.z;vec3 t=max((hi-vW)/d,(lo-vW)/d);float k=min(min(t.x,t.y),t.z);vec3 c=on>.5?textureCube(room,vW+d*k-at).rgb*.95:vec3(.62,.64,.63);gl_FragColor=vec4(c,1.);}'}),oak:timbered('#9a7650',.6,.2),
    /* seen in the model home photos */
    walnut:timbered('#472b1e',.4,.4),walnutH:timbered('#36221a',.42,.4,{up:false}),blackoak:timbered('#2f2b29',.5,.35),black:shiny(std(0x1b1b1c,{roughness:.36}),.35),flute:std(0x1c1b1b,{roughness:.6}),
    oatmeal:cloth('#c6b7a7'),sofa:cloth('#a8998a','weave',{sheen:.35}),brown:cloth('#79614c','velvet',{sheen:.55}),navy:cloth('#101f38','velvet',{sheen:1}),burgundy:cloth('#5b1824','velvet',{sheen:1}),choc:cloth('#5d463c','velvet',{sheen:.9}),ink:cloth('#1a1a1d','velvet',{sheen:1}),
    ivory:cloth('#f3efe7','boucle'),pouf:cloth('#b9aa98','boucle'),char:cloth('#26282b','boucle'),tan:cloth('#d2bb9c'),cocoa:cloth('#46342c'),cotton:real(std(0xeeebe5,{roughness:1}),{sheen:.1}),knit:cloth('#cdbda6','knit'),
    drape:cloth('#e6e1d7','weave',{ft:.35,flat:true,side:T.DoubleSide,glow:0x2c2a26}),shade:std(0xf4eee2,{roughness:1,emissive:0x3a352b,side:T.DoubleSide}),
    rugStripe:real(std(0xffffff,{map:img('rug-stripe',4.6),roughness:1})),rugStripeT:real(std(0xffffff,{map:img('rug-stripe',4.6),roughness:1}),{turn:true}),rugGrid:real(std(0xffffff,{map:img('rug-grid',3.4),roughness:1})),rugPin:real(std(0xffffff,{map:img('rug-pin',.95),roughness:1})),rugPlaid:real(std(0xffffff,{map:img('rug-plaid',4.4),roughness:1})),rugEdge:std(0xdcd6ca,{roughness:1}),
    brass:shiny(std(0xb78d4c,{roughness:.28,metalness:.85}),.95),globe:shiny(real(std(0xeef2f3,{roughness:.02,metalness:.05,transparent:true,opacity:1,depthWrite:false}),{rim:true}),1.5),amber:shiny(std(0x6d4418,{roughness:.1,transparent:true,opacity:.8}),.8),
    screen:shiny(std(0x0b0c0e,{roughness:.1}),1.7),ember:std(0x2a1c14,{emissive:0x3a1c0a,roughness:.5}),rust:real(std(dye('#43271b',.794),{map:img('velvet',4),roughness:.5,metalness:.25})),slate:std(0x202226,{roughness:.5,metalness:.25}),
    leafA:std(0x3c5a34,{roughness:.6,side:T.DoubleSide}),leafB:std(0x587542,{roughness:.6,side:T.DoubleSide}),bark:std(0x8a7760,{roughness:1}),soil:std(0x2e2620,{roughness:1}),pot:shiny(std(0xf3f0ea,{roughness:.35}),.2),stone:std(0xcdb796,{roughness:.8}),maroon:std(0x4a211f,{roughness:.5}),paper:std(0x9aa39f,{roughness:.8}),
    felt:cloth('#cda56b','weave',{ft:.25,flat:true}),bottle:shiny(std(0x14181a,{roughness:.18}),.6),label:std(0xeeeae0,{roughness:.8}),
    unitWhite:std(0xf4f4f2,{roughness:.4}),outFrame:std(0x2c2d30,{roughness:.6}),outCushion:cloth('#c8c6c1'),
    paver:tex(cvs(512,512,(g,w,h)=>{g.fillStyle='#4a4b4d';g.fillRect(0,0,w,h);for(let i=0;i<2;i++)for(let j=0;j<2;j++){shade(g,rnd(-.07,.05));g.fillRect(i*256,j*256,256,256);}specks(g,w,h,9000,.05,()=>2,()=>2);g.fillStyle='#232425';for(const k of [0,256]){g.fillRect(k,0,4,h);g.fillRect(0,k,w,4);}}),4),
    well:tex(cvs(64,256,(g,w,h)=>{for(let i=0;i<8;i++){const gr=g.createLinearGradient(0,i*32,0,i*32+32);gr.addColorStop(0,'#6f7478');gr.addColorStop(.5,'#c3c8ca');gr.addColorStop(1,'#6f7478');g.fillStyle=gr;g.fillRect(0,i*32,w,32);}}),1,2),
    aceA:()=>once('aceA',()=>card('A','\u2660')),aceB:()=>once('aceB',()=>card('A','\u2663')),
    // soft shading where walls meet floors and ceilings, under furniture, and around the ceiling lights
    edge:new T.MeshBasicMaterial({map:cvs(4,128,(g,w,h)=>{const im=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4,t=1-y/(h-1);im.data[k]=24;im.data[k+1]=18;im.data[k+2]=12;im.data[k+3]=255*.34*Math.pow(1-t,0)*Math.pow(t,2.4);}g.putImageData(im,0,0);}),transparent:true,depthWrite:false,side:T.DoubleSide}),
    under:new T.MeshBasicMaterial({map:cvs(64,64,(g,w,h)=>{const im=g.createImageData(w,h),f=u=>{const t=Math.min(1,(1-Math.abs(u*2-1))/.42);return t*t*(3-2*t);};for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4;im.data[k]=20;im.data[k+1]=15;im.data[k+2]=10;im.data[k+3]=255*.46*f((x+.5)/w)*f((y+.5)/h);}g.putImageData(im,0,0);}),transparent:true,depthWrite:false}),
    halo:new T.MeshBasicMaterial({map:cvs(64,64,(g,w,h)=>{const gr=g.createRadialGradient(32,32,2,32,32,32);gr.addColorStop(0,'rgba(255,236,205,.95)');gr.addColorStop(.25,'rgba(255,232,198,.4)');gr.addColorStop(1,'rgba(255,230,195,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);}),transparent:true,depthWrite:false,side:T.DoubleSide}),
    daylight:new T.MeshBasicMaterial({color:0xfff6e6,map:cvs(64,64,(g,w,h)=>{const im=g.createImageData(w,h);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const k=(y*w+x)*4,u=Math.abs((x+.5)/w*2-1),t=(y+.5)/h,a=Math.max(0,1-Math.pow(u,2.6))*Math.pow(1-t,1.7)*Math.min(1,t*9);im.data[k]=im.data[k+1]=im.data[k+2]=255;im.data[k+3]=255*.36*a;}g.putImageData(im,0,0);}),transparent:true,depthWrite:false}),
    lens:new T.MeshBasicMaterial({color:0xfffaf0}),
  };
  for(const m of [kit.edge,kit.under,kit.halo,kit.daylight])m.map.wrapS=m.map.wrapT=T.ClampToEdgeWrapping;
  return kit;
};

/* ---------- one home ---------- */
const unit=new T.BoxGeometry(1,1,1),cylG=new T.CylinderGeometry(1,1,1,20),sphG=new T.SphereGeometry(1,16,12),coneG=new T.ConeGeometry(1,1,20);
const cupG=new T.CylinderGeometry(.55,1,1,20,1,true),domeG=new T.SphereGeometry(1,20,10,0,Math.PI*2,0,Math.PI/2);
const flatG=new T.BufferGeometry();flatG.setAttribute('position',new T.Float32BufferAttribute([-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5],3));flatG.setAttribute('normal',new T.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));flatG.setAttribute('uv',new T.Float32BufferAttribute([0,1,1,1,1,0,0,0],2));flatG.setIndex([0,2,1,0,3,2]);
for(const g of [unit,cylG,sphG,coneG,cupG,domeG,flatG])g.userData.shared=true;

window.buildHome=function(home,M){
  seed=7;
  const P=home.plan,s=P.s,two=P.stories===2,ext=window.LOT12.EXT[home.key],fin=Object.assign({},window.LOT12.FIN[home.fin],home.built||{});
  const G0=.6,F1=1,CL1=10,B0=11.27,B1=12.2,F2=11.67,BAL=12.3,FT=two?F2:F1,PL=FT+9,BF=-9.4,tf=two?2:1;
  const D=(P.depth-P.o[tf][1])/s,kz={1:1,2:1};
  if(two)kz[1]=D/((Math.max(...P.floors[1].foot.map(p=>p[1]))-P.o[1][1])/s); // the two floor drawings differ by up to six inches front to back
  const X=(f,p)=>(p-P.o[f][0])/s,Z=(f,p)=>(p-P.o[f][1])/s*kz[f];
  const poly=(f,l)=>l.map(p=>[X(f,p[0]),Z(f,p[1])]);
  const foot={1:poly(1,P.floors[1].foot)};if(two)foot[2]=poly(2,P.floors[2].foot);
  const W=Math.max(...foot[tf].map(p=>p[0])),WZ=(P.wing-P.o[tf][1])/s,RZ=WZ/2;
  const all=new T.Group(),G={},F={};for(const k of ['base','f1','f2','roof']){G[k]=new T.Group();all.add(G[k]);if(k!=='roof'){F[k]=new T.Group();G[k].add(F[k]);}}
  const solids=[],doors=[],labels=[],lamps=[],glows=[];
  const V=fin2=>M.side(ext[fin2][0],ext[fin2][1]),trim=M.col(ext.trim,{roughness:.7}),baseM=M.col(ext.base,{roughness:.9}),shingle=M.shingle(ext.roof),fascia=ext.fascia?M.col(ext.fascia):trim;
  const wood=M.planks(home.floor),treads=M.treads(home.floor),metal=M.col(fin.metal,{roughness:.35,metalness:.35}),quartz=M.quartz(fin.top,fin.vein),cab=M.col(fin.cab,{roughness:.6});

  /* parts: boxes and round things are queued and drawn as instances */
  let cur=null;const queues=new Map();
  const into=(g,fn)=>{const was=cur;cur=g;fn();cur=was;};
  function inst(geo,mat,mx,noShadow){let q=queues.get(cur);if(!q)queues.set(cur,q=new Map());const k=geo.uuid+mat.uuid+(noShadow?'n':'');let b=q.get(k);if(!b)q.set(k,b={geo,mat,noShadow:noShadow||mat.transparent,list:[]});b.list.push(mx);}
  const mat4=(px,py,pz,sx,sy,sz,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(px,py,pz),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));
  const B=(x1,z1,x2,z2,y0,y1,m,ns)=>{if(Math.abs(x2-x1)<1e-3||Math.abs(z2-z1)<1e-3||y1-y0<1e-3)return;inst(unit,m,mat4((x1+x2)/2,(y0+y1)/2,(z1+z2)/2,Math.abs(x2-x1),y1-y0,Math.abs(z2-z1)),ns);};
  const cyl=(x,z,r,y0,y1,m)=>inst(cylG,m,mat4(x,(y0+y1)/2,z,r,y1-y0,r)),ball=(x,y,z,r,m,ry=r)=>inst(sphG,m,mat4(x,y,z,r,ry,r));
  function beam(a,b,w,m,h=w){const A=new T.Vector3(...a),C=new T.Vector3(...b),d=C.clone().sub(A),L=d.length();inst(unit,m,new T.Matrix4().compose(A.clone().add(C).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),d.normalize()),new T.Vector3(L,h,w)));}
  const mesh=(geo,mat)=>{const m=new T.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;cur.add(m);return m;};
  const shapeOf=(pts,holes)=>{const sh=new T.Shape(pts.map(p=>new T.Vector2(p[0],p[1])));for(const h of holes||[])sh.holes.push(new T.Path(h.map(p=>new T.Vector2(p[0],p[1]))));return sh;};
  const flat=pts=>pts.map(p=>[p[0],-p[1]]);
  // horizontal plate: body between two heights, and a finished face
  function plate(pts,holes,y0,y1,m){const g=new T.ExtrudeGeometry(shapeOf(flat(pts),(holes||[]).map(flat)),{depth:y1-y0,bevelEnabled:false,curveSegments:1});g.rotateX(-Math.PI/2);const o=mesh(g,m);o.position.y=y0;return o;}
  function sheet(pts,holes,y,m,down){const g=new T.ShapeGeometry(shapeOf(flat(pts),(holes||[]).map(flat)));g.rotateX(-Math.PI/2);if(down){const i=g.index.array;for(let k=0;k<i.length;k+=3){const t=i[k];i[k]=i[k+1];i[k+1]=t;}const n=g.attributes.normal;for(let k=0;k<n.count;k++)n.setY(k,-1);}
    const o=mesh(g,m);o.position.y=y;o.castShadow=false;return o;}
  const rc=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
  // upright panel with real-size texture; dir is the way it faces
  function panel(dir,c,a0,a1,y0,y1,m){const flip=dir==='n'||dir==='e',g=new T.ShapeGeometry(shapeOf(flip?rc(-a1,y0,-a0,y1):rc(a0,y0,a1,y1))),o=mesh(g,m);o.castShadow=false;
    if(dir==='n')o.rotation.y=Math.PI;else if(dir==='e')o.rotation.y=Math.PI/2;else if(dir==='w')o.rotation.y=-Math.PI/2;
    if(dir==='n'||dir==='s')o.position.z=c;else o.position.x=c;return o;}
  // siding: an outline in (along, up) with holes, th thick, outer face at c
  function skin(dir,c,pts,holes,m,th=.12){const g=new T.ExtrudeGeometry(shapeOf(pts,(holes||[]).map(h=>rc(h[0],h[1],h[2],h[3]))),{depth:th,bevelEnabled:false,curveSegments:1}),o=mesh(g,[m,trim]);
    if(dir==='s')o.position.z=c-th;else if(dir==='n')o.position.z=c;else{o.rotation.y=-Math.PI/2;o.position.x=dir==='e'?c:c+th;}return o;}
  // a profile swept along x or z with a material per edge
  function prism(axis,prof,a0,a1,edgeM,capM){
    const n=prof.length;let area=0;for(let i=0;i<n;i++){const [s0,y0]=prof[i],[s1,y1]=prof[(i+1)%n];area+=s0*y1-s1*y0;}
    const Q=(u,y,a)=>axis==='x'?new T.Vector3(a,y,u):new T.Vector3(u,y,a),mats=[...new Set([...edgeM,capM])],buck=mats.map(()=>({p:[],u:[]}));
    const tri=(A,C,E,ua,uc,ue,nrm,mi)=>{const f=new T.Vector3().subVectors(C,A).cross(new T.Vector3().subVectors(E,A));if(f.dot(nrm)<0){[C,E]=[E,C];[uc,ue]=[ue,uc];}const q=buck[mi];q.p.push(A.x,A.y,A.z,C.x,C.y,C.z,E.x,E.y,E.z);q.u.push(...ua,...uc,...ue);};
    for(let i=0;i<n;i++){const [s0,y0]=prof[i],[s1,y1]=prof[(i+1)%n],L=Math.hypot(s1-s0,y1-y0),ds=s1-s0,dy=y1-y0,n2=area>0?[dy,-ds]:[-dy,ds],nrm=axis==='x'?new T.Vector3(0,n2[1],n2[0]):new T.Vector3(n2[0],n2[1],0);
      const v0=dy>=0?0:L,v1=dy>=0?L:0,mi=mats.indexOf(edgeM[i]);tri(Q(s0,y0,a0),Q(s1,y1,a0),Q(s1,y1,a1),[a0,v0],[a0,v1],[a1,v1],nrm,mi);tri(Q(s0,y0,a0),Q(s1,y1,a1),Q(s0,y0,a1),[a0,v0],[a1,v1],[a1,v0],nrm,mi);}
    const ts=T.ShapeUtils.triangulateShape(prof.map(p=>new T.Vector2(p[0],p[1])),[]),ci=mats.indexOf(capM);
    for(const a of [a0,a1]){const nrm=(axis==='x'?new T.Vector3(1,0,0):new T.Vector3(0,0,1)).multiplyScalar(a===a0?-1:1);for(const t of ts){const q=t.map(k=>prof[k]);tri(Q(...q[0],a),Q(...q[1],a),Q(...q[2],a),q[0],q[1],q[2],nrm,ci);}}
    const g=new T.BufferGeometry(),pos=[],uv=[];let st=0;buck.forEach((q,i)=>{for(const v of q.p)pos.push(v);for(const v of q.u)uv.push(v);g.addGroup(st,q.p.length/3,i);st+=q.p.length/3;});
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return mesh(g,mats);}
  // box placer in front of a face: u along the front, d back from it
  function face(r,dir){const [x0,z0,x1,z1]=r,L=dir==='n'||dir==='s'?x1-x0:z1-z0,dep=dir==='n'||dir==='s'?z1-z0:x1-x0;
    const at=(u,d)=>dir==='s'?[x0+u,z1-d]:dir==='n'?[x0+u,z0+d]:dir==='e'?[x1-d,z0+u]:[x0+d,z0+u];
    const p=(u0,u1,y0,y1,d0,d1,m,ns)=>{const a=at(u0,d0),b=at(u1,d1);B(a[0],a[1],b[0],b[1],y0,y1,m,ns);};return {L,dep,at,p};}
  const solid=(x0,z0,x1,z1,y0,y1,tag)=>solids.push({x0:Math.min(x0,x1),z0:Math.min(z0,z1),x1:Math.max(x0,x1),z1:Math.max(z0,z1),y0,y1,tag});
  const VEC={n:[0,-1],s:[0,1],e:[1,0],w:[-1,0]};

  /* ---------- walls with their openings ---------- */
  const heads=f=>({w:[3,8],s:f===2?[6.25,8.5]:[6,8],t:[1.5,8],T:[2.5,8],k:[3.6,8],f:home.key==='C'?[2,8]:[3,8],P:[0,8],g:[0,8],G:[0,8],S:[0,8],d:[0,7],p:[0,7],c:[0,7],b:[0,7],o:[0,8]});
  const glazed='wstTkfPgGS';
  const wins={1:[],2:[]};
  const tops=[]; // outside walls of the top floor, for the parts that go up with the roof
  function walls(f){
    const y0=f===2?F2:F1,HH=heads(f),yb=f===2?B0:G0,grp=G['f'+f];
    for(const w of P.floors[f].walls){
      const [dir,c0p,c1p,a0p,a1p,ops=[],out,ht]=w,h=dir==='h',cx=h?p=>Z(f,p):p=>X(f,p),ax=h?p=>X(f,p):p=>Z(f,p);
      const c0=cx(c0p),c1=cx(c1p),a0=ax(a0p),a1=ax(a1p),top=y0+(ht||9);
      const bx=(u0,u1,v0,v1,m,k0=c0,k1=c1,ns)=>h?B(u0,k0,u1,k1,v0,v1,m,ns):B(k0,u0,k1,u1,v0,v1,m,ns);
      const list=ops.map(o=>({a0:ax(o[0]),a1:ax(o[1]),k:o[2],o:o[3],y0:y0+HH[o[2]][0],y1:y0+HH[o[2]][1]})).sort((p,q)=>p.a0-q.a0);
      const inside=s=>!out||(s<0?!(out[0]==='n'||out[0]==='w'):!(out[0]==='s'||out[0]==='e'));
      const skirt=(u0,u1)=>{for(const s of [-1,1])if(inside(s)){const k=s<0?c0:c1;bx(u0,u1,y0,y0+.48,M.base,Math.min(k,k+s*.05),Math.max(k,k+s*.05),true);edgeAt(u0,u1,k,s,y0+.022,1.5,grp);}};
      const slab=(u0,u1)=>{if(u1-u0<.01)return;bx(u0,u1,y0,top,M.paint);skirt(u0,u1);outlet(u0,u1);const r=h?[u0,c0,u1,c1]:[c0,u0,c1,u1];solid(...r,y0,top);};
      const ceilG=ht?null:f===1&&two?G.f2:G.roof,cy=f===1&&two?CL1-.03:PL-.035;
      // soft shading along the foot of the wall and along the ceiling
      const edgeAt=(u0,u1,k,s,y,w,g)=>into(g,()=>inst(flatG,M.edge,h?mat4((u0+u1)/2,y,k+s*w/2,u1-u0,1,w,0,s>0?0:Math.PI,0):mat4(k+s*w/2,y,(u0+u1)/2,u1-u0,1,w,0,s*Math.PI/2,0),true));
      if(ceilG)for(const s of [-1,1])if(inside(s))edgeAt(a0,a1,s<0?c0:c1,s,cy,1.5,ceilG);
      const outlet=(u0,u1)=>{if(u1-u0<4||ht)return;for(const s of [-1,1])if(inside(s)){const k=s<0?c0:c1,u=u0+(u1-u0)*(s<0?.3:.7);bx(u-.12,u+.12,y0+1.05,y0+1.43,M.door,Math.min(k,k+s*.022),Math.max(k,k+s*.022),true);}};
      into(grp,()=>{
        let at=a0;
        for(const o of list){slab(at,o.a0);at=o.a1;
          if(o.y1<top)bx(o.a0,o.a1,o.y1,top,M.paint);
          if(o.y0>y0){bx(o.a0,o.a1,y0,o.y0,M.paint);skirt(o.a0,o.a1);}
          if('wstTkfP'.includes(o.k)){const r=h?[o.a0,c0,o.a1,c1]:[c0,o.a0,c1,o.a1];solid(...r,y0,top);}
          if(!glazed.includes(o.k)&&o.k!=='o')for(const sd of [-1,1])if(inside(sd)){const k=sd<0?c0:c1,q0=Math.min(k,k+sd*.07),q1=Math.max(k,k+sd*.07),h0=Math.min(k,k+sd*.1),h1=Math.max(k,k+sd*.1),cw=.29;
            bx(o.a0-cw,o.a0,y0,o.y1,M.base,q0,q1);bx(o.a1,o.a1+cw,y0,o.y1,M.base,q0,q1);bx(o.a0-cw-.07,o.a1+cw+.07,o.y1,o.y1+.42,M.base,h0,h1);}
          leaf(o,h,c0,c1,y0,f);}
        slab(at,a1);
        if(ht&&ht<8)bx(a0-.04,a1+.04,top,top+.1,M.oak,c0-.06,c1+.06,true);else bx(a0,a1,top,top+.02,M.cap,c0,c1,true);
        if(!out)return;
        /* outside face: siding, windows, trim */
        const sd=out[0],sgn=sd==='s'||sd==='e'?1:-1,cf=sgn>0?c1:c0,co=cf+sgn*.12;
        const segs=typeof out[1]==='string'?[[a0,a1,out[1]]]:(()=>{let u=a0;return out[1].map(([p,k])=>{const r=[u,ax(p),k];u=ax(p);return r;});})();
        for(const [u0,u1,k] of segs){
          const hs=list.filter(o=>glazed.includes(o.k)&&o.a0>u0-.01&&o.a1<u1+.01).map(o=>[o.a0,Math.max(o.y0,yb+.01),o.a1,o.y1]);
          skin(sd,co,rc(u0,yb,u1,top),hs,V(k));
          if(f===tf)tops.push({sd,c:co,u0,u1,k});
          if(f===1&&two&&(sd!=='w'||u0>WZ-.3))into(G.f2,()=>skin(sd,co,rc(u0,CL1,u1,sd==='w'?B1:B0),[],V(k)));
        }
        const q=(u0,u1,v0,v1,d0,d1,m,ns)=>{const a=cf+sgn*d0,b=cf+sgn*d1;bx(u0,u1,v0,v1,m,Math.min(a,b),Math.max(a,b),ns);},ci=sgn>0?c0:c1;
        if(f===1)bx(a0,a1,G0-.02,home.key==='B'||home.key==='C'?F1:1.25,baseM,Math.min(cf,cf+sgn*.2),Math.max(cf,cf+sgn*.2));
        for(const o of list)if(glazed.includes(o.k)){glaze(o,q,bx,ci,-sgn,h,cf,sgn,f);wins[f].push({k:o.k,h,ci,inn:-sgn,u0:o.a0,u1:o.a1,y0:o.y0,y1:o.y1,fl:y0});}
      });
    }
  }
  /* window and glass door units. q places boxes measured out from the wall face */
  function glaze(o,q,bx,ci,inn,h,cf,sgn,f){
    const {a0:u0,a1:u1,y0,y1,k}=o,cw=.24,door='gGS'.includes(k);
    q(u0-cw,u1+cw,y1,y1+cw,.05,.2,trim);q(u0-cw,u0,y0,y1,.05,.2,trim);q(u1,u1+cw,y0,y1,.05,.2,trim);if(!door&&k!=='P')q(u0-cw-.08,u1+cw+.08,y0-.2,y0,.05,.28,trim);
    // inside: flat casing with a wide head board that runs past it, a sill and an apron
    {const cs=.3,fl=f===2?F2:F1,hd=Math.min(.46,fl+8.95-y1),t=(u,v,a,b,d)=>{const e=ci+inn*d;bx(u,v,a,b,M.base,Math.min(ci,e),Math.max(ci,e));};
      t(u0-cs,u0,y0,y1,.07);t(u1,u1+cs,y0,y1,.07);t(u0-cs-.1,u1+cs+.1,y1,y1+hd,.1);if(!door&&k!=='P'){t(u0-cs-.08,u1+cs+.08,y0-.1,y0,.17);t(u0-cs,u1+cs,y0-.44,y0-.1,.065);}}
    const pane=(a,b,v0,v1,fr=.13)=>{q(a,b,v0,v1,-.2,-.17,M.glass,true);q(a,b,v0,v0+fr,-.28,-.08,M.frame);q(a,b,v1-fr,v1,-.28,-.08,M.frame);q(a,a+fr,v0,v1,-.28,-.08,M.frame);q(b-fr,b,v0,v1,-.28,-.08,M.frame);};
    const n=k==='w'&&u1-u0>4.6?2:k==='T'?3:1;
    if(!door){for(let i=0;i<n;i++)pane(u0+(u1-u0)*i/n,u0+(u1-u0)*(i+1)/n,y0,y1);return;}
    /* doors that open: real groups so they can swing or slide when someone walks up */
    const mk=(w,fr)=>{const g=new T.Group(),add=(x0,x1,v0,v1,d,m)=>{const b=new T.Mesh(unit,m);b.scale.set(x1-x0,v1-v0,d);b.position.set((x0+x1)/2,(v0+v1)/2,0);b.castShadow=!m.transparent;b.receiveShadow=true;g.add(b);};
      const H=y1-y0;add(fr,w-fr,fr,H-fr,.04,M.glass);add(0,w,0,fr*1.4,.15,M.frame);add(0,w,H-fr,H,.15,M.frame);add(0,fr,0,H,.15,M.frame);add(w-fr,w,0,H,.15,M.frame);add(w-fr*.8,w-fr*.4,2.9,3.8,.3,M.metal);return g;};
    const dc=cf-sgn*.18,put=(g,u,flip)=>{h?g.position.set(u,y0,dc):g.position.set(dc,y0,u);g.rotation.y=h?(flip?Math.PI:0):(flip?Math.PI/2:-Math.PI/2);cur.add(g);return g;};
    const mid=(u0+u1)/2;
    if(k==='S'){pane(u0,mid+.1,y0,y1,.2);const g=put(mk((u1-u0)/2,.2),mid);const ax0=h?'x':'z';doors.push({g,x:h?mid:dc,z:h?dc:mid,y:y0,base:g.position[ax0],set(t){g.position[ax0]=this.base-t*(u1-u0)/2*.92;}});h?g.position.z=dc+sgn*.02:g.position.x=dc+sgn*.02;}
    else{let a=u0,b=u1;const end=(o.o||'b+')[0],sw=(o.o||'b+')[1]==='+'?1:-1;
      if(k==='G'){const w=(u1-u0)*.56;if(end==='b'){a=u1-w;pane(u0,a,y0,y1,.16);}else{b=u0+w;pane(b,u1,y0,y1,.16);}}
      const flip=end==='b',g=put(mk(b-a,.3),flip?b:a,flip),r0=g.rotation.y,dirn=(flip?-1:1)*sw*(h?-1:1);
      doors.push({g,x:h?(a+b)/2:dc,z:h?dc:(a+b)/2,y:y0,set(t){g.rotation.y=r0+dirn*t*1.45;}});}
  }
  /* inside doors, drawn open the way the plan swings them */
  function leaf(o,h,c0,c1,y0,f){
    const w=o.a1-o.a0,H=o.y1-y0-.03,cm=(c0+c1)/2,box=(a,b,k0,k1,v0,v1,m)=>h?B(a,k0,b,k1,v0,v1,m):B(k0,a,k1,b,v0,v1,m);
    if(o.k==='d'){const end=o.o[0],sw=o.o[1]==='+'?1:-1,hu=end==='a'?o.a0+.04:o.a1-.04,al=end==='a'?1:-1,k=sw>0?c1:c0,th=1.36,du=al*Math.cos(th),dk=sw*Math.sin(th),L=w-.08;
      const mx=(u,kk,sx,sz,yy,sy)=>{const x=h?u:kk,z=h?kk:u,dx=h?du:dk,dz=h?dk:du;return mat4(x,yy,z,sx,sy,sz,0,Math.atan2(-dz,dx),0);};
      inst(unit,M.door,mx(hu+du*L/2,k+dk*L/2,L,.13,y0+H/2+.02,H-.04));
      inst(unit,metal,mx(hu+du*(L-.2),k+dk*(L-.2),.17,.2,y0+3.1,.17));inst(unit,metal,mx(hu+du*(L-.38),k+dk*(L-.38),.42,.36,y0+3.1,.055));}
    else if(o.k==='c'){const L=w/2+.08;box(o.a0,o.a0+L,cm-.13,cm-.03,y0+.03,o.y1,M.door);box(o.a1-L,o.a1,cm+.03,cm+.13,y0+.03,o.y1,M.door);for(const u of [o.a0+.25,o.a1-.25])box(u-.05,u+.05,cm-.17,cm+.17,y0+2.9,y0+3.4,metal);solid(...(h?[o.a0,c0,o.a1,c1]:[c0,o.a0,c1,o.a1]),y0,y0+9);}
    else if(o.k==='p')box(o.a0,o.a0+w*.22,cm-.06,cm+.06,y0+.03,o.y1,M.door);
    else if(o.k==='b'){for(const [a,sg] of [[o.a0,1],[o.a1,-1]]){const L=w/4;const p=[a+sg*.04,c1],m=[a+sg*L*.45,c1+L*.85],e=[a+sg*L*.9,c1];for(const [q0,q1] of [[p,m],[m,e]]){const A=h?[q0[0],y0+H/2,q0[1]]:[q0[1],y0+H/2,q0[0]],C=h?[q1[0],y0+H/2,q1[1]]:[q1[1],y0+H/2,q1[0]];beam(A,C,.1,M.door,H-.04);}}}
  }

  /* ---------- floors, ceilings, foundation ---------- */
  const wetFloor={primary:fin.primary.floor,secondary:fin.secondary.floor,laundry:fin.secondary.floor,powder:null};
  const R=(f,r)=>[X(f,r[0]),Z(f,r[1]),X(f,r[2]),Z(f,r[3])];
  let voidR=null,stair=null;
  if(two){const v=P.floors[2].void;voidR=R(2,v);const q=P.floors[1].stair;stair={x0:X(1,q.x0),x1:X(1,q.x1),m0:X(1,q.m0),m1:X(1,q.m1),z0:Z(1,q.z0),zl:Z(1,q.zl),z1:Z(1,q.z1)};voidR[3]=stair.z1;} // the opening ends exactly where the top step does
  into(G.f1,()=>{
    plate(foot[1],[],home.basement?-.35:-.4,F1-.03,M.concrete);if(home.basement)sheet(foot[1],[],-.36,M.ceil,true);sheet(foot[1],[],F1,wood);
    for(const [k,...r] of P.floors[1].wet)if(wetFloor[k])sheet(rc(...R(1,r)),[],F1+.012,M.tile(...wetFloor[k]));
  });
  const patio=P.patio,pf=k=>X(1,patio[k]),pz=k=>Z(1,patio[k]),px0=pf('x0'),pe=pf('e'),pl=pf('l'),pz0=pz('z0'),pzm=pz('zm'),pz1=pz('z1');
  const bal=P.balcony&&{x0:X(2,P.balcony.x0),x1:X(2,P.balcony.x1),z0:Z(2,P.balcony.z0),z1:Z(2,P.balcony.z1)};
  if(two)into(G.f2,()=>{
    const hole=rc(...voidR);plate(foot[2],[hole],CL1,F2-.03,M.ceil);sheet(foot[2],[hole],F2,wood);
    for(const [k,...r] of P.floors[2].wet)if(wetFloor[k])sheet(rc(...R(2,r)),[],F2+.012,M.tile(...wetFloor[k]));
    plate(rc(Math.max(bal.x0,pl),WZ-.05,bal.x1,D),[],CL1,B1,M.ceil);if(bal.x0<pl)plate(rc(bal.x0,WZ-.05,pl,D),[],CL1,B1,trim);sheet(rc(bal.x0,WZ,bal.x1,D),[],BAL,M.paver);plate(rc(bal.x0,WZ,bal.x1,D),[],B1,BAL-.01,M.deckSide);
    // boards under the overhang above the patio
    plate(rc(0,0,pe,WZ),[],CL1-.12,CL1,M.wood);
    skin('n',-.12,rc(0,CL1-.12,pe,B0),[],V('V'));skin('w',-.12,rc(0,CL1-.12,WZ,B0),[],trim);skin('s',WZ+.12,rc(0,CL1-.12,bal.x0,B0),[],V('V'));
    // trim band around the whole second floor line
    const band=(x0,z0,x1,z1)=>B(x0,z0,x1,z1,B0,B1,trim);
    band(-.2,-.2,W+.2,0);band(-.2,-.2,0,WZ+.2);band(W,-.2,W+.2,D+.2);band(bal.x0-.2,D,W+.2,D+.2);band(-.2,WZ,bal.x0,WZ+.2);band(bal.x0-.2,WZ,bal.x0,D+.2);
  });

  walls(1);if(two)walls(2);
  /* corner boards on every outside corner */
  function corners(f,y0,y1){const p=foot[f],n=p.length;let ar=0;for(let i=0;i<n;i++)ar+=p[i][0]*p[(i+1)%n][1]-p[(i+1)%n][0]*p[i][1];
    for(let i=0;i<n;i++){const a=p[(i+n-1)%n],b=p[i],c=p[(i+1)%n],cr=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);if(cr*ar<=0)continue;
      const ix=Math.sign((a[0]-b[0])+(c[0]-b[0])),iz=Math.sign((a[1]-b[1])+(c[1]-b[1]));B(b[0]-ix*.17,b[1]-iz*.17,b[0]+ix*.26,b[1]+iz*.26,y0,y1,trim);}}
  into(G.f1,()=>corners(1,G0,CL1));if(two)into(G.f2,()=>corners(2,B1,PL));

  /* ---------- stairs: up the right flight, across a landing, back up the left ---------- */
  const mid=stair&&F1+(F2-F1)/2;
  if(stair)into(G.f1,()=>{const {x0,x1,m0,m1,z0,zl,z1}=stair,n=8,r=(F2-F1)/16,t=(z1-zl)/(n-1),edge=M.col('#'+new T.Color(home.floor).multiplyScalar(.5).getHexString(),{roughness:.7});
    for(let i=0;i<n-1;i++){const za=z1-i*t,zb=za-t,y=F1+(i+1)*r;B(m1,zb,x1,za,F1,y-.1,M.base);B(m1,zb,x1,za+.08,y-.1,y,treads);B(m1,za,x1,za+.1,y-.06,y+.012,edge,true);}
    B(x0,z0,x1,zl,F1,mid-.1,M.base);B(x0,z0,x1,zl+.0,mid-.1,mid,treads);
    for(let i=0;i<n-1;i++){const za=zl+i*t,zb=za+t,y=mid+(i+1)*r;B(x0,za,m0,zb,y-.85,y-.1,M.base);B(x0,za-.08,m0,zb,y-.1,y,treads);B(x0,za-.1,m0,za,y-.06,y+.012,edge,true);}
    beam([x1-.18,F1+3,z1],[x1-.18,mid+3,zl],.12,M.oak);beam([x0+.18,mid+3,zl],[x0+.18,F2+3,z1],.12,M.oak);});
  // line the opening so the floor structure is not left bare
  if(two)into(G.f2,()=>{const [a,b,c,d]=voidR,m=M.paint,y0=CL1-.05,y1=F2+.01;B(a-.02,b-.02,a+.05,d,y0,y1,m);B(c-.05,b-.02,c+.02,d,y0,y1,m);B(a,b-.02,c,b+.05,y0,y1,m);B(stair.m1,d-.05,c,d+.02,y0,y1,m);B(a,d-.6,stair.m1,d,CL1-.01,F2-.84,m);});
  if(two)into(G.f2,()=>{const [vx0,,vx1,vz1]=voidR,m1=X(2,P.floors[2].void[5]),y=F2;B(m1,vz1-.02,vx1,vz1+.12,y+3.1,y+3.25,M.oak);for(let u=m1+.1;u<vx1;u+=.42)B(u-.03,vz1+.02,u+.03,vz1+.08,y,y+3.1,M.metal,true);solid(m1,vz1-.05,vx1,vz1+.12,y,y+3.2);});

  /* ---------- closets ---------- */
  for(const f of two?[1,2]:[1])into(G['f'+f],()=>{const y=f===2?F2:F1;for(const [a,b,c,d,dir] of P.floors[f].closets){const k=face(R(f,[a,b,c,d]),dir),dp=Math.min(1.25,k.dep*.7);
    k.p(.02,k.L-.02,y+5.6,y+5.68,k.dep-dp,k.dep-.02,M.base);k.p(.02,k.L-.02,y+5.36,y+5.44,k.dep-dp+.15,k.dep-dp+.23,metal);}});

  /* ---------- kitchens ---------- */
  const shadeOf=m=>M.col('#'+m.color.clone().multiplyScalar(.93).getHexString(),{roughness:.6});
  function fronts(k,u0,u1,y0,y1,m,opt={}){const n=Math.max(1,Math.round((u1-u0)/(opt.w||1.7))),s0=(u1-u0)/n;for(let i=0;i<n;i++){const a=u0+i*s0+.03,b=u0+(i+1)*s0-.03;
      const door=(v0,v1)=>{const w=Math.min(.2,(b-a)*.22);k.p(a,b,v0,v1,-.02,.02,shadeOf(m));k.p(a,a+w,v0,v1,-.055,-.02,m);k.p(b-w,b,v0,v1,-.055,-.02,m);k.p(a+w,b-w,v0,v0+w,-.055,-.02,m);k.p(a+w,b-w,v1-w,v1,-.055,-.02,m);};
      if(opt.drawer){k.p(a,b,y1-.62,y1-.03,-.055,.02,m);k.p((a+b)/2-.25,(a+b)/2+.25,y1-.35,y1-.31,-.13,-.055,metal);door(y0+.03,y1-.68);}else door(y0+.03,y1-.03);
      const hu=i%2?a+.12:b-.12,hy=opt.up?y0+.25:y1-(opt.drawer?1.35:.8);k.p(hu-.03,hu+.03,hy,hy+.5,-.12,-.05,metal);}}
  function lower(r,dir,m,top,y,opt={}){const k=face(r,dir);k.p(0,k.L,y,y+.33,.25,k.dep,M.dark);k.p(0,k.L,y+.33,y+2.88,.05,k.dep,m);fronts(k,0,k.L,y+.33,y+2.88,m,{drawer:!opt.plain});k.p(-(opt.lip||0),k.L+(opt.lip||0),y+2.88,y+3,-.1,k.dep,top);solid(...r,y,y+3);return k;}
  function faucet(x,z,dir,y,m=metal){const [dx,dz]=VEC[dir];cyl(x,z,.045,y,y+.95,m);beam([x,y+.95,z],[x+dx*.55,y+.95,z+dz*.55],.07,m);beam([x+dx*.52,y+.95,z+dz*.52],[x+dx*.52,y+.68,z+dz*.52],.07,m);}
  function sinkAt(x,z,w,d,y){B(x-w/2-.05,z-d/2-.05,x+w/2+.05,z+d/2+.05,y,y+.012,M.steel);B(x-w/2,z-d/2,x+w/2,z+d/2,y+.004,y+.02,M.col('#8b9094',{roughness:.4,metalness:.3}));cyl(x,z,.1,y+.01,y+.028,M.dark);}
  const KY=F1,K=P.floors[1].kitchen;
  into(G.f1,()=>{const y=KY,q=r=>R(1,r);
    for(const b of K.base)lower(q(b),b[4],cab,quartz,y);
    for(const b of K.upper){const k=face(q(b),b[4]);k.p(0,k.L,y+4.5,y+7.6,.04,k.dep,cab);if(k.L>.4)fronts(k,0,k.L,y+4.5,y+7.6,cab,{up:true});}
    for(const [d,c,a0,a1] of K.splash){const m=M.tile(...(home.unit==='B'?['arab','#e6dfd4']:fin.splash));const h=d==='h',cc=h?Z(1,c):X(1,c),u0=h?X(1,a0):Z(1,a0),u1=h?X(1,a1):Z(1,a1);
      const midc=h?Z(1,K.base[0][1])/2+Z(1,K.base[0][3])/2:X(1,K.base[0][0])/2+X(1,K.base[0][2])/2,bk=K.base.map(b=>q(b)).find(b=>h?Math.abs(b[1]-cc)<.3||Math.abs(b[3]-cc)<.3:Math.abs(b[0]-cc)<.3||Math.abs(b[2]-cc)<.3)||[0,0,0,0];
      const low=h?Math.abs(bk[1]-cc)<.3:Math.abs(bk[0]-cc)<.3,dir=h?(low?'s':'n'):(low?'e':'w');panel(dir,cc+(low?.03:-.03),u0,u1,y+3,y+4.6,m);}
    {const r=q(K.range),k=face(r,K.range[4]),st=M.steel;k.p(0,k.L,y+.1,y+3.02,-.08,k.dep,st);k.p(.15,k.L-.15,y+.75,y+2.25,-.1,0,M.dark);k.p(.12,k.L-.12,y+2.42,y+2.5,-.2,-.12,st);k.p(.05,k.L-.05,y+3.02,y+3.05,.05,k.dep-.1,M.dark);
      for(const [u,d] of [[.28,.3],[.72,.3],[.28,.72],[.72,.72]]){const c=k.at(k.L*u,k.dep*d);cyl(c[0],c[1],.27,y+3.05,y+3.08,M.metal);}for(let i=0;i<5;i++)k.p(k.L*(.18+.16*i)-.05,k.L*(.18+.16*i)+.05,y+2.68,y+2.78,-.15,-.08,M.dark);solid(...r,y,y+3);}
    {const k=face(q(K.hood),K.hood[4]);k.p(.05,k.L-.05,y+5.7,y+6.1,-.35,k.dep,M.steel);k.p(k.L/2-.5,k.L/2+.5,y+6.1,y+8.98,k.dep*.35,k.dep,M.steel);}
    if(K.dw){const k=face(q(K.dw),K.dw[4]);k.p(.03,k.L-.03,y+.35,y+2.84,-.08,.1,M.steel);k.p(.2,k.L-.2,y+2.5,y+2.56,-.18,-.12,M.steel);}
    {const r=q(K.fridge),k=face(r,K.fridge[4]);k.p(0,k.L,y+.08,y+5.9,.06,k.dep,M.steel);k.p(.03,k.L/2-.02,y+2.1,y+5.86,-.04,.06,M.steel);k.p(k.L/2+.02,k.L-.03,y+2.1,y+5.86,-.04,.06,M.steel);k.p(.03,k.L-.03,y+.15,y+2.04,-.04,.06,M.steel);
      for(const u of [-.12,.12])k.p(k.L/2+u-.03,k.L/2+u+.03,y+2.5,y+4.6,-.14,-.08,M.dark);k.p(.3,k.L-.3,y+1.78,y+1.84,-.14,-.08,M.dark);k.p(0,k.L,y+6.05,y+7.6,.5,k.dep,cab);solid(...r,y,y+6);}
    if(K.pantry){const r=q(K.pantry),k=face(r,K.pantry[4]);k.p(0,k.L,y,y+7.6,.05,k.dep,cab);fronts(k,0,k.L,y+.3,y+7.6,cab,{w:1.4});solid(...r,y,y+7.6);}
    const wet2=(x,z,dir,along)=>{const [dx,dz]=VEC[dir];sinkAt(x,z,along?2.3:1.45,along?1.45:2.3,y+3);const fx=x-dx*.88,fz=z-dz*.88,n=8,r=.33;cyl(fx,fz,.055,y+3,y+4.15,metal);cyl(fx,fz,.09,y+3,y+3.08,metal);for(let i=0;i<n;i++){const a=i/n*Math.PI,b=(i+1)/n*Math.PI,g=t=>[fx+dx*r*(1-Math.cos(t)),y+4.15+r*Math.sin(t),fz+dz*r*(1-Math.cos(t))];beam(g(a),g(b),.085,metal);}cyl(fx+dx*r*2,fz+dz*r*2,.055,y+3.85,y+4.17,metal);};
    if(K.sink)wet2(X(1,K.sink[0]),Z(1,K.sink[1]),K.sink[2],K.sink[2]==='n'||K.sink[2]==='s');
    if(K.island){const r=q(K.island),cs=K.island[4],ss=K.island[5],[dx,dz]=VEC[ss],in_=r.slice(),ov=1;if(dx>0)in_[2]-=ov;if(dx<0)in_[0]+=ov;if(dz>0)in_[3]-=ov;if(dz<0)in_[1]+=ov;
      const k=face(in_,cs);k.p(.1,k.L-.1,y,y+.33,.25,k.dep,M.dark);k.p(.1,k.L-.1,y+.33,y+2.88,.08,k.dep,cab);fronts(k,.1,k.L-.1,y+.33,y+2.88,cab,{drawer:true});B(r[0],r[1],r[2],r[3],y+2.85,y+3,quartz);
      if(home.waterfall){const f2=face(r,cs);f2.p(0,.13,y,y+3,0,f2.dep,quartz);f2.p(f2.L-.13,f2.L,y,y+3,0,f2.dep,quartz);}
      if(K.idw){const u=X(1,K.idw[0])-in_[0],v=X(1,K.idw[1])-in_[0];k.p(u,v,y+.35,y+2.84,-.09,.1,M.steel);k.p(u+.2,v-.2,y+2.5,y+2.56,-.18,-.12,M.steel);}
      const i=K.isink;wet2(X(1,i[0]),Z(1,i[1]),cs,cs==='n'||cs==='s');solid(...r,y,y+3);
      const long=r[2]-r[0]>r[3]-r[1],cx=(r[0]+r[2])/2,cz=(r[1]+r[3])/2;
      if(home.pend)for(const t of [-.27,.27]){const x=long?cx+(r[2]-r[0])*t:cx,z=long?cz:cz+(r[3]-r[1])*t;cyl(x,z,.025,y+6.5,y+9,metal);cyl(x,z,.18,y+8.93,y+9,metal);
        if(home.pend==='glass'){inst(domeG,M.clear,mat4(x,y+5.75,z,.5,.8,.5));ball(x,y+6.05,z,.13,M.glow);cyl(x,z,.1,y+6.35,y+6.6,metal);}
        else if(home.pend==='dome'){inst(domeG,M.col(fin.metal,{metalness:.4,roughness:.3,side:2}),mat4(x,y+5.9,z,.62,.62,.62));ball(x,y+5.98,z,.14,M.glow);}
        else{inst(cupG,M.col('#efe8da',{side:2,emissive:'#3a3428'}),mat4(x,y+6.1,z,.62,.8,.62));cyl(x,z,.09,y+6.45,y+6.6,metal);}}}
  });

  /* ---------- baths, laundry, mud bench ---------- */
  function bathOf(f,x,z){const w=P.floors[f].wet.find(q=>x>=q[1]-8&&x<=q[3]+8&&z>=q[2]-8&&z<=q[4]+8);return w?w[0]:'secondary';}
  for(const f of two?[1,2]:[1])into(G['f'+f],()=>{const y=f===2?F2:F1;
    for(const it of P.floors[f].fix){const [k]=it;
      if(k==='toilet'){const x=X(f,it[1]),z=Z(f,it[2]),[dx,dz]=VEC[it[3]],W2=(a,b,c,y0,y1)=>{const x0=x+dx*a-(dz?c:0),x1=x+dx*b+(dz?c:0),z0=z+dz*a-(dx?c:0),z1=z+dz*b+(dx?c:0);B(x0,z0,x1,z1,y0,y1,M.white);};
        W2(.04,.68,.75,y+1.15,y+2.45);W2(.02,.72,.8,y+2.45,y+2.55);W2(.5,1.7,.42,y,y+1.05);inst(cylG,M.white,mat4(x+dx*1.5,y+1.22,z+dz*1.5,dx?1:.62,.34,dx?.62:1));solid(x-(dx?0:.7)+Math.min(0,dx*2.3),z-(dz?0:.7)+Math.min(0,dz*2.3),x+(dx?0:.7)+Math.max(0,dx*2.3),z+(dz?0:.7)+Math.max(0,dz*2.3),y,y+2.5);continue;}
      if(k==='wh'){const x=X(f,it[1]),z=Z(f,it[2]),r=it[3]/s*.92;cyl(x,z,r,y+.1,y+4.9,M.col('#d9d8d4',{roughness:.5}));cyl(x,z,r*1.02,y+4.9,y+5,M.steel);cyl(x+r*.4,z,.06,y+5,y+6.4,M.col('#b06f45'));cyl(x-r*.4,z,.06,y+5,y+6.4,M.steel);solid(x-r,z-r,x+r,z+r,y,y+5);continue;}
      const r=R(f,it.slice(1,5)),dir=it[5],b=bathOf(f,(it[1]+it[3])/2,(it[2]+it[4])/2),bf=fin[b]||fin.secondary;
      if(k==='wd'){const q=face(r,dir);for(const v of [0,3.05]){q.p(0,q.L,y+v,y+v+3,.05,q.dep,M.white);const c=q.at(q.L/2,.03);inst(cylG,M.dark,mat4(c[0],y+v+1.45,c[1],.8,.07,.8,dir==='s'||dir==='n'?Math.PI/2:0,0,dir==='e'||dir==='w'?Math.PI/2:0));q.p(.15,q.L-.15,y+v+2.6,y+v+2.85,-.01,.05,M.col('#c9cbcc'));}solid(...r,y,y+6);}
      else if(k==='pedestal'){const q=face(r,dir),c=q.at(q.L/2,q.dep*.5);cyl(c[0],c[1],.28,y,y+2.4,M.white);q.p(0,q.L,y+2.4,y+2.85,0,q.dep,M.white);q.p(.3,q.L-.3,y+2.84,y+2.87,.25,q.dep-.45,M.col('#d5d8d9'));const w=q.at(q.L/2,q.dep-.2);faucet(w[0],w[1],dir,y+2.6);const m=q.p;m(.1,q.L-.1,y+3.9,y+6.6,q.dep-.08,q.dep-.03,M.mirror);solid(...r,y,y+3);}
      else if(k==='mud'){const q=face(r,dir);q.p(0,q.L,y+1.35,y+1.5,0,q.dep,M.oak);q.p(0,.1,y,y+1.35,.05,q.dep,cab);q.p(q.L-.1,q.L,y,y+1.35,.05,q.dep,cab);q.p(q.L/2-.05,q.L/2+.05,y,y+1.35,.05,q.dep,cab);q.p(0,q.L,y+1.5,y+6.4,q.dep-.08,q.dep,cab);q.p(0,q.L,y+6.4,y+6.5,q.dep-1,q.dep,M.oak);
        for(let u=.6;u<q.L-.3;u+=.9)q.p(u-.04,u+.04,y+5,y+5.25,q.dep-.28,q.dep-.08,metal);solid(...r,y,y+1.5);}
      else if(k==='vanity'){const m=M.col(bf.cab,{roughness:.6}),tp=M.quartz(bf.top,fin.vein),q=lower(r,dir,m,tp,y-.12,{});q.p(0,q.L,y+2.88,y+3.2,q.dep-.08,q.dep-.02,tp);
        const hz=dir==='n'||dir==='s';for(const p of it[6]){const u=hz?X(f,p)-r[0]:Z(f,p)-r[1],c=q.at(u,q.dep*.48);B(c[0]-(hz?.75:.5),c[1]-(hz?.5:.75),c[0]+(hz?.75:.5),c[1]+(hz?.5:.75),y+2.88,y+2.9,M.white);B(c[0]-(hz?.66:.41),c[1]-(hz?.41:.66),c[0]+(hz?.66:.41),c[1]+(hz?.41:.66),y+2.885,y+2.91,M.col('#dfe3e4'));
          const w=q.at(u,q.dep-.32);faucet(w[0],w[1],dir,y+2.88);q.p(Math.max(.1,u-1.05),Math.min(q.L-.1,u+1.05),y+3.6,y+6.6,q.dep-.09,q.dep-.03,M.mirror);
          q.p(u-.8,u+.8,y+6.95,y+7.05,q.dep-.2,q.dep-.03,metal);for(const t of [-.55,0,.55])q.p(u+t-.12,u+t+.12,y+6.8,y+7.25,q.dep-.42,q.dep-.2,M.glow);}}
      else if(k==='tub'){const hz=r[2]-r[0]>r[3]-r[1];B(r[0],r[1],r[2],r[3],y,y+1.25,M.white);const i=.22;for(const e of [[r[0],r[1],r[2],r[1]+i],[r[0],r[3]-i,r[2],r[3]],[r[0],r[1],r[0]+i,r[3]],[r[2]-i,r[1],r[2],r[3]]])B(...e,y+1.25,y+1.55,M.white);B(r[0]+i,r[1]+i,r[2]-i,r[3]-i,y+1.25,y+1.27,M.col('#e4e7e7'));
        const wm=M.tile(...bf.wall);panel('s',r[1]+.02,r[0],r[2],y+1.5,y+7.4,wm);panel('e',r[0]+.02,r[1],r[3],y+1.5,y+7.4,wm);panel('w',r[2]-.02,r[1],r[3],y+1.5,y+7.4,wm);
        const fx=it[5]==='e'?r[2]-.1:r[0]+.1,sg=it[5]==='e'?-1:1,cz=(r[1]+r[3])/2;beam([fx,y+2.1,cz],[fx+sg*.5,y+2.1,cz],.12,metal);beam([fx,y+6.6,cz],[fx+sg*.6,y+6.4,cz],.07,metal);inst(cylG,metal,mat4(fx+sg*.6,y+6.35,cz,.24,.07,.24));solid(...r,y,y+1.5);}
      else if(k==='shower'){const open=dir,hd=it[6],wm=M.tile(...bf.wall);B(r[0],r[1],r[2],r[3],y,y+.14,M.white);sheet(rc(r[0]+.12,r[1]+.12,r[2]-.12,r[3]-.12),[],y+.15,M.tile('mosaic',bf.floor[1]));
        const pn={n:['s',r[1]+.02,r[0],r[2]],s:['n',r[3]-.02,r[0],r[2]],w:['e',r[0]+.02,r[1],r[3]],e:['w',r[2]-.02,r[1],r[3]]};for(const sd of 'nsew')if(sd!==open)panel(pn[sd][0],pn[sd][1],pn[sd][2],pn[sd][3],y+.14,y+7.6,wm);
        const q=face(r,open);q.p(.05,q.L-.05,y+.14,y+.24,0,.12,metal);q.p(.05,q.L*.52,y+.24,y+6.6,.04,.08,M.clear,true);q.p(q.L*.52,q.L-.05,y+.24,y+6.6,.02,.06,M.clear,true);q.p(.05,q.L-.05,y+6.6,y+6.68,0,.12,metal);q.p(q.L*.6-.03,q.L*.6+.03,y+2.8,y+4,-.12,-.06,metal);
        const hz=hd==='w'||hd==='e',sg=hd==='w'||hd==='n'?1:-1,hx=hd==='w'?r[0]+.1:hd==='e'?r[2]-.1:(r[0]+r[2])/2,hzz=hd==='n'?r[1]+.1:hd==='s'?r[3]-.1:(r[1]+r[3])/2;const e=hz?[hx+sg*.7,y+6.5,hzz]:[hx,y+6.5,hzz+sg*.7];beam([hx,y+6.7,hzz],e,.07,metal);inst(cylG,metal,mat4(e[0],e[1]-.05,e[2],.3,.07,.3));cyl(hx,hzz,.12,y+3.6,y+3.8,metal);
        solid(...r,y,y+7);}
    }});

  /* ---------- patio, landings, screens ---------- */
  const deckBox=(x0,z0,x1,z1,y0,y1)=>{plate(rc(x0,z0,x1,z1),[],y0,y1-.01,M.deckSide);sheet(rc(x0,z0,x1,z1),[],y1,M.deck);};
  const rail=(axis,c,u0,u1,yb)=>{const Q=(a0,a1,y0,y1,w)=>axis==='x'?B(c-w/2,a0,c+w/2,a1,y0,y1,M.metal):B(a0,c-w/2,a1,c+w/2,y0,y1,M.metal);Q(u0,u1,yb+3.3,yb+3.42,.2);for(const h of [.4,1,1.6,2.2,2.8])Q(u0,u1,yb+h,yb+h+.05,.05);
    const n=Math.ceil((u1-u0)/4.6);for(let i=0;i<=n;i++){const u=u0+(u1-u0)*i/n;Q(u-.06,u+.06,yb,yb+3.42,.12);}axis==='x'?solid(c-.1,u0,c+.1,u1,yb,yb+3.4):solid(u0,c-.1,u1,c+.1,yb,yb+3.4);};
  const decks=[];
  into(G.f1,()=>{
    if(two){deckBox(-.9,pz0,pe,pzm,.25,G0);deckBox(-.9,pzm,pl,pz1,.25,G0);decks.push([-.9,pz0,pe,pzm],[-.9,pzm,pl,pz1]);}
    else if(home.key==='B'){deckBox(-.6,pz0,pe,pz1,.25,G0);decks.push([-.6,pz0,pe,pz1]);}
    else{deckBox(px0,pz0,pe,pz1,.25,G0);decks.push([px0,pz0,pe,pz1]);}
    if(P.landing){const [a,b,c,d]=R(1,P.landing);deckBox(a,b,c,d,.25,G0);decks.push([a,b,c,d]);}
    if(P.landing2){const [a,b,c,d]=R(1,P.landing2);deckBox(a,b,c,d,.25,G0);decks.push([a,b,c,d]);}
    const pt=two?9.15:home.key==='B'?FT+9.2:0;
    if(pt)for(const [a,b] of patio.posts){const x=X(1,a),z=Z(1,b);B(x-.31,z-.31,x+.31,z+.31,G0,two?pt:CL1,M.timber);B(x-.5,z-.5,x+.5,z+.5,-.1,.28,M.concrete);solid(x-.31,z-.31,x+.31,z+.31,0,9);}
    if(two){B(.02,-.5,.64,D+.5,9.15,CL1-.14,M.timber);B(.64,.05,pe,.6,9.15,CL1-.14,M.timber);B(.64,D-.62,pl,D-.06,9.15,CL1,M.timber);
      for(let y=G0+.3;y<9;y+=.42){B(.66,.2,pe-.02,.4,y,y+.3,M.timber);B(.66,D-.4,pl-3.1,D-.2,y,y+.3,M.timber);}B(pl-3.2,D-.42,pl-3,D-.18,G0,9.15,M.timber);solid(.6,.15,pe,.45,0,9);solid(.6,D-.45,pl-3,D-.15,0,9);}
    else if(home.key==='B'){for(let y=G0+.3;y<9.4;y+=.42)B(.6,.2,pe-.02,.4,y,y+.3,M.timber);solid(.6,.15,pe,.45,0,9);}
    else{const x=X(1,patio.posts[0][0]),z=Z(1,patio.posts[0][1]);B(x-.25,z-.25,x+.25,z+.25,G0,CL1-1,M.timber);B(x-.5,z-.5,x+.5,z+.5,-.1,.28,M.concrete);solid(x-.3,z-.3,x+.3,z+.3,0,9);rail('x',.32,21.6,z-.25,G0);rail('z',z,x+.25,pe-.05,G0);
      B(-.18,Z(1,330)-.05,0,WZ+.1,CL1-.32,CL1,trim);}
  });

  /* ---------- second floor outside: porch roof, balcony, canopy ---------- */
  const PT=x=>10.5+(x+1.3)*2.7/12,PTH=.46;
  if(two)into(G.f2,()=>{
    const pp=x2=>[[-1.3,PT(-1.3)],[x2,PT(x2)],[x2,PT(x2)-PTH],[-1.3,PT(-1.3)-PTH]],em=[shingle,trim,M.wood,trim];
    prism('z',pp(-.12),-.6,WZ+.02,em,trim);prism('z',pp(bal.x0+.02),WZ+.02,D+.7,em,trim);
    for(let z=-.3;z<D+.6;z+=1.6)inst(unit,M.timber,mat4(-.4,PT(-.4)-PTH-.12,z,1.7,.24,.2,0,0,Math.atan(2.7/12)));
    if(P.landing){const [a,b,,d]=R(1,P.landing),x=a+.12;prism('z',[[x,11.05],[x+3,10.5],[x+3,10.05],[x,10.6]],b-.35,D+.35,[shingle,trim,M.wood,trim],trim);
      for(const z of [b,D-.35]){B(x-.1,z-.18,x+.3,z+.18,8.5,10.6,M.timber);beam([x+.2,8.8,z],[x+2.45,10.1,z],.3,M.timber);}B(x+2.55,b-.35,x+3,D+.35,9.8,10.1,M.timber);for(let z=b;z<D+.3;z+=1.5)inst(unit,M.timber,mat4(x+1.6,10.18,z,2.9,.2,.2,0,0,-.18));}
    // balcony posts and rail
    const ps=P.balcony.posts.map(p=>[X(2,p[0]),Z(2,p[1])]),z=D-.36;
    for(const [x] of ps){B(x-.3,z-.3,x+.3,z+.3,BAL,PL-1,M.timber);solid(x-.3,z-.3,x+.3,z+.3,BAL,PL);}
    rail('x',bal.x0+.3,WZ+.15,z-.3,BAL);
    if(P.balcony.open){for(let i=0;i<ps.length-1;i++)rail('z',z,ps[i][0]+.3,ps[i+1][0]-.3,BAL);rail('x',bal.x1-.3,WZ+.15,z-.3,BAL);}else rail('z',z,bal.x0+.6,bal.x1-.02,BAL);
  });

  /* ---------- roof ---------- */
  const OVF=1.5,OVZ=1.65,gb=P.roof.gb,xs=P.roof.xs,se=P.roof.se;
  const gTop=z=>FT+gb+.9+(RZ-Math.abs(z-RZ))*2/3,gBot=z=>gTop(z)-.9,sBot=z=>PL+(D-z)*.25,sTop=z=>sBot(z)+.72;
  const solve=(f,a,b)=>{for(let i=0;i<60;i++){const m=(a+b)/2;if(f(a)*f(m)<=0)b=m;else a=m;}return (a+b)/2;};
  const ZT=solve(z=>gTop(z)-sTop(z),RZ,WZ+OVZ),ZF=solve(z=>sBot(z)-gTop(z),RZ,WZ+OVZ);
  const wf=home.key==='B'?pe:0;                                 // wing front wall
  const liveW=home.key==='F'?null:home.key==='B'?0:home.key==='C'?pe:bal.x1; // living side front wall
  const liveE=home.key==='F'?null:home.key==='B'?X(1,1430):W;    // living side back wall
  const xg=liveW===null?W:liveW,xb=liveE===null?W:liveE,gx1=W+se+.55;
  into(G.roof,()=>{
    sheet(foot[tf],[],PL-.02,M.ceil,true);plate(foot[tf],[],PL,PL+.12,M.ceil);
    const gp=z2=>[[-OVZ,gTop(-OVZ)],[RZ,gTop(RZ)],[z2,gTop(z2)],[z2,gBot(z2)],[RZ,gBot(RZ)],[-OVZ,gBot(-OVZ)]],ge=[shingle,shingle,fascia,M.soffit,M.soffit,fascia],full=WZ+OVZ;
    prism('x',gp(full),-OVF,xg,ge,fascia);if(xb>xg)prism('x',gp(ZT+.3),xg,xb,ge,fascia);prism('x',gp(full),xb,gx1,ge,fascia);
    const zs=ZT-.2,sx1=xb+se;prism('x',[[zs,sTop(zs)],[D+OVZ,sTop(D+OVZ)],[D+OVZ,sBot(D+OVZ)],[zs,sBot(zs)]],xs,sx1,[shingle,fascia,M.soffit,fascia],fascia);
    B(-OVF-.05,RZ-.42,gx1+.05,RZ+.42,gTop(RZ)-.22,gTop(RZ)+.12,trim);
    // walls between the ceiling and the roof
    const fk=(sd,u)=>{const t=tops.find(q=>q.sd===sd&&u>=q.u0-.1&&u<=q.u1+.1);return t?t.k:'V';},th=.4;
    skin('n',-.12,rc(wf,PL,W,gBot(0)+.02),[],V(fk('n',W/2)),th);
    skin('w',wf-.12,[[0,PL],[WZ,PL],[WZ,gBot(WZ)],[RZ,gBot(RZ)],[0,gBot(0)]],[],V('V'),th);
    skin('e',W+.12,[[0,PL],[WZ,PL],[WZ,gBot(WZ)],[RZ,gBot(RZ)],[0,gBot(0)]],[],V('V'),th);
    if(xg>wf)skin('s',WZ+.12,rc(wf,PL,xg,gBot(WZ)+.02),[],V(fk('s',(wf+xg)/2)),th);
    if(xb<W)skin('s',WZ+.12,rc(xb,PL,W,gBot(WZ)+.02),[],V('V'),th);
    if(liveW!==null){const lw=[[WZ,PL],[D,PL],[D,PL+.02],[ZF,sBot(ZF)],[ZF,gBot(ZF)],[WZ,gBot(WZ)]];skin('w',liveW-.12,lw,[],V('L'),th);skin('e',liveE+.12,lw,[],V('L'),th);}
    // corner boards carry on up to the gable eave
    {const cb=(x,z,ix,iz)=>B(x-ix*.17,z-iz*.17,x+ix*.26,z+iz*.26,PL,gBot(z-iz*.17)+.06,trim);cb(wf,0,1,1);cb(W,0,-1,1);if(xg>wf)cb(wf,WZ,1,-1);if(xb<W)cb(W,WZ,-1,-1);}
    /* gable ends */
    const louver=home.key==='D'||home.key==='F',gy=home.key==='J'?FT+10.55:home.key==='C'?FT+12.8:home.key==='B'?FT+12.65:gBot(RZ)-1.9,hw=(gBot(RZ)-gy)*1.5,gm=louver?M.dark:home.key==='J'?V('L'):M.side('bb',ext.gable),gp2=home.key==='J'?V('V'):M.dark;
    for(const [c,o] of [[wf-.12,-1],[W+.12,1]]){const cc=c+o*.06;
      skin(o<0?'w':'e',cc,[[RZ-hw,gy],[RZ+hw,gy],[RZ,gBot(RZ)-.01]],[],gm,.06);
      if(!louver){const h2=Math.min(WZ/2,hw+.2);B(Math.min(c,c+o*.14),RZ-h2,Math.max(c,c+o*.14),RZ+h2,gy-.3,gy,trim);B(Math.min(cc,cc+o*.05),RZ-.75,Math.max(cc,cc+o*.05),RZ-.25,gy+.05,gBot(RZ)-.7,gp2);B(Math.min(cc,cc+o*.05),RZ+.25,Math.max(cc,cc+o*.05),RZ+.75,gy+.05,gBot(RZ)-.7,gp2);if(home.key==='J')for(const g of [-.8,.8])B(Math.min(cc,cc+o*.09),RZ+g-.07,Math.max(cc,cc+o*.09),RZ+g+.07,gy,gBot(RZ)-.62,trim);}
      gableTimber(o<0?(home.key==='B'?.3:c):c,o);}
    function gableTimber(c,o){const x0=c+o*.32,tb=M.timber,yb=z=>gBot(z)-.02;
      const knee=z=>{const yt=Math.min(yb(z-.2),yb(z+.2));B(Math.min(c,c+o*.34),z-.18,Math.max(c,c+o*.34),z+.18,yt-2.1,yt,tb);B(Math.min(c,c+o*1.3),z-.18,Math.max(c,c+o*1.3),z+.18,yt-.34,yt,tb);beam([c+o*.2,yt-1.8,z],[c+o*1.15,yt-.3,z],.28,tb);};
      if(P.style==='king'||P.style==='knee'){B(Math.min(c,c+o*.36),RZ-.18,Math.max(c,c+o*.36),RZ+.18,yb(RZ)-2.6,yb(RZ),tb);B(Math.min(c,c+o*1.4),RZ-.18,Math.max(c,c+o*1.4),RZ+.18,yb(RZ)-.55,yb(RZ)-.15,tb);beam([c+o*.2,yb(RZ)-2.2,RZ],[c+o*1.2,yb(RZ)-.45,RZ],.28,tb);knee(.35);knee(WZ-.35);}
      else{const x=home.key==='B'&&o<0?c:c+o*.95,zA=home.key==='B'&&o<0?.35:.1,zB=WZ-zA,h=.42,ra=z=>gBot(z)-.3;beam([x,ra(zA),zA],[x,ra(RZ),RZ],.42,tb,h);beam([x,ra(zB),zB],[x,ra(RZ),RZ],.42,tb,h);
        if(P.style==='ring'){const ty=ra(.6)-.15;beam([x,ty,.2],[x,ty,WZ-.2],.09,M.metal);beam([x,ty,RZ],[x,ra(RZ),RZ],.09,M.metal);const rg=new T.TorusGeometry(.36,.07,8,28);const m=mesh(rg,M.metal);m.position.set(x,ty,RZ);m.rotation.y=Math.PI/2;for(const z of [.15,WZ-.15])B(Math.min(c,x+o*.2),z-.22,Math.max(c,x+o*.2),z+.22,ra(.15)-.5,ra(.15)+.15,tb);B(x-.22,RZ-.24,x+.22,RZ+.24,ra(RZ)-.75,ra(RZ)+.1,tb);}
        else{const py=gBot(RZ)-2.35;beam([x,ra(zA)-.35,zA],[x,py,RZ],.34,tb,.38);beam([x,ra(zB)-.35,zB],[x,py,RZ],.34,tb,.38);B(x-.2,RZ-.2,x+.2,RZ+.2,py-.15,ra(RZ),tb);for(const g of [-1,1])beam([x,py+.1,RZ],[x,ra(RZ+g*2.3)-.1,RZ+g*2.3],.3,tb);
          if(home.key==='B'&&o<0){for(const z of [zA,zB])B(x-.31,z-.31,x+.31,z+.31,CL1,ra(zA)+.1,tb);B(x,zA-.28,pe,zA+.28,CL1-.05,CL1+.8,tb);}else{knee(.3);knee(WZ-.3);}}}}
    // eave beam along the open side, and rafter tails
    if(two){B(xs,D-.66,home.key==='F'?W+se-.4:liveW,D-.06,PL-1,PL,M.timber);}
    else if(home.key==='C'){B(-.6,D-.72,pe,D-.12,CL1-1,CL1,M.timber);sheet(rc(-.6,WZ+.1,pe,D),[],PL+.0,M.soffit,true);}
    const pa=Math.atan(.25);for(let x=xs+.4;x<sx1;x+=1.8)inst(unit,home.key==='C'?M.oak:M.col(ext.trim),mat4(x,sBot(D+.8)-.1,D+.85,.16,.2,1.5,pa,0,0));
  });

  /* ---------- outside lights ---------- */
  function lamp(grp,dir,c,u,y){into(grp,()=>{const [dx,dz]=VEC[dir],p=(d,yy)=>dx?[c+dx*d,yy,u]:[u,yy,c+dz*d],bx=(d0,d1,hw,y0,y1)=>{const a=p(d0,0),b=p(d1,0);dx?B(Math.min(a[0],b[0]),u-hw,Math.max(a[0],b[0]),u+hw,y0,y1,M.metal):B(u-hw,Math.min(a[2],b[2]),u+hw,Math.max(a[2],b[2]),y0,y1,M.metal);};
    bx(.12,.2,.16,y-.24,y+.24);bx(.12,.9,.035,y-.035,y+.035);bx(.83,.9,.035,y-.3,y);const q=p(.865,y);inst(coneG,M.metal,mat4(q[0],y-.44,q[2],.42,.36,.42));inst(sphG,M.bulb,mat4(q[0],y-.58,q[2],.13,.13,.13),true);lamps.push(p(.9,y-.95));});}
  if(two){lamp(G.f1,'w',pe,2.2,F1+8.4);lamp(G.f1,'w',pl,(WZ+D)/2,F1+8.4);lamp(G.f2,'s',WZ,bal.x0+(bal.x1-bal.x0)*(P.balcony.open?.62:.42),F2+7.6);lamp(G.f2,'s',WZ,bal.x0+(bal.x1-bal.x0)*(P.balcony.open?.84:.72),F2+7.6);}
  else if(home.key==='B'){lamp(G.f1,'w',pe,2.6,F1+8.7);lamp(G.f1,'w',pe,11.2,F1+8.7);}
  else lamp(G.f1,'w',pe,Z(1,868),F1+8.5);

  /* ---------- finished basement: size only, no layout in the PDF ---------- */
  if(home.basement)into(G.base,()=>{const p=foot[1],n=p.length;plate(p,[],BF-.4,BF-.03,M.concrete);sheet(p,[],BF,wood);
    for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n],h=Math.abs(a[1]-b[1])<.01,x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),z0=Math.min(a[1],b[1]),z1=Math.max(a[1],b[1]),t=.7;
      let r;if(h){const inn=a[0]<b[0]?1:-1;r=[x0,Math.min(z0,z0+inn*t),x1,Math.max(z0,z0+inn*t)];}else{const inn=a[1]<b[1]?-1:1;r=[Math.min(x0,x0+inn*t),z0,Math.max(x0,x0+inn*t),z1];}
      B(...r,BF,-.03,M.paint);B(...r,-.03,-.01,M.cap,true);solid(...r,BF,-.4);}});

  /* ---------- rooms: flood each floor from the plan's labels so walking knows where it is ---------- */
  const inPoly=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;};
  const maps={},cells={};
  for(const f of two?[1,2]:[1]){const st=.5,nx=Math.ceil((W+2)/st),nz=Math.ceil((D+2)/st),g=new Int8Array(nx*nz).fill(-1),hx=(x,z)=>Math.floor((z+1)/st)*nx+Math.floor((x+1)/st);
    for(let i=0;i<nx*nz;i++){const x=(i%nx+.5)*st-1,z=(Math.floor(i/nx)+.5)*st-1;if(!inPoly(foot[f],x,z))g[i]=-2;}
    for(const w of P.floors[f].walls){const h=w[0]==='h',c0=h?Z(f,w[1]):X(f,w[1]),c1=h?Z(f,w[2]):X(f,w[2]),a0=h?X(f,w[3]):Z(f,w[3]),a1=h?X(f,w[4]):Z(f,w[4]);for(let a=a0;a<=a1;a+=st/2)for(let c=c0;c<=c1+.01;c+=Math.max(.12,(c1-c0)/3)){const k=h?hx(a,c):hx(c,a);if(g[k]===-1)g[k]=-2;}}
    P.floors[f].rooms.forEach((r,i)=>{const q=[hx(X(f,r[2]),Z(f,r[3]))];while(q.length){const k=q.pop();if(g[k]!==-1)continue;g[k]=i;q.push(k-1,k+1,k-nx,k+nx);}});
    cells[f]=P.floors[f].rooms.map(r=>({name:r[0],pts:[]}));for(let i=0;i<nx*nz;i++)if(g[i]>=0)cells[f][g[i]].pts.push([(i%nx+.5)*st-1,(Math.floor(i/nx)+.5)*st-1]);
    maps[f]=(x,z)=>{const k=hx(x,z);for(const d of [0,1,-1,nx,-nx,2,-2,2*nx,-2*nx]){const v=g[k+d];if(v>=0)return P.floors[f].rooms[v][0];}return null;};}
  /* ---------- lights, heating units, furniture: rooms.js ---------- */
  const finishRooms=window.LOT12.furnish({home,P,M,two,fin,metal,quartz,into,G,F,B,cyl,ball,beam,inst,mat4,panel,sheet,mesh,rc,solid,X,Z,R,VEC,maps,cells,wins,foot,inPoly,W,D,WZ,F1,F2,CL1,PL,BF,BAL,G0,bal,geo:{unit,cylG,sphG,coneG,cupG,domeG,flatG}});
  finishRooms();
  for(const [grp,q] of queues)for(const b of q.values()){const im=new T.InstancedMesh(b.geo,b.mat,b.list.length);b.list.forEach((mx,i)=>im.setMatrixAt(i,mx));im.castShadow=!b.noShadow;im.receiveShadow=true;im.frustumCulled=false;if(b.mat.transparent)im.renderOrder=1;grp.add(im);}
  if(!two)all.remove(G.f2);if(!home.basement)all.remove(G.base);

  const inR=(r,x,z)=>x>=r[0]&&x<=r[2]&&z>=r[1]&&z<=r[3];
  /* every height someone could stand at over a spot */
  function levels(x,z){const o=[],i1=inPoly(foot[1],x,z);let onFlight=false;
    if(stair&&x>=stair.x0-.2&&x<=stair.x1+.2&&z>=stair.z0&&z<=stair.z1){const {m0,m1,zl,z1}=stair,mm=(m0+m1)/2;
      if(z<=zl){o.push([mid,'Stairs']);onFlight=true;}else if(x>mm){o.push([F1+(z1-z)/(z1-zl)*(mid-F1),'Stairs']);onFlight=true;}else o.push([mid+(z-zl)/(z1-zl)*(F2-mid),'Stairs']);}
    if(i1&&!onFlight)o.push([F1,'1']);
    if(two&&inPoly(foot[2],x,z)&&!inR(voidR,x,z))o.push([F2,'2']);
    if(two&&inR([bal.x0,WZ-.3,bal.x1,D],x,z)&&!inPoly(foot[2],x,z))o.push([BAL,P.floors[2].out[0][0]]);
    if(!i1){const k=decks.findIndex(r=>inR(r,x,z));o.push(k>=0?[G0,k<(two?2:1)?'Covered patio':two?'Back landing':'Side landing']:[0,'Outside']);}
    if(home.basement&&i1)o.push([BF,'Finished basement']);return o;}
  // the kitchen and the storage under the stairs open into the next room, so tell them apart by where their labels sit
  const within=(f,n,x,z)=>{const rs=P.floors[f].rooms,at=r=>[X(f,r[2])-x,Z(f,r[3])-z],c=rs.find(r=>r[0]===n);if(!c)return n;for(const r of rs){const [a,b]=at(r);if(r[0]==='Storage'&&Math.abs(a)<1.6&&Math.abs(b)<1.8)return r[0];if(r[0]==='Kitchen'&&/Living/.test(n)&&Math.hypot(a,b)<8.5&&Math.hypot(a,b)<Math.hypot(...at(c)))return r[0];}return n;};
  const where=(x,z,y)=>{let b=null;for(const l of levels(x,z))if(!b||Math.abs(l[0]-y)<Math.abs(b[0]-y))b=l;if(!b)return '';if(b[1]==='1'||b[1]==='2')return within(+b[1],maps[b[1]](x,z),x,z)||(P.floors[b[1]].closets.some(c=>inR(R(+b[1],c),x,z))?'Closet':'Hall');return b[1];};

  /* labels: rooms by floor, plus the outdoor spaces */
  for(const f of two?[1,2]:[1]){for(const r of P.floors[f].rooms)labels.push({piece:'f'+f,name:r[0],sub:r[1],p:[X(f,r[2]),(f===2?F2:F1)+1.2,Z(f,r[3])]});
    for(const r of P.floors[f].out)labels.push({piece:'f'+f,out:true,name:r[0],sub:r[1],p:[X(f,r[2]),(f===2?BAL:G0)+1.2,Z(f,r[3])]});}
  if(home.basement)labels.push({piece:'base',name:'Finished basement','sub':'1,278 sq ft, no plan given',p:[W/2+2,BF+1.5,D/2]});
  const inner=[];for(const f of two?[1,2]:[1])for(const r of P.floors[f].rooms)if(/Living|Kitchen|Bedroom|Flex/.test(r[0]))inner.push([X(f,r[2]),(f===2?F2:F1)+7.2,Z(f,r[3]),'f'+f,/Living/.test(r[0])?0:/Kitchen/.test(r[0])?1:2]);inner.sort((a,b)=>a[4]-b[4]);
  // start each floor facing the longest open view from where you stand
  const st=f=>{const q=P.floors[f].start,x=X(f,q[0]),z=Z(f,q[1]),y=f===2?F2:F1,tall=solids.filter(o=>o.y0<y+5&&o.y1>y+4.6),far=a=>{let d=0;for(;d<34;d+=.4){const u=x-Math.sin(a)*d,v=z-Math.cos(a)*d;if(!inPoly(foot[f],u,v)||tall.some(o=>u>o.x0&&u<o.x1&&v>o.z0&&v<o.z1))break;}return d;};
    let best=q[2],bs=-1;for(let i=0;i<72;i++){const a=i/72*Math.PI*2-Math.PI;let n=0;for(let k=-4;k<=4;k++)n+=Math.min(26,far(a+k*.1))*(1-Math.abs(k)*.12);if(n>bs){bs=n;best=a;}}return {x,z,yaw:best,y};};
  return {home,group:all,mirror:finishRooms.mirror(),pieces:two?(home.basement?['roof','f2','f1','base']:['roof','f2','f1']):['roof','f1'],G,F,W,D,WZ,RZ,F1,F2,FT,PL,BF,top:gTop(RZ)+.1,foot,solids,doors,labels,lamps,inner,levels,where,decks,start:{1:st(1),2:two?st(2):null,0:home.basement?{x:W/2,z:D/2+2,yaw:1.2,y:BF}:null},X,Z,
    dispose(){all.traverse(o=>{if(o.isInstancedMesh)o.dispose();if(o.geometry&&!o.geometry.userData.shared)o.geometry.dispose();});}};
};
})();
