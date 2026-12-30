import { createC2pa, Reader, Context } from '@contentauth/c2pa-web'
export async function credential(file) {
  const runtime = await createC2pa({ wasmSrc: new URL('./engine/c2pa.wasm', location.href).href })
  let reader
  try {
    reader = await Reader.fromBlob(
      runtime,
      file.type,
      file,
      new Context({
        verify: {
          verifyAfterReading: true,
          remoteManifestFetch: false,
          ocspFetch: false,
          verifyTrust: false,
        },
      }),
    )
    if (!reader) return 'No embedded manifest found'
    const store = await reader.manifestStore()
    const state = store.validation_state
    if (state !== 'Valid' && state !== 'Trusted') return 'Manifest present · integrity not confirmed'
    const claims = store.manifests?.[store.active_manifest]?.assertions || []
    const ai = claims.some((a) =>
      a.data?.actions?.some?.((v) =>
        /trainedAlgorithmic|compositeWithTrained/i.test(v.digitalSourceType),
      ),
    )
    return 'Local integrity check passed · signer trust not checked' + (ai ? ' · AI use declared' : '')
  } finally {
    try {
      await reader?.free()
    } finally {
      runtime.dispose()
    }
  }
}
