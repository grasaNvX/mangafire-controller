importScripts('controls.js');
chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());
const ladder = [.5,.67,.8,.9,1,1.1,1.25,1.5,1.75,2,2.5];
const jobs = new Map(), fullscreenJobs = new Map();
async function toggleFullscreen(windowId,tabId) {
  const tabs=await chrome.tabs.query({active:true,windowId});
  if(tabs[0]?.id!==tabId)return;
  const w=await chrome.windows.get(windowId);
  if(!w.focused||w.type!=='normal')return;
  const key='fullscreenBefore:'+windowId;
  if(w.state==='fullscreen'){
    const old=(await chrome.storage.session.get(key))[key];
    await chrome.windows.update(windowId,{state:old==='maximized'?'maximized':'normal'});
    await chrome.storage.session.remove(key);
  }else if(w.state==='normal'||w.state==='maximized'){
    await chrome.storage.session.set({[key]:w.state});
    await chrome.windows.update(windowId,{state:'fullscreen'});
  }
}
chrome.windows.onRemoved.addListener(id=>chrome.storage.session.remove('fullscreenBefore:'+id).catch(()=>{}));
chrome.runtime.onMessage.addListener((message,sender) => {
  if (sender.id !== chrome.runtime.id || !sender.tab || sender.frameId !== 0 || !sender.url) return;
  if (!MFC.enabledReader(new URL(sender.url))) return;
  const id = sender.tab.id;
  if(message?.action==='fullscreen'){
    const w=sender.tab.windowId;
    if(!Number.isInteger(w)||fullscreenJobs.has(w))return;
    const run=toggleFullscreen(w,id);fullscreenJobs.set(w,run);
    const cleanup=()=>fullscreenJobs.delete(w);run.then(cleanup,cleanup);return;
  }
  if(!['zoomIn','zoomOut','zoomReset'].includes(message?.action)) return;
  const job = (jobs.get(id) || Promise.resolve()).catch(()=>{}).then(async () => {
    const tab = await chrome.tabs.get(id);
    if (tab.url && !MFC.enabledReader(new URL(tab.url))) return;
    await chrome.tabs.setZoomSettings(id, {mode:'automatic',scope:'per-tab'});
    let value = 0;
    if (message.action !== 'zoomReset') {
      const zoom = await chrome.tabs.getZoom(id);
      value = message.action === 'zoomIn'
        ? (ladder.find(z => z > zoom + .001) ?? ladder.at(-1))
        : (ladder.findLast(z => z < zoom - .001) ?? ladder[0]);
    }
    await chrome.tabs.setZoom(id,value);
  });
  jobs.set(id, job);
  const cleanup = () => { if(jobs.get(id) === job) jobs.delete(id); };
  job.then(cleanup, cleanup);
});
