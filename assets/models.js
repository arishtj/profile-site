// Original operating models; coordinates in model units, Y up. No external art or textures.
import * as T from './vendor/three.module.min.js';
const geometry = new Map(), materials = new Map();
const C = { shell:0x294caa, blue:0x3b62c4, dark:0x162a4e, void:0x142037, rim:0x6c8aaf, pale:0xb4bdc2, white:0xe1e1d4, rubber:0x272d30, orange:0xfe5426, amber:0xff9b43, steel:0x758188, pin:0xdce4e5 };
function geo(key, create){ if(!geometry.has(key)) geometry.set(key,create()); return geometry.get(key); }
function mat(name){ if(!materials.has(name)) materials.set(name,new T.MeshStandardMaterial({color:C[name], roughness:name==='steel'||name==='pin'?.35:.59,metalness:name==='steel'||name==='pin'?.42:.15}));return materials.get(name); }
function grp(parent,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
function m(parent,g,material,x,y,z){let o=new T.Mesh(g,typeof material==='string'?mat(material):material);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;parent.add(o);return o;}
function box(p,x,y,z,w,h,d,c,bevel=0){const key=[w,h,d,bevel].join(':');return m(p,geo(key,()=>{
 if(!bevel) return new T.BoxGeometry(w,h,d);
 let b=Math.min(bevel,w*.18,h*.18,d*.18),a=w/2-b,q=h/2-b,s=new T.Shape();
 s.moveTo(-a,-q);s.lineTo(a,-q);s.lineTo(a,q);s.lineTo(-a,q);s.closePath();
 let g=new T.ExtrudeGeometry(s,{depth:d-2*b,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:b,bevelThickness:b});g.translate(0,0,-d/2+b);return g;
 }),c,x,y,z)}
function cyl(p,x,y,z,rt,rb,h,c,axis='y',s=24){const o=m(p,geo(['c',rt,rb,h,s].join(':'),()=>new T.CylinderGeometry(rt,rb,h,s)),c,x,y,z);if(axis==='z')o.rotation.x=Math.PI/2;if(axis==='x')o.rotation.z=Math.PI/2;return o}
function tor(p,x,y,z,r,t,c,axis='z'){const o=m(p,geo(['t',r,t].join(':'),()=>new T.TorusGeometry(r,t,8,64)),c,x,y,z);if(axis==='x')o.rotation.y=Math.PI/2;if(axis==='y')o.rotation.x=Math.PI/2;return o}
function rod(p,a,b,r,c){const aa=new T.Vector3(...a),bb=new T.Vector3(...b),v=bb.clone().sub(aa),o=cyl(p,...aa.clone().add(bb).multiplyScalar(.5).toArray(),r,r,v.length(),c,'y',10);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o}
function hose(p,coords,r,c){const path=new T.CatmullRomCurve3(coords.map(v=>new T.Vector3(...v)));return m(p,new T.TubeGeometry(path,32,r,7,false),c,0,0,0)}
function label(p,x,y,z,w,h,txt,{bg='#dedfd5',fg='#183459',sub='OPERATING MODEL',side=0}={}){const can=document.createElement('canvas');can.width=768;can.height=Math.round(768*h/w);
 const c=can.getContext('2d');c.fillStyle=bg;c.fillRect(0,0,can.width,can.height);c.fillStyle=fg;c.textBaseline='middle';c.font='bold '+Math.round(can.height*(sub?.45:.71))+'px Arial';c.fillText(txt,can.width*.055,can.height*(sub?.43:.5),can.width*.89);
 if(sub){c.font='bold '+Math.round(can.height*.13)+'px monospace';c.fillText(sub,can.width*.055,can.height*.81,can.width*.89)}
 const tex=new T.CanvasTexture(can);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 const o=m(p,new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:tex,roughness:.63,metalness:.02}),x,y,z);o.rotation.y=side;o.castShadow=false;return o;}
