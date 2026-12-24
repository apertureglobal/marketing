/* Everything inside the rooms: ceiling lights, heating units, curtains, art and furniture, modeled from the photos and videos of the finished model home.
   Called once per home by buildHome. Furniture goes in the F groups, so the Furniture switch hides it. Units are feet. */
(function(){
const T=window.THREE;if(!T||!window.LOT12)return;
/* outlines of the two cut steel panels, traced from the photos: 0 to 1 across, 0 to 1 up */
const ART={"cowboy":[[[0.296,0.691],[0.267,0.683],[0.256,0.674],[0.273,0.637],[0.269,0.628],[0.163,0.602],[0.117,0.581],[0.119,0.571],[0.133,0.566],[0.185,0.567],[0.248,0.575],[0.256,0.564],[0.277,0.562],[0.271,0.552],[0.217,0.52],[0.219,0.513],[0.142,0.486],[0.096,0.465],[0.19,0.494],[0.21,0.495],[0.229,0.488],[0.26,0.467],[0.31,0.443],[0.327,0.418],[0.346,0.404],[0.41,0.38],[0.49,0.291],[0.55,0.263],[0.571,0.26],[0.602,0.244],[0.594,0.223],[0.598,0.208],[0.662,0.166],[0.71,0.146],[0.715,0.135],[0.742,0.111],[0.765,0.102],[0.785,0.085],[0.829,0.075],[0.858,0.059],[0.887,0.052],[0.927,0.035],[0.946,0.033],[0.902,0.058],[0.898,0.065],[0.852,0.079],[0.842,0.088],[0.806,0.102],[0.798,0.112],[0.771,0.122],[0.76,0.135],[0.74,0.144],[0.735,0.185],[0.7,0.21],[0.677,0.236],[0.598,0.272],[0.571,0.279],[0.533,0.283],[0.51,0.298],[0.494,0.319],[0.49,0.377],[0.477,0.424],[0.49,0.441],[0.523,0.433],[0.529,0.435],[0.454,0.492],[0.506,0.493],[0.525,0.501],[0.525,0.519],[0.548,0.536],[0.546,0.546],[0.575,0.557],[0.554,0.59],[0.571,0.608],[0.585,0.612],[0.679,0.619],[0.698,0.625],[0.698,0.629],[0.685,0.636],[0.646,0.646],[0.54,0.657],[0.529,0.662],[0.512,0.695],[0.487,0.703],[0.423,0.707]]],"peaks":[[[0.273,0.536],[0.263,0.545],[0.244,0.536],[0.221,0.512],[0.197,0.473],[0.168,0.446],[0.108,0.341],[0.079,0.304],[0.066,0.266],[0.09,0.275],[0.095,0.254],[0.109,0.254],[0.122,0.264],[0.131,0.289],[0.141,0.304],[0.147,0.332],[0.168,0.334],[0.191,0.377],[0.204,0.386],[0.209,0.407],[0.255,0.493],[0.273,0.496]],[[0.39,0.575],[0.366,0.57],[0.345,0.545],[0.34,0.523],[0.326,0.525],[0.309,0.507],[0.297,0.518],[0.292,0.516],[0.282,0.496],[0.28,0.443],[0.272,0.436],[0.272,0.418],[0.278,0.402],[0.306,0.357],[0.32,0.357],[0.329,0.37],[0.348,0.427],[0.362,0.436],[0.366,0.455],[0.381,0.454],[0.396,0.484],[0.403,0.479],[0.408,0.495],[0.408,0.543]],[[0.418,0.486],[0.422,0.454],[0.434,0.457],[0.438,0.439],[0.465,0.405],[0.478,0.405],[0.486,0.386],[0.493,0.396],[0.507,0.393],[0.511,0.4],[0.511,0.42],[0.516,0.429],[0.517,0.441],[0.536,0.482],[0.54,0.504],[0.555,0.532],[0.562,0.537],[0.568,0.57],[0.577,0.577],[0.594,0.543],[0.594,0.502],[0.608,0.448],[0.616,0.436],[0.629,0.43],[0.642,0.387],[0.662,0.359],[0.671,0.364],[0.684,0.395],[0.686,0.377],[0.693,0.377],[0.7,0.359],[0.707,0.359],[0.717,0.338],[0.725,0.338],[0.735,0.32],[0.745,0.327],[0.768,0.307],[0.786,0.332],[0.799,0.334],[0.812,0.305],[0.823,0.298],[0.845,0.311],[0.865,0.341],[0.872,0.295],[0.895,0.271],[0.945,0.248],[0.953,0.25],[0.956,0.259],[0.949,0.391],[0.936,0.387],[0.912,0.393],[0.903,0.409],[0.872,0.438],[0.861,0.464],[0.85,0.47],[0.835,0.502],[0.818,0.5],[0.81,0.505],[0.803,0.496],[0.791,0.496],[0.76,0.468],[0.742,0.463],[0.71,0.464],[0.698,0.477],[0.687,0.473],[0.679,0.486],[0.667,0.479],[0.65,0.48],[0.609,0.611],[0.586,0.639],[0.572,0.671],[0.555,0.693],[0.544,0.718],[0.54,0.716],[0.523,0.679],[0.513,0.648],[0.513,0.634],[0.501,0.616],[0.493,0.616],[0.461,0.564],[0.442,0.548],[0.425,0.518],[0.423,0.496]]]};
const PI=Math.PI,ANG={s:0,e:PI/2,n:PI,w:-PI/2};
const m4=(px,py,pz,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>new T.Matrix4().compose(new T.Vector3(px,py,pz),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(sx,sy,sz));

/* ---------- soft shapes. Kept between homes; each home bakes copies into one mesh per material ---------- */
const keep=new Map(),shape=(k,f)=>{if(!keep.has(k))keep.set(k,f());return keep.get(k);};
function weld(g){const p=g.attributes.position,ix=g.index?g.index.array:null,n=ix?ix.length:p.count,map=new Map(),pos=[],idx=[];
  for(let k=0;k<n;k++){const i=ix?ix[k]:k,x=p.getX(i),y=p.getY(i),z=p.getZ(i),key=Math.round(x*5e3)+','+Math.round(y*5e3)+','+Math.round(z*5e3);let j=map.get(key);if(j===undefined){j=pos.length/3;pos.push(x,y,z);map.set(key,j);}idx.push(j);}
  const out=[];for(let k=0;k<n;k+=3)if(idx[k]!==idx[k+1]&&idx[k+1]!==idx[k+2]&&idx[k]!==idx[k+2])out.push(idx[k],idx[k+1],idx[k+2]);
  const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(pos,3));o.setIndex(out);o.computeVertexNormals();return o;}
const grid=(nu,nv,f,flip)=>{const pos=[],idx=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++)pos.push(...f(i/nu,j/nv));for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=j*(nu+1)+i,b=a+1,c=a+nu+1,d=c+1;flip?idx.push(a,b,c,b,d,c):idx.push(a,c,b,b,c,d);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;};
// rounded block. n 3 is light, 6 has a middle vertex so it can puff out: top and side are how far
function block(w,h,d,r,n=3,top=0,side=0){const f=v=>v.toFixed(3);return shape(['b',f(w),f(h),f(d),f(r),n,f(top),f(side)].join(),()=>{
  r=Math.min(r,w/2-.002,h/2-.002,d/2-.002);const g=new T.BoxGeometry(2,2,2,n,n,n),p=g.attributes.position,c=1/3,v=new T.Vector3();
  const e=t=>Math.abs(t)<=c+1e-4?0:Math.sign(t)*(Math.abs(t)-c)/(1-c),q=t=>Math.max(-1,Math.min(1,t/c));
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);v.set(e(x),e(y),e(z)).normalize();
    let X=q(x)*(w/2-r)+v.x*r,Y=q(y)*(h/2-r)+v.y*r,Z=q(z)*(d/2-r)+v.z*r;
    if(top||side){const bu=1-Math.pow(Math.abs(X)/(w/2),2.2),bv=1-Math.pow(Math.abs(Z)/(d/2),2.2),bh=1-Math.pow(Math.abs(Y)/(h/2),2);Y+=v.y*top*bu*bv;Z+=v.z*side*bu*bh;X+=v.x*side*.6*bv*bh;}
    p.setXYZ(i,X,Y,Z);}
  return weld(g);});}
