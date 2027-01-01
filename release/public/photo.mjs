import { features, getPatch, getWide } from './texture.mjs'
import { scoreRegions } from './trees.mjs'
import model from './texture-model.mjs'

export function imageScore(img) {
  const context = features(getWide(img))
  const regions = [2, 1, 3].map((fraction) => [...features(getPatch(img, fraction)), ...context])
  return scoreRegions(regions, model)
}
export function imageResult(scores, notes, extra = []) {
  const [score, face] = scores
  const declared = extra.some((line) => line.startsWith('C2PA · ') && line.includes('AI use declared'))
  const high = score >= model.threshold
  const bars = [['Photo texture', score]]
  const observations = [...notes, ...extra]
  if (face != null) {
    bars.push(['Face crop · experimental', face])
    observations.push('The face crop is a separate reading. It does not change the photo alert.')
  }
  const title = declared
    ? 'AI use declared in file credentials'
    : high
      ? 'Strong signs of AI generation'
      : score <= 0.2
        ? 'Weak AI signal · origin unknown'
        : 'Inconclusive image'
  const summary = declared
    ? 'The embedded record describes AI use. This can include partial edits. The signer has not been verified.'
    : high
      ? 'The texture score reached the 90-point review threshold. A real photo can also trigger this warning.'
      : score <= 0.2
        ? 'The photo has few of the patterns this model learned. AI images can still get a low score.'
        : 'The score is between the weak-signal range and the 90-point review threshold. The photo could be real or generated.'
  return {
    bars,
    level: high || declared ? 'warn' : 'neutral',
    title,
    summary,
    signals: bars.map(([label, v]) => label + ' · ' + v.toFixed(4)),
    notes: observations,
    action:
      'Find the earliest post and check the original file if possible. Compare it with a verified source before sharing or paying.',
    limit:
      'A score out of 100 measures the model signal, not the probability of a fake. Small images, screenshots, filters and compression can hide or imitate AI patterns. This check cannot identify a person or rule out edits.',
  }
}
