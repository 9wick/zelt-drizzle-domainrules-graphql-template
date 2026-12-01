import swc from 'unplugin-swc';
import { defineConfig } from 'vite-plus';

// Zelt uses TC39 standard decorators, which oxc does not transform yet; swc lowers them for both
// the test runner and the production bundle.
const swcOptions = {
  jsc: {
    parser: { syntax: 'typescript', decorators: true },
    transform: { decoratorVersion: '2022-03' },
    target: 'es2024',
  },
} as const;

export default defineConfig({
  plugins: [swc.vite(swcOptions)],
  oxc: false,
  test: {
    include: ['src/**/*.test.ts'],
    globalSetup: ['./src/test/global-setup.ts'],
    setupFiles: ['./src/test/setup-env.ts'],
    fileParallelism: false,
  },
  pack: {
    entry: { node: 'src/node.ts' },
    outDir: 'dist',
    format: ['esm'],
    platform: 'node',
    target: 'es2024',
    fixedExtension: false,
    plugins: [swc.rolldown(swcOptions)],
  },
});
