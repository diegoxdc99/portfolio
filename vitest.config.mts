import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

/** Everything that has logic and does not need a screen. The wall itself is checked by looking at it. */
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
  test: {
    include: ['tests/**/*.test.ts'],
    coverage: {
      include: [
        'app/api/**/*.ts',
        'app/llms.txt/*.ts',
        'data/{copy,journey}.ts',
        'lib/cv/*.ts',
        'lib/{dates,site,stack,guilloche,silhouette}.ts',
        'lib/wall/{camera,color,layout,lights,pace,stops,tilt}.ts',
        'proxy.ts',
      ],
      reporter: ['text'],
      thresholds: { 100: true },
    },
  },
})
