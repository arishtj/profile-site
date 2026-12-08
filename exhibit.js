const exhibit=document.querySelector('.exhibit');
if(exhibit){
  const stage=exhibit.querySelector('.stage'), mount=exhibit.querySelector('.model-mount'), chapters=[...exhibit.querySelectorAll('.chapter')],tabs=[...exhibit.querySelectorAll('.station-nav a')];
  const mql=matchMedia('(prefers-reduced-motion: reduce)'), compact=matchMedia('(max-width: 780px)');
  const mechanisms=[['Replace capacity','Capacity replaced'],['Test recovery','Recovery verified'],['Dispatch release','Release dispatched']];
  const phaseState=[
    ['Replacement capacity is suspended above the free bay.','The replacement is in place. The old unit has moved out.'],
    ['The backup is seated inside the recovery chamber.','The lock has turned and the verified cartridge is accessible.'],
    ['One release package is ready on each target track.','The same versioned release has crossed both target gates.']
  ];
  const op=exhibit.querySelector('.operate'),labellive=exhibit.querySelector('.model-status'),hint=exhibit.querySelector('.gesture');
  let active=-1,where=0,scene=null,epoch=0,frame=0,actions=[false,false,false],yaw=0,drag=null;
  const start=()=>exhibit.getBoundingClientRect().top+scrollY-parseFloat(getComputedStyle(stage).top);
  const pos=i=>start()+(exhibit.offsetHeight-stage.offsetHeight)*i/2;
  function sync(){
    frame=0;const y=where=Math.max(0,Math.min(2,(scrollY-start())/Math.max(1,exhibit.offsetHeight-stage.offsetHeight)*2));
    const choice=Math.round(y);scene?.progress(y);
    if(choice!==active){
     active=choice;stage.dataset.chapter=String(choice);
     chapters.forEach((el,i)=>{el.classList.toggle('current',i===choice);el.inert=i!==choice;el.setAttribute('aria-hidden',String(i!==choice))});
     tabs.forEach((a,i)=>{if(i===choice)a.setAttribute('aria-current','step');else a.removeAttribute('aria-current')});
     refreshOp();labellive.textContent='';yaw=0;scene?.orbit(0,0);
    }
  }
  function refreshOp(){op.textContent=actions[active]?'Reset model':mechanisms[active][0];op.setAttribute('aria-pressed',String(actions[active]));}
  function queue(){if(!frame)frame=requestAnimationFrame(sync)}
  function gotoModel(i){scrollTo({top:Math.round(pos(i)),behavior:mql.matches?'instant':'smooth'})}
  tabs.forEach((a,i)=>a.addEventListener('click',e=>{e.preventDefault();gotoModel(i);}));
  op.addEventListener('click',()=>{if(!scene)return;actions[active]=!actions[active];scene.operate(active,actions[active]);refreshOp();labellive.textContent=phaseState[active][+actions[active]];});
  function resetScene(){epoch++;scene?.destroy();scene=null;stage.classList.remove('rendered');op.hidden=true;hint.hidden=true;mount.removeAttribute('tabindex');mount.removeAttribute('role');mount.removeAttribute('aria-label');mount.removeAttribute('aria-describedby');labellive.textContent='';}
  async function init3d(){
    resetScene();const token=epoch;
    if(mql.matches||navigator.connection?.saveData)return;
    try{const {mount:make}=await import('./assets/renderer.js');
      if(epoch!==token)return;
      scene=make(mount,{onReady(){if(epoch!==token)return;stage.classList.add('rendered');op.hidden=false;hint.hidden=false;mount.tabIndex=0;mount.setAttribute('role','group');mount.setAttribute('aria-label','Interactive operating model');mount.setAttribute('aria-describedby','model-keys');},onFail(){if(epoch===token)resetScene()}});
      scene.progress(where);actions.forEach((v,i)=>scene.operate(i,v));
    }catch{if(epoch===token)resetScene();}
  }
  mount.addEventListener('pointerdown',e=>{if(!scene||e.button!==0)return;drag={x:e.clientX,y:e.clientY,start:yaw,owned:false,id:e.pointerId};});
  mount.addEventListener('pointermove',e=>{if(!scene)return;
    if(drag&&drag.id===e.pointerId){
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.owned&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)*1.2){drag.owned=true;mount.setPointerCapture(e.pointerId);}
      if(drag.owned){yaw=Math.max(-.72,Math.min(.72,drag.start+dx*.0045));scene.orbit(yaw,0);}
    }else if(e.pointerType==='mouse'){const r=mount.getBoundingClientRect();scene.orbit(yaw+.10*((e.clientX-r.left)/r.width-.5),.05*(.5-(e.clientY-r.top)/r.height));}
  });
  mount.addEventListener('keydown',e=>{
    if(!scene||!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
    e.preventDefault();
    yaw=e.key==='Home'?0:Math.max(-.72,Math.min(.72,yaw+(e.key==='ArrowLeft'?-.2:.2)));
    scene.orbit(yaw,0);
  });
  const end=()=>{drag=null};mount.addEventListener('pointerup',end);mount.addEventListener('pointercancel',end);mount.addEventListener('pointerleave',()=>{if(!drag?.owned){drag=null;scene?.orbit(yaw,0);}});
  // Enhanced sticky exhibition is progressive; all chapters remain ordinary links without this module.
  exhibit.classList.add('enhanced');sync();addEventListener('scroll',queue,{passive:true});addEventListener('resize',queue,{passive:true});
  mql.addEventListener('change',()=>{init3d();queue()});compact.addEventListener('change',queue);
  const hash=location.hash;const initial=['#upgrade','#recover','#release'].indexOf(hash);
  if(initial>=0)requestAnimationFrame(()=>scrollTo({top:Math.round(pos(initial)),behavior:'instant'}));
  init3d();
}
