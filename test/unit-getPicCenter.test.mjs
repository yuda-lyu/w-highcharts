import assert from 'assert'
import getPicCenter from '../src/getPicCenter.mjs'


//spec(裁示5): 四個範圍值為一般參數, 無效即拋固定詞彙之錯誤(訊息指出是哪個參數, 不回顯輸入值), 不再以0代替
//spec: 回傳[xmean, ymean]; invXY為布林true時互換為[ymean, xmean]
let SECRET = 'SECRET-12345'
let MSG = (name) => `invalid ${name}: must be a valid number`


//norm, 以+0消去-0(deepStrictEqual會分辨0與-0, 此處只關心數值)
let norm = (p) => p.map((v) => v + 0)


//BAD, 不是有限數字(含可轉為數字之字串以外之全部)之值
let BAD = [undefined, null, NaN, Infinity, -Infinity, '', ' ', 'abc', '0x10', '1e400', '-', true, false, {}, [], [1], () => 1, Symbol('s'), 10n, SECRET]


//label, 組案名用(不可因值不可讀而自行拋錯, 6.3)
let label = (v) => {
    try {
        return typeof v === 'symbol' ? 'symbol' : typeof v === 'bigint' ? `bigint ${v}` : JSON.stringify(v) ?? String(v)
    }
    catch (err) {
        return typeof v
    }
}


describe('unit-getPicCenter', function() {

    it('回傳兩軸範圍之中點[xmean, ymean]', function() {
        assert.deepStrictEqual(norm(getPicCenter(1, 3, 10, 20)), [2, 15])
        assert.deepStrictEqual(norm(getPicCenter(-4, 10, -7, 1)), [3, -3])
        assert.deepStrictEqual(norm(getPicCenter(0.5, 1.5, 100, 101)), [1, 100.5])
        //各參數位置不同值, 以免互相取錯位置時恰得同值
        assert.deepStrictEqual(norm(getPicCenter(2, 4, 100, 300)), [3, 200])
    })

    it('0為有效值(不是無效之代替品): 0、-0、\'0\'、全0皆照常計算', function() {
        assert.deepStrictEqual(norm(getPicCenter(0, 0, 0, 0)), [0, 0])
        assert.deepStrictEqual(norm(getPicCenter(-0, -0, -0, -0)), [0, 0])
        assert.deepStrictEqual(norm(getPicCenter('0', '0', '0', '0')), [0, 0])
        assert.deepStrictEqual(norm(getPicCenter(0, 10, 0, 20)), [5, 10])
        assert.deepStrictEqual(norm(getPicCenter(10, 0, 20, 0)), [5, 10])
        assert.deepStrictEqual(norm(getPicCenter(0, 4, -6, 0)), [2, -3])
    })

    it('數字字串視為數字(以數值計算, 非字串相加)', function() {
        let p = getPicCenter('1', '3', ' 10 ', '20')
        assert.deepStrictEqual(norm(p), [2, 15])
        assert.ok(p.every((v) => typeof v === 'number'), '回傳值須為數字')
        assert.deepStrictEqual(norm(getPicCenter('1.5', 2.5, '-3', 5)), [2, 1])
    })

    it('兩個有限數字相加溢位時中點仍為有限數字(先各自折半再相加); 未溢位者之結果不變', function() {
        let M = Number.MAX_VALUE
        assert.deepStrictEqual(norm(getPicCenter(M, M, -M, -M)), [M, -M])
        assert.deepStrictEqual(norm(getPicCenter(1e308, 1e308, 0, 0)), [1e308, 0])
        assert.deepStrictEqual(norm(getPicCenter(0, 0, M, M, true)), [M, 0])
        assert.deepStrictEqual(norm(getPicCenter(M, -M, -M, M)), [0, 0])
        let p = getPicCenter(1.5e308, 1.7e308, 0, 0)
        assert.ok(Number.isFinite(p[0]) && Math.abs(p[0] - 1.6e308) < 1e293, '1.5e308與1.7e308之中點')
        //對照: 相加未溢位者不經折半(折半於次正規數會下溢: 5e-324/2 為0), 次正規數之中點照常
        assert.deepStrictEqual(norm(getPicCenter(Number.MIN_VALUE, Number.MIN_VALUE, 0, 0)), [Number.MIN_VALUE, 0])
        assert.deepStrictEqual(norm(getPicCenter(0, 0, Number.MIN_VALUE, Number.MIN_VALUE, true)), [Number.MIN_VALUE, 0])
    })

    it('invXY為布林true時互換; 未給、false與非布林值皆用預設false', function() {
        assert.deepStrictEqual(norm(getPicCenter(1, 3, 10, 20, true)), [15, 2])
        for (let v of [undefined, false, null, 0, 1, 'true', 'false', '', {}, [], NaN]) {
            assert.deepStrictEqual(norm(getPicCenter(1, 3, 10, 20, v)), [2, 15], label(v))
        }
    })

    it('任一範圍值不是有限數字者拋固定詞彙之錯誤, 訊息指出參數名且不回顯輸入值', function() {
        let names = ['xLimMin', 'xLimMax', 'yLimMin', 'yLimMax']
        for (let k = 0; k < 4; k++) {
            for (let bad of BAD) {
                let args = [1, 2, 3, 4]
                args[k] = bad
                assert.throws(() => getPicCenter(...args), (err) => {
                    assert.ok(err instanceof Error, label(bad))
                    assert.ok(err.message === MSG(names[k]), `${names[k]}=${label(bad)}`)
                    assert.ok(!err.message.includes(SECRET), '訊息不得回顯輸入值')
                    return true
                })
            }
        }
    })

    it('0不再代替無效值: 未給任一範圍值時拋錯, 不得算出以0代入之中點', function() {
        assert.throws(() => getPicCenter(), (err) => err.message === MSG('xLimMin'))
        assert.throws(() => getPicCenter(1, 3), (err) => err.message === MSG('yLimMin'))
        assert.throws(() => getPicCenter(1, 3, 10), (err) => err.message === MSG('yLimMax'))
        assert.throws(() => getPicCenter(2, undefined, 10, 20), (err) => err.message === MSG('xLimMax'))
        assert.throws(() => getPicCenter(NaN, NaN, NaN, NaN), (err) => err.message === MSG('xLimMin'))
    })

    it('多個參數無效時依xLimMin、xLimMax、yLimMin、yLimMax之序指出第一個', function() {
        assert.throws(() => getPicCenter(null, null, null, null), (err) => err.message === MSG('xLimMin'))
        assert.throws(() => getPicCenter(1, null, null, null), (err) => err.message === MSG('xLimMax'))
        assert.throws(() => getPicCenter(1, 2, null, null), (err) => err.message === MSG('yLimMin'))
        assert.throws(() => getPicCenter(1, 2, 3, null), (err) => err.message === MSG('yLimMax'))
    })

    it('拋錯時不輸出任何console訊息; 有效輸入時亦不輸出', function() {
        let logs = []
        let ori = {}
        for (let k of ['log', 'warn', 'error', 'info', 'debug']) {
            ori[k] = console[k]
            console[k] = (...a) => logs.push([k, ...a])
        }
        try {
            getPicCenter(1, 2, 3, 4)
            assert.throws(() => getPicCenter(SECRET, 2, 3, 4))
            assert.throws(() => getPicCenter(1, 2, 3, NaN))
        }
        finally {
            for (let k of Object.keys(ori)) {
                console[k] = ori[k]
            }
        }
        assert.deepStrictEqual(logs, [])
    })

})
