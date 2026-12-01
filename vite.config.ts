import { defineConfig } from 'vite-plus';

export default defineConfig({
  fmt: {
    singleQuote: true,
    printWidth: 100,
    ignorePatterns: [
      '**/.zelt/**',
      '**/src/generated/**',
      '**/routeTree.gen.ts',
      'server/drizzle/**',
    ],
  },
  lint: {
    plugins: ['typescript', 'unicorn', 'oxc', 'import'],
    ignorePatterns: ['**/.zelt/**', '**/src/generated/**', '**/routeTree.gen.ts'],
    options: {
      typeAware: true,
      typeCheck: true,
    },
    overrides: [
      {
        files: ['front/**'],
        plugins: ['react', 'jsx-a11y'],
      },
    ],
  },
  run: {
    cache: true,
  },
});
