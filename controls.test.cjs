const test=require('node:test'), assert=require('node:assert/strict');
require('./controls.js');
const C=globalThis.MFC;
const pad=(...a)=>({buttons:Array.from({length:32},(_,i)=>({pressed:a.includes(i),value:a.includes(i)?1:0}))});
test('Nintendo switches A/B, X/Y versus the physical Xbox positions',()=>{assert.equal(C.defaults.zoomReset,1);assert.equal(C.names[1],'A');});
test('remapping swaps the previous action and round trips',()=>{const m=C.rebind(C.defaults,'zoomReset',4);assert.equal(m.zoomReset,4);assert.equal(m.prevChapter,1);assert.deepEqual(C.bindings(m),m);});
test('invalid or duplicate bindings fall back safely',()=>assert.deepEqual(C.bindings({...C.defaults,up:13}),C.defaults));
test('page and chapter only fire once per hold',()=>{const p=C.repeater(),m=C.defaults;p.poll(pad(),m,0);assert.deepEqual(p.poll(pad(4,15),m,1),['nextPage','prevChapter']);assert.deepEqual(p.poll(pad(4,15),m,2000),[]);p.poll(pad(),m,2001);assert.deepEqual(p.poll(pad(4),m,2002),['prevChapter']);});
test('scroll repeats with first delay and cancels on release',()=>{const p=C.repeater(),m=C.defaults;p.poll(pad(),m,0);assert.deepEqual(p.poll(pad(12),m,1),['up']);assert.deepEqual(p.poll(pad(12),m,420),[]);assert.deepEqual(p.poll(pad(12),m,421),['up']);assert.deepEqual(p.poll(pad(),m,600),[]);});
test('held input is ignored on focus or tab change',()=>{const p=C.repeater(),m=C.defaults;p.poll(pad(),m,0);p.clear();assert.deepEqual(p.poll(pad(5),m,999),[]);p.poll(pad(),m,1000);assert.deepEqual(p.poll(pad(5),m,1001),['nextChapter']);});
test('only HTTPS MangaFire reader routes are accepted',()=>{for(const u of ['https://mangafire.to/read/s/en/chapter-1','https://www.mangafire.to/read-manga/s','https://mangafire.to/title/dkw-one-piece/chapter/1','https://mangafire.to/title/dkw-one-piece/volume/5'])assert.equal(C.enabledReader(new URL(u)),true);for(const u of ['http://mangafire.to/read/a','https://mangafire.to/title/s','https://mangafire.to.example.com/read/s'])assert.equal(C.enabledReader(new URL(u)),false);});
test('upgrade gives existing maps new actions without resetting old remaps',()=>{
 const old={...C.defaults};delete old.fullscreen;delete old.toggleUI;old.prevPage=9;
 const upgraded=C.bindings(old);
 assert.equal(upgraded.prevPage,9);assert.equal(upgraded.fullscreen,-1);assert.equal(upgraded.toggleUI,8);
});
test('plus and minus are single-press commands',()=>{
 const p=C.repeater(),m=C.defaults;p.poll(pad(),m,0);
 assert.deepEqual(p.poll(pad(9,8),m,1),['fullscreen','toggleUI']);
 assert.deepEqual(p.poll(pad(9,8),m,3000),[]);
});
test('stick deadzone, diagonal normalization, and capped speed',()=>{
 assert.deepEqual(C.stick([0,0,.1,.1]),[0,0]);
 assert.deepEqual(C.stick([0,0,1,0]),[1,0]);
 assert.ok(Math.abs(Math.hypot(...C.stick([0,0,1,1]))-1)<1e-8);
 assert.equal(C.speed(5000),1000);assert.equal(C.speed(),280);
});
test('pan bounds cover the screen without exposing blank margins',()=>{
 const bounds=C.panBounds(-200,1400,0,1200);
 assert.deepEqual(bounds,[-200,200]);assert.equal(C.clamp(-280,bounds),-200);
 assert.deepEqual(C.panBounds(120,700,0,1200),[0,0]);
});
test('stick can ignore neutral drift and slight diagonal wobble',()=>{
 assert.deepEqual(C.stick([0,0,.17,-.1],[.17,-.1]),[0,0]);
 assert.equal(C.stick([0,0,1,.04])[1],0);
 assert.ok(C.stick([0,0,.45,0])[0]<.15);
});
test('panning starts gently, stays within bounds and stops immediately on release',()=>{
 const state=[{pos:0,velocity:0},{pos:0,velocity:0}],bounds=[[-10,10],[-5,5]];
 const first=C.panStep(state,[1,0],280,1/60,bounds);
 assert.ok(first[0].pos<0&&first[0].pos>-2);assert.equal(first[1].pos,0);
 let cur=first;for(let i=0;i<60;i++)cur=C.panStep(cur,[1,0],280,1/60,bounds);
 assert.equal(cur[0].pos,-10);
 const stop=C.panStep(first,[0,0],280,1/60,bounds);
 assert.equal(stop[0].pos,first[0].pos);assert.equal(stop[0].velocity,0);
 const inverted=C.panStep(state,[1,0],280,1/60,bounds,true);
 assert.equal(inverted[0].pos,-first[0].pos);
});
test('B toggles single and double once per press, and can be remapped',()=>{
 const p=C.repeater(),m=C.defaults;p.poll(pad(),m,0);
 assert.equal(m.toggleLayout,0);assert.equal(C.names[0],'B');
 assert.deepEqual(p.poll(pad(0),m,1),['toggleLayout']);
 assert.deepEqual(p.poll(pad(0),m,600),[]);
 assert.equal(C.rebind(m,'toggleLayout',3).toggleLayout,3);
 assert.equal(C.alternateLayout('Single'),'Double');
 assert.equal(C.alternateLayout('Double'),'Single');
 assert.equal(C.alternateLayout('Long strip'),'Single');
});
test('existing B binding survives the upgrade',()=>{
 const m={...C.defaults,up:0};delete m.toggleLayout;
 assert.equal(C.bindings(m).up,0);assert.equal(C.bindings(m).toggleLayout,-1);
});
