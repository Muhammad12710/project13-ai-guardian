export const media = {
  1: ['image/jpeg,image/png,image/webp', 'JPG, PNG or WebP', 15],
  2: [
    'audio/wav,audio/x-wav,audio/mpeg,audio/mp4,audio/x-m4a,audio/ogg,audio/webm',
    'WAV, MP3, M4A, OGG or WebM',
    15,
  ],
  3: ['video/mp4,video/webm,video/quicktime', 'MP4, WebM or MOV', 80],
}
export function validate(k, file) {
  if (!file?.size) throw Error('Choose a non-empty file first.')
  if (file.size > media[k][2] * 1048576)
    throw Error('This file is too large. Choose a file within the size limit.')
  if (!media[k][0].split(',').includes(file.type))
    throw Error('Unsupported file. Choose ' + media[k][1] + '.')
}
function frame(src, w, h) {
  if (w < 96 || h < 96 || w * h > 45e6)
    throw Error('Use an image or video at least 96 pixels on each side and under 45 megapixels.')
  const cvs = document.createElement('canvas')
  cvs.width = cvs.height = 224
  const ctx = cvs.getContext('2d')
  ctx.fillStyle = 'white'
  ctx.fillRect(0, 0, 224, 224)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(src, 0, 0, 224, 224)
  const data = ctx.getImageData(0, 0, 224, 224).data
  const pixels = 224 * 224,
    rgb = new Float32Array(pixels * 3)
  for (let i = 0; i < pixels; i++)
    for (let c = 0; c < 3; c++) rgb[c * pixels + i] = data[4 * i + c] / 127.5 - 1
  return rgb
}
const heard = (video, event, signal) =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(fail, 17000)
    function clean() {
      video.removeEventListener(event, done)
      video.removeEventListener('error', fail)
      signal.removeEventListener('abort', fail)
      clearTimeout(timer)
    }
    function fail() {
      clean()
      reject(Error('Video could not be decoded. Try a short MP4 or WebM file with a supported codec.'))
    }
    function done() {
      clean()
      resolve()
    }
    video.addEventListener(event, done)
    video.addEventListener('error', fail)
    signal.addEventListener('abort', fail, { once: true })
  })
