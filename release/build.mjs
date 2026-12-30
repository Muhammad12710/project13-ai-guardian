import { cpSync, existsSync, rmSync, readFileSync, writeFileSync } from 'node:fs'
// In the GitHub distribution shared assets live in the original private reader.
if (!existsSync('public/index.html')) throw Error('Run this inside the public release project.')
rmSync('dist', { recursive: true, force: true })
if (!existsSync('public/engine')) {
  for (const f of [
    'engine',
    'media.mjs',
    'worker.mjs',
    'style.css',
    'icons.svg',
    'dm-sans.woff2',
    'newsreader.woff2',
    'italic.woff2',
    'crowd.webp',
    'grain.svg',
    'logo.svg',
    'licenses.txt',
  ])
    cpSync('../dist/' + f, 'dist/' + f, { recursive: true })
}
cpSync('public', 'dist', { recursive: true })
// Cloudflare sets CF_PAGES_URL for each deployment. Direct uploads use a relative asset.
if (process.env.CF_PAGES_URL) {
  const { protocol, hostname, origin } = new URL(process.env.CF_PAGES_URL)
  if (protocol !== 'https:' || !hostname.endsWith('.pages.dev')) throw Error('Unexpected Pages URL')
  const html = readFileSync('dist/index.html', 'utf8')
  writeFileSync(
    'dist/index.html',
    html.replace('content="/crowd.webp"', 'content="' + origin + '/crowd.webp"'),
  )
}
const sdk = 'node_modules/@contentauth/c2pa-web/dist/'
cpSync(sdk + 'resources/c2pa_bg.wasm', 'dist/engine/c2pa.wasm')
cpSync('node_modules/exifr/dist/full.esm.mjs', 'dist/exif.mjs')
const { build } = await import('esbuild')
await build({
  entryPoints: ['credentials.mjs'],
  bundle: true,
  format: 'esm',
  outfile: 'dist/credentials.mjs',
})
for (const lib of ['@contentauth/c2pa-web', 'exifr'])
  writeFileSync(
    'dist/licenses.txt',
    '\n' + lib + '\n' + readFileSync('node_modules/' + lib + '/LICENSE', 'utf8'),
    { flag: 'a' },
  )
writeFileSync('dist/licenses.txt', '\nYuNet 2023mar (OpenCV Zoo) · see yunet-license.txt\n', {
  flag: 'a',
})
await import('./extension/build.mjs')
