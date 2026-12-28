// Local MongoDB for development. Data stays in .dev-data/db.
import { mkdirSync } from 'node:fs';
import { MongoMemoryServer } from 'mongodb-memory-server';
mkdirSync('.dev-data/db', { recursive: true });
const m = await MongoMemoryServer.create({ instance: { port: 27099, dbPath: '.dev-data/db', storageEngine: 'wiredTiger' } });
console.log('MongoDB ready at', m.getUri());
process.on('SIGINT', async () => { await m.stop({ doCleanup: false }); process.exit(0); });
setInterval(() => {}, 1 << 30);
