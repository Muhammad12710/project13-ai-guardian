import assert from 'node:assert/strict'
import {assess,examples,labels} from '../public/checks.mjs'
import {plan,scenarios} from '../public/fan.mjs'
assert.equal(labels.length,7)
assert.equal(assess(6,'',examples[6]).level,'risk')
assert.equal(assess(6,'','I am Taylor, keep this between us.').level,'risk')
assert.equal(assess(6,'','Pay by g\u200bift card please').level,'risk')
assert.equal(assess(6,'','Do you want to trade bracelets?').level,'neutral')
assert.equal(assess(6,'','Here is a link to www.test.example').level,'warn')
assert.throws(()=>assess(6,'',''))
assert.equal(scenarios.length,13)
assert.equal(new Set(scenarios.map(s=>s[0])).size,13)
for (const row of scenarios) assert.equal(new Set(row).size,4)
assert.equal(plan([1,0,1]).length,2)
assert.deepEqual(plan([1,0]),plan([0,1]))
assert.deepEqual(plan([]),[])
console.log('DM, recovery and challenge tests passed.')
