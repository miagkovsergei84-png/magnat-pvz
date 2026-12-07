// Trusted pointer presses only. No text, form values, pointer moves or account UI.
globalThis.PptPointerTelemetry=(()=>{
  const round=(n,d=3)=>Math.round(n*10**d)/10**d;
  const token=v=>String(v||'').replace(/[^a-z0-9_:-]/gi,'').slice(0,64);
  function coordinates(event,rect,viewport){
    const x=event.clientX,y=event.clientY;
    if(![x,y,rect.left,rect.top,rect.width,rect.height,viewport.width,viewport.height].every(Number.isFinite)||
      rect.width<=0||rect.height<=0||viewport.width<=0||viewport.height<=0)return null;
    return {client:{x:round(x),y:round(y)},viewport:{width:round(viewport.width),height:round(viewport.height)},
      normalized:{x:round(x/viewport.width,6),y:round(y/viewport.height,6)},
      surface:{left:round(rect.left),top:round(rect.top),width:round(rect.width),height:round(rect.height),
        x:round(x-rect.left),y:round(y-rect.top),u:round((x-rect.left)/rect.width,6),v:round((y-rect.top)/rect.height,6)}};
  }
  function create({telemetry,document:doc=globalThis.document,context=()=>({}),field=()=>null,now=()=>performance.now()}={}){
    const noop={forEvent:()=>null,finish:()=>{}};
    if(!telemetry?.enabled||!doc?.addEventListener)return noop;
    const presses=new WeakMap(),documents=new WeakSet(),frames=new WeakSet();
    const session=telemetry.status().session;let sequence=0;
    const clock=()=>round(now());
    const emit=(kind,data)=>{try{telemetry.record('ui_action',{action:'diagnostic',kind,...data});}catch{}};
    function install(targetDoc,surfaceName){
      if(!targetDoc||documents.has(targetDoc))return;documents.add(targetDoc);
      targetDoc.addEventListener('pointerdown',event=>{
        try{
          if(!event.isTrusted||event.button>0)return;
          const target=event.target;
          if(!target?.closest||target.closest('input,textarea,[contenteditable]:not([contenteditable="false"])'))return;
          const control=target.closest('canvas,[data-a],button,a,[data-dialogue-text]')||target;
          const view=targetDoc.defaultView,rect=control.getBoundingClientRect();
          const point=coordinates(event,rect,{width:view.innerWidth,height:view.innerHeight});if(!point)return;
          const inputId=session+':input:'+(++sequence),atMs=clock();
          const world=surfaceName==='main'?field(control,point):null;
          const data={inputId,atMs,pointerType:['mouse','touch','pen'].includes(event.pointerType)?event.pointerType:'unknown',
            surfaceName,element:{tag:token(control.tagName).toLowerCase(),id:token(control.id),action:token(control.dataset?.a)},
            ...point,...(world?{world}:{}),...(control.tagName==='CANVAS'?{canvasPixels:{width:control.width,height:control.height}}:{}),...context()};
          presses.set(event,{inputId,atMs});emit('pointer_down',data);
        }catch{/* Diagnostic failure never prevents a game action. */}
      },{capture:true,passive:true});
    }
    // Only the three local campaign games. Access the same-origin document from
    // the parent, so events still use the main frame's native telemetry bridge.
    function attach(frame){
      if(frames.has(frame))return;
      const source=new URL(frame.getAttribute('src')||'',doc.baseURI),origin=doc.defaultView.location.origin;
      const match=source.pathname.match(/\/prototypes\/(city-courier|match-three|town-basement)\/index\.html$/);
      if(source.origin!==origin||!match)return;
      frames.add(frame);
      const ready=()=>{try{
        const current=frame.contentWindow?.location;
        if(current?.origin===origin&&current.pathname===source.pathname)install(frame.contentDocument,match[1]);
      }catch{}};
      frame.addEventListener('load',ready);ready();
    }
    install(doc,'main');
    try{
      for(const frame of doc.querySelectorAll('iframe'))attach(frame);
      if(typeof MutationObserver==='function')new MutationObserver(records=>{
        try{for(const record of records)for(const node of record.addedNodes){
          if(node.nodeType!==1)continue;if(node.tagName==='IFRAME')attach(node);
          for(const frame of node.querySelectorAll('iframe'))attach(frame);
        }}catch{}
      }).observe(doc.documentElement,{childList:true,subtree:true});
    }catch{}
    return {forEvent:event=>presses.get(event)||null,finish(event,result){
      try{const press=presses.get(event);if(!press)return;
        emit('pointer_result',{...result,inputId:press.inputId,atMs:clock(),handlerElapsedMs:round(Math.max(0,now()-press.atMs))});
      }catch{}
    }};
  }
  return Object.freeze({create,coordinates});
})();
