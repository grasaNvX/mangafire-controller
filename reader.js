(() => {
  const {bindings,defaults,gamepad,repeater,enabledReader} = MFC;
  const win=window, doc=document, pulse=repeater();
  let map={...defaults}, enabled=true, padId=null, lastChapter=-Infinity;
  chrome.storage.local.get(['bindings','enabled']).then(x=>{map=bindings(x.bindings);enabled=x.enabled!==false;});
  chrome.storage.onChanged.addListener((change,area)=>{
    if(area!=='local')return;
    if(change.bindings) map=bindings(change.bindings.newValue);
    if(change.enabled) enabled=change.enabled.newValue!==false;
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
    const code={ArrowRight:39,ArrowLeft:37,'[':219,']':221,'=':187,'-':189,Escape:27}[key];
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
  function action(k,now) {
    if(k==='prevPage'||k==='nextPage') return page(k==='nextPage'?1:-1);
    if(k==='up'||k==='down') return motion(k==='down'?1:-1);
    if(k==='prevChapter'||k==='nextChapter'){
      if(now-lastChapter<900) return;
      lastChapter=now;return chapter(k==='nextChapter'?1:-1);
    }
    if(doc.querySelector('.reader-surface')) { keyboard({zoomIn:'=',zoomOut:'-',zoomReset:'Escape'}[k]); return; }
    chrome.runtime.sendMessage({action:k}).catch(()=>{});
  }
  function tick(now) {
    const typing=doc.activeElement?.closest?.('input,textarea,select,[contenteditable=true]');
    if(!enabled || !enabledReader(new URL(location.href)) || doc.hidden || !doc.hasFocus() || typing || doc.querySelector('.reader-modal:not(.reader-modal--pinned), [role=dialog][aria-modal=true]')) {
      pulse.clear();padId=null;
    } else {
      const p=gamepad(), id=p ? p.id+':'+p.index : null;
      if(id!==padId){padId=id;pulse.clear();}
      if(p)for(const k of pulse.poll(p,map,now)) action(k,now);
    }
    win.requestAnimationFrame(tick);
  }
  win.requestAnimationFrame(tick);
})();
