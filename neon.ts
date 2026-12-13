import { defineConfig } from "@neon/config/v1";

export default defineConfig({
  aiGateway: true,
  buckets: { assets: { access: "private" } },
  functions: {
    explorer: {
      name: "Branch Explorer API",
      source: "src/index.ts",
      env: {
        NEON_API_KEY: { value: process.env.NEON_API_KEY, required: true },
        NEON_API_BASE:
          process.env.NEON_API_BASE ?? process.env.NEON_API_HOST ?? "https://console.neon.tech/api/v2",
        TARGET_PROJECT_ID: { value: process.env.TARGET_PROJECT_ID, required: true },
        TRUNK_BRANCH_ID: { value: process.env.TRUNK_BRANCH_ID, required: true },
      },
    },
  },
});
