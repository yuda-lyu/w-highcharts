import assert from 'assert'
import getSeriesLimit from '../src/getSeriesLimit.mjs'


//spec(裁示3): 沒有有效值之數列不參與合併(不以0參與), 全部數列皆無有效值才回0;
//有效值以isenum判定(排除無限大、'0x10'); data之元素為數字者y為該值、x為pointStart+n*pointInterval, n為之前未給x之元素個數(無效或未給時取Highcharts預設0、1);
//物件或陣列元素未給x者同; 數列設有pointIntervalUnit者不推算x(該數列之推算x不參與)
let Z = { xLimMin: 0, xLimMax: 0, yLimMin: 0, yLimMax: 0 }
let lim = (xLimMin, xLimMax, yLimMin, yLimMax) => ({ xLimMin, xLimMax, yLimMin, yLimMax })
let SECRET = 'SECRET-12345'


describe('unit-getSeriesLimit', function() {

    it('單一數列: 取x與y各自之極值([x,y]陣列與{x,y}物件)', function() {
        assert.deepStrictEqual(getSeriesLimit([{ data: [[5, 50], [10, 100], [7, 70]] }]), lim(5, 10, 50, 100))
        assert.deepStrictEqual(getSeriesLimit([{ data: [{ x: 5, y: 50 }, { x: 10, y: 100 }] }]), lim(5, 10, 50, 100))
        assert.deepStrictEqual(getSeriesLimit([{ data: [[-10, -5], [-8, -3]] }]), lim(-10, -8, -5, -3))
    })

    it('多數列: 合併各數列之極值', function() {
        let s1 = { data: [[5, 50], [10, 100]] }
        let s2 = { data: [[1, 20], [8, 200]] }
        assert.deepStrictEqual(getSeriesLimit([s1, s2]), lim(1, 10, 20, 200))
    })

    it('空數列不參與合併: 全正之圖範圍不被拉到含0, 全負者亦然', function() {
        let full = { data: [[5, 50], [10, 100]] }
        assert.deepStrictEqual(getSeriesLimit([full, { data: [] }]), lim(5, 10, 50, 100))
        assert.deepStrictEqual(getSeriesLimit([{ data: [] }, full]), lim(5, 10, 50, 100))
        assert.deepStrictEqual(getSeriesLimit([full, {}]), lim(5, 10, 50, 100))
        assert.deepStrictEqual(getSeriesLimit([{ data: [[-10, -5], [-8, -3]] }, { data: [] }]), lim(-10, -8, -5, -3))
    })

    it('整條無有效y之數列不拉y範圍至0(y不參與), 其有效之x仍參與', function() {
        let full = { data: [[5, 50], [10, 100]] }
        assert.deepStrictEqual(getSeriesLimit([full, { data: [[7, null], [8, null]] }]), lim(5, 10, 50, 100))
        assert.deepStrictEqual(getSeriesLimit([full, { data: [[1, null]] }]), lim(1, 10, 50, 100))
        assert.deepStrictEqual(getSeriesLimit([full, { data: [[null, 500], [undefined, 600]], pointIntervalUnit: 'day' }]), lim(5, 10, 50, 600))
    })

    it('全部數列皆無有效值才回0: 無數列、空數列、全缺值', function() {
        assert.deepStrictEqual(getSeriesLimit([]), Z)
        assert.deepStrictEqual(getSeriesLimit([{ data: [] }, { data: [] }]), Z)
        assert.deepStrictEqual(getSeriesLimit([{ data: [[null, null]], pointIntervalUnit: 'day' }]), Z)
        assert.deepStrictEqual(getSeriesLimit([{ data: ['a', 'b', true] }]), Z)
    })

    it('有效值以isenum判定: 無限大、十六進位、溢位、標記字串、布林、NaN不入極值', function() {
        assert.deepStrictEqual(getSeriesLimit([{ data: [[1, 1], [Infinity, 2]] }]), lim(1, 1, 1, 2))
        //x為非數字字串時, 於陣列元素之首值被視為名稱(見「陣列元素依Highcharts之點寫法」案), 故以物件元素驗x無效
        assert.deepStrictEqual(getSeriesLimit([{ data: [[1, 1], [-Infinity, 2], { x: 'Infinity', y: 3 }] }]), lim(1, 1, 1, 3))
        assert.deepStrictEqual(getSeriesLimit([{ data: [[1, 1], { x: '0x10', y: '0b11' }, { x: '1e400', y: 5 }] }]), lim(1, 1, 1, 5))
        assert.deepStrictEqual(getSeriesLimit([{ data: [[1, 1], { x: '-', y: 'NP' }, { x: '', y: null }, [true, false], [NaN, NaN]] }]), lim(1, 1, 1, 1))
        assert.deepStrictEqual(getSeriesLimit([{ data: [{ x: 1, y: 2 }, { x: Infinity, y: Infinity }, { x: '0x10', y: SECRET }] }]), lim(1, 1, 2, 2))
    })

    it('V24: BigInt、Symbol、包裝物件、含底線或內部空白之字串不入極值(不拋原生錯誤)', function() {
        let bad = [10n, Symbol('s'), Object(5), Object(1n), Object('5'), '1_000', '5 5', '1,000']
        //非字串者亦以陣列元素驗(字串首值於陣列元素被視為名稱, 以物件元素驗)
        assert.deepStrictEqual(getSeriesLimit([{ data: [[1, 1], ...bad.filter((v) => typeof v !== 'string').map((v) => [v, v])] }]), lim(1, 1, 1, 1))
        assert.deepStrictEqual(getSeriesLimit([{ data: [{ x: 1, y: 1 }, ...bad.map((v) => ({ x: v, y: v }))] }]), lim(1, 1, 1, 1))
    })

    it('x全部無效(有給而皆無效)而y有效者, x回0且y照取; y全部無效而x有效者, y回0且x照取', function() {
        assert.deepStrictEqual(getSeriesLimit([{ data: [{ x: 'abc', y: 5 }, [NaN, 6]] }]), lim(0, 0, 5, 6))
        assert.deepStrictEqual(getSeriesLimit([{ data: [{ x: '0x10', y: 7 }] }]), lim(0, 0, 7, 7))
        assert.deepStrictEqual(getSeriesLimit([{ data: [[5, 'abc'], [6, NaN]] }]), lim(5, 6, 0, 0))
        assert.deepStrictEqual(getSeriesLimit([{ data: [{ x: 8, y: Infinity }] }]), lim(8, 8, 0, 0))
    })

    it('字串型數字(去頭尾空白、科學記號)轉為數值後取極值', function() {
        let r = getSeriesLimit([{ data: [['5', ' 50 '], ['1e1', '1e2'], [' 7', '70']] }])
        assert.deepStrictEqual(r, lim(5, 10, 50, 100))
        assert.strictEqual(typeof r.xLimMax, 'number')
    })

    it('負0與0之極值(結果不為-0)', function() {
        let r = getSeriesLimit([{ data: [[-0, -0], [0, 0]] }])
        assert.ok(Object.is(r.xLimMin, 0) && Object.is(r.xLimMax, 0) && Object.is(r.yLimMin, 0) && Object.is(r.yLimMax, 0))
    })

    it('點(陣列)之長度為0時以長度為依據: 不讀其索引0之元素(即使讀得到值), 該點無y而x仍推算', function() {
        let mk = (target) => new Proxy(target, {
            get(t, k, r) {
                return k === '0' ? 5 : Reflect.get(t, k, r)
            },
        })
        //長度0而索引0讀得5: 不得把5當作y
        assert.deepStrictEqual(getSeriesLimit([{ data: [1, mk([]), 3] }]), lim(0, 2, 1, 3))
        //對照: 長度1之同形Proxy, 索引0讀得之5為y
        assert.deepStrictEqual(getSeriesLimit([{ data: [1, mk([9]), 3] }]), lim(0, 2, 1, 5))
    })

    it('極值恰為-1(或其他負值)時照實回傳, 不因-0正規化而被改成0', function() {
        //極值為-1: 只有「恰為0(含-0)才寫成0」, -1不得被當成0
        assert.deepStrictEqual(getSeriesLimit([{ data: [[-1, -1], [-1, -1]] }]), lim(-1, -1, -1, -1))
        assert.deepStrictEqual(getSeriesLimit([{ data: [[-3, -1], [-1, -3]] }]), lim(-3, -1, -3, -1))
        assert.deepStrictEqual(getSeriesLimit([{ data: [[-1, 2], [4, -1]] }]), lim(-1, 4, -1, 2))
        assert.deepStrictEqual(getSeriesLimit([{ data: [[1, 1], [2, 1]] }]), lim(1, 2, 1, 1))
    })

    it('data之元素為數字: y為該值, x為pointStart+i*pointInterval(未給時取0、1)', function() {
        assert.deepStrictEqual(getSeriesLimit([{ data: [50, 100, 70] }]), lim(0, 2, 50, 100))
        assert.deepStrictEqual(getSeriesLimit([{ data: [50, 100, 70], pointStart: 10, pointInterval: 5 }]), lim(10, 20, 50, 100))
        assert.deepStrictEqual(getSeriesLimit([{ data: [50, 100, 70], pointStart: '10', pointInterval: '5' }]), lim(10, 20, 50, 100))
        assert.deepStrictEqual(getSeriesLimit([{ data: [50, 100, 70], pointStart: -3, pointInterval: 0.5 }]), lim(-3, -2, 50, 100))
    })

    it('pointStart與pointInterval無效時依Highcharts預設0、1', function() {
        for (let v of [NaN, Infinity, '0x10', 'abc', '', null, true, {}, SECRET, 10n, Symbol('s'), Object(5), Object(1n), '1_000', '5 5']) {
            assert.deepStrictEqual(getSeriesLimit([{ data: [50, 100, 70], pointStart: v, pointInterval: v }]), lim(0, 2, 50, 100), String(v))
        }
    })

    it('pointStart為0與pointInterval為0為有效值(不被當成缺值)', function() {
        assert.deepStrictEqual(getSeriesLimit([{ data: [50, 100, 70], pointStart: 0, pointInterval: 2 }]), lim(0, 4, 50, 100))
        assert.deepStrictEqual(getSeriesLimit([{ data: [50, 100, 70], pointStart: 5, pointInterval: 0 }]), lim(5, 5, 50, 100))
        assert.deepStrictEqual(getSeriesLimit([{ data: [50, 100, 70], pointStart: '0', pointInterval: '0' }]), lim(0, 0, 50, 100))
    })

    it('推算x之乘積溢位而和可表示者仍參與(-1e308+2*1e308=1e308); 最終x本身溢位者不參與; 與明示x之結果相同', function() {
        let big = 1e308
        let viaDerived = getSeriesLimit([{ data: [10, 20, 30], pointStart: -big, pointInterval: big }])
        assert.deepStrictEqual(viaDerived, lim(-big, big, 10, 30))
        let viaExplicit = getSeriesLimit([{ data: [[-big, 10], [0, 20], [big, 30]] }])
        assert.deepStrictEqual(viaDerived, viaExplicit)
        //對照: 乘積未溢位之一般值不受影響
        assert.deepStrictEqual(getSeriesLimit([{ data: [10, 20, 30], pointStart: 1e300, pointInterval: 1e300 }]), lim(1e300, 3e300, 10, 30))
        //最終x溢位(1e308+2*1e308超出雙精度範圍)者不入極值, 其y仍參與
        assert.deepStrictEqual(getSeriesLimit([{ data: [10, 20, 30], pointStart: big, pointInterval: big }]), lim(big, big, 10, 30))
        //對照: 推算x有限者不經折半後備(折半於次正規數會下溢: 5e-324/2 為0), 次正規數之間距照常推算
        assert.deepStrictEqual(getSeriesLimit([{ data: [10, 20, 30], pointStart: 0, pointInterval: Number.MIN_VALUE }]), lim(0, 2 * Number.MIN_VALUE, 10, 30))
    })

    it('物件元素未給x者, x同樣依pointStart與pointInterval推算; 給了x者用給定值', function() {
        let s = { data: [{ y: 5 }, { x: 100, y: 6 }, { y: 7 }], pointStart: 10, pointInterval: 2 }
        assert.deepStrictEqual(getSeriesLimit([s]), lim(10, 100, 5, 7))
        let s2 = { data: [{ x: null, y: 5 }, { x: undefined, y: 6 }, {}], pointStart: 1, pointInterval: 10 }
        assert.deepStrictEqual(getSeriesLimit([s2]), lim(1, 21, 5, 6))
    })

    it('陣列元素未給x者(null、undefined、缺項)同樣推算', function() {
        let s = { data: [[null, 5], [undefined, 6], [], [50, 7]], pointStart: 10, pointInterval: 2 }
        assert.deepStrictEqual(getSeriesLimit([s]), lim(10, 50, 5, 7))
    })

    it('陣列元素依Highcharts之點寫法: [y]單值者為y(x推算), [name, y]首值為非數字字串者為名稱(x推算), 首值為數字或數字字串者為x', function() {
        let s = { pointStart: 10, pointInterval: 2 }
        assert.deepStrictEqual(getSeriesLimit([{ ...s, data: [[50], [100]] }]), lim(10, 12, 50, 100)) //[y]
        assert.deepStrictEqual(getSeriesLimit([{ ...s, data: [['East', 50], ['West', 100]] }]), lim(10, 12, 50, 100)) //[name, y]
        assert.deepStrictEqual(getSeriesLimit([{ ...s, data: [['', 5], [20, 6]] }]), lim(10, 20, 5, 6)) //空字串為名稱
        assert.deepStrictEqual(getSeriesLimit([{ ...s, data: [['East', 50, 99], [3, 60, 99]] }]), lim(3, 10, 50, 60)) //多於2值: 首值為名稱者x推算(10), 為數字者為x(3)
        assert.deepStrictEqual(getSeriesLimit([{ ...s, data: [['5', 50], [' 7 ', 100], ['1e1', 70]] }]), lim(5, 10, 50, 100)) //數字字串為x
        assert.deepStrictEqual(getSeriesLimit([{ ...s, data: [[NaN], [null], [undefined], ['abc']] }]), lim(10, 16, 0, 0)) //單值無效: y不參與, x仍依序推算
        assert.deepStrictEqual(getSeriesLimit([{ ...s, data: [[7], ['n', 8]], pointIntervalUnit: 'day' }]), lim(0, 0, 7, 8)) //設有pointIntervalUnit者x不推算
    })

    it('型別陣列元素(如Float64Array點)與一般陣列點同樣處理(與改前相同)', function() {
        assert.deepStrictEqual(getSeriesLimit([{ data: [Float64Array.of(5, 50), Float64Array.of(7, 100)] }]), lim(5, 7, 50, 100))
        assert.deepStrictEqual(getSeriesLimit([{ data: [Float64Array.of(50), Float64Array.of(100)], pointStart: 10, pointInterval: 2 }]), lim(10, 12, 50, 100))
        assert.deepStrictEqual(getSeriesLimit([{ data: [new Int16Array(0), Uint8Array.of(3, 4)] }]), lim(0, 3, 4, 4)) //空型別陣列為缺值元素: x推算(0)
    })

    it('缺值元素(null、undefined)與非數值元素: 缺值元素之x仍依序推算, 其餘種類(無效字串、布林)不參與', function() {
        assert.deepStrictEqual(getSeriesLimit([{ data: [1, null, undefined, 4] }]), lim(0, 3, 1, 4))
        assert.deepStrictEqual(getSeriesLimit([{ data: [1, NaN, Infinity, 4] }]), lim(0, 3, 1, 4))
        assert.deepStrictEqual(getSeriesLimit([{ data: [1, 'a', true, 4] }]), lim(0, 3, 1, 4))
        assert.deepStrictEqual(getSeriesLimit([{ data: ['-', 'NP', '0x10', '1_000', '5 5', '', true, false] }]), Z)
    })

    it('數字字串之純量元素與{y}、[y]之y同以isenum判定: 有效者(含頭尾空白、科學記號)y取其數值且x推算, 無效字串不參與; 與等值之數字元素結果相同', function() {
        assert.deepStrictEqual(getSeriesLimit([{ data: ['5', '6'] }]), lim(0, 1, 5, 6))
        let opt = { pointStart: 10, pointInterval: 2 }
        let ref = getSeriesLimit([{ data: [50, 100, 70], ...opt }])
        assert.deepStrictEqual(ref, lim(10, 14, 50, 100))
        assert.deepStrictEqual(getSeriesLimit([{ data: [' 50 ', '1e2', '70'], ...opt }]), ref)
        //與{y}、[y]寫法之y同結果
        assert.deepStrictEqual(getSeriesLimit([{ data: [{ y: ' 50 ' }, { y: '1e2' }, { y: '70' }], ...opt }]), ref)
        assert.deepStrictEqual(getSeriesLimit([{ data: [[' 50 '], ['1e2'], ['70']], ...opt }]), ref)
        //無效字串夾雜: 該元素不參與(其x亦不推算), 其餘照常
        assert.deepStrictEqual(getSeriesLimit([{ data: ['50', '-', '70'], ...opt }]), lim(10, 14, 50, 70))
    })

    it('缺值元素位於末端或首端時其推算之x仍參與(以pointStart與pointInterval為準)', function() {
        assert.deepStrictEqual(getSeriesLimit([{ data: [1, 2, null] }]), lim(0, 2, 1, 2))
        assert.deepStrictEqual(getSeriesLimit([{ data: [1, 2, undefined] }]), lim(0, 2, 1, 2))
        assert.deepStrictEqual(getSeriesLimit([{ data: [null, 5], pointStart: 10 }]), lim(10, 11, 5, 5))
        assert.deepStrictEqual(getSeriesLimit([{ data: [undefined, 5], pointStart: 10, pointInterval: 3 }]), lim(10, 13, 5, 5))
        //缺值元素設有pointIntervalUnit者不推算
        assert.deepStrictEqual(getSeriesLimit([{ data: [1, 2, null], pointIntervalUnit: 'day' }]), lim(0, 0, 1, 2))
    })

    it('讀取拋錯(getter拋錯、已撤銷之Proxy)之屬性與元素視為缺值, 不拋錯', function() {
        let rv = Proxy.revocable({}, {})
        rv.revoke()
        let boom = () => {
            throw new Error(SECRET)
        }
        let badX = {
            get x() {
                return boom()
            },
            y: 9,
        }
        let badY = {
            x: 5,
            get y() {
                return boom()
            },
        }
        let s = {
            data: [1, 2, 3, rv.proxy, badX, badY],
            get pointStart() {
                return boom()
            },
            get pointInterval() {
                return boom()
            },
            get pointIntervalUnit() {
                return boom()
            },
        }
        //pointStart與pointInterval讀取拋錯者取預設0、1; pointIntervalUnit讀取拋錯者視為未設; 讀取拋錯之元素不參與(其x與y皆不計)
        assert.deepStrictEqual(getSeriesLimit([s]), lim(0, 2, 1, 3))
        let badData = {
            get data() {
                return boom()
            },
        }
        assert.deepStrictEqual(getSeriesLimit([badData, { data: [[2, 3]] }]), lim(2, 2, 3, 3))
        assert.deepStrictEqual(getSeriesLimit([rv.proxy, { data: [[2, 3]] }]), lim(2, 2, 3, 3))
    })

    it('數列設有pointIntervalUnit者不推算x, 其給定之有效x仍參與', function() {
        let s = { data: [5, 6, 7], pointStart: 100, pointInterval: 1, pointIntervalUnit: 'month' }
        assert.deepStrictEqual(getSeriesLimit([s]), lim(0, 0, 5, 7))
        let s2 = { data: [[1000, 5], [null, 9], 7, { y: 3 }, { x: 2000, y: 4 }], pointIntervalUnit: 'day' }
        assert.deepStrictEqual(getSeriesLimit([s2]), lim(1000, 2000, 3, 9))
        //與他數列合併時, 該數列推算之x不參與(其餘數列之x不受影響)
        let full = { data: [[5, 50], [10, 100]] }
        assert.deepStrictEqual(getSeriesLimit([full, { data: [1, 2, 3], pointIntervalUnit: 'year' }]), lim(5, 10, 1, 100))
    })

    //spec(帳本R9): 推算x用之前未給x之元素個數, 不用元素之索引(期望值取自Highcharts 11.4.8之series.xData)
    it('混用給定x與未給x之元素時, 推算之x只計之前未給x者; 無效而不參與者亦計', function() {
        let o = { pointStart: 100, pointInterval: 10 }
        let bad = [5, 6, 7]
        Object.defineProperty(bad, 0, {
            get() {
                throw new Error(SECRET)
            },
        })
        for (let [name, data, r] of [
            ['[x, y]在前', [[0, 1], 5, 6], lim(0, 110, 1, 6)],
            ['物件在中間', [{ y: 5 }, { x: 0, y: 6 }, { y: 7 }], lim(0, 110, 5, 7)],
            ['名稱與[x, y]', [['a', 1], [50, 2], ['b', 3]], lim(50, 110, 1, 3)],
            ['數字字串x', [{ x: '7', y: 1 }, { y: 2 }, { y: 3 }], lim(7, 110, 1, 3)],
            ['給了而無效之x不計', [{ x: 'zz', y: 1 }, { y: 2 }, { y: 3 }], lim(100, 110, 1, 3)],
            ['布林', [true, 5, 6], lim(110, 120, 5, 6)],
            ['無效字串', ['abc', 5, 6], lim(110, 120, 5, 6)],
            ['讀取拋錯之元素', bad, lim(110, 120, 6, 7)],
            ['讀取拋錯之屬性', [{
                get x() {
                    throw new Error(SECRET)
                },
            }, 5, 6], lim(110, 120, 5, 6)],
        ]) {
            assert.deepStrictEqual(getSeriesLimit([{ ...o, data }]), r, name)
        }
        //relativeXValue為真者同此計數
        assert.deepStrictEqual(getSeriesLimit([{ ...o, relativeXValue: true, data: [true, 5, [1, 6]] }]), lim(110, 130, 5, 6))
    })

    //spec(帳本R9): relativeXValue為真者, 給定之x為相對值, 換算同Highcharts 11.4.8(期望值為其實測之x範圍)
    it('relativeXValue為真者給定之x為pointStart+(n+x)*pointInterval, n為之前未給x之元素個數', function() {
        let o = { relativeXValue: true, pointStart: 100, pointInterval: 10 }
        for (let [name, s, r] of [
            ['物件', { ...o, data: [{ x: 0, y: 1 }, { x: 1, y: 2 }, { x: 2, y: 3 }] }, lim(100, 120, 1, 3)],
            ['陣列', { ...o, data: [[0, 1], [1, 2], [2, 3]] }, lim(100, 120, 1, 3)],
            ['未給pointStart', { relativeXValue: true, pointInterval: 5, data: [[1, 1], [4, 2]] }, lim(5, 20, 1, 2)],
            ['混用', { ...o, data: [[0, 1], 5, { x: 3, y: 2 }, 7] }, lim(100, 140, 1, 7)],
            ['皆未給x', { ...o, data: [4, 5, 6] }, lim(100, 120, 4, 6)],
            ['真值', { ...o, relativeXValue: 1, data: [[0, 1], [2, 3]] }, lim(100, 120, 1, 3)],
            ['false', { ...o, relativeXValue: false, data: [[0, 1], [2, 3]] }, lim(0, 2, 1, 3)],
            ['x無效者不參與', { ...o, data: [[1, 1], [{}, 2]] }, lim(110, 110, 1, 2)],
            ['設有pointIntervalUnit者x不參與', { ...o, pointIntervalUnit: 'day', data: [[1, 1], [2, 2]] }, lim(0, 0, 1, 2)],
        ]) {
            assert.deepStrictEqual(getSeriesLimit([s]), r, name)
        }
        let bad = { ...o, data: [[0, 1], [2, 3]] }
        Object.defineProperty(bad, 'relativeXValue', {
            get() {
                throw new Error('boom')
            },
        })
        assert.deepStrictEqual(getSeriesLimit([bad]), lim(0, 2, 1, 3), '讀取拋錯者視為未給')
    })

    it('visible為false之數列照計; keys不影響陣列元素之讀法', function() {
        assert.deepStrictEqual(getSeriesLimit([{ visible: false, data: [[5, 1], [9, 2]] }]), lim(5, 9, 1, 2))
        assert.deepStrictEqual(getSeriesLimit([{ keys: ['y', 'x'], data: [[1, 50], [2, 60]] }]), lim(1, 2, 50, 60))
    })

    it('pointIntervalUnit為null或未給時照常推算', function() {
        assert.deepStrictEqual(getSeriesLimit([{ data: [1, 2], pointIntervalUnit: null }]), lim(0, 1, 1, 2))
        assert.deepStrictEqual(getSeriesLimit([{ data: [1, 2], pointIntervalUnit: undefined }]), lim(0, 1, 1, 2))
    })

    it('data非陣列(未給、物件、字串)之數列不參與', function() {
        let full = { data: [[5, 50], [10, 100]] }
        for (let data of [undefined, null, { 0: [1, 2] }, 'abc', 5]) {
            assert.deepStrictEqual(getSeriesLimit([full, { data }]), lim(5, 10, 50, 100), String(data))
        }
    })

    it('data為型別陣列時比照數字元素', function() {
        assert.deepStrictEqual(getSeriesLimit([{ data: new Float64Array([5, 50, 7]), pointStart: 1 }]), lim(1, 3, 5, 50))
    })

    it('ltseries非陣列或其元素非物件即拋固定詞彙之錯誤', function() {
        for (let v of [undefined, null, {}, 'abc', 5]) {
            assert.throws(() => getSeriesLimit(v), (err) => err.message === 'invalid ltseries: must be an array')
        }
        for (let v of [undefined, null, 5, 'abc', [], true]) {
            assert.throws(() => getSeriesLimit([{ data: [[1, 1]] }, v]), (err) => {
                assert.strictEqual(err.message, 'invalid ltseries[1]: must be an object')
                return true
            })
        }
    })

    it('數列陣列之長度與各元素只讀一次(Proxy每次讀長度回不同值亦不略過後面之數列); 讀取長度拋錯者歸入固定詞彙之錯誤', function() {
        //flaky, 每次讀取length依序回傳lens之值(其餘原樣), reads計次
        let reads = { n: 0 }
        let flaky = (target, lens) => new Proxy(target, {
            get(t, k, r) {
                if (k === 'length') {
                    reads.n++
                    return lens[Math.min(reads.n - 1, lens.length - 1)]
                }
                return Reflect.get(t, k, r)
            },
        })
        let throwLen = (target) => new Proxy(target, {
            get(t, k, r) {
                if (k === 'length') {
                    throw new Error(SECRET)
                }
                return Reflect.get(t, k, r)
            },
        })
        //第1次讀得2、其後讀得1: 以第1次為準, 兩條數列皆參與(舊版逐圈重讀長度而只處理第1條)
        reads.n = 0
        assert.deepStrictEqual(getSeriesLimit(flaky([{ data: [[1, 2]] }, { data: [[3, 4]] }], [2, 1])), lim(1, 3, 2, 4))
        assert.strictEqual(reads.n, 1, 'length只讀一次')
        //第1次讀得2、其後讀得5(大於實際元素數): 以2為準, 不多讀(多出之元素為undefined須報固定詞彙之錯誤, 不得被略過)
        reads.n = 0
        assert.throws(() => getSeriesLimit(flaky([{ data: [[1, 2]] }, { data: [[3, 4]] }], [3, 3])), (err) => err.message === 'invalid ltseries[2]: must be an object')
        assert.strictEqual(reads.n, 1)
        //讀取長度拋錯: 固定詞彙之錯誤(不回顯拋出之訊息)
        assert.throws(() => getSeriesLimit(throwLen([{ data: [[1, 2]] }])), (err) => {
            assert.strictEqual(err.message, 'invalid ltseries: must be an array')
            return true
        })
        //讀取元素拋錯(getter): 歸入「元素須為物件」之錯誤, 不拋原生錯誤
        let a = [{ data: [[1, 2]] }, null]
        Object.defineProperty(a, 1, {
            get() {
                throw new Error(SECRET)
            },
        })
        assert.throws(() => getSeriesLimit(a), (err) => err.message === 'invalid ltseries[1]: must be an object')
    })

    //spec(帳本R5、R9): 長度小於實際長度(Proxy少報)者同長度無效, 不靜默只取前段
    it('長度小於實際長度者: ltseries歸入固定詞彙之錯誤, data為該數列不參與, 點為該點不參與(x亦不推算)', function() {
        let short = (target, len) => new Proxy(target, { get: (t, k, r) => (k === 'length' ? len : Reflect.get(t, k, r)) })
        let full = { data: [[5, 50], [10, 100]] }
        for (let len of [0, 1]) {
            assert.throws(() => getSeriesLimit(short([full, { data: [1, 2] }], len)), (err) => err.message === 'invalid ltseries: must be an array', String(len))
            assert.deepStrictEqual(getSeriesLimit([full, { data: short([[1, 2], [300, 400]], len) }]), lim(5, 10, 50, 100), `data ${len}`)
            assert.deepStrictEqual(getSeriesLimit([{ data: [[2, 3], short([8, 9], len), [4, 5]] }]), lim(2, 4, 3, 5), `點 ${len}`)
        }
        //對照: 照實回報者參與
        assert.deepStrictEqual(getSeriesLimit([full, { data: short([[1, 2], [300, 400]], 2) }]), lim(1, 300, 2, 400))
    })

    it('字串與{ length }等類陣列: ltseries不收, data為該數列不參與; 型別陣列以其實際長度計, 不受自訂之length屬性影響', function() {
        let full = { data: [[5, 50], [10, 100]] }
        for (let v of ['12', { length: 1, 0: full }, { length: 0 }]) {
            assert.throws(() => getSeriesLimit(v), (err) => err.message === 'invalid ltseries: must be an array')
        }
        for (let v of ['789', { length: 2, 0: 700, 1: 800 }, new DataView(new ArrayBuffer(2)), new ArrayBuffer(2)]) {
            assert.deepStrictEqual(getSeriesLimit([full, { data: v }]), lim(5, 10, 50, 100), Object.prototype.toString.call(v))
        }
        let own = (vs) => Object.defineProperty(Float64Array.from(vs), 'length', { value: 1 })
        assert.deepStrictEqual(getSeriesLimit([{ data: own([7, 8, 9]) }]), lim(0, 2, 7, 9))
        assert.deepStrictEqual(getSeriesLimit([{ data: [own([30, 40])] }]), lim(30, 30, 40, 40))
    })

    it('ltseries與data之長度讀得陣列長度以外之值(-1、-0.5、1.5、NaN、無限大、2^32以上、字串): ltseries歸入固定詞彙之錯誤(不當成空陣列), data為該數列不參與(不逐元素讀入)', function() {
        for (let len of [-1, -0.5, 1.5, NaN, Infinity, 2 ** 32, 2 ** 53, '2']) {
            let withLen = (target) => new Proxy(target, {
                get(t, k, r) {
                    return k === 'length' ? len : Reflect.get(t, k, r)
                },
            })
            assert.throws(() => getSeriesLimit(withLen([{ data: [1, 2] }, { data: [3, 4] }])), (err) => err.message === 'invalid ltseries: must be an array', `ltseries長度為${String(len)}`)
            assert.deepStrictEqual(getSeriesLimit([{ data: [[5, 50], [10, 100]] }, { data: withLen([[1, 2], [3, 4]]) }]), lim(5, 10, 50, 100), `data長度為${String(len)}`)
            assert.deepStrictEqual(getSeriesLimit([{ data: [[5, 50], [10, 100]] }, { data: withLen([7, 8, 9]) }]), lim(5, 10, 50, 100), `數字data長度為${String(len)}`)
        }
    })

    it('data與其元素之讀取拋錯(長度、元素getter、點之長度)者不參與且不拋錯; 長度只讀一次', function() {
        let throwLen = (target) => new Proxy(target, {
            get(t, k, r) {
                if (k === 'length') {
                    throw new Error(SECRET)
                }
                return Reflect.get(t, k, r)
            },
        })
        let full = { data: [[5, 50], [10, 100]] }
        //data讀取長度拋錯: 該數列不參與(視為無data), 其餘數列照取
        assert.deepStrictEqual(getSeriesLimit([full, { data: throwLen([1, 2, 3]) }]), lim(5, 10, 50, 100))
        //data之某元素讀取拋錯(getter): 該元素不參與(其x與y皆不計), 其餘元素照取(x仍依索引推算)
        let d = [1, 0, 3]
        Object.defineProperty(d, 1, {
            get() {
                throw new Error(SECRET)
            },
        })
        assert.deepStrictEqual(getSeriesLimit([{ data: d }]), lim(0, 2, 1, 3))
        //拋錯之元素位於末個或首個: 其x亦不推算(視為缺值元素者, x會多推算至該索引, 極值隨之改變)
        let dLast = [1, 2, 0]
        Object.defineProperty(dLast, 2, {
            get() {
                throw new Error(SECRET)
            },
        })
        assert.deepStrictEqual(getSeriesLimit([{ data: dLast }]), lim(0, 1, 1, 2))
        let dFirst = [0, 2, 3]
        Object.defineProperty(dFirst, 0, {
            get() {
                throw new Error(SECRET)
            },
        })
        assert.deepStrictEqual(getSeriesLimit([{ data: dFirst }]), lim(1, 2, 2, 3))
        //點之長度讀取拋錯: 該點不參與(x亦不推算), 不當成缺值
        assert.deepStrictEqual(getSeriesLimit([{ data: [[2, 3], throwLen([8, 9]), [4, 5]] }]), lim(2, 4, 3, 5))
        //點之長度讀得陣列長度以外之值(-1、1.5、NaN、無限大、2^32以上、字串): 同讀取拋錯, 該點不參與(x亦不推算, 其值不計)
        for (let len of [-1, 1.5, NaN, Infinity, 2 ** 32, 2 ** 53, '2']) {
            let badLen = new Proxy([8, 9], {
                get(t, k, r) {
                    return k === 'length' ? len : Reflect.get(t, k, r)
                },
            })
            assert.deepStrictEqual(getSeriesLimit([{ data: [[2, 3], badLen, [4, 5]] }]), lim(2, 4, 3, 5), `點之長度為${String(len)}`)
        }
        //data之長度每次讀取回不同值: 只讀一次(第1次為準)
        let n = 0
        let flaky = new Proxy([5, 6, 7], {
            get(t, k, r) {
                if (k === 'length') {
                    n++
                    return n === 1 ? 3 : 1
                }
                return Reflect.get(t, k, r)
            },
        })
        assert.deepStrictEqual(getSeriesLimit([{ data: flaky }]), lim(0, 2, 5, 7))
        assert.strictEqual(n, 1)
    })

    it('大陣列(20萬與100萬點)取極值不爆堆疊且正確', function() {
        let n = 200000
        let data = Array.from({ length: n }, (_, i) => [i + 1, (i * 7919) % 100003])
        assert.deepStrictEqual(getSeriesLimit([{ data }]), lim(1, n, 0, 100002))
        let data2 = Array.from({ length: 1000000 }, (_, i) => (i * 7919) % 100003)
        assert.deepStrictEqual(getSeriesLimit([{ data: data2 }]), lim(0, 999999, 0, 100002))
    })

    it('不輸出console(含無效輸入)', function() {
        let logs = []
        let ori = {}
        for (let k of ['log', 'warn', 'error', 'info', 'debug']) {
            ori[k] = console[k]
            console[k] = (...a) => logs.push([k, ...a])
        }
        try {
            getSeriesLimit([{ data: [[1, SECRET], ['x', 2]] }])
            assert.throws(() => getSeriesLimit(SECRET))
        }
        finally {
            for (let k of Object.keys(ori)) {
                console[k] = ori[k]
            }
        }
        assert.deepStrictEqual(logs, [])
    })

})
