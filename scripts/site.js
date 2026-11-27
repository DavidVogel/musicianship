import { cp, mkdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

export const vendors = {
  'vexflow-bravura.js': 'vexflow/build/cjs/vexflow-bravura.js',
  'supabase.js': '@supabase/supabase-js/dist/umd/supabase.js'
}

export function publicConfig(env, preview = false) {
  const url = env.SUPABASE_URL
  const key = env.SUPABASE_PUBLISHABLE_KEY
  if (!url && !key && preview) return null
  if (!url || !key?.startsWith('sb_publishable_')) throw Error('Set SUPABASE_URL and a Supabase publishable key (sb_publishable_…).')
  const origin = new URL(url)
  if (origin.protocol !== 'https:' || origin.origin !== url.replace(/\/$/, '')) throw Error('Use the HTTPS project origin for SUPABASE_URL.')
  const providers = [...new Set((env.AUTH_PROVIDERS ?? 'google,github').split(',').map(p => p.trim()))]
  if (!providers.every(p => ['google', 'github', 'apple', 'facebook'].includes(p))) throw Error('Unknown AUTH_PROVIDERS entry.')
  return { url: origin.origin, key, providers }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const config = publicConfig(process.env)
  const dist = new URL('../dist/', import.meta.url)
  await cp(new URL('../public/', import.meta.url), dist, { recursive: true })
  await mkdir(new URL('vendor/', dist), { recursive: true })
  for (const [name, file] of Object.entries(vendors)) {
    await cp(new URL('../node_modules/' + file, import.meta.url), new URL('vendor/' + name, dist))
  }
  await writeFile(new URL('config.json', dist), JSON.stringify(config))
}