function bolt(p,x,y,z,r=.048,axis='z'){return cyl(p,x,y,z,r,r,.035,'pin',axis,6)}
function panel(p,x,y,z,w,h,d,c){box(p,x,y,z,w,h,d,c,.035);for(const dx of [-1,1])for(const dy of [-1,1])bolt(p,x+dx*(w/2-.12),y+dy*(h/2-.12),z+d/2+.014);}
function base(p,w,d){const height=.31;box(p,0,height/2+.20,0,w,height,d,'dark',.065);box(p,0,.52,0,w-.13,.13,d-.13,'pale',.035);
 for(const x of [-1,1])for(const z of [-1,1]){box(p,x*(w*.4),.1,z*(d*.36),.85,.2,.65,'rubber',.035);bolt(p,x*(w/2-.23),.60,z*(d/2-.23),.072,'y');}
 for(const x of [-1,1]){box(p,x*w*.35,.31,d/2+.012,.58,.12,.023,'void');}
}
function stripe(p,x,y,z,n){for(let i=0;i<n;i++)box(p,x+i*.18,y,z,.072,.12,.025,'white');}
function rack(p,x,y,z,w,h,d,color='shell'){
 box(p,x,y+h/2,z,w,h,d,'dark',.06);
 for(const dir of [-1,1])box(p,x+dir*(w/2-.06),y+h/2,z,.115,h+.06,d+.06,color,.025);
 const n=9;
 for(let i=0;i<n;i++){
 let yy=y+.2+i*(h-.37)/(n-1);box(p,x,yy,z+d*.46,w-.23,.12,d*.18,color,.016);
 box(p,x,yy+.025,z+d*.60,w-.36,.028,.12,'rim');
 }
 box(p,x,y+h,z,w+.04,.11,d+.07,color,.03);
 for(let j=0;j<7;j++)box(p,x-w*.35+j*w*.115,y+h+.061,z,.035,.018,d*.78,'void');
}
function chassis(p,slot,tag){
 const x=slot*1.34;
 box(p,x,.91,0,2.48,.56,2.36,'shell',.10);
 box(p,x,1.17,0,2.29,.14,2.16,'rim',.035);
 for(const side of [-1,1]){box(p,x+side*.86,1.23,0,.10,.17,2.24,'steel');cyl(p,x+side*.86,1.42,.05,.057,.057,2.30,'pin','z');}
 label(p,x,.91,1.188,1.62,.28,'POOL '+tag,{sub:'',bg:'#244594',fg:'#e5e7dd'});
}
function upgrade(){
 const root=new T.Group(),s=grp(root),moving=grp(root),old=grp(root);
 base(s,6.65,4.1);chassis(s,-1,'A');chassis(s,1,'B');
 // Rear hoist with a rail, a travelling saddle, and a suspended replacement cartridge.
 for(const xx of [-2.86,2.86]){
  box(s,xx,2.65,-1.43,.30,4.23,.45,'shell',.055);box(s,xx,.85,-1.43,.79,.55,.75,'blue',.06);
  box(s,xx,2.7,-1.16,.09,3.69,.08,'pin');for(let i=0;i<6;i++)bolt(s,xx,1.22+i*.55,-1.18,.055);
 }
 box(s,0,4.71,-1.43,6.01,.48,.54,'blue',.075);box(s,0,4.75,-1.12,5.65,.10,.11,'pin');
 label(s,-.25,4.72,-1.14,1.49,.24,'CLUSTER CAPACITY',{sub:'',bg:'#284ca3',fg:'#e8e6d7'});
 rack(old,-1.34,1.35,0,1.98,2.18,1.84);
 label(old,-1.35,2.81,1.13,1.11,.35,'CURRENT GEN',{sub:'',bg:'#dedfd5',fg:'#162e50'});
 const trolley=grp(moving,1.34,0,0);
 box(trolley,0,4.78,-1.36,.77,.53,.79,'dark',.085);
 box(trolley,0,4.71,-.57,.31,.27,1.65,'shell',.045);
 const carriage=grp(trolley),cableA=grp(trolley),cableB=grp(trolley);
 for(const side of [-1,1]){let g=side<0?cableA:cableB;box(g,side*.40,-.5,.03,.039,1,.039,'steel');box(trolley,side*.4,4.65,.03,.10,.15,.13,'pin');}
 box(trolley,0,4.69,.03,1.04,.16,.2,'dark',.035);
 rack(carriage,0,0,0,1.98,1.65,1.84,'blue');
 panel(carriage,0,1.36,.99,2.02,.65,.14,'orange');
 label(carriage,-.09,1.39,1.178,1.12,.32,'NEW GEN',{sub:'',bg:'#ed542a',fg:'#172833'});
 stripe(carriage,.62,1.42,1.172,2);
 for(const side of [-1,1])box(carriage,side*.40,1.82,.03,.11,.28,.15,'steel',.02);
 hose(s,[[-2.65,.79,.55],[-3.04,.71,.68],[-3.12,.78,-.9],[-2.87,1.32,-1.25]],.083,'rubber');
 return {root,static:s,groups:[old,carriage,trolley,cableA,cableB],anim(u){let lower=T.MathUtils.smoothstep(u,.12,.64);carriage.position.y=2.37-.98*lower;for(const cable of [cableA,cableB]){cable.position.y=4.62;cable.scale.y=4.62-(carriage.position.y+1.9)}old.position.z=T.MathUtils.smoothstep(u,.64,1)*1.05;},target:[0,2.35,0],span:7.65};
}
function restore(){
 const root=new T.Group(),s=grp(root),lock=grp(root),tray=grp(root);
 base(s,6.1,4.02);
 // Two heavy saddles hold a machined cylindrical restore chamber with a segmented lock ring.
 for(const xx of [-1.21,1.21]){
  box(s,xx,.99,-.28,.57,.86,2.20,'shell',.085);box(s,xx,1.23,-.33,.87,.18,2.25,'dark',.035);
 }
 cyl(s,0,2.43,-.28,1.63,1.63,2.42,'blue','z',56);
 for(let i=0;i<9;i++){cyl(s,0,2.43,-1.45+i*.235,1.69,1.69,.07,'shell','z',56);}
 cyl(s,0,2.43,.947,1.75,1.75,.19,'dark','z',60);
 cyl(s,0,2.43,1.068,1.53,1.53,.12,'pale','z',56);cyl(s,0,2.43,1.145,1.3,1.3,.07,'void','z',56);
 tor(s,0,2.43,1.20,1.28,.056,'steel');
 lock.position.set(0,2.43,1.22);
 for(let i=0;i<10;i++){let a=i*Math.PI/5;
  let v=box(lock,Math.sin(a)*1.46,Math.cos(a)*1.46,0,.34,.24,.16,i%5===0?'orange':'shell',.04);v.rotation.z=-a;
  bolt(s,Math.cos(a)*1.62,2.43+Math.sin(a)*1.62,1.05,.047);
 }
 tray.position.set(0,2.43,1.25);
 cyl(tray,0,0,0,1.09,1.09,.26,'orange','z',40);cyl(tray,0,0,.16,.87,.87,.09,'shell','z',40);
 for(const yy of [-.52,.52])box(tray,0,yy,.24,.98,.13,.15,'pale',.035);
 label(tray,0,0,.216,1.16,.45,'SERVICE',{sub:'HEALTH CHECK',bg:'#2f4d9f',fg:'#fff0d6'});
 box(s,-2.04,2.12,-.31,.50,1.77,1.2,'dark',.09);box(s,-2.03,2.15,.33,.53,1.96,.20,'shell',.06);
 for(let i=0;i<4;i++)box(s,-2.03,1.54+i*.22,.455,.30,.07,.08,'rim');
 hose(s,[[-2.0,1.45,-.40],[-2.51,1.04,-.50],[-2.58,.76,.26],[-1.1,.81,.36]],.10,'rubber');
 return {root,static:s,groups:[lock,tray],anim(u){lock.rotation.z=.39*T.MathUtils.smoothstep(u,0,.35);tray.position.z=1.26+.88*T.MathUtils.smoothstep(u,.4,.95);},target:[0,2.2,.15],span:7.3};
}
function deliver(){
 const root=new T.Group(),s=grp(root),cart=grp(root),other=grp(root);base(s,7.22,4.55);
 // One versioned payload passes two physically different release gates.
 for(const side of [-1,1]){
  let z=side*.84;
  box(s,0,.78,z,6.75,.25,.91,'shell',.04);
  for(const rail of [-1,1]){box(s,0,.97,z+rail*.37,6.63,.12,.12,'steel',.02);}
  for(let k=0;k<10;k++)box(s,-2.88+k*.64,.91,z,.15,.12,.92,'dark');
 }
 for(const end of [-1,1]){
  let x=end*2.43,z=end<0?-0.84:.84,high=end<0?3.34:2.69;
  for(const zz of [-.59,.59]){
   box(s,x,high/2+.53,z+zz,.55,high,.29,'blue',.095);
   box(s,x,.75,z+zz,.78,.32,.46,'dark',.055);
   for(let i=0;i<4;i++)box(s,x,1.34+i*.32,z+zz+(zz>0?.16:-.16),.37,.064,.08,'rim');
  }
  box(s,x,high+.42,z,.72,.61,1.51,'shell',.09);
  label(s,x,high+.43,z+.765,.57,.42,end<0?'ENV A':'ENV B',{sub:'',bg:'#284996',fg:'#e8ebdc'});
 }
 function payload(p){box(p,0,0,0,1.53,.36,.90,'dark',.055);box(p,0,.52,0,1.24,.73,.77,'orange',.075);
   for(const x of [-.42,.42])box(p,x,.52,0,.085,.77,.82,'dark',.016);
   label(p,0,.55,.392,.64,.28,'RELEASE',{sub:'',bg:'#ef5a2b',fg:'#182e42'});}
 payload(cart);payload(other);for(let i=0;i<6;i++)box(s,-.83+i*.32,.69,2.28,.17,.09,.05,'white');
 return {root,static:s,groups:[cart,other],anim(u){cart.position.set(-.6-2.35*T.MathUtils.smoothstep(u,.05,.85),1.28,-.84);
 other.position.set(.52+2.43*T.MathUtils.smoothstep(u,.22,.99),1.28,.84);},target:[0,1.9,.1],span:7.65};
}
// Batch each component by geometry and material, retaining independent moving assemblies.
function compact(root){const groups=new Map();root.updateWorldMatrix(true,true);const inv=new T.Matrix4().copy(root.matrixWorld).invert();
 for(const o of root.children.slice()){if(!o.isMesh)continue;const key=o.geometry.uuid+o.material.uuid;
 if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);}
 for(const list of groups.values()){if(list.length<2)continue;const first=list[0],inst=new T.InstancedMesh(first.geometry,first.material,list.length);
 list.forEach((o,i)=>{inst.setMatrixAt(i,new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));root.remove(o)});inst.castShadow=inst.receiveShadow=true;inst.computeBoundingSphere();root.add(inst);}
}
export function models(){return [upgrade(),restore(),deliver()].map((a,i)=>{[a.static,...a.groups].forEach(compact);a.anim(0);return a})}
