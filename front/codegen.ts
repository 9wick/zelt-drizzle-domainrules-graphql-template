import type { CodegenConfig } from '@graphql-codegen/cli';

const config: CodegenConfig = {
  // Written by `zelt build` in the server package from the resolvers' TypeScript types.
  schema: '../server/.zelt/graphql/graphql.runtime.graphql',
  documents: ['src/**/*.{ts,tsx}', '!src/generated/**'],
  ignoreNoDocuments: true,
  generates: {
    './src/generated/graphql/': {
      preset: 'client',
      config: {
        documentMode: 'string',
        enumsAsTypes: true,
        useTypeImports: true,
      },
    },
  },
};

export default config;
