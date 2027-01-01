// Works out the forecast beside the page, so that nothing on the screen has to wait.
import * as A from './ahead.js';
onmessage = e => { const j = e.data; while (!A.work(j)); postMessage({ ...j, from: { plan: j.from.plan } }); };
