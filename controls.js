globalThis.MFC = (() => {
  const defaults = Object.freeze({prevPage:14,nextPage:15,up:12,down:13,prevChapter:4,nextChapter:5,zoomOut:6,zoomIn:7,zoomReset:1,fullscreen:9,toggleUI:8,toggleLayout:0});
  const names = ['B','A','Y','X','L','R','ZL','ZR','−','+','Stick stânga','Stick dreapta','D-pad sus','D-pad jos','D-pad stânga','D-pad dreapta','Home'];
  const labels = {prevPage:'Pagina anterioară',nextPage:'Pagina următoare',up:'Derulează în sus',down:'Derulează în jos',prevChapter:'Capitolul anterior',nextChapter:'Capitolul următor',zoomOut:'Micșorează',zoomIn:'Mărește',zoomReset:'Resetează zoomul',fullscreen:'Ecran complet (F11)',toggleUI:'Arată/ascunde interfața (X)',toggleLayout:'O pagină / Două pagini'};
  const hold = new Set(['up','down','zoomIn','zoomOut']);
  const enabledReader = u => u.protocol === 'https:' && ['mangafire.to','www.mangafire.to'].includes(u.hostname) && (/^\/read(?:-manga)?\//i.test(u.pathname) || /^\/title\/[^/]+\/(chapter|volume)\/[^/]+\/?$/i.test(u.pathname));
  function bindings(input) {
    if (!input || typeof input !== 'object') return {...defaults};
    const out = {}, used = new Set();
    for (const k of Object.keys(defaults)) {
      if (!Object.hasOwn(input,k)) continue;
      const n = input[k];
      if (!Number.isInteger(n) || n < -1 || n >= 32 || (n >= 0 && used.has(n))) return {...defaults};
      out[k] = n; if(n >= 0) used.add(n);
    }
    for (const [k,d] of Object.entries(defaults)) {
      if (!Object.hasOwn(out,k)) {out[k]=used.has(d)?-1:d;if(out[k]>=0)used.add(out[k]);}
    }
    return out;
  }
  function rebind(input, action, b) {
    const result = bindings(input);
    if (!Object.hasOwn(defaults, action) || !Number.isInteger(b) || b < -1 || b >= 32) return result;
    const duplicate = b >= 0 && Object.keys(result).find(k => result[k] === b);
    if (duplicate) result[duplicate] = result[action];
    result[action] = b;
    return result;
  }
  const pressed = b => !!b && (b.pressed || b.value >= 0.65);
  function gamepad() {
    try {
      const connected = Array.from(navigator.getGamepads()).filter(p => p?.connected);
      return connected.find(p => /switch|nintendo|057e/i.test(p.id)) || connected.find(p => p.mapping === 'standard') || connected[0];
    } catch { return undefined; }
  }
  function repeater() {
    const held = new Map(); let armed = false;
    return {
      clear() { held.clear(); armed = false; },
      poll(pad, map, now) {
        const actions = Object.keys(map);
        if (!armed) {
          armed = actions.every(k => !pressed(pad.buttons[map[k]]));
          return [];
        }
        const active = [];
        for (const k of actions) {
          if (!pressed(pad.buttons[map[k]])) { held.delete(k); continue; }
          if (!held.has(k)) { held.set(k, now + 420); active.push(k); }
          else if (hold.has(k) && now >= held.get(k)) { held.set(k, now + 150); active.push(k); }
        }
        return active;
      }
    };
  }
  const speed = n => Number.isFinite(n) ? Math.min(1000,Math.max(60,n)) : 280;
  function stick(axes, center=[0,0]) {
    const x=Math.max(-1,Math.min(1,(Number(axes?.[2])||0)-center[0]));
    const y=Math.max(-1,Math.min(1,(Number(axes?.[3])||0)-center[1]));
    const component=(a,b)=>Math.abs(a)<.09 && Math.abs(b)>.36 ? 0 : a;
    const sx=component(x,y),sy=component(y,x),r=Math.hypot(sx,sy),dead=.25;
    if(r<=dead||!Number.isFinite(r))return [0,0];
    const m=Math.pow((Math.min(1,r)-dead)/(1-dead),1.85);
    return [sx/r*m,sy/r*m];
  }
  function panStep(state,input,rate,dt,bounds,inverted=false) {
    const alpha=1-Math.exp(-dt*20), direction=inverted?1:-1;
    return input.map((v,i)=>{
      const velocity=v===0?0:state[i].velocity+(v*rate*direction-state[i].velocity)*alpha;
      const pos=clamp(state[i].pos+velocity*dt,bounds[i]);
      return {pos,velocity:pos===bounds[i][0]||pos===bounds[i][1]?0:velocity};
    });
  }
  function panBounds(start,end,clipStart,clipEnd) {
    return end-start > clipEnd-clipStart+1
      ? [clipEnd-end,clipStart-start]
      : [0,0];
  }
  const clamp=(n,[min,max])=>Math.min(max,Math.max(min,n));
  const alternateLayout = selected => selected?.trim().toLowerCase()==='single'?'Double':'Single';
  return {defaults,names,labels,bindings,rebind,pressed,gamepad,repeater,enabledReader,speed,stick,panBounds,clamp,panStep,alternateLayout};
})();
