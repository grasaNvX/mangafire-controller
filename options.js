(async () => {
  const by = id => document.getElementById(id);
  const state = await chrome.storage.local.get(['bindings','enabled','panSpeed','panInvert']);
  let map = MFC.bindings(state.bindings), waiting = null, ready = false, previous = [];
  const status = text => by('status').textContent = text;
  const show = () => {
    by('rows').replaceChildren(...Object.entries(MFC.labels).map(([key,label]) => {
      const row = document.createElement('div'), tag = document.createElement('label');
      const select = document.createElement('select'), button = document.createElement('button');
      row.className='row';tag.textContent=label;select.id='bind-'+key;tag.htmlFor=select.id;
      select.add(new Option('Dezactivat',-1,map[key]===-1,map[key]===-1));
      for(let i=0;i<32;i++)select.add(new Option(MFC.names[i] || 'Buton '+i,i,i===map[key],i===map[key]));
      select.onchange=() => save(key, Number(select.value));
      button.textContent = waiting===key ? 'Anulează' : 'Detectează';
      button.setAttribute('aria-label', button.textContent+' '+label);
      button.onclick=() => { waiting = waiting===key ? null : key; ready=false; status(waiting?'Apasă un buton pe controller.':''); show(); };
      row.append(tag,select,button); return row;
    }));
  };
  async function save(key,b) {
    waiting=null; map=MFC.rebind(map,key,b); show();
    try { await chrome.storage.local.set({bindings:map}); status('Comenzi salvate.'); }
    catch { status('Comenzile nu s-au putut salva.'); }
  }
  by('panSpeed').value=MFC.speed(state.panSpeed);
  const showSpeed=()=>{by('panSpeedValue').value=by('panSpeed').value+' px/s';};
  showSpeed();by('panSpeed').oninput=showSpeed;
  by('panSpeed').onchange=()=>chrome.storage.local.set({panSpeed:MFC.speed(Number(by('panSpeed').value))}).catch(()=>status('Viteza nu s-a putut salva.'));
  by('panInvert').checked=state.panInvert===true;
  by('panInvert').onchange=()=>chrome.storage.local.set({panInvert:by('panInvert').checked}).catch(()=>status('Direcția nu s-a putut salva.'));
  by('enabled').checked=state.enabled!==false;
  by('enabled').onchange=()=>chrome.storage.local.set({enabled:by('enabled').checked}).catch(()=>status('Setarea nu s-a putut salva.'));
  by('reset').onclick=async () => {waiting=null;map={...MFC.defaults};show();try{await chrome.storage.local.set({bindings:map});status('Comenzi implicite restabilite.');}catch{status('Comenzile nu s-au putut salva.');}};
  show();
  function frame() {
    const p=MFC.gamepad(), current=Array.from(p?.buttons||[],MFC.pressed);
    by('device').textContent=p?'Controller detectat.':'Conectează controllerul și apasă un buton.';
    if(waiting && p && document.hasFocus()){
      if(!ready && !current.some(Boolean))ready=true;
      else if(ready){const i=current.findIndex((down,j)=>down&&!previous[j]);if(i>=0)save(waiting,i);}
    }
    previous=current;requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
