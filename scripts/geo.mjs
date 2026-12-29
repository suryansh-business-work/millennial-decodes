// Downloads the free DB-IP "lite" databases that tell where a click came from (CC BY 4.0, https://db-ip.com).
// They are read on the server itself, so no visitor's address is ever sent to another service.
// Usage: node scripts/geo.mjs   (the deployment runs it; on your computer run it once to see places)
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const month = (back) => { const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() - back); return d.toISOString().slice(0, 7); };
mkdirSync('geo', { recursive: true });
const have = existsSync('geo/month') ? readFileSync('geo/month', 'utf8') : '';
if (have === month(0) && existsSync('geo/city.mmdb') && existsSync('geo/asn.mmdb')) process.exit(0);

// The newest month is published a few days late, so the one before is good too.
for (const m of [month(0), month(1)]) {
  try {
    for (const kind of ['city', 'asn']) {
      const r = await fetch(`https://download.db-ip.com/free/dbip-${kind}-lite-${m}.mmdb.gz`, { signal: AbortSignal.timeout(180_000) });
      if (!r.ok) throw new Error(`${kind} ${m}: ${r.status}`);
      writeFileSync(`geo/${kind}.part`, gunzipSync(Buffer.from(await r.arrayBuffer())));
      renameSync(`geo/${kind}.part`, `geo/${kind}.mmdb`);
    }
    writeFileSync('geo/month', m);
    console.log(`Places database of ${m} is ready.`);
    process.exit(0);
  } catch (e) { console.error(e.message); }
}
process.exit(1);