// throw pillow standing in the x y plane, pinched corners and a dent in the top edge
const pillowG=(w,h,t,chop=1)=>shape(['p',w,h,t,chop].join(),()=>{const n=9,mk=s=>grid(n,n,(a,b)=>{const u=a*2-1,v=b*2-1,x=w/2*u*(1-.10*(1-v*v)*Math.abs(u)),y=h/2*v*(1-.10*(1-u*u)*Math.abs(v))-chop*.13*h*Math.exp(-((u/.3)**2))*Math.pow((v+1)/2,3);
  return [x,y,s*t/2*Math.pow(Math.max(0,(1-u*u*u*u)*(1-v*v*v*v)),.55)];},s<0);
  const a=mk(1),b=mk(-1),g=new T.BufferGeometry(),pa=a.attributes.position.array,pb=b.attributes.position.array,p=new Float32Array(pa.length*2);p.set(pa);p.set(pb,pa.length);g.setAttribute('position',new T.BufferAttribute(p,3));g.setIndex([...a.index.array,...[...b.index.array].map(i=>i+pa.length/3)]);return weld(g);});
const turned=(key,pts,seg=20)=>shape('l'+key+seg,()=>weld(new T.LatheGeometry(pts.map(p=>new T.Vector2(Math.max(p[0],.0005),p[1])),seg)));
/* a tub: closed profile swept round a U. w across, d front to back, th wall thickness, from y0 to h, open at the front (+z).
   ribs makes the stitched channels, drop lowers the arms toward the front, out bows the sides */
function tubG({w,d,th,y0,h,ribs=0,drop=0,out=0,tuck=0}){return shape(['t',w,d,th,y0,h,ribs,drop,out,tuck].join(),()=>{
  const R=w/2-th/2,zc=-d/2+th/2+R,zf=d/2-th/2,pts=[],arc=PI*R,arm=Math.max(.01,zf-zc),len=arc+2*arm,n=ribs?ribs*6:26;
  for(let i=0;i<=n;i++){const s=i/n*len;let x,z,nx,nz;if(s<arm){x=R;z=zf-s;nx=1;nz=0;}else if(s<arm+arc){const a=(s-arm)/R;nx=Math.cos(a);nz=-Math.sin(a);x=R*nx;z=zc+R*nz;}else{x=-R;z=zc+(s-arm-arc);nx=-1;nz=0;}pts.push([x,z,nx,nz,1,s/len]);}
  const cap=(e,k)=>{const o=[];for(const a of [.35,.7,1]){const t=a*PI/2;o.push([e[0],e[1]+th/2*Math.sin(t),e[2],e[3],Math.max(.03,Math.cos(t)),k]);}return o;};
  const rings=[...cap(pts[0],0).reverse(),...pts,...cap(pts[n],1)],prof=[],m=14,H=h-y0;
  for(let j=0;j<m;j++){const a=j/m*PI*2,c=Math.cos(a),s=Math.sin(a),ex=v=>Math.sign(v)*Math.pow(Math.abs(v),.34);prof.push([ex(c)*th/2,(ex(s)+1)/2]);}
  const pos=[],idx=[];for(const [x,z,nx,nz,k,t] of rings){const front=Math.pow(Math.abs(t*2-1),3),top=h-drop*front,rb=ribs?.055*Math.abs(Math.sin(t*ribs*PI)):0;
    for(const [o,v] of prof){const y=y0+(top-y0)*v,yy=y0+(top-y0)*.5+(y-(y0+(top-y0)*.5))*(.55+.45*k),bow=out*Math.sin(PI*Math.min(1,v*1.05))-tuck*Math.pow(1-v,3),oo=o*k+(o>0?rb+bow:-rb*.6);pos.push(x+nx*oo,yy,z+nz*oo);}}
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<m;j++){const a=i*m+j,b=i*m+(j+1)%m,c=a+m,e=b+m;idx.push(a,b,c,b,e,c);}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;});}
/* cloth over a bed: half width, from z0 to z1, hanging at the sides and past the foot */
const clothG=(hw,z0,z1,top,ds,df,am,key,fl=.07)=>shape(['c',hw,z0,z1,top,ds,df,am,key,fl].join(),()=>{const S=hw+ds,L=(z1-z0)+df,w=(a,b)=>Math.sin(a*2.1+b*1.3+key)*.5+Math.sin(a*4.7-b*2.9+key*2)*.3+Math.sin(b*5.3+a*1.1+key)*.35;
  return grid(34,30,(a,b)=>{const s=(a*2-1)*S,t=b*L,ax=Math.abs(s),dx=Math.max(0,ax-hw),dz=Math.max(0,t-(z1-z0)),dr=Math.max(dx,dz)+.25*Math.min(dx,dz),e=Math.min(1,dr/.25),n=w(s,t);
    let x=Math.sign(s)*(Math.min(ax,hw)+(dx>0?Math.min(1,dx/.12)*fl+.10*dx+.05*n*dx:0)),z=z0+Math.min(t,z1-z0)+(dz>0?Math.min(1,dz/.12)*fl+.10*dz+.05*w(s*1.7,3)*dz:0),y=top-dr*(1+.05*Math.sin(s*3+key)*(dz>0?1:0)+.05*Math.sin(t*3+key)*(dx>0?1:0))+am*n*(1-.4*e)-.05*Math.pow(ax/hw>1?1:ax/hw,6);
    return [x,y,z];});});
const drapeG=(w,h,k)=>shape(['d',w.toFixed(1),h.toFixed(2),k].join(),()=>{const f=Math.max(3,Math.round(w*4.2));return grid(f*7,5,(a,b)=>{const y=b,am=.045+.04*(1-b),ph=(a+.06*Math.sin(a*9+k))*f*PI*2;return [(a-.5)*w*(1+.07*(1-b))+Math.sin(ph*2+k)*.012,y*h,Math.sin(ph+k*1.7*(1-b)*.5)*am+Math.sin(ph*.5+k)*.02*(1-b)];},false);});
const capsule=(w,d,flutes)=>{const s=new T.Shape(),r=d/2,L=w/2-r,pts=[],per=2*PI*r+4*L,n=flutes||40;for(let i=0;i<n*(flutes?4:1);i++){const m=flutes?4:1;let t=i/(n*m)*per,x,y,nx,ny;if(t<2*L){x=-L+t;y=-r;nx=0;ny=-1;}else if(t<2*L+PI*r){const a=-PI/2+(t-2*L)/r;nx=Math.cos(a);ny=Math.sin(a);x=L+nx*r;y=ny*r;}else if(t<4*L+PI*r){x=L-(t-2*L-PI*r);y=r;nx=0;ny=1;}else{const a=PI/2+(t-4*L-PI*r)/r;nx=Math.cos(a);ny=Math.sin(a);x=-L+nx*r;y=ny*r;}
  const k=flutes?-.045*(1-Math.abs(Math.sin(i/m*PI))):0;pts.push(new T.Vector2(x+nx*k,y+ny*k));}s.setFromPoints(pts);return s;};
const pillG=(w,d,h,fl)=>shape(['o',w,d,h,fl||0].join(),()=>{const g=new T.ExtrudeGeometry(capsule(w,d,fl),{depth:h,bevelEnabled:false});g.rotateX(-PI/2);return g;});
const steelG=(kind,w,h)=>shape('s'+kind+w+h,()=>{const s=new T.Shape([[0,0],[w,0],[w,h],[0,h]].map(p=>new T.Vector2(p[0]-w/2,p[1]-h/2)));for(const o of ART[kind])s.holes.push(new T.Path(o.map(p=>new T.Vector2((p[0]-.5)*w,(p[1]-.5)*h))));return new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false});});
const leafG=new T.BufferGeometry();leafG.setAttribute('position',new T.Float32BufferAttribute([0,0,0,.26,.07,.38,.2,.05,.72,0,-.03,1,-.2,.05,.72,-.26,.07,.38,0,-.02,.5],3));leafG.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6].map((v,i,a)=>a[i-i%3+[0,2,1][i%3]]));leafG.computeVertexNormals();
const tubeG=new T.CylinderGeometry(1,1,1,8),glassG=new T.LatheGeometry([[.001,0],[.13,.005],[.02,.03],[.018,.3],[.05,.34],[.14,.46],[.15,.58],[.115,.78]].map(p=>new T.Vector2(...p)),12),bowlG=new T.LatheGeometry([[.001,0],[.14,0],[.24,.08],[.27,.2],[.25,.2],[.12,.06],[.001,.05]].map(p=>new T.Vector2(...p)),16),orbG=new T.SphereGeometry(1,14,10);
for(const g of [leafG,tubeG,glassG,bowlG,orbG])g.userData.shared=true;

