// The worker runs every ten minutes. Searches rotate, direct feeds do not.
export function health(data, now = Date.now()) {
  const feeds = data.feeds.map((f) => {
    const source =
      f.provider === 'bing'
        ? 'Bing News fallback'
        : f.provider === 'google'
          ? 'Google News'
          : 'Direct feed'
    const recent = !!f.lastSuccess && now - f.lastSuccess <= (f.provider === 'direct' ? 25 : 45) * 60000
    const current = f.ok && recent
    return {
      ...f,
      source,
      current,
      status: !f.ok
        ? f.attempt
          ? 'Retry pending'
          : 'Waiting'
        : !recent
          ? 'Stale'
          : f.count
            ? f.count + ' read'
            : 'Empty feed',
    }
  })
  const active = feeds.filter((f) => f.current).length
  const backup = feeds.filter((f) => f.current && f.provider === 'bing').length
  const stale = now - data.checked > 1800000
  const label = stale
    ? 'Updates delayed'
    : !active
      ? 'Waiting for fresh data'
      : active !== feeds.length
        ? 'Partial coverage'
        : backup
          ? 'Running on backup'
          : 'Up to date'
  return {
    feeds,
    summary:
      label +
      ' · ' +
      active +
      ' / ' +
      feeds.length +
      ' sources current' +
      (backup ? ' · ' + backup + ' via Bing News' : ''),
    warning: stale || active !== feeds.length,
  }
}
