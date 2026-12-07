// Android playtest events. Native code durably queues and uploads them.
// This layer never touches the game RNG, save data, or network.
globalThis.PptTelemetry = (() => {
  function errorDetails(error){
    return {name:String(error?.name||'Error').slice(0,80),message:String(error?.message||error||'Unknown error').slice(0,300),
      stack:String(error?.stack||'').replace(/https?:\/\/[^\s)]+/g,value=>value.split('/').pop().split('?')[0]).slice(0,1200)};
  }
  function create({bridge, now=()=>Date.now(), token}={}) {
    const enabled=typeof bridge?.postMessage==='function';
    const session=token||globalThis.crypto?.randomUUID?.()||('local-'+now().toString(36)+'-'+(globalThis.performance?.now?.()||0).toString(36));
    const shifts=new WeakMap(),pending=new Set();
    let seq=0,lastError=null,written=0,dropped=0,serverConfigured=false,uploaded=0,uploadError=null;
    if(enabled)bridge.onmessage=event=>{
      try{const reply=JSON.parse(event.data);if(!pending.delete(reply.id))return;
        serverConfigured=reply.serverConfigured===true;uploaded=reply.uploaded||0;uploadError=reply.uploadError||null;
        if(reply.ok){written++;}else lastError=reply.error||'write_failed';
      }catch{lastError='invalid_receipt';}
    };
    function record(type,data={}) {
      if(!enabled)return;
      try{
        // Keep the deployed receiver's v1 allowlist: diagnostics use an
        // existing envelope, with their precise subtype in data.kind.
        if(['performance_sample','customer_tap','input_target'].includes(type)){data={...data,action:'diagnostic',kind:type};type='ui_action';}
        // A broken disk/bridge must not grow memory or stop gameplay.
        if(pending.size>=128){dropped++;lastError='receipt_backlog';return;}
        const id=session+':'+(++seq),row={schema:1,id,session,seq,utc:new Date(now()).toISOString(),type,data};
        const raw=JSON.stringify(row);if(raw.length>48000){dropped++;lastError='record_too_large';return;}
        pending.add(id);
        try{bridge.postMessage(raw);}catch{pending.delete(id);dropped++;lastError='bridge_failed';}
      }catch{dropped++;lastError='encode_failed';}
    }
    const round=n=>Math.round(n*1000)/1000;
    function begin(g,snapshot,reason='shift_start') {
      if(!enabled||!g)return;
      const metrics={observedSeconds:0,visibleSeconds:0,playerBusySeconds:0,playerMovingSeconds:0,
        playerIdleSeconds:0,visibleIdleSeconds:0,queueSeconds:0,maxQueue:0,inputs:0,manualParcels:0,actions:{},workers:{}};
      const entry={id:session+':shift:'+String(seq+1),startClock:g.clock||0,lastSample:g.clock||0,metrics,ended:false};
      shifts.set(g,entry);record(reason,{shift:entry.id,startClock:entry.startClock,state:snapshot()});return entry;
    }
    function ensure(g,snapshot){return shifts.get(g)||begin(g,snapshot,'shift_resume');}
    function metricCopy(m){return JSON.parse(JSON.stringify(m,(_,value)=>typeof value==='number'?round(value):value));}
    function sample(g,snapshot,type='shift_sample',extra={}){
      if(!enabled||!g)return;
      const entry=ensure(g,snapshot);if(entry.ended)return;
      record(type,{shift:entry.id,startClock:entry.startClock,clock:round(g.clock||0),metrics:metricCopy(entry.metrics),state:snapshot(),...extra});
      entry.lastSample=g.clock||0;if(type==='shift_end')entry.ended=true;
    }
    function tick(g,dt,visible,snapshot){
      if(!enabled||!g||!(dt>0)||g.storyLive)return;
      const entry=ensure(g,snapshot);if(entry.ended)return;
      if((g.clock||0)-entry.lastSample>=5)sample(g,snapshot);
      const m=entry.metrics,seconds=Math.max(0,Math.min(dt,120-(g.clock||0)));
      m.observedSeconds+=seconds;if(visible)m.visibleSeconds+=seconds;
      const state=g.p?.busy>0?'Busy':g.p?.tg?'Moving':'Idle';
      m['player'+state+'Seconds']+=seconds;if(visible&&state==='Idle')m.visibleIdleSeconds+=seconds;
      const queued=(g.q||[]).reduce((n,line)=>n+line.length,0);m.queueSeconds+=queued*seconds;m.maxQueue=Math.max(m.maxQueue,queued);
      for(const w of g.workers||[]){const key=w.kind+':'+(w.s?.id??'auto');
        const work=m.workers[key]||(m.workers[key]={kind:w.kind,observedSeconds:0,activeSeconds:0});
        work.observedSeconds+=seconds;if(w.st!=='idle')work.activeSeconds+=seconds;
      }
    }
    function action(g,kind,snapshot,input=false,served=0){
      if(!enabled||!g)return;const entry=ensure(g,snapshot);if(entry.ended)return;
      if(input)entry.metrics.inputs++;
      else {entry.metrics.actions[kind]=(entry.metrics.actions[kind]||0)+1;entry.metrics.manualParcels+=Math.max(0,served);}
    }
    let previousFrame=null,elapsed=0,frames=0,slow=0,verySlow=0,worst=0;
    function frame(time,active){
      if(!enabled)return;
      if(!active){previousFrame=null;return;}
      if(previousFrame!==null){const ms=time-previousFrame;
        if(ms>0&&ms<10000){elapsed+=ms;frames++;if(ms>34)slow++;if(ms>100)verySlow++;worst=Math.max(worst,ms);
          if(elapsed>=15000){record('performance_sample',{seconds:round(elapsed/1000),frames,fps:round(frames*1000/elapsed),over34ms:slow,over100ms:verySlow,worstMs:round(worst)});elapsed=frames=slow=verySlow=worst=0;}
        }
      }previousFrame=time;
    }
    let errors=0;
    if(enabled&&typeof globalThis.addEventListener==='function'){
      globalThis.addEventListener('error',event=>{if(errors++<12)record('runtime_error',{kind:'uncaught',error:errorDetails(event.error||event.message)});});
      globalThis.addEventListener('unhandledrejection',event=>{if(errors++<12)record('runtime_error',{kind:'promise',error:errorDetails(event.reason)});});
    }
    return {enabled,record,begin,tick,sample,action,frame,status:()=>({enabled,written,pending:pending.size,dropped,error:lastError,session,serverConfigured,uploaded,uploadError})};
  }
  return {create,errorDetails};
})();