window.LOT12.furnish=function(c){
  const {home,P,M,two,metal,quartz,into,G,F,B,cyl,ball,beam,inst,mat4,panel,solid,X,Z,R,VEC,maps,cells,wins,W,D,WZ,F1,F2,CL1,PL,BF,BAL,G0,geo}=c;
  let seed=11;const rand=()=>(seed=(seed*16807)%2147483647)/2147483647,rnd=(a,b)=>a+rand()*(b-a);
  const levels=two?[1,2]:[1],FL=f=>f===2?F2:F1,top=f=>f===1&&two?CL1:PL;
  /* baked shapes: one merged mesh per material in each group */
  const bags=new Map();let grp=null;
  const put=(g,mat,mx)=>{let b=bags.get(grp);if(!b)bags.set(grp,b=new Map());let l=b.get(mat);if(!l)b.set(mat,l=[]);l.push([g,mx]);};
  function pour(){const v=new T.Vector3(),nm=new T.Matrix3();for(const [g,b] of bags)for(const [mat,l] of b){let nv=0,ni=0;for(const [q] of l){nv+=q.attributes.position.count;ni+=q.index?q.index.count:q.attributes.position.count;}
    const p=new Float32Array(nv*3),n=new Float32Array(nv*3),ix=new Uint32Array(ni);let a=0,k=0;
    for(const [q,mx] of l){const qp=q.attributes.position,qn=q.attributes.normal,c0=qp.count;nm.getNormalMatrix(mx);for(let i=0;i<c0;i++){v.fromBufferAttribute(qp,i).applyMatrix4(mx).toArray(p,(a+i)*3);v.fromBufferAttribute(qn,i).applyMatrix3(nm).normalize().toArray(n,(a+i)*3);}if(q.index){const s=q.index.array;for(let i=0;i<s.length;i++)ix[k++]=s[i]+a;}else for(let i=0;i<c0;i++)ix[k++]=i+a;a+=c0;}
    const o=new T.BufferGeometry();o.setAttribute('position',new T.BufferAttribute(p,3));o.setAttribute('normal',new T.BufferAttribute(n,3));o.setAttribute('uv',new T.BufferAttribute(new Float32Array(nv*2),2));o.setIndex(new T.BufferAttribute(ix,1));
    const m=new T.Mesh(o,mat);m.castShadow=!mat.transparent;m.receiveShadow=true;if(mat.transparent)m.renderOrder=1;g.add(m);}}
  const on=(g,fn)=>{const was=grp;grp=g;into(g,fn);grp=was;};
  /* a place to stand something: x z on the floor at height y, turned so its front (+z) points along a */
  function spot(x,z,y,a=0){const base=m4(x,y,z,0,a,0),q={x,z,y,a};
    q.mx=(px,py,pz,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>base.clone().multiply(m4(px,py,pz,rx,ry,rz,sx,sy,sz));
    q.put=(g,mat,px=0,py=0,pz=0,rx=0,ry=0,rz=0,sx=1,sy=sx,sz=sx)=>put(g,mat,q.mx(px,py,pz,rx,ry,rz,sx,sy,sz));
    q.soft=(x0,x1,y0,y1,z0,z1,mat,r=.06,n=3,t=0,s=0,rx=0)=>q.put(block(x1-x0,y1-y0,z1-z0,r,n,t,s),mat,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,rx);
    q.box=(x0,x1,y0,y1,z0,z1,mat,ns)=>inst(geo.unit,mat,q.mx((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,0,0,0,x1-x0,y1-y0,z1-z0),ns);
    q.rod=(x0,y0,z0,x1,y1,z1,r,mat,ns)=>{const A=new T.Vector3(x0,y0,z0),C=new T.Vector3(x1,y1,z1),d=C.clone().sub(A),L=d.length();inst(tubeG,mat,base.clone().multiply(new T.Matrix4().compose(A.add(C).multiplyScalar(.5),new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()),new T.Vector3(r,L,r))),ns);};
    q.can=(px,pz,r,y0,y1,mat,ns)=>inst(geo.cylG,mat,q.mx(px,(y0+y1)/2,pz,0,0,0,r,y1-y0,r),ns);
    q.world=(px,pz)=>{const v=new T.Vector3(px,0,pz).applyMatrix4(base);return [v.x,v.z];};
    const area=(x0,x1,z0,z1)=>{const p=[[x0,z0],[x1,z0],[x1,z1],[x0,z1]].map(t=>q.world(...t));return [Math.min(...p.map(t=>t[0])),Math.min(...p.map(t=>t[1])),Math.max(...p.map(t=>t[0])),Math.max(...p.map(t=>t[1]))];};
    q.solid=(x0,x1,z0,z1,h)=>solid(...area(x0,x1,z0,z1),y,y+h,'furn');
    q.shade=(x0,x1,z0,z1,g=.5,h=.06)=>inst(geo.flatG,M.under,q.mx((x0+x1)/2,h,(z0+z1)/2,0,0,0,x1-x0+g*2,1,z1-z0+g*2),true);
    return q;}

  /* the nearest wall face from a point, looking along n s e w */
  function wallAt(f,x,z,d){const [dx,dz]=VEC[d];let best=60;for(const w of P.floors[f].walls){const h=w[0]==='h';if(h!==(dz!==0)||(w[7]&&w[7]<8))continue;const c0=h?Z(f,w[1]):X(f,w[1]),c1=h?Z(f,w[2]):X(f,w[2]),a0=h?X(f,w[3]):Z(f,w[3]),a1=h?X(f,w[4]):Z(f,w[4]),a=h?x:z,p=h?z:x,s=h?dz:dx;if(a<a0-.05||a>a1+.05)continue;const t=s>0?c0-p:p-c1;if(t>-.05&&t<best)best=t;}return best;}
  const roomOf=(f,x,z)=>maps[f](x,z)||'';

  /* ---------- fixtures: stay when the furniture is switched off ---------- */
  function canLight(x,z,y,g){on(g,()=>{inst(geo.cylG,M.base,m4(x,y-.012,z,0,0,0,.27,.024,.27),true);inst(geo.cylG,M.lens,m4(x,y-.02,z,0,0,0,.2,.024,.2),true);inst(geo.flatG,M.halo,m4(x,y-.036,z,0,0,0,2.6,1,2.6),true);});}
  for(const f of levels){const y=top(f),g=f===1&&two?G.f2:G.roof;for(const r of cells[f]){if(!r.pts.length)continue;const xs=r.pts.map(p=>p[0]),zs=r.pts.map(p=>p[1]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs),nx=Math.max(1,Math.round((x1-x0)/6.6)),nz=Math.max(1,Math.round((z1-z0)/6.8)),has=(x,z)=>r.pts.some(p=>Math.abs(p[0]-x)<.6&&Math.abs(p[1]-z)<.6);
      let n=0;for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=x0+(x1-x0)*(i+.5)/nx,z=z0+(z1-z0)*(j+.5)/nz;if([[0,0],[.8,0],[-.8,0],[0,.8],[0,-.8]].every(([a,b])=>has(x+a,z+b))){canLight(x,z,y,g);n++;}}
      if(!n){const m=r.pts[Math.floor(r.pts.length/2)];if(!/Storage/.test(r.name))canLight(m[0],m[1],y,g);}
      if(/Bedroom/.test(r.name))on(g,()=>inst(geo.cylG,M.unitWhite,m4((x0+x1)/2,y-.06,(z0+z1)/2+1.2,0,0,0,.25,.12,.25),true));}}
  // daylight falling in at the windows and glass doors
  for(const f of levels)on(G['f'+f],()=>{for(const w of wins[f]){if(w.k==='s')continue;const s=w.inn,L=w.u1-w.u0+1.6,d=w.k==='k'?0:6.5,u=(w.u0+w.u1)/2;if(!d)continue;inst(geo.flatG,M.daylight,w.h?m4(u,FL(f)+.026,w.ci+s*d/2,0,s>0?0:PI,0,L,1,d):m4(w.ci+s*d/2,FL(f)+.026,u,0,s*PI/2,0,L,1,d),true);}});
  const miniSplit=(f,x,z,d,g=G['f'+f])=>{const q=spot(x,z,FL(f),ANG[d]);on(g,()=>{q.soft(-1.45,1.45,7.62,8.56,.01,.74,M.unitWhite,.09,3);q.box(-1.34,1.34,7.66,7.72,.35,.752,M.dark,true);q.box(-1.45,1.45,7.86,7.87,.3,.747,M.steel,true);});};
  /* clear glass globe chandelier on brass arms */
  function globes(x,z,y,hang){on(G.f1,()=>{const n=26;cyl(x,z,.03,y+1.05,hang,M.brass);cyl(x,z,.26,hang-.07,hang,M.brass);cyl(x,z,.07,y+.85,y+1.2,M.brass);for(let i=0;i<n;i++){const t=(i+.5)/n,ph=i*2.39996,r=Math.sqrt(t)*1.12,h=-.62*Math.cos(t*PI/2)-.06*(i%3)+.18,px=x+Math.cos(ph)*r,pz=z+Math.sin(ph)*r,s=.17+.05*((i*7)%4)/3;beam([x,y+1,z],[px,y+h+s*.6,pz],.028,M.brass);inst(orbG,M.globe,m4(px,y+h,pz,0,0,0,s));inst(orbG,M.glow,m4(px,y+h+s*.45,pz,0,0,0,.045),true);}});}
  {const dn=P.floors[1].stage.find(q=>q[0]==='dining');if(dn&&home.light){const x=X(1,dn[1]),z=Z(1,dn[2]),y=F1+5.9;
    if(home.light==='globes')globes(x,z,F1+6.35,F1+9);
    else on(G.f1,()=>{cyl(x,z,.03,y+.4,F1+9,metal);cyl(x,z,.22,F1+8.92,F1+9,metal);cyl(x,z,.08,y-.1,y+.5,metal);for(let i=0;i<6;i++){const a=i*PI/3,cc=Math.cos(a),d=Math.sin(a);beam([x,y,z],[x+cc*1.25,y,z+d*1.25],.07,metal);cyl(x+cc*1.25,z+d*1.25,.06,y,y+.5,metal);ball(x+cc*1.25,y+.62,z+d*1.25,.09,M.glow,.16);}});}}

  /* ---------- pieces ---------- */
  const rug=(q,x0,x1,z0,z1,kind)=>{const h=.045;q.box(x0,x1,.006,h,z0,z1,M[kind],true);const e=kind==='rugPin'?M.black:M.rugEdge,w=kind==='rugPin'?.11:.035;for(const [a,b,c0,d] of [[x0-w,x1+w,z0-w,z0],[x0-w,x1+w,z1,z1+w],[x0-w,x0,z0,z1],[x1,x1+w,z0,z1]])q.box(a,b,.006,h+.003,c0,d,e,true);};
  const pil=(q,w,h,t,mat,x,y,z,rx=-.25,ry=0,rz=0,chop=1)=>q.put(pillowG(w,h,t,chop),mat,x,y,z,rx,ry,rz);
  function sofa(q,w,o={}){const m=o.mat||M.sofa,a=.62,hw=w/2,d=1.7,n=Math.round((w-a*2)/2.35),cw=(w-a*2)/n;
    q.soft(-hw,hw,.16,.98,-d,d-.12,m,.12);for(const s of [-1,1])q.soft(s>0?hw-a:-hw,s>0?hw:-hw+a,.16,2.02,-d,d-.05,m,.2);q.soft(-hw,hw,.3,2.42,-d,-d+.62,m,.22);
    for(let i=0;i<n;i++){const x=-hw+a+cw*(i+.5),lng=o.chaise&&(o.chaise>0?i===n-1:i===0);if(lng){const e=d+2.1;q.soft(x-cw/2+.02,(o.chaise>0?hw:x+cw/2),.16,.98,d-.2,e,m,.14);q.put(block(cw+(o.chaise>0?a:a)-.06,.58,e+d-.62,.2,6,.05,.03),m,x+o.chaise*a/2,1.26,(e-d+.62)/2);}
      else q.put(block(cw-.03,.6,d*2-.66,.2,6,.07,.05),m,x,1.26,.33);
      q.put(block(cw-.04,1.42,.78,.27,6,0,.12),m,x,2.16,-d+.98,-.17);}
    if(o.chaise)q.put(clothG(1.35,0,1.9,.03,.42,.2,.035,3),M.knit,o.chaise*(hw-cw/2-.1),1.64,d-.3);
    for(const [mat,x,y,z,ry,s] of o.pillows||[])pil(q,1.55*s,1.5*s,.62,M[mat],x,1.62+.66*s,z+.5,-.34,ry);
    for(const s of [-1,1])for(const t of [-d+.2,d-.35])q.box(s*(hw-.25)-.08,s*(hw-.25)+.08,0,.16,t-.08,t+.08,M.black,true);
    q.solid(-hw,hw,-d,d,2.4);if(o.chaise)q.solid(o.chaise>0?hw-cw-a:-hw,o.chaise>0?hw:-hw+cw+a,d-.1,d+2.1,1.5);q.shade(-hw,hw,-d,d+(o.chaise?.3:0));}
  const SEAT=[['tan',-2.35,0,-.42,.35,1],['ivory',-1.35,0,-.3,.1,.88],['char',1.2,0,-.32,-.12,.92],['tan',2.3,0,-.42,-.35,1]];
  function swivel(q,mats=['cocoa','ivory']){q.can(0,-.05,.95,0,.12,M.black,true);q.put(tubG({w:2.7,d:2.65,th:.36,y0:.12,h:2.42,drop:.3,out:.03}),M.oatmeal);q.put(block(2.02,.78,2.15,.18,6,.07,.04),M.oatmeal,0,1.14,.24);q.box(-.95,.95,.14,.8,-.6,1.1,M.oatmeal);if(mats){pil(q,1.45,1.4,.55,M[mats[0]],.05,2.02,-.42,-.28,.06);pil(q,1.5,.85,.45,M[mats[1]],-.05,1.78,.02,-.35,-.05,0,.4);}q.solid(-1.15,1.15,-1.15,1.15,2.3);q.shade(-1.3,1.3,-1.3,1.3);}
  function barrel(q){q.put(tubG({w:2.95,d:2.75,th:.62,y0:.06,h:2.45,ribs:13,drop:.12,out:.1,tuck:.22}),M.navy);q.put(block(1.75,.9,2.1,.24,6,.06,.05),M.navy,0,1.02,.25);q.solid(-1.2,1.2,-1.2,1.2,2.3);q.shade(-1.3,1.3,-1.3,1.3);}
  function cube(q){q.soft(-.62,.62,.02,1.72,-.62,.62,M.walnut,.025);q.solid(-.6,.6,-.6,.6,1.7);q.shade(-.62,.62,-.62,.62,.35);}
  function vase(q,x,y,z){q.put(turned('vase',[[.001,0],[.17,.01],[.3,.18],[.31,.36],[.22,.56],[.12,.64],[.15,.7]],18),M.amber,x,y,z);for(let i=0;i<11;i++){const a=rnd(0,6.28),r=rnd(.15,.62),h=rnd(1.15,1.9),mx=x+Math.cos(a)*r*.35,mz=z+Math.sin(a)*r*.35;q.rod(x,y+.3,z,mx,y+h*.62,mz,.011,M.bark,true);q.rod(mx,y+h*.62,mz,x+Math.cos(a)*r,y+h,z+Math.sin(a)*r,.009,M.bark,true);for(let k=0;k<3;k++){const t=.55+.15*k;q.can(x+Math.cos(a)*r*t,z+Math.sin(a)*r*t,.022,y+h*(.72+.1*k),y+h*(.72+.1*k)+.06,M.pot,true);}}}
  function coffee(q){q.soft(-1.55,1.55,.03,.72,-.95,.95,M.black,.02);q.soft(-2.15,2.15,.72,1.04,-1.35,1.35,M.black,.03);q.soft(-1.05,-.2,1.05,1.42,-.35,.3,M.maroon,.03);vase(q,.95,1.04,.35);for(const [x,z] of [[.2,-.6],[.52,-.42]])q.can(x,z,.13,1.04,1.34,M.slate);q.solid(-2.1,2.1,-1.3,1.3,1.2);q.shade(-2.1,2.1,-1.3,1.3,.45);}
  function screen(q,w,h,y){q.soft(-w/2,w/2,y-h/2,y+h/2,.08,.2,M.black,.02);q.box(-w/2+.05,w/2-.05,y-h/2+.05,y+h/2-.05,.2,.206,M.screen,true);}
  function steel(q,kind,y){const cow=kind==='cowboy';q.put(steelG(kind,cow?2.25:4.7,cow?4.7:2.55),cow?M.rust:M.slate,0,y,.11);}
  function ficus(q,h,potted=true){if(potted)q.put(turned('pot',[[.001,0],[.38,0],[.6,.32],[.66,.62],[.6,.92],[.5,1.06],[.44,1.05],[.5,.9],[.001,.88]],22),M.pot);
    const y0=potted?.9:.05,tips=[],stems=4;for(let i=0;i<stems;i++){const a=i/stems*6.28+rnd(-.4,.4),r=rnd(.25,.5),p=[Math.cos(a)*.1,y0,Math.sin(a)*.1],m=[Math.cos(a+.7)*r*.6,y0+(h-y0)*.32,Math.sin(a+.7)*r*.6],e=[Math.cos(a)*r,y0+(h-y0)*.62,Math.sin(a)*r];q.rod(...p,...m,.05,M.bark);q.rod(...m,...e,.036,M.bark);for(let k=0;k<3;k++){const b=a+rnd(-1.3,1.3),t=[e[0]+Math.cos(b)*rnd(.3,.75),y0+(h-y0)*rnd(.72,.95),e[2]+Math.sin(b)*rnd(.3,.75)];q.rod(...e,...t,.02,M.bark,true);tips.push(t);}}
    const cy=y0+(h-y0)*.66,ry=(h-y0)*.36,n=Math.round(h*92);for(let i=0;i<n;i++){const u=rnd(-1,1),a=rnd(0,6.28),k=Math.pow(rnd(.25,1),.45),s=Math.sqrt(1-u*u)*k*(1.34+.25*Math.sin(a*3+seed%7)),v=.2+.07*rand();inst(leafG,i%5<3?M.leafA:M.leafB,q.mx(Math.cos(a)*s,cy+u*ry*k,Math.sin(a)*s,rnd(.1,1.1),a+rnd(-1.2,1.2),rnd(-.5,.5),v*1.25,v,v*1.45));}
    q.solid(-.5,.5,-.5,.5,5);q.shade(-.6,.6,-.6,.6,.5);}
  function armchair(q){const side=shape('dside',()=>{const g=new T.ExtrudeGeometry(new T.Shape([[-.88,.04],[.82,.04],[.98,2.02],[-.72,2.1]].map(p=>new T.Vector2(...p))),{depth:.1,bevelEnabled:true,bevelSize:.035,bevelThickness:.035,bevelSegments:1});g.rotateY(-PI/2);return g;});
    q.put(side,M.oatmeal,.92,0,0);q.put(side,M.oatmeal,-.82,0,0);q.box(-.82,.82,.1,1.25,-.72,.72,M.oatmeal);q.put(block(1.6,.42,1.62,.12,6,.05,.03),M.oatmeal,0,1.42,.1);q.put(block(1.62,1.98,.34,.12,3),M.oatmeal,0,2.12,-.86,-.17);q.shade(-.9,.9,-.9,.9,.35);}
  function setting(q,x,z,a){const p=spot(...q.world(x,z),q.y,q.a+a),y=2.52;p.can(0,0,.46,y,y+.025,M.pot,true);p.can(0,0,.35,y+.025,y+.05,M.black,true);inst(bowlG,M.pot,p.mx(0,y+.05,0));p.put(pillowG(.62,.3,.2,0),M.ink,0,y+.3,0,.5,.4);for(const u of [-.62,.6,.7])p.box(u-.012,u+.012,y,y+.012,-.3,.32,M.brass,true);inst(glassG,M.globe,p.mx(.52,y,-.55));p.can(.2,-.62,.12,y,y+.32,M.slate,true);}
  function dining(q,n,lay=true){const l=1.45*n-.35;rug(q,-l-2.2,l+2.2,-3.9,3.9,'rugPin');q.soft(-l,l,2.32,2.5,-1.62,1.62,M.blackoak,.02);for(const s of [-1,1])q.soft(s*l*.52-.18,s*l*.52+.18,.05,2.32,-1.05,1.05,M.blackoak,.02);q.box(-l*.52,l*.52,.4,.75,-.12,.12,M.blackoak);q.solid(-l,l,-1.6,1.6,2.5);q.shade(-l,l,-1.6,1.6,.4);
    for(let i=0;i<n;i++){const x=(i-(n-1)/2)*(2*l/n)*.98;for(const s of [-1,1]){armchair(spot(...q.world(x,s*2.28),q.y,q.a+(s>0?PI:0)));if(lay)setting(q,x,s*1.02,s>0?0:PI);}}q.can(0,0,.2,2.5,2.95,M.pot);}
  function counterStool(q){for(const [a,b] of [[-.5,-.45],[.5,-.45],[-.5,.45],[.5,.45]])q.rod(a*1.12,0,b*1.12,a*.8,2.05,b*.8,.04,M.black);q.box(-.5,.5,.72,.77,.44,.49,M.black,true);q.put(tubG({w:1.55,d:1.45,th:.2,y0:2.05,h:3.02,drop:.5,out:.03}),M.oatmeal);q.put(block(1.3,.32,1.3,.12,6,.04,.02),M.oatmeal,0,2.2,.03);}
  function barStool(q){for(const [a,b] of [[-.55,-.5],[.55,-.5],[-.55,.5],[.55,.5]])q.rod(a*1.05,0,b*1.05,a*.95,b<0?2.9:2.35,b*.95,.055,M.black);q.box(-.52,.52,.85,.91,.45,.51,M.black,true);q.box(-.52,.52,.85,.91,-.51,-.45,M.black,true);q.put(block(1.35,.34,1.3,.12,6,.05,.02),M.ink,0,2.42,.05);q.put(tubG({w:1.62,d:1.3,th:.24,y0:2.95,h:3.34,drop:.18,out:.03}),M.ink,0,0,-.05);q.solid(-.6,.6,-.6,.6,2.4);q.shade(-.6,.6,-.6,.6,.3);}
  function lamp(q,x,y,z,tall){if(tall){q.put(shape('lampB',()=>{const g=new T.CylinderGeometry(.13,.24,1.1,4);g.rotateY(PI/4);return g.toNonIndexed();}),M.brass,x,y+.55,z);q.can(x,z,.03,y+1.1,y+1.3,M.brass,true);}else{q.put(turned('lampO',[[.001,0],[.2,0],[.29,.22],[.31,.5],[.24,.82],[.12,1],[.09,1.08],[.001,1.09]],18),M.stone,x,y,z);q.can(x,z,.03,y+1.05,y+1.3,M.brass,true);}
    q.put(shape('drum'+!!tall,()=>new T.CylinderGeometry(tall?.44:.5,tall?.5:.52,.72,22,1,true)),M.shade,x,y+1.56,z);q.can(x,z,.08,y+1.45,y+1.62,M.glow,true);}
  function nightstand(q,x,w,tall){const h=2.05;q.soft(x-w/2,x+w/2,.55,h,.12,1.5,M.black,.03);for(const y of [.62,1.3])q.box(x-w/2+.1,x+w/2-.1,y,y+.6,1.5,1.52,M.black);for(const y of [.92,1.6])for(const u of [-.3,.3])q.can(x+u*w,1.54,.035,y-.03,y+.03,tall?M.black:M.brass,true);for(const s of [-1,1])for(const z of [.24,1.36])q.rod(x+s*(w/2-.12),.56,z,x+s*(w/2-.14),0,z,.05,M.black);lamp(q,x,h,.78,tall);q.solid(x-w/2,x+w/2,.1,1.5,2);q.shade(x-w/2,x+w/2,.1,1.5,.35);}
  function bed(q,style,room){const wing=style==='wing',m=wing?M.choc:M.burgundy;
    if(wing){q.soft(-2.85,2.85,.1,4.55,.1,.46,m,.12);for(const s of [-1,1])q.soft(s*2.72-.15,s*2.72+.15,.1,4.45,.2,1.22,m,.12);}
    else q.put(shape('arch',()=>{const w=2.8,h=3.65,r=.75,s=new T.Shape();s.moveTo(-w,0);s.lineTo(w,0);s.lineTo(w,h-r);s.absarc(w-r,h-r,r,0,PI/2);s.lineTo(-w+r,h);s.absarc(-w+r,h-r,r,PI/2,PI);const g=new T.ExtrudeGeometry(s,{depth:.2,bevelEnabled:true,bevelSize:.07,bevelThickness:.08,bevelSegments:2,curveSegments:6});g.translate(0,.12,.18);return g;}),m);
    q.soft(-2.68,2.68,.28,1.15,.4,7.05,m,.1);q.soft(-2.5,2.5,1.1,1.98,.45,6.9,M.cotton,.2);
    q.put(clothG(2.56,2.35,6.95,2.12,1.12,1.15,.06,style.length),M.cotton);q.put(clothG(2.6,4.0,6.2,2.23,1.5,0,.045,style.length+2,.2),M.knit,0,0,0,0,wing?.04:-.04);
    for(const s of [-1,1]){pil(q,2.3,1.5,.62,M.cotton,s*1.28,2.25,1.12,-1.12,0,0,.2);pil(q,2.25,1.45,.6,M.cotton,s*1.3,2.66,1.0,-.95,0,0,.2);}
    const row=wing?[['char',-1.5,.1],['char',1.5,-.1]]:[['ink',-1.45,.1],['ink',1.45,-.1]];for(const [k,x,r] of row)pil(q,1.75,1.7,.6,M[k],x,2.85,1.62,-.36,r);for(const [k,x,r] of wing?[['cocoa',-.62,.05],['cocoa',.72,-.08]]:[['tan',-.62,.05],['tan',.62,-.08]])pil(q,1.6,1.55,.58,M[k],x,2.76,2.0,-.42,r);pil(q,1.55,.9,.48,M.ivory,.05,2.5,2.42,-.5,.03,0,.5);
    q.solid(-2.75,2.75,0,7.1,2.2);q.shade(-2.7,2.7,.3,7.1,.6,.07);
    for(const s of [-1,1]){const lim=Math.min(4.95,(s>0?room.r:room.l)-.12),w=lim-2.98;if(w>1.15)nightstand(q,s*(2.98+w/2),w,!wing);}
    const x0=-Math.min(4.1,room.l-.5),x1=Math.min(4.1,room.r-.5),z1=Math.min(9.7,room.f-.7);rug(q,x0,x1,2.3,z1,wing?'rugStripe'+(Math.abs(Math.sin(q.a))>.5?'':'T'):'rugGrid');
    if(room.f>11){if(wing)for(const s of [-1,1]){q.put(block(1.62,1.35,1.62,.55,6,.05,.05),M.pouf,s*.9,.72,8.15);q.solid(s*.9-.75,s*.9+.75,7.4,8.9,1.4);q.shade(s*.9-.75,s*.9+.75,7.4,8.9,.3);}
      else{q.put(block(4.1,.5,1.5,.17,6,.06,.03),M.ink,0,1.3,8.1);q.soft(-1.95,1.95,1.02,1.12,7.42,8.78,M.black,.03);for(const s of [-1,1])for(const z of [7.5,8.7]){q.rod(s*1.82,1.08,z,s*1.95,0,z+(z>8?.06:-.06),.045,M.brass);}q.solid(-2,2,7.4,8.85,1.5);q.shade(-2,2,7.4,8.8,.35);}}}
  function desk(q,room){const w=Math.min(5,room.l+room.r-1.6);q.soft(-w/2,w/2,2.38,2.52,.12,2.2,M.blackoak,.02);for(const s of [-1,1])q.soft(s*(w/2-.3)-.09,s*(w/2-.3)+.09,0,2.38,.25,2.08,M.blackoak,.02);q.box(-.62,.62,2.52,2.55,.75,1.55,M.steel);q.put(shape('lap',()=>block(1.24,.8,.03,.01)),M.steel,0,2.93,.62,-.22);q.box(-.6,.6,2.57,3.27,.655,.66,M.screen,true);lamp(q,-w/2+.65,2.52,.75,true);for(const [i,k] of ['maroon','paper','slate'].entries())q.box(w/2-1.35,w/2-.35-i*.05,2.52+i*.12,2.63+i*.12,.6,1.3,M[k]);
    rug(q,-Math.min(3.4,room.l-.4),Math.min(3.4,room.r-.4),.5,Math.min(7,room.f-.6),'rugStripe'+(Math.abs(Math.sin(q.a))>.5?'':'T'));swivel(spot(...q.world(.1,3.35),q.y,q.a+PI-.25),null);q.solid(-w/2,w/2,.1,2.2,2.5);q.shade(-w/2,w/2,.1,2.2,.4);}
  function curtains(f,w){const y=FL(f),d=w.h?(w.inn>0?'s':'n'):(w.inn>0?'e':'w'),u=(w.u0+w.u1)/2,q=w.h?spot(u,w.ci,y,ANG[d]):spot(w.ci,u,y,ANG[d]),hw=(w.u1-w.u0)/2,yr=w.y1-y+.62;
    const mid=(p,s)=>w.h?[p,w.ci+w.inn*s]:[w.ci+w.inn*s,p],left=w.h?wallAt(f,...mid(u,.6),'w'):wallAt(f,...mid(u,.6),'n'),right=w.h?wallAt(f,...mid(u,.6),'e'):wallAt(f,...mid(u,.6),'s'),flip=(d==='n'||d==='e')?1:0,lim=flip?[right,left]:[left,right]; // local x runs the other way on n and e walls
    const ex=[Math.min(hw+1.25,lim[0]-.08),Math.min(hw+1.25,lim[1]-.08)];q.rod(-ex[0]-.05,yr,.36,ex[1]+.05,yr,.36,.035,M.black);for(const s of [-ex[0]+.12,ex[1]-.12].concat(hw>2.4?[0]:[]))q.rod(s,yr,.36,s,top(f)-y-.02,.36,.025,M.black,true);
    const pan=(x0,x1,k)=>q.put(drapeG(x1-x0,yr-.03,k),M.drape,(x0+x1)/2,.02,.36);const cover=.32;pan(-ex[0],-hw+cover,1);pan(hw-cover,ex[1],2);if(w.k==='T'){const t=hw/3;pan(-t-.45,-t+.45,3);pan(t-.45,t+.45,4);}}

  /* ---------- where it all goes ---------- */
  let nb=0;
  for(const f of levels)for(const it of P.floors[f].stage){const [k]=it,out=k.startsWith('out'),y=out?(f===2?BAL:G0):FL(f),x=X(f,it[1]),z=Z(f,it[2]),d=it[3];on(F['f'+f],()=>{
    if(k==='bed'||k==='desk'){const q=spot(x,z,y,ANG[d]),[dx,dz]=VEC[d],m=k==='bed'?3:3,px=x+dx*m,pz=z+dz*m,[lx,lz]=[dz,-dx],side=(a,b)=>wallAt(f,px,pz,a?(a>0?'e':'w'):(b>0?'s':'n'));
      const room={r:side(lx,lz),l:side(-lx,-lz),f:m+wallAt(f,px,pz,d)};
      if(k==='desk'){desk(q,room);miniSplit(f,...(([a,b])=>[a,b])(q.world(0,0)),d);return;}
      bed(q,(nb++)%2?'arch':'wing',room);
      // heating unit across from the big window, tree beside it
      const face=a=>a>0?[lx,lz]:[-lx,-lz],key=v=>v[0]?(v[0]>0?'e':'w'):(v[1]>0?'s':'n');
      const win=[1,-1].map(s=>({s,w:wins[f].find(w=>w.k==='w'&&w.h===(Math.abs(face(s)[1])>.5)&&Math.abs((w.h?pz+face(s)[1]*(s>0?room.r:room.l):px+face(s)[0]*(s>0?room.r:room.l))-w.ci)<.4&&Math.abs((w.u0+w.u1)/2-(w.h?px:pz))<7)})).find(o=>o.w);
      const s=win?-win.s:1,dist=s>0?room.r:room.l,[ux,uz]=face(s),far=5.2;miniSplit(f,px+dx*(far-m)+ux*dist,pz+dz*(far-m)+uz*dist,key([-ux,-uz]));
      if(win){const w=win.w,ds=w.h?dx:dz,end=ds>0?w.u1:w.u0,lim=room.f+(w.h?x*dx:z*dz)-.9,a=(end+ds*2.05)*ds,p=Math.min(a,lim)*ds,cx=w.h?p:w.ci+w.inn*.98,cz=w.h?w.ci+w.inn*.98:p;if(Math.abs(p-(w.h?x:z))>8.6||room.f<11.4)ficus(spot(cx,cz,y),6.6);}}
    else if(k==='sofa'){const n=P.floors[f].stage;sofa(spot(x,z,y,ANG[d]),7.5,{pillows:SEAT});}
    else if(k==='tv'){const q=spot(x,z,y,ANG[d]);screen(q,4.9,2.8,4.75);}
    else if(k==='coffee')coffee(spot(x,z,y,d==='h'?0:PI/2));
    else if(k==='rug'){const v=it[5]||'z';rug(spot(x,z,y),-it[3]/2,it[3]/2,-it[4]/2,it[4]/2,v==='x'?'rugStripe':'rugStripeT');}
    else if(k==='swivel')swivel(spot(x,z,y,it[3]*PI/180),it[4]);
    else if(k==='cube')cube(spot(x,z,y));
    else if(k==='ficus')ficus(spot(x,z,y,rnd(0,6)),it[3]||7);
    else if(k==='steel'){const q=spot(x,z,y,ANG[d]);steel(q,it[4],it[4]==='cowboy'?5.1:5.35);if(it[5])miniSplit(f,x,z,d);}
    else if(k==='dining')dining(spot(x,z,y,(d||'h')==='h'?0:PI/2),(it[4]||6)>5?3:2);
    else if(k==='round'){const q=spot(x,z,y);rug(q,-3.6,3.6,-3.6,3.6,'rugPin');q.can(0,0,1.95,2.34,2.5,M.black);q.put(turned('ped',[[.001,0],[1.05,.02],[.95,.14],[.42,.5],[.4,1.6],[.8,2.34],[.001,2.35]],24),M.black);q.solid(-1.6,1.6,-1.6,1.6,2.5);q.shade(-1.6,1.6,-1.6,1.6);for(let i=0;i<4;i++){const a=i*PI/2;armchair(spot(x+Math.sin(a)*2.65,z+Math.cos(a)*2.65,y,a+PI));setting(q,Math.sin(a)*1.35,Math.cos(a)*1.35,a);}q.can(0,0,.18,2.5,2.9,M.pot);}
    else if(k==='stools'){const n=it[4],h=d==='h',isl=P.floors[1].kitchen.island,s=isl?(isl[5]==='n'||isl[5]==='w'?1:-1):1,a=isl?ANG[{n:'s',s:'n',e:'w',w:'e'}[isl[5]]]:0;for(let i=0;i<n;i++){const t=(i-(n-1)/2)*2;counterStool(spot(h?x+t:x,h?z:z+t,y,a));}}
    else if(k==='outdoor')lounge(spot(x,z,y,PI/2));
    else if(k==='outdining'){const q=spot(x,z,y);q.soft(-3,3,2.34,2.48,-1.55,1.55,M.outFrame,.03);for(const s of [-1,1])for(const t of [-1.25,1.25])q.box(s*2.7-.12,s*2.7+.12,0,2.34,t-.12,t+.12,M.outFrame);q.solid(-3,3,-1.6,1.6,2.5);q.shade(-3,3,-1.6,1.6);for(let i=0;i<3;i++)for(const s of [-1,1])outChair(spot(...q.world((i-1)*2,s*2.2),y,s>0?PI:0),true);}
  });}
  function outChair(q,small,w=1.35,rl){const d=small?.95:1.3;if(small){w=.85;for(const s of [-1,1])for(const t of [-d+.08,d-.08])q.box(s*(w-.06)-.06,s*(w-.06)+.06,0,s&&t<0?2.6:2.05,t-.06,t+.06,M.outFrame);q.box(-w,w,1.2,1.3,-d,d,M.outFrame);q.soft(-w+.1,w-.1,1.3,1.55,-d+.1,d,M.outCushion,.08);q.box(-w,w,1.7,2.6,-d,-d+.1,M.outFrame);return;}
    for(const s of [-1,1]){q.box(s*(w-.12)-.12,s*(w-.12)+.12,1.85,1.98,-d,d,M.outFrame);for(const t of [-d+.12,d-.12])q.box(s*(w-.12)-.12,s*(w-.12)+.12,0,1.85,t-.12,t+.12,M.outFrame);}q.box(-w+.24,w-.24,.35,.85,-d,d,M.outFrame);q.box(-w+.24,w-.24,.85,1.98,-d,-d+.16,M.outFrame);
    const n=Math.max(1,Math.round((w*2-.5)/2.3)),cw=(w*2-.5)/n;for(let i=0;i<n;i++){const x=-w+.25+cw*(i+.5);q.put(block(cw-.03,.55,d*2-.3,.17,6,.06,.03),M.outCushion,x,1.12,.12);q.put(block(cw-.05,1.35,.55,.2,6,0,.08),M.outCushion,x,1.98,-d+.5,-.18);}
    for(const [x,k] of rl||[[.15,'char']])pil(q,1.35,1.3,.5,M[k],x,1.98,-d+1.2,-.34,.1);q.solid(-w,w,-d,d,2);q.shade(-w,w,-d,d,.4);}
  function lounge(q){rug(q,-3.4,3.4,-3.1,2.6,'rugPin');outChair(spot(...q.world(0,-2.95),q.y,q.a),false,3.1,[[-2.1,'char'],[2.0,'navy'],[1.3,'char']]);for(const s of [-1,1])outChair(spot(...q.world(s*1.75,2.5),q.y,q.a+PI-s*.12),false,1.35);
    for(let i=0;i<5;i++)q.box(-1.9,1.9,1.12,1.22,-1.02+i*.42,-.66+i*.42,M.outFrame);for(const s of [-1,1]){q.box(s*1.6-.08,s*1.6+.08,0,1.12,-1,-.85,M.outFrame);q.box(s*1.6-.08,s*1.6+.08,0,1.12,.85,1,M.outFrame);q.box(s*1.6-.08,s*1.6+.08,0,.12,-1,1,M.outFrame);}q.solid(-1.9,1.9,-1,1,1.2);q.shade(-1.9,1.9,-1,1,.3);
    q.put(turned('pot',[[.001,0],[.38,0],[.6,.32],[.66,.62],[.6,.92],[.5,1.06],[.44,1.05],[.5,.9],[.001,.88]],22),M.pot,.1,1.22,0,0,0,0,.4);for(let i=0;i<46;i++){const a=rnd(0,6.28),r=rnd(0,.42);inst(leafG,i%2?M.leafA:M.leafB,q.mx(.1+Math.cos(a)*r,1.7+rnd(0,.4),Math.sin(a)*r,rnd(-.6,.6),a,0,.16,.14,.22));}}
  for(const f of levels)on(F['f'+f],()=>{for(const w of wins[f]){if(!'wtTf'.includes(w.k))continue;const m=(w.u0+w.u1)/2,p=w.h?[m,w.ci+w.inn*1.1]:[w.ci+w.inn*1.1,m];if(/Bedroom|Living/.test(roomOf(f,...p)))curtains(f,w);}});
  /* a plant and a bowl on the kitchen counter */
  on(F.f1,()=>{const K=P.floors[1].kitchen,b=R(1,K.base[0]),l=b[2]-b[0]>b[3]-b[1],q=spot(l?b[2]-1.2:(b[0]+b[2])/2,l?(b[1]+b[3])/2:b[1]+2.6,F1+3);q.put(turned('pot',[[.001,0],[.38,0],[.6,.32],[.66,.62],[.6,.92],[.5,1.06],[.44,1.05],[.5,.9],[.001,.88]],22),M.pot,0,0,0,0,0,0,.42);for(let i=0;i<60;i++){const a=rnd(0,6.28),r=rnd(0,.45);inst(leafG,i%2?M.leafA:M.leafB,q.mx(Math.cos(a)*r,.48+rnd(0,.6),Math.sin(a)*r,rnd(-.8,.5),a,0,.16,.14,.22));}});

  if(home.basement)basement();
  /* Unit A's finished basement. The PDF gives only its size, so the zones are arranged to match the photos */
  function basement(){const y=BF,t=.7,H=9.02,xE=W-t,zS=D-t,xW=X(1,467)+t,zN=t;
    const heater=(x,z,d,L)=>{const q=spot(x,z,y,ANG[d]);q.box(-L/2,L/2,.12,.62,.02,.2,M.unitWhite);q.box(-L/2+.05,L/2-.05,.2,.24,.2,.206,M.dark,true);q.box(-L/2+.05,L/2-.05,.5,.53,.2,.206,M.dark,true);};
    on(G.base,()=>{const f=c.foot[1],n=f.length,side=i=>{const a=f[(i+n)%n],b=f[(i+1+n)%n];return Math.abs(a[1]-b[1])<.01?(a[0]<b[0]?'s':'n'):(a[1]<b[1]?'w':'e');},inn=i=>{const u=VEC[side(i-1)],v=VEC[side(i)],p=f[i%n];return [p[0]+t*(u[0]===v[0]?u[0]:u[0]+v[0]),p[1]+t*(u[1]===v[1]?u[1]:u[1]+v[1])];};
      for(let i=0;i<n;i++){const a=inn(i),b=inn((i+1)%n),d=side(i),L=Math.hypot(a[0]-b[0],a[1]-b[1]),q=spot((a[0]+b[0])/2,(a[1]+b[1])/2,y,ANG[d]);q.box(-L/2,L/2,0,.48,0,.05,M.base,true);inst(geo.flatG,M.edge,q.mx(0,.02,.75,0,0,0,L,1,1.5),true);inst(geo.flatG,M.edge,q.mx(0,H-.03,.75,0,0,0,L,1,1.5),true);}
      heater(13.5,zN,'s',8);heater(W-12,zS,'n',7);heater(xE,5.4,'w',5);
      // egress window with its steel well
      const q=spot(25,zS,y,PI),w=2.1,b=3.2,e=7;q.box(-w,w,b,e,.004,.012,M.well);q.box(-w,w,b,e,.03,.05,M.glass,true);for(const [x0,x1,y0,y1] of [[-w,w,b,b+.14],[-w,w,e-.14,e],[-w,-w+.14,b,e],[w-.14,w,b,e],[-.09,.09,b,e]])q.box(x0,x1,y0,y1,.02,.1,M.unitWhite);
      for(const [x0,x1,y0,y1,d] of [[-w-.3,-w,b,e,.07],[w,w+.3,b,e,.07],[-w-.4,w+.4,e,e+.44,.1],[-w-.38,w+.38,b-.1,b,.17],[-w-.3,w+.3,b-.44,b-.1,.065]])q.box(x0,x1,y0,y1,0,d,M.base);});
    for(let i=0;i<5;i++)for(let j=0;j<4;j++){const x=xW+2.6+(xE-xW-5.2)*i/4,z=3.4+(D-6.8)*j/3;canLight(x,z,y+H,G.f1);}
    on(F.base,()=>{
      /* media: two velvet sectionals facing each other, tables between, screen and electric fire on the end wall */
      const mz=23.1,tv=spot(xW,mz,y,PI/2);screen(tv,7.2,4.05,5.35);tv.soft(-4.6,4.6,.14,1.5,.02,1.35,M.black,.03);tv.box(-2.1,2.1,.38,1.26,1.35,1.37,M.screen);tv.box(-1.9,1.9,.42,.62,1.37,1.38,M.ember,true);for(let i=0;i<9;i++)tv.rod(-1.7+i*.4,.52,1.39,-1.45+i*.42,.6+.1*(i%3),1.39,.035,M.soil,true);tv.solid(-4.6,4.6,0,1.35,1.5);
      rug(spot(16.6,mz,y),-5,5,-4.6,4.6,'rugPlaid');const set=[['char',-3,0,-.42,.3,1.02],['tan',-1.9,0,-.32,.1,1],['navy',.2,0,-.35,-.1,1],['ivory',1.75,0,-.25,.1,.8]];
      sofa(spot(17,zS-1.85,y,PI),10.2,{mat:M.brown,chaise:-1,pillows:set});sofa(spot(17,mz-(zS-1.85-mz),y,0),10.2,{mat:M.brown,chaise:1,pillows:set});
      for(const s of [-1,1]){const q=spot(13.9+(s>0?3.4:0),mz+s*1.55,y);q.put(pillG(3.9,2.1,.16),M.black,0,1.12,0);q.put(pillG(2.6,1.3,1.02,34),M.flute,0,.1,0);q.solid(-1.9,1.9,-1,1,1.3);q.shade(-1.7,1.7,-.9,.9,.4);if(s>0){q.box(-.4,.45,1.28,1.38,-.3,.35,M.paper);q.box(-1.05,-.95,1.28,1.32,-.3,.2,M.black,true);q.box(-.8,-.7,1.28,1.32,-.45,.05,M.black,true);}}
      ficus(spot(xW+1.3,zS-1.2,y),7.6);curtainsAt(25);
      /* wine lounge */
      for(const x of [10.7,16.3])wine(spot(x,zN,y,0));const tx=13.5,tz=7.1,tq=spot(tx,tz,y);tq.put(turned('drumT',[[.001,0],[.95,0],[.62,.55],[.9,1.02],[1.72,1.3],[1.78,1.52],[1.66,1.5],[.001,1.44]],30),M.black);tq.solid(-1.4,1.4,-1.4,1.4,1.5);tq.shade(-1.4,1.4,-1.4,1.4);tq.box(-.75,.25,1.5,1.56,-.2,-.05,M.brass);tq.box(-.72,.22,1.56,2.2,-.14,-.11,M.bottle);tq.soft(.5,.95,1.5,1.58,.1,.55,M.ink,.02);
      for(const [a,r] of [[.35,3.5],[1.95,3.4],[-1.25,3.5],[3.3,3.45]])barrel(spot(tx+Math.sin(a)*r,tz+Math.cos(a)*r,y,a+PI+(a>3?.1:-.08)));
      /* game side: pool table, bar tables along the wall, mirror over the fluted console */
      pool(spot(35.6,14.6,y,PI/2));for(const z of [9,14.9,20.8]){const q=spot(xE,z,y,-PI/2);q.soft(-2.6,2.6,3.2,3.5,.1,1.55,M.walnut,.03);for(const s of [-1.9,1.9])q.box(s-.42,s+.42,0,3.2,.55,.75,M.black);q.solid(-2.6,2.6,0,1.5,3.5);q.shade(-2.4,2.4,.1,1.4,.4);}
      for(const z of [7.6,10.4,13.5,16.3,19.4,22.2])barStool(spot(xE-2.35,z,y,PI/2));for(const [z,m] of [[9,M.aceA()],[14.9,M.aceB()],[20.8,M.aceA()]]){const q=spot(xE,z,y,-PI/2);q.soft(-.82,.82,4.2,7.2,.01,.1,M.black,.01);into(F.base,()=>{const o=panel('w',xE-.115,z-.76,z+.76,y+4.26,y+7.14,m),g=o.geometry,u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,(p.getX(i)-(z-.76))/1.52,(p.getY(i)-(y+4.26))/2.88);});}
      const mr=spot(35.6,zS,y,PI);mr.box(-4.3,4.3,3.55,7.15,.01,.05,M.black);{const o=new T.Mesh(new T.PlaneGeometry(8.5,3.5),M.looking);o.position.set(35.6,y+5.35,zS-.065);o.rotation.y=PI;F.base.add(o);const u=M.looking.uniforms;u.on.value=0;u.at.value.set(35.6,y+5.35,zS-.4);u.lo.value.set(xW,y,zN);u.hi.value.set(xE,y+H,zS);c.mirror=o;}mr.put(pillG(6.4,1.5,1.75,64),M.flute,0,.85,.95);mr.put(pillG(6.5,1.6,.1),M.black,0,2.6,.95);for(const s of [-2.2,2.2])for(const z of [.5,1.4])mr.rod(s,.86,z,s,0,z,.05,M.black);mr.soft(-.55,.55,2.7,2.95,.6,1.25,M.black,.02);mr.solid(-3.2,3.2,.1,1.75,2.6);mr.shade(-3,3,.2,1.7,.4);
      ficus(spot(xE-1.4,zS-1.4,y),7.8);const cue=spot(30,zN,y,0);cue.box(-1,1,5.3,5.6,.01,.18,M.walnutH);cue.box(-1,1,1.2,1.5,.01,.32,M.walnutH);for(let i=0;i<5;i++)cue.rod(-.7+i*.35,1.4,.2,-.7+i*.35,6.1,.14,.035,i%2?M.walnut:M.stone,true);
      for(const [x,z,a] of [[27.4,26.6,2.5]])swivel(spot(x,z,y,a));
    });
    function curtainsAt(x){const q=spot(x,zS,y,PI),yr=7.9;q.rod(-3.3,yr,.36,3.3,yr,.36,.035,M.black);for(const s of [-3.1,3.1])q.rod(s,yr,.36,s,H-.02,.36,.025,M.black,true);q.put(drapeG(1.5,yr-.03,1),M.drape,-2.5,.02,.36);q.put(drapeG(1.5,yr-.03,2),M.drape,2.5,.02,.36);}
    function wine(q){const w=4.7,y0=3.2,h=5,n=5,m=8;for(let i=0;i<=n;i++){const x=-w/2+w*i/n;q.box(x-.035,x+.035,y0-.1,y0+h+.1,.05,.12,M.black);q.box(x-.03,x+.03,y0-.1,y0-.04,.0,.32,M.black,true);q.box(x-.035,x+.035,y0-.1,y0+h+.1,.3,.36,M.black);}
      for(let j=0;j<m;j++){const yy=y0+.12+h*j/m;for(const z of [.13,.29])q.box(-w/2-.1,w/2+.1,yy,yy+.045,z-.02,z+.02,M.black,true);for(let i=0;i<n;i++){const x=-w/2+w*(i+.5)/n,b=yy+.17,zz=.21;inst(tubeG,M.bottle,q.mx(x-.08,b,zz,0,0,PI/2,.12,.56,.12),true);inst(tubeG,M.label,q.mx(x-.06,b,zz,0,0,PI/2,.123,.32,.123),true);inst(tubeG,M.bottle,q.mx(x+.32,b,zz,0,0,PI/2,.045,.3,.045),true);}}}
    function pool(q){const L=4.35,V=2.45,m=M.walnutH;for(const s of [-1,1]){q.box(-L,L,2.05,2.72,s*V-(s>0?.2:0),s*V+(s>0?0:.2),m);q.box(s*L-(s>0?.2:0),s*L+(s>0?0:.2),2.05,2.72,-V,V,m);q.soft(-L-.04,L+.04,2.7,2.86,s*(V-.27)-.29,s*(V-.27)+.29,m,.05);q.soft(s*(L-.27)-.29,s*(L-.27)+.29,2.7,2.86,-V,V,m,.05);
        for(const u of [-1,1])q.soft(u>0?.28:-L+.75,u>0?L-.75:-.28,2.7,2.84,s*(V-.66)-.1,s*(V-.66)+.1,M.felt,.05);q.soft(s*(L-.66)-.1,s*(L-.66)+.1,2.7,2.84,-V+.8,V-.8,M.felt,.05);
        for(const u of [-1,0,1]){const px=u*(L-.52),pz=s*(V-.52+(u?0:.1));q.can(px,pz,.24,2.6,2.868,M.ink);}
        for(const k of [-1,1])q.rod(s*2.7,.3,k*1.75,s*2.7,2.1,-k*1.1,.16,m);q.soft(s*2.7-.2,s*2.7+.2,.04,.3,-2.1,2.1,m,.04);q.box(s*2.7-.17,s*2.7+.17,1.85,2.1,-1.6,1.6,m);}
      q.box(-2.7,2.7,1.05,1.3,-.12,.12,m);q.box(-L+.2,L-.2,2.5,2.74,-V+.2,V-.2,M.felt);q.solid(-L,L,-V,V,2.8);q.shade(-L,L,-V,V,.5);for(const s of [-1,1])for(const u of [-3.2,-2.4,-1.4,1.4,2.4,3.2])q.can(u,s*(V-.2),.022,2.86,2.866,M.pot,true);}
  }
  pour.mirror=()=>c.mirror;
  return pour;
};
})();
