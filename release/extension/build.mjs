import { readFileSync, writeFileSync } from 'node:fs'
import { zipSync, strToU8 } from 'fflate'
for (const target of ['chrome', 'firefox']) {
  const firefox = target === 'firefox'
  const manifest = {
    manifest_version: 3,
    name: 'Swiftie Check',
    version: '1.0.0',
    description: 'Local warnings for exact matches on the reviewed Swiftie Check list.',
    action: { default_popup: 'popup.html', default_icon: 'icon.png' },
    icons: { 128: 'icon.png' },
    permissions: ['alarms', 'webNavigation', 'notifications', 'storage'],
    host_permissions: ['https://swiftie-check.pages.dev/*'],
    background: firefox ? { scripts: ['background.js'] } : { service_worker: 'background.js' },
    ...(firefox
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'radar@swiftie-check.pages.dev',
              strict_min_version: '140.0',
              data_collection_permissions: { required: ['none'] },
            },
          },
        }
      : { minimum_chrome_version: '120' }),
  }
  const files = { 'manifest.json': strToU8(JSON.stringify(manifest, null, 2)) }
  for (const file of ['background.js', 'popup.html', 'popup.js', 'icon.png'])
    files[file] = readFileSync('extension/' + file)
  writeFileSync('dist/' + target + '.zip', zipSync(files))
}
