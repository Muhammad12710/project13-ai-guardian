// A leaf is a scalar log-odds increment. Internal nodes reference two child indexes.
function logit(values, model) {
  if (values.length !== 552 || !values.every(Number.isFinite)) throw Error('Missing texture features')
  let z = model.base
  for (const tree of model.trees) {
    let node = tree[0]
    while (Array.isArray(node)) node = tree[values[node[0]] <= node[1] ? node[2] : node[3]]
    z += node
  }
  if (!Number.isFinite(z)) throw Error('Invalid model output')
  return z
}

// Average evidence across three aligned native patches sharing one wider context.
// This combines correlated measurements and does not estimate a probability.
export function scoreRegions(regions, model) {
  if (regions.length !== 3) throw Error('Expected three regions')
  const mean = regions.reduce((sum, values) => sum + logit(values, model), 0) / regions.length
  return 1 / (1 + Math.exp(-mean))
}
