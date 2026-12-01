import { defineConfig } from '@zeltjs/cli';
import { graphqlPlugin } from '@zeltjs/graphql/codegen';
import { drizzleGraphqlPlugin } from '@zeltjs/graphql-drizzle/codegen';
import { valibotAdapter } from '@zeltjs/validator-valibot/openapi';
import { tsImport } from 'tsx/esm/api';

export default defineConfig({
  app: () => import('./src/app').then((m) => m.app),
  plugins: [
    drizzleGraphqlPlugin({
      schema: './src/infra/db/schema/index.ts',
      database: { module: './src/infra/db/drizzle.service.ts', export: 'DrizzleService' },
      out: './src/generated/drizzle-graphql.ts',
    }),
    graphqlPlugin({
      schemaAdapter: valibotAdapter,
      // The default resolver uses Node's native import, which cannot follow extensionless TS imports.
      schemaResolver: async (modulePath: string) => ({
        ...(await tsImport(modulePath, import.meta.url)),
      }),
    }),
  ],
  build: { command: 'vp pack' },
  dev: { entry: './src/node.ts', port: 3000 },
});