export async function prepare(k, file, signal) {
  validate(k, file)
  if (k === 1) {
    let img
    try {
      img = await createImageBitmap(file)
    } catch {
      throw Error('Image could not be read. Try exporting the original as JPEG.')
    }
    try {
      return {
        arrays: [frame(img, img.width, img.height)],
        notes: [img.width + ' × ' + img.height + ' pixels · single image'],
      }
    } finally {
      img.close()
    }
  }
  if (k === 2) {
    const ctx = new OfflineAudioContext(1, 1, 16000)
    let audio
    try {
      audio = await ctx.decodeAudioData(await file.arrayBuffer())
    } catch {
      throw Error('Cannot decode this recording. Try a PCM WAV file.')
    }
    const n = 64600
    if (audio.length < n || audio.duration > 180)
      throw Error('Choose 4.1 seconds to 3 minutes of clear speech.')
    const count = Math.min(3, Math.floor(audio.length / n)),
      arrays = [],
      notes = []
    for (let j = 0; j < count; j++) {
      const start = Math.round((audio.length - n) * (count === 1 ? 0.5 : j / (count - 1)))
      const a = new Float32Array(n)
      for (let ch = 0; ch < audio.numberOfChannels; ch++) {
        const data = audio.getChannelData(ch)
        for (let i = 0; i < n; i++) a[i] += data[start + i] / audio.numberOfChannels
      }
      if (a.reduce((s, v) => s + v * v, 0) / n < 0.000001) continue
      arrays.push(a)
      notes.push('Speech sample at ' + (start / 16000).toFixed(1) + 's')
    }
    if (!arrays.length) throw Error('Audio is too quiet to evaluate. Choose a clear spoken sample.')
    return { arrays, notes }
  }
  const video = document.createElement('video'),
    url = URL.createObjectURL(file)
  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  try {
    const ready = heard(video, 'loadeddata', signal)
    video.src = url
    await ready
    if (!Number.isFinite(video.duration) || video.duration < 0.5 || video.duration > 600)
      throw Error('Choose a clip between 0.5 seconds and 10 minutes with a readable duration.')
    const arrays = [],
      notes = []
    for (const fraction of [0.1, 0.3, 0.5, 0.7, 0.9]) {
      signal.throwIfAborted()
      const ready = heard(video, 'seeked', signal)
      video.currentTime = video.duration * fraction
      await ready
      arrays.push(frame(video, video.videoWidth, video.videoHeight))
      notes.push('Frame at ' + video.currentTime.toFixed(2) + 's')
    }
    return { arrays, notes }
  } finally {
    video.removeAttribute('src')
    video.load()
    URL.revokeObjectURL(url)
  }
}
function infer(worker, type, array, change, signal) {
  return new Promise((resolve, reject) => {
    let timer = setTimeout(fail, 120000)
    function clean() {
      clearTimeout(timer)
      signal.removeEventListener('abort', fail)
    }
    function fail() {
      clean()
      reject(
        Error(
          'The local AI model could not run. Check your connection and available memory, then try again in an updated browser. No verdict was issued.',
        ),
      )
    }
    worker.onerror = fail
    signal.addEventListener('abort', fail, { once: true })
    worker.onmessage = ({ data }) => {
      if (data.failed) return fail()
      if (data.progress != null)
        return change(
          data.progress === 100
            ? 'Starting the local model…'
            : 'Loading the model · ' + data.progress + '%',
        )
      clean()
      resolve(data.score)
    }
    worker.postMessage({ type, samples: array }, [array.buffer])
  })
}
export async function scanMedia(k, file, change, signal) {
  change('Reading file on this device…')
  const { arrays, notes } = await prepare(k, file, signal)
  signal.throwIfAborted()
  const worker = new Worker('./worker.mjs', { type: 'module' })
  const scores = [],
    voice = k === 2
  try {
    for (let j = 0; j < arrays.length; j++) {
      signal.throwIfAborted()
      change('Analyzing sample ' + (j + 1) + ' of ' + arrays.length + '…')
      scores.push(await infer(worker, voice ? 'voice' : 'vision', arrays[j], change, signal))
    }
  } finally {
    worker.terminate()
  }
  const hits = scores.filter((v) => v >= 0.8).length
  const borderline = scores.some((v) => v > 0.2 && v < 0.8)
  const flagged = hits > 0
  return {
    level: flagged ? 'warn' : 'neutral',
    title: flagged
      ? 'Possible synthetic media'
      : borderline
        ? 'Inconclusive signal'
        : 'No strong synthetic signal',
    summary:
      hits +
      ' of ' +
      scores.length +
      ' samples reached the experimental alert threshold. ' +
      (flagged
        ? 'This can also happen with authentic content.'
        : 'Manipulated content may still go undetected.'),
    signals: [],
    notes: notes.map((text, i) => text + ' · model score ' + scores[i].toFixed(3)),
    action:
      'Look for the original post on a verified channel. Never rely on this result alone to pay, accuse someone or share a claim.',
    limit:
      (voice
        ? 'AASIST tests for spoofed speech. It cannot identify a speaker or confirm a voice clone. Background music and noise can distort results.'
        : 'Deepfake Detection Exp 02-22 evaluates still images. Best suited to clear portraits. ' +
          (k === 3
            ? 'Only five frames were checked. No audio, motion or lip sync was assessed. '
            : 'It cannot recognize every generator or edit. ')) +
      ' Scores range from 0 to 1 and are not probabilities of fraud. The 0.80 threshold is experimental. Error rates on fan content are unknown.',
  }
}
