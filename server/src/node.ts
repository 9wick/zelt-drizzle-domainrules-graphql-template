import { existsSync } from 'node:fs';

import { onNode, serve } from '@zeltjs/adapter-node';

import { zeltPrebuilt } from '../.zelt/prebuilt';
import { app } from './app';

// Local development reads .env; deployed environments set real variables instead.
if (existsSync('.env')) process.loadEnvFile('.env');

const nodeApp = await onNode(app, { prebuilt: zeltPrebuilt });
await nodeApp.scheduler.startScheduler();

serve(nodeApp.http, { port: Number(process.env['PORT'] ?? 3000) }, ({ port }) => {
  console.log(`Server listening on http://localhost:${port}`);
});
