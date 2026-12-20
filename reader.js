(() => {
  const {bindings,defaults,gamepad,repeater,enabledReader} = MFC;
  const win=window, doc=document, pulse=repeater();
  let map={...defaults}, enabled=true, padId=null, lastChapter=-Infinity, panSpeed=MFC.speed(), prevTick=0;
  const still=()=>[{pos:0,velocity:0},{pos:0,velocity:0}];
  let panTarget=null, panState=still(), panLimit=null, lastPanCheck=-Infinity, panInvert=false, center=[0,0], neutral=false, holdPanUntil=0;
  let oldTranslate='',oldTransition='',oldTransitionPriority='';
  chrome.storage.local.get(['bindings','enabled','panSpeed','panInvert']).then(x=>{map=bindings(x.bindings);enabled=x.enabled!==false;panSpeed=MFC.speed(x.panSpeed);panInvert=x.panInvert===true;});
  chrome.storage.onChanged.addListener((change,area)=>{
    if(area!=='local')return;
    if(change.bindings) map=bindings(change.bindings.newValue);
    if(change.enabled) enabled=change.enabled.newValue!==false;
    if(change.panSpeed) panSpeed=MFC.speed(change.panSpeed.newValue);
    if(change.panInvert)panInvert=change.panInvert.newValue===true;
    pulse.clear();
  });
  const reader = () => doc.querySelector('.reader-surface, #reader, #manga-reader, [data-reader], .manga-reader, .chapter-reader, main') || doc.body;
  const visible = el => !el.hidden && !el.closest('[hidden],[inert],[aria-hidden=true]') && el.getClientRects().length > 0;
  const canClick = el => visible(el) && !el.matches(':disabled,[aria-disabled=true],.disabled');
  const controls = 'button,a,[role=button]';
  const selector = (kind,dir) => {
    const d = dir===1?'next':'prev', long=dir===1?'next':'previous';
    return ['.'+kind+'-'+d,'.'+d+'-'+kind,'#'+d+'-'+kind,'#'+kind+'-'+d,
      '[data-action="'+d+'-'+kind+'"]','[data-action="'+kind+'-'+d+'"]',
      '[data-action="'+long+'-'+kind+'"]'].join(',');
  };
  function chapterLink(href) {
    try {
      const u=new URL(href,location.href), here=new URL(location.href);
      if(!enabledReader(u) || u.origin!==here.origin || u.pathname===here.pathname) return false;
      const a=here.pathname.split('/'), b=u.pathname.split('/');
      return a[1]===b[1] && a[2]===b[2] && a[3]===b[3];
    } catch {return false;}
  }
  function findControl(kind,dir) {
    const WORDS = dir===1 ? 'next|following|următor(?:ul|ul)?' : 'previous|prev|prior|anterior(?:ul)?';
    const matcher = new RegExp('(?:'+WORDS+')\\s+(?:'+kind+'|'+(kind==='page'?'pagin[ăa]':'capitol')+')|(?:'+kind+')\\s+(?:'+WORDS+')','i');
    const exact=selector(kind,dir);
    for(const node of doc.querySelectorAll(exact)){
      const el=node.matches(controls)?node:node.querySelector(controls);
      if(el && canClick(el) && (!el.hasAttribute('href') || !/^(?:https?:|\/\/)/i.test(el.getAttribute('href')) || new URL(el.href,location.href).origin===location.origin))return el;
    }
    for(const el of doc.querySelectorAll(controls)){
      if(!canClick(el)) continue;
      const label=[el.getAttribute('aria-label'),el.getAttribute('title'),el.getAttribute('data-tooltip'),el.textContent.trim().slice(0,55)].filter(Boolean).join(' ');
      if(matcher.test(label) && (!el.hasAttribute('href') || new URL(el.href,location.href).origin===location.origin)) return el;
      if(kind==='chapter' && el.matches(dir===1?'a[rel=next]':'a[rel=prev]') && chapterLink(el.href)) return el;
    }
  }
  function getPages() {
    const root=reader();
    const candidates=[...root.querySelectorAll('[data-page],.manga-page,.reader-page,.page-image,.swiper-slide img,img')];
    const pages=candidates.filter(el=>{
      if(!visible(el) || el.closest('nav,header,aside,footer,[role=dialog]'))return false;
      const r=el.getBoundingClientRect();
      return r.width>=120 && r.height>=160;
    });
    return pages.filter(el=>!pages.some(p=>p!==el && p.contains(el)));
  }
  function scroller(el) {
    for(let n=el?.parentElement;n && n!==doc.body;n=n.parentElement) {
      if(/auto|scroll/.test(getComputedStyle(n).overflowY) && n.scrollHeight>n.clientHeight+30)return n;
    }
    return doc.scrollingElement;
  }
  function keyboard(key) {
    const code={ArrowRight:39,ArrowLeft:37,'[':219,']':221,'=':187,'-':189,Escape:27,x:88,s:83}[key];
    for(const type of ['keydown','keyup']){
      const ev=new KeyboardEvent(type,{bubbles:true,cancelable:true,key,code:key,keyCode:code,which:code});
      (doc.activeElement || doc.body).dispatchEvent(ev);
    }
  }
  function page(dir) {
    const modern=doc.querySelector('.reader--paged');
    if(modern){const rtl=!!modern.querySelector('.reader-view--rtl');keyboard((dir===1)!==rtl?'ArrowRight':'ArrowLeft');return;}
    const btn=findControl('page',dir);
    if(btn){btn.click();return;}
    const pages=getPages();
    if(pages.length>1){
      const scroll=scroller(pages[0]);
      const top=scroll===doc.scrollingElement?0:scroll.getBoundingClientRect().top;
      const starts=pages.map(x=>x.getBoundingClientRect().top);
      if(starts.some((y,i)=>i>0 && y-starts[i-1]>100)){
        let at=0; for(let i=0;i<starts.length;i++) if(starts[i]<=top+35) at=i;
        const next=at+dir;
        if(next>=0&&next<pages.length)pages[next].scrollIntoView({block:'start',behavior:'smooth'});
        return;
      }
    }
    if(!doc.querySelector('.reader--strip'))keyboard(dir===1?'ArrowRight':'ArrowLeft');
  }
  function chapter(dir) {
    if(doc.querySelector('.reader-surface')){keyboard(dir===1?']':'[');return;}
    const btn=findControl('chapter',dir);
    if(btn){btn.click();return;}
    const adjacent=doc.querySelector(dir===1?'head link[rel=next]':'head link[rel=prev]');
    if(adjacent && chapterLink(adjacent.href)) location.assign(adjacent.href);
  }
  const motion = dir => scroller(getPages()[0]||reader()).scrollBy({top:dir*Math.round(Math.max(100,Math.min(innerHeight*.28,260))),behavior:'auto'});
  function resetVelocity(){panState.forEach(x=>x.velocity=0);}
  function clearPan() {
    if(panTarget){
      panTarget.style.translate=oldTranslate;
      if(oldTransition)panTarget.style.setProperty('transition-property',oldTransition,oldTransitionPriority);
      else panTarget.style.removeProperty('transition-property');
    }
    panTarget=null;panState=still();panLimit=null;
  }
  function pan(pad,delta,now) {
    const axes=pad.axes;
    if(axes.length<4||now<holdPanUntil){resetVelocity();return;}
    if(!neutral){
      const x=Number(axes[2]),y=Number(axes[3]);
      if(!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x,y)>.24)return;
      center=[x,y];neutral=true;
    }
    const input=MFC.stick(axes,center),moving=input.some(v=>v!==0);
    if(!moving)resetVelocity();
    if(!panTarget&&!moving)return;
    if(!panLimit||now-lastPanCheck>120){
      lastPanCheck=now;
      const active=doc.querySelector('.reader--paged .swiper-slide-active');
      const view=active?.querySelector('.swiper-zoom-target');
      if(view!==panTarget)clearPan();
      if(!view||!active)return;
      const transform=getComputedStyle(view).transform;
      const scale=transform==='none'?1:new DOMMatrixReadOnly(transform).a;
      if(scale<=1.015){clearPan();return;}
      if(!moving&&!panTarget)return;
      if(!panTarget){
        panTarget=view; oldTranslate=view.style.translate;
        oldTransition=view.style.getPropertyValue('transition-property');
        oldTransitionPriority=view.style.getPropertyPriority('transition-property');
        // Keep the site's zoom animation, without animating our independent translation.
        view.style.setProperty('transition-property','transform','important');
      }
      const r=view.getBoundingClientRect(), c=active.getBoundingClientRect();
      const p=panState.map(v=>v.pos);
      panLimit=[
        MFC.panBounds(r.left-p[0],r.right-p[0],Math.max(0,c.left),Math.min(innerWidth,c.right)),
        MFC.panBounds(r.top-p[1],r.bottom-p[1],Math.max(0,c.top),Math.min(innerHeight,c.bottom))
      ];
    }
    if(!panTarget||!panLimit)return;
    const next=MFC.panStep(panState,input,panSpeed,delta,panLimit,panInvert);
    if(next.some((v,i)=>v.pos!==panState[i].pos))panTarget.style.translate=next[0].pos+'px '+next[1].pos+'px';
    panState=next;
  }
  let changingLayout=false;
  async function toggleLayout() {
    if(changingLayout||!doc.querySelector('.reader-surface')||doc.querySelector('.reader-settings'))return;
    changingLayout=true;
    const url=location.href;
    try {
      keyboard('s');
      for(let i=0;i<36;i++){
        await new Promise(resolve=>win.requestAnimationFrame(resolve));
        if(location.href!==url||!doc.hasFocus()||!enabled)return;
        const settings=doc.querySelector('.modal-presence:not(.modal-presence--closing) .reader-settings');
        const row=settings?.querySelector('[role=group][aria-label="Reading mode"]');
        if(!row)continue;
        const current=row.querySelector('button[aria-pressed=true]');
        if(!current)continue;
        const goal=MFC.alternateLayout(current.textContent);
        const button=Array.from(row.querySelectorAll('button')).find(b=>b.textContent.trim()===goal);
        if(!button||!canClick(button))return;
        clearPan();button.click();
        await new Promise(resolve=>win.requestAnimationFrame(resolve));
        if (location.href===url && settings.isConnected) settings.querySelector('button[aria-label="Close"]')?.click();
        return;
      }
    }finally{changingLayout=false;}
  }
  function action(k,now) {
    if(k==='toggleLayout'){toggleLayout().catch(()=>{});return;}
    if(k==='fullscreen'){chrome.runtime.sendMessage({action:k}).catch(()=>{});return;}
    if(k==='toggleUI'){keyboard('x');return;}
    if(k==='prevPage'||k==='nextPage'){clearPan();return page(k==='nextPage'?1:-1);}
    if(k==='up'||k==='down') return motion(k==='down'?1:-1);
    if(k==='prevChapter'||k==='nextChapter'){
      if(now-lastChapter<900) return;
      lastChapter=now;clearPan();return chapter(k==='nextChapter'?1:-1);
    }
    if(doc.querySelector('.reader-surface')) { holdPanUntil=now+350;panLimit=null;if(k==='zoomReset')clearPan();keyboard({zoomIn:'=',zoomOut:'-',zoomReset:'Escape'}[k]); return; }
    chrome.runtime.sendMessage({action:k}).catch(()=>{});
  }
  function tick(now) {
    const delta=prevTick?Math.min(.04,(now-prevTick)/1000):0;prevTick=now;
    const typing=doc.activeElement?.closest?.('input,textarea,select,[contenteditable=true]');
    if(!enabled || !enabledReader(new URL(location.href)) || doc.hidden || !doc.hasFocus() || typing || doc.querySelector('.reader-modal:not(.reader-modal--pinned), [role=dialog][aria-modal=true]')) {
      pulse.clear();padId=null;neutral=false;resetVelocity();if(!enabled||!enabledReader(new URL(location.href)))clearPan();
    } else {
      const p=gamepad(), id=p ? p.id+':'+p.index : null;
      if(id!==padId){padId=id;pulse.clear();neutral=false;resetVelocity();}
      if(p){for(const k of pulse.poll(p,map,now)) action(k,now);pan(p,delta,now);}
    }
    win.requestAnimationFrame(tick);
  }
  win.requestAnimationFrame(tick);
})();
