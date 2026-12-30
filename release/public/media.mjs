import { spectral, faceInput, faceCrop, delta, metadata } from './forensics.mjs'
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
  const scale = 224 / Math.max(w, h),
    fw = Math.max(1, Math.round(w * scale)),
    fh = Math.max(1, Math.round(h * scale))
  ctx.drawImage(src, Math.floor((224 - fw) / 2), Math.floor((224 - fh) / 2), fw, fh)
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
      const arrays = [frame(img, img.width, img.height)],
        notes = [img.width + ' × ' + img.height + ' px · whole image']
      const extra = await metadata(file)
      const worker = new Worker('./worker.mjs', { type: 'module' })
      try {
        signal.throwIfAborted()
        const box = await infer(worker, 'face', faceInput(img), () => {}, signal)
        const crop = box && (await faceCrop(img, box))
        if (crop) {
          arrays.push(frame(crop, crop.width, crop.height))
          notes.push('Largest face region · ' + crop.width + ' px')
          crop.close()
        } else extra.push('No separate face region large enough to check.')
      } catch {
        signal.throwIfAborted()
        extra.push('Face detection unavailable. Only the whole image was checked.')
      } finally {
        worker.terminate()
      }
      return { arrays, notes, extra }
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
    const count = Math.min(7, Math.floor(audio.length / n)),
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
      let clipped = 0
      for (const value of a) {
        if (Math.abs(value) >= 0.999) clipped++
      }
      if (clipped / n > 0.03) continue
      arrays.push(a)
      notes.push('Speech sample at ' + (start / 16000).toFixed(1) + 's')
    }
    if (!arrays.length)
      throw Error('Samples are too quiet or heavily clipped. Choose a clear spoken sample.')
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
    const count = Math.min(13, Math.max(5, Math.ceil(video.duration / 2)))
    for (let i = 0; i < count; i++) {
      const fraction = (i + 0.5) / count
      signal.throwIfAborted()
      const ready = heard(video, 'seeked', signal)
      video.currentTime = video.duration * fraction
      await ready
      arrays.push(frame(video, video.videoWidth, video.videoHeight))
      notes.push('Frame at ' + video.currentTime.toFixed(2) + 's')
    }
    const changes = arrays.slice(1).map((a, i) => delta(a, arrays[i]))
    const peak = 1 + changes.indexOf(Math.max(...changes))
    return {
      arrays,
      notes,
      duration: video.duration,
      extra: [
        'Largest frame difference ' +
          Math.max(...changes).toFixed(1) +
          ' / 100 · ' +
          notes[peak] +
          '. Movement and cuts can cause this.',
      ],
    }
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
  const { arrays, notes, extra = [], duration } = await prepare(k, file, signal)
  signal.throwIfAborted()
  const bars = [],
    main = [],
    voice = k === 2
  const worker = new Worker('./worker.mjs', { type: 'module' })
  try {
    for (let j = 0; j < arrays.length; j++) {
      signal.throwIfAborted()
      change('Analyzing sample ' + (j + 1) + ' of ' + arrays.length + '…')
      const frequency = k === 1 ? spectral(arrays[j]) : 0
      const score = await infer(worker, voice ? 'voice' : 'vision', arrays[j], change, signal)
      const label = voice
        ? 'AASIST · ' + notes[j]
        : k === 1
          ? j
            ? 'Face region'
            : 'Full image'
          : 'ViT · ' + notes[j]
      if (k === 1) {
        main.push(frequency, score)
        bars.push([label + ' · frequency', frequency], [label + ' · ViT', score])
        if (Math.abs(score - frequency) > 0.45)
          extra.push(label + ' · Models disagree. Treat this result with extra caution.')
      } else {
        main.push(score)
        bars.push([label, score])
      }
    }
  } finally {
    worker.terminate()
  }
  if (k === 3) {
    if (duration >= 4.1 && duration <= 60 && file.size <= 15 * 1048576) {
      try {
        const track = await scanMedia(
          2,
          new File([file], 'track', { type: 'audio/mp4' }),
          change,
          signal,
        )
        bars.push(...track.bars)
        main.push(...track.bars.map((b) => b[1]))
        extra.push('Audio checked separately. AASIST assumes speech. Ignore it for music or effects.')
      } catch {
        signal.throwIfAborted()
        extra.push('No usable audio decoded. Visual analysis only.')
      }
    } else extra.push('Audio not sampled. Use Audio for a separate speech recording.')
  }
  const max = Math.max(...main),
    mixed = k === 1 && bars.some((b, i) => i % 2 === 0 && Math.abs(b[1] - bars[i + 1][1]) > 0.45)
  const title =
    max >= 0.8
      ? mixed
        ? 'High signal · models disagree'
        : 'High signal · review the source'
      : mixed
        ? 'Models disagree'
        : max <= 0.2
          ? 'Weak signal · authenticity unknown'
          : 'Uncertain · verify the source'
  return {
    bars,
    level: max >= 0.8 || mixed ? 'warn' : 'neutral',
    title,
    summary:
      bars.find(([, v]) => v === max)[0] +
      ' · ' +
      (100 * max).toFixed(1) +
      ' / 100. ' +
      (max >= 0.8
        ? 'The score reached the experimental alert threshold of 80.'
        : 'Below the alert threshold of 80. A fake can still pass this check.'),
    signals: bars.map(([label, v]) => label + ' · ' + v.toFixed(3)),
    notes: [...(k === 1 ? notes : []), ...extra],
    action:
      'Compare the original post with a verified source before sharing or paying. Never accuse someone based on this score.',
    limit:
      (voice
        ? 'AASIST checks speech patterns, not speaker identity. Noise, singing and compression affect results.'
        : k === 3
          ? 'Video uses sampled ViT frames. Changes are descriptive. No continuous tracking or lip-sync verification.'
          : 'The two models are scored separately. Many generated images pass both checks. Face regions are experimental. Metadata can be absent or edited.') +
      ' Model scores are not probabilities. Both false alarms and missed edits are possible.',
  }
}
