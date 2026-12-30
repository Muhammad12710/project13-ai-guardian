export const colors = [
  ['Porcelain', '#fff9e9'],
  ['Rose', '#f17f9b'],
  ['Cherry', '#bc1d39'],
  ['Apricot', '#ff965c'],
  ['Honey', '#efbe48'],
  ['Gold', '#be8a3a'],
  ['Mint', '#91dbc1'],
  ['Pine', '#297868'],
  ['Pool', '#53bfcf'],
  ['Sky', '#97ccfb'],
  ['Cobalt', '#3555a4'],
  ['Midnight', '#182852'],
  ['Lilac', '#b19adb'],
  ['Violet', '#75449e'],
  ['Graphite', '#29272d'],
  ['Silver', '#abb2bf'],
  ['Champagne', '#efd5ad'],
  ['Blush', '#ffd8de'],
  ['Mist', '#d1e6ef'],
  ['Copper', '#ac5c39'],
]
// Palette values are stable indexes. Append new palettes to keep old gift links readable.
export const eras = [
  ['Taylor Swift', 'SWIFTIE', [6, 7, 0, 8, 6, 15]],
  ['Fearless', 'FEARLESS', [4, 0, 16, 5, 16, 4]],
  ['Speak Now', 'SPEAK NOW', [13, 12, 0, 12, 15, 13]],
  ['Red', 'RED', [2, 2, 0, 14, 2, 5]],
  ['1989', '1989', [9, 18, 0, 8, 9, 15]],
  ['reputation', 'REPUTATION', [14, 15, 14, 7, 14, 14]],
  ['Lover', 'LOVER', [1, 17, 12, 9, 0, 17, 1, 5]],
  ['folklore', 'FOLKLORE', [15, 0, 14, 15, 18, 0]],
  ['evermore', 'EVERMORE', [19, 16, 5, 7, 19, 16]],
  ['Midnights', 'MIDNIGHTS', [11, 10, 15, 11, 9, 11]],
  ['The Tortured Poets Department', 'TTPD', [16, 0, 15, 14, 0, 16]],
  ['The Life of a Showgirl', 'SHOWGIRL', [3, 19, 4, 6, 7, 3]],
]
export const charms = ['♥', '★', '✦', '☾']
export const words = [
  ...new Set([
    ...eras.map((x) => x[1]),
    'SWIFTIE',
    'BESTIES',
    'FRIENDSHIP',
    'LUCKY 13',
    'LOVE',
    'KARMA',
    'BE KIND',
    'GOOD LUCK',
    'ENCHANTED',
    'FOREVER',
    '13',
    'NEW FRIEND',
    'FEELING 22',
    'DAYLIGHT',
  ]),
]
export const countries =
  'AW AF AO AI AX AL AD AE AR AM AS AQ TF AG AU AT AZ BI BE BJ BQ BF BD BG BH BS BA BL BY BZ BM BO BR BB BN BT BV BW CF CA CC CH CL CN CI CM CD CG CK CO KM CV CR CU CW CX KY CY CZ DE DJ DM DK DO DZ EC EG ER EH ES EE ET FI FJ FK FR FO FM GA GB GE GG GH GI GN GP GM GW GQ GR GD GL GT GF GU GY HK HM HN HR HT HU ID IM IN IO IE IR IQ IS IL IT JM JE JO JP KZ KE KG KH KI KN KR KW LA LB LR LY LC LI LK LS LT LU LV MO MF MA MC MD MG MV MX MH MK ML MT MM ME MN MP MZ MR MS MQ MU MW MY YT NA NC NE NF NG NI NU NL NO NP NR NZ OM PK PA PN PE PH PW PG PL PR KP PT PY PS PF QA RE RO RU RW SA SD SN SG GS SH SJ SB SL SV SM SO PM RS SS ST SR SK SI SE SZ SX SC SY TC TD TG TH TJ TK TM TL TO TT TN TR TV TW TZ UG UA UM UY US UZ VA VC VE VG VI VN VU WF WS YE ZA ZM ZW'.split(
    ' ',
  )
export const count = 36
export const allowed = /^[A-Z0-9 ♥★✦☾]{1,13}$/u
export const clean = (s) =>
  Array.from(s.toUpperCase())
    .filter((ch) => allowed.test(ch))
    .slice(0, 13)
    .join('')
export function make(e = 6, t = eras[e][1], s = 0, c = '') {
  const palette = eras[e][2]
  return {
    v: 1,
    e,
    t,
    s,
    c,
    p: Array.from({ length: count }, (_, i) => palette[i % palette.length].toString(20)).join(''),
  }
}
export const perfect = { ...make(7, 'FEARLESS 13', 3), p: 'h3a584'.repeat(6) }
export const special = { ...make(9, 'GUARDIAN 13', 2), p: 'b5fab4'.repeat(6) }
export function valid(d) {
  return (
    !!d &&
    typeof d === 'object' &&
    Object.keys(d).sort().join(',') === 'c,e,p,s,t,v' &&
    d.v === 1 &&
    Number.isInteger(d.e) &&
    !!eras[d.e] &&
    Number.isInteger(d.s) &&
    !!charms[d.s] &&
    typeof d.t === 'string' &&
    allowed.test(d.t) &&
    d.t.trim() === d.t &&
    typeof d.c === 'string' &&
    (!d.c || countries.includes(d.c)) &&
    typeof d.p === 'string' &&
    /^[0-9a-j]{36}$/.test(d.p)
  )
}
export const tradable = (d) => valid(d) && words.includes(d.t)
export function encode(d) {
  if (!valid(d)) throw Error('Check the bracelet lettering.')
  return [1, d.e, d.s, d.c, d.p, encodeURIComponent(d.t)].join('.')
}
export function decode(code) {
  if (typeof code !== 'string' || code.length > 210) return null
  try {
    const [v, e, s, c, p, t] = code.split('.')
    const d = { v: +v, e: +e, s: +s, c, p, t: decodeURIComponent(t) }
    return valid(d) && encode(d) === code ? d : null
  } catch {
    return null
  }
}
export const rare = (d) => valid(d) && [special,perfect].some(reward=>encode(d)===encode(reward))
export const storeKey = 'swiftie:bracelets:1'
export function collection() {
  try {
    const list = JSON.parse(localStorage.getItem(storeKey) || '[]')
    return Array.isArray(list)
      ? list
          .filter((x) => x && valid(x.d) && ['Made', 'Gift', 'Swap', 'Reward'].includes(x.kind))
          .slice(0, 150)
      : []
  } catch {
    return []
  }
}
export function keep(d, kind) {
  if (!valid(d)) throw Error('Invalid bracelet')
  const list = collection()
  const existing = list.find((x) => encode(x.d) === encode(d))
  if (existing) {
    if (kind === 'Reward' && existing.kind !== 'Reward') {
      existing.kind = 'Reward'
      localStorage.setItem(storeKey, JSON.stringify(list))
    }
    return false
  }
  if (list.length >= 150) throw Error('Your collection is full. Remove one bracelet and try again.')
  localStorage.setItem(storeKey, JSON.stringify([{ d, kind }, ...list]))
  return true
}
