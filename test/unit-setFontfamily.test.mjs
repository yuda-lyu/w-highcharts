import assert from 'assert'
import setFontfamily from '../src/setFontfamily.mjs'
import getFontfamily from '../src/getFontfamily.mjs'


//spec(裁示10): 無效之fontFamily拋固定詞彙之錯誤, 不回顯輸入值
//spec: setFontfamily將字型存於window.Highcharts, getFontfamily讀取之; 未設定時用預設字型
let SECRET = 'SECRET-12345'
let MSG = 'invalid fontFamily: must be a non-empty string'
let DEF = `'Times New Roman', 'DFKai-SB', 'DFKaiShu-SB-Estd-BF', 'KaiU', '標楷體'`


describe('unit-setFontfamily', function() {

    let hadWindow
    let oriWindow

    //Node無window, 以替身供getHighchart取得window.Highcharts; 結束後還原
    beforeEach(function() {
        hadWindow = Object.prototype.hasOwnProperty.call(globalThis, 'window')
        oriWindow = globalThis.window
        globalThis.window = { Highcharts: {} }
    })

    afterEach(function() {
        if (hadWindow) {
            globalThis.window = oriWindow
        }
        else {
            delete globalThis.window
        }
    })

    it('有效字型字串存入後, getFontfamily取得同一字串', function() {
        assert.strictEqual(getFontfamily(), DEF)
        setFontfamily(`'Arial', sans-serif`)
        assert.strictEqual(getFontfamily(), `'Arial', sans-serif`)
        setFontfamily('abc')
        assert.strictEqual(getFontfamily(), 'abc')
    })

    it('無效者(非字串、空字串)拋固定詞彙之錯誤, 不回顯輸入值, 且不改動已設定之字型', function() {
        setFontfamily('keep')
        let bads = [undefined, null, '', 5, 0, true, false, {}, [], ['a'], NaN, () => 'a', {
            toString() {
                return SECRET
            }
        }, Symbol('s')]
        for (let bad of bads) {
            assert.throws(() => setFontfamily(bad), (err) => {
                assert.ok(err instanceof Error)
                assert.ok(err.message === MSG, typeof bad)
                assert.ok(!err.message.includes(SECRET), '訊息不得回顯輸入值')
                return true
            })
        }
        assert.strictEqual(getFontfamily(), 'keep')
        assert.throws(() => setFontfamily(), (err) => err.message === MSG)
    })

    it('不輸出任何console訊息', function() {
        let logs = []
        let ori = {}
        for (let k of ['log', 'warn', 'error', 'info', 'debug']) {
            ori[k] = console[k]
            console[k] = (...a) => logs.push([k, ...a])
        }
        try {
            setFontfamily('ok')
            assert.throws(() => setFontfamily({
                toString() {
                    return SECRET
                }
            }))
            assert.throws(() => setFontfamily(null))
        }
        finally {
            for (let k of Object.keys(ori)) {
                console[k] = ori[k]
            }
        }
        assert.deepStrictEqual(logs, [])
    })

})
