import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackStart } from '@tanstack/react-start/plugin/vite'

import viteReact from '@vitejs/plugin-react'

const envDir = fileURLToPath(new URL('../../', import.meta.url))
const serverEnvironmentKeys = [
  'WEB_SESSION_PASSWORD',
  'WEB_ORIGIN',
  'FLIGHT_API_URL',
  'BOOKING_API_URL',
  'VITE_POLONIA_WEB_API_MODE',
] as const

const config = defineConfig(({ command, mode }) => {
  if (command === 'serve') {
    const env = loadEnv(mode, envDir, '')

    for (const key of serverEnvironmentKeys) {
      if (!(key in process.env) && key in env) {
        process.env[key] = env[key]
      }
    }
  }

  return {
    envDir,
    resolve: { tsconfigPaths: true },
    plugins: [
      tanstackStart(),
      devtools({
        // The root document is annotated with different line numbers by the
        // server and client builds, which causes hydration mismatches.
        injectSource: {
          enabled: true,
          ignore: { files: [/routes[\\/]__root\.tsx$/] },
        },
        // Forwarding logs both ways between browser and dev server re-logged
        // errors in a growing loop that froze the page.
        consolePiping: { enabled: false },
      }),
      viteReact(),
    ],
  }
})

export default config
