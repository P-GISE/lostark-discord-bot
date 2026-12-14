const { test } = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
require('tsx/cjs')
const { calculateAbidosCraft } = require('../src/features/abidos/abidos-calculator.ts')
const { ABIDOS_RECIPES } = require('../src/features/abidos/abidos.data.ts')

function calculate(productTier, inventory) {
    // Bound synchronous loops even when the event loop cannot run a test timer.
    const input = { professionCode: 'HR', productTier, inventory }
    return vm.runInNewContext('calculateAbidosCraft(input)', { calculateAbidosCraft, input }, { timeout: 1000 })
}

for (const [tier, recipe] of Object.entries(ABIDOS_RECIPES)) {
    const A = recipe.A + 100
    const B = recipe.B + 50
    const base = { C: recipe.C - 10, P: 20 }

    test(tier + ': reserve one recipe and consume the only eligible material', () => {
        const normal = calculate(tier, { ...base, A, B: B - 1 })
        assert.equal(normal.craftCount, 1)
        assert.deepEqual(normal.conversions, { AtoP: 1, PtoC: 1 })
        assert.deepEqual(normal.remaining, { A: 0, B: 49, C: 0, P: 0, S: 0 })

        const highGrade = calculate(tier, { ...base, A: A - 1, B })
        assert.equal(highGrade.craftCount, 1)
        assert.deepEqual(highGrade.conversions, { BtoP: 1, PtoC: 1 })
        assert.deepEqual(highGrade.remaining, { A: 99, B: 0, C: 0, P: 0, S: 0 })
    })

    test(tier + ': below both thresholds and with just enough powder', () => {
        const inventory = { ...base, A: A - 1, B: B - 1 }
        const below = calculate(tier, inventory)
        assert.equal(below.craftCount, 0)
        assert.deepEqual(below.conversions, {})
        const powder = calculate(tier, { ...inventory, P: 100 })
        assert.equal(powder.craftCount, 1)
        assert.deepEqual(powder.conversions, { PtoC: 1 })
    })
}

test('when both conversions are available, preserve the material ratio and tie break', () => {
    const base = { C: 23, P: 20, B: 95 }
    assert.equal(calculate('normal', { ...base, A: 190 }).conversions.AtoP, 1)
    assert.equal(calculate('normal', { ...base, A: 189 }).conversions.BtoP, 1)
})
