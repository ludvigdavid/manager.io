// Makes the monthly demand report beside the page, so that nothing on the screen has to wait.
import { make } from './demand.js';
onmessage = e => postMessage(make(e.data.s, e.data.kind, true));
