import { ProcessEnvAdaptor } from '@zeltjs/adapter-node';
import { configureTestDefaults } from '@zeltjs/testing';
import { inject } from 'vite-plus/test';

// The global setup owns the database container; its settings reach the app through process.env,
// the same source the Node adapter reads in production.
Object.assign(process.env, inject('env'));
configureTestDefaults({ configs: [ProcessEnvAdaptor] });
