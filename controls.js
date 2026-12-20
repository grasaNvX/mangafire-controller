globalThis.MFC = (() => {
  const defaults = Object.freeze({prevPage:14,nextPage:15,up:12,down:13,prevChapter:4,nextChapter:5,zoomOut:6,zoomIn:7,zoomReset:1});
  const names = ['B','A','Y','X','L','R','ZL','ZR','−','+','Stick stânga','Stick dreapta','D-pad sus','D-pad jos','D-pad stânga','D-pad dreapta','Home'];
  const labels = {prevPage:'Pagina anterioară',nextPage:'Pagina următoare',up:'Derulează în sus',down:'Derulează în jos',prevChapter:'Capitolul anterior',nextChapter:'Capitolul următor',zoomOut:'Micșorează',zoomIn:'Mărește',zoomReset:'Resetează zoomul'};
  const hold = new Set(['up','down','zoomIn','zoomOut']);
  const enabledReader = u => u.protocol === 'https:' && ['mangafire.to','www.mangafire.to'].includes(u.hostname) && (/^\/read(?:-manga)?\//i.test(u.pathname) || /^\/title\/[^/]+\/(chapter|volume)\/[^/]+\/?$/i.test(u.pathname));
  function bindings(input) {
    const out = {...defaults}, used = new Set();
    if (input && typeof input === 'object') {
      for (const k of Object.keys(defaults)) {
        const n = input[k];
        if (!Number.isInteger(n) || n < 0 || n >= 32 || used.has(n)) return {...defaults};
        out[k] = n; used.add(n);
      }
    }
    return out;
  }
  function rebind(input, action, b) {
    const result = bindings(input);
    if (!Object.hasOwn(defaults, action) || !Number.isInteger(b) || b < 0 || b >= 32) return result;
    const duplicate = Object.keys(result).find(k => result[k] === b);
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
  return {defaults,names,labels,bindings,rebind,pressed,gamepad,repeater,enabledReader};
})();
