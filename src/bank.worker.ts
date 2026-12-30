import { clips } from './bank';
for (const [k, d] of clips()) (postMessage as (m: unknown, t: Transferable[]) => void)([k, d], [d.buffer as ArrayBuffer]);
postMessage(null);
