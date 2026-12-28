import assert from 'assert/strict'
import getMarker from '../src/getMarker.mjs'
import getMarkers from '../src/getMarkers.mjs'
import getLineStyle from '../src/getLineStyle.mjs'
import getColor from '../src/getColor.mjs'
import getLineSetting from '../src/getLineSetting.mjs'
import { readIndex } from '../src/_readPair.mjs'


//spec(帳本R5、R14): 序號i為一般參數, 須為非負整數(字串型數字可), 無效即拋固定詞彙之錯誤; getColor、getMarker、getLineStyle、getLineSetting四者之判定與訊息相同
//spec(不得改變): 有效序號之結果同改前(依清單循環)
let SECRET = 'SECRET-12345'
let MSG = 'invalid i: must be a non-negative integer'
let STYLES = ['Solid', 'LongDash', 'Dash', 'ShortDash', 'ShortDot', 'Dot', 'DashDot']


//BADS, 無效之序號
let BADS = [undefined, null, '', ' ', false, true, -1, '-1', 1.5, '1.5', NaN, Infinity, -Infinity, '0x10', 'abc', SECRET, {}, [], [1], 1n, Symbol('s'), Object(1), 2 ** 53]


//FNS, 以序號取值之公開函數
let FNS = { getColor, getMarker, getLineStyle, getLineSetting }


describe('unit-getMarker: 以序號i取值之函數', function() {

    it('getMarker: 依清單次序取標記, 超過清單長度者循環', function() {
        let ms = getMarkers()
        assert.ok(ms.length > 1)
        for (let i = 0; i < ms.length * 2 + 3; i++) {
            let [symbol, size] = ms[i % ms.length]
            assert.deepEqual(getMarker(i), { symbol, size }, String(i))
        }
        assert.deepEqual(getMarker(0), { symbol: 'circle', size: 5 })
        assert.deepEqual(getMarker(2), { symbol: 'diamond', size: 6 })
    })

    it('getLineStyle: 依清單次序取線型, 超過清單長度者循環', function() {
        for (let i = 0; i < 20; i++) {
            assert.equal(getLineStyle(i), STYLES[i % STYLES.length], String(i))
        }
    })

    it('i為數字字串(含頭尾空白、科學記號)或-0者取其數值', function() {
        for (let [v, n] of [['3', 3], [' 3 ', 3], ['1e1', 10], ['0', 0], [-0, 0]]) {
            assert.deepEqual(getMarker(v), getMarker(n), String(v))
            assert.equal(getLineStyle(v), getLineStyle(n), String(v))
            assert.equal(getColor(v), getColor(n), String(v))
            assert.deepEqual(getLineSetting(v), getLineSetting(n), String(v))
        }
    })

    it('readIndex(內部): 回傳數字, -0與\'-0\'轉為0(Object.is)', function() {
        for (let [v, n] of [[0, 0], [-0, 0], ['-0', 0], ['3', 3], [7, 7]]) {
            assert.ok(Object.is(readIndex(v, 'i'), n), String(v))
        }
    })

    for (let [name, f] of Object.entries(FNS)) {
        it(`${name}: i無效(負數、小數、非數字、未給、null、空字串、布林、陣列、超出安全整數等)即拋固定詞彙之錯誤, 不以第0項代替、不回undefined`, function() {
            for (let bad of BADS) {
                assert.throws(() => f(bad), (err) => {
                    assert.equal(err.name, 'Error')
                    assert.equal(err.message, MSG)
                    return true
                }, `${name} ${typeof bad} ${String(bad)}`)
            }
            assert.throws(() => f(), (err) => err.message === MSG)
        })
    }

})
