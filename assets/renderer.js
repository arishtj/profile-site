import * as T from './vendor/three.module.min.js';
import {models} from './models.js';

// A single local scene, art-directed camera and physical assemblies. No remote calls.
export function mount(host,{onReady,onFail}){
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,depth:true,powerPreference:'low-power',preserveDrawingBuffer:false});
  if(!gl)throw Error('WebGL2 unavailable');
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
  renderer.setClearColor(0,0);renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.OrthographicCamera(),pieces=models();pieces.forEach((p,i)=>{p.root.position.x=i*10.7;scene.add(p.root)});
  scene.add(new T.HemisphereLight(0xf8f6f1,0xadaa9a,2.35));
  const key=new T.DirectionalLight(0xfff0cc,3.3);key.position.set(-5,11,6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-6.7,right:6.7,top:6,bottom:-6,near:.1,far:36});key.shadow.bias=-.0006;key.shadow.normalBias=.025;scene.add(key,key.target);
  const fill=new T.DirectionalLight(0xc0d9ff,1.15);fill.position.set(4,5,-7);scene.add(fill);
  const floor=new T.Mesh(new T.PlaneGeometry(200,160),new T.ShadowMaterial({opacity:.20,depthWrite:false}));floor.rotation.x=-Math.PI/2;floor.position.y=-.007;floor.receiveShadow=true;scene.add(floor);
  const cc=document.createElement('canvas');cc.width=cc.height=128;const ctx=cc.getContext('2d'),gr=ctx.createRadialGradient(64,64,5,64,64,64);gr.addColorStop(0,'rgba(37,41,51,0.26)');gr.addColorStop(.52,'rgba(47,40,45,0.17)');gr.addColorStop(1,'rgba(43,44,38,0)');ctx.fillStyle=gr;ctx.fillRect(0,0,128,128);
  const shadowmat=new T.MeshBasicMaterial({map:new T.CanvasTexture(cc),transparent:true,depthWrite:false});
  pieces.forEach(p=>{const sm=new T.Mesh(new T.PlaneGeometry(9.8,7.4),shadowmat);sm.position.y=.004;sm.rotation.x=-Math.PI/2;p.root.add(sm);});
  host.appendChild(canvas);
  let target=0,current=0,orbit=0,orbitT=0,tilt=0,tiltT=0,action=[0,0,0],actionT=[0,0,0],lastTime=0,frame=0,ready=false,seen=true,disposed=false;
  let w=1,h=1;
  function updateSize(){const r=host.getBoundingClientRect();w=Math.max(1,Math.round(r.width));h=Math.max(1,Math.round(r.height));
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,w<700?1.45:1.65));renderer.setSize(w,h,false);wake();}
  function render(ts,force=false){
    if(disposed||document.hidden||!seen&&!force){frame=0;return}
    const dt=lastTime?Math.min(.09,(ts-lastTime)/1000):1/60;lastTime=ts;
    const blend=1-Math.exp(-10*dt),soft=1-Math.exp(-7*dt);
    current+=(target-current)*blend; orbit+=(orbitT-orbit)*soft;tilt+=(tiltT-tilt)*soft;
    if(Math.abs(current-target)<.0003)current=target;
    const lo=Math.min(2,Math.floor(current)),hi=Math.min(2,lo+1),k=current-lo;
    const y=pieces[lo].target[1]*(1-k)+pieces[hi].target[1]*k;
    let span=pieces[lo].span*(1-k)+pieces[hi].span*k;const arc=Math.sin(k*Math.PI);span+=arc*3.0;
    const aspect=w/h;
    // Equal-weight horizontal and vertical margins at every aspect ratio.
    const viewh=Math.max(span*.87,span*1.23/aspect);
    camera.left=-viewh*aspect/2;camera.right=-camera.left;camera.top=viewh/2;camera.bottom=-camera.top;camera.near=.05;camera.far=80;camera.updateProjectionMatrix();
    const center=current*10.7,angle=.56+orbit+.10*arc,el=.37+tilt+.055*arc;
    const dst=17;camera.position.set(center+dst*Math.sin(angle)*Math.cos(el),y+dst*Math.sin(el),dst*Math.cos(angle)*Math.cos(el));camera.lookAt(center,y,0);
    key.position.set(center-5,11,6);key.target.position.set(center,1.3,0);
    let active=Math.abs(target-current)>.00035||Math.abs(orbitT-orbit)>.0003||Math.abs(tiltT-tilt)>.0003;
    pieces.forEach((p,i)=>{p.root.visible=Math.abs(current-i)<.99;action[i]+=(actionT[i]-action[i])*soft;if(Math.abs(action[i]-actionT[i])>.001)active=true;p.anim(action[i]);});
    renderer.render(scene,camera);canvas.dataset.chapter=String(Math.round(current));canvas.dataset.pose=action.map(v=>v.toFixed(2)).join(',');canvas.dataset.orbit=orbit.toFixed(3);
    if(!ready){ready=true;onReady?.()}
    frame=0;if(active)wake();
  }
  function wake(){if(!frame&&!disposed&&seen&&!document.hidden)frame=requestAnimationFrame(render)}
  const ro=new ResizeObserver(updateSize);ro.observe(host);
  const io=new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(seen)wake();},{rootMargin:'150px'});io.observe(host);
  const visibility=()=>{if(!document.hidden)wake()};document.addEventListener('visibilitychange',visibility);
  const lost=e=>{e.preventDefault();onFail?.();destroy()};canvas.addEventListener('webglcontextlost',lost);
  function destroy(){if(disposed)return;disposed=true;cancelAnimationFrame(frame);ro.disconnect();io.disconnect();document.removeEventListener('visibilitychange',visibility);canvas.removeEventListener('webglcontextlost',lost);
    const gs=new Set(),ms=new Set(),textures=new Set();scene.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){ms.add(m);if(m.map)textures.add(m.map)}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());renderer.dispose();canvas.remove();}
  updateSize();
  return {progress(v){target=Math.min(2,Math.max(0,v));wake()},orbit(x,y){orbitT=Math.max(-.75,Math.min(.75,x));tiltT=Math.max(-.12,Math.min(.2,y));wake()},operate(i,state){actionT[i]=state?1:0;wake()},destroy};
}
