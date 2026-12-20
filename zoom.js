importScripts('controls.js');
chrome.action.onClicked.addListener(() => chrome.runtime.openOptionsPage());
const ladder = [.5,.67,.8,.9,1,1.1,1.25,1.5,1.75,2,2.5];
const jobs = new Map();
chrome.runtime.onMessage.addListener((message,sender) => {
  if (sender.id !== chrome.runtime.id || !sender.tab || sender.frameId !== 0 || !sender.url) return;
  if (!MFC.enabledReader(new URL(sender.url)) || !['zoomIn','zoomOut','zoomReset'].includes(message?.action)) return;
  const id = sender.tab.id;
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
