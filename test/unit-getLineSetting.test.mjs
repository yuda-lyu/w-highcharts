import assert from 'assert/strict'
import getOptReader from 'wsemi/src/getOptReader.mjs'
import getLineSetting from '../src/getLineSetting.mjs'
import getColor from '../src/getColor.mjs'
import getMarker from '../src/getMarker.mjs'


//spec(帳本R16): 線色與標記邊線色為getColor(i, opt), 標記填滿色為同一色表設定而透明度固定0.2; 線型固定Solid; 標記為getMarker(i)
//spec(不得改變): 未給opt時之結果同改前


//rgbOf, 取rgba字串之色彩部分(不含透明度)
let rgbOf = (s) => s.replace(/,[^,]*\)$/, '')
let alphaOf = (s) => Number(/,\s*([\d.]+)\)$/.exec(s)[1])


describe('unit-getLineSetting', function() {

    it('未給opt: 線色與標記邊線色為第i色, 填滿色為同色而透明度0.2(下列期望值為改前之實測輸出)', function() {
        assert.deepEqual(getLineSetting(1), {
            lineColor: 'rgba(137, 170, 9, 1)',
            lineStyle: 'Solid',
            marker: 'square',
            markerEdgecolor: 'rgba(137, 170, 9, 1)',
            markerFacecolor: 'rgba(137, 170, 9, 0.2)',
            markerSize: 5,
        })
        for (let i = 0; i < 40; i++) {
            let ls = getLineSetting(i)
            assert.equal(ls.lineColor, getColor(i), String(i))
            assert.equal(ls.markerFacecolor, getColor(i, { opacity: 0.2 }), String(i))
            assert.deepEqual({ symbol: ls.marker, size: ls.markerSize }, getMarker(i), String(i))
        }
    })

    it('自訂色表(listL、listS、hueSliceNum各別與合用): 填滿色與線色、邊線色為同一色, 只有透明度不同', function() {
        for (let opt of [{ listL: [0.5] }, { listS: [0.8] }, { hueSliceNum: 12 }, { listL: [0.5], listS: [0.8], hueSliceNum: 10 }]) {
            for (let i of [1, 2, 7]) {
                let ls = getLineSetting(i, opt)
                let k = `${i} ${JSON.stringify(opt)}`
                assert.equal(ls.lineColor, getColor(i, opt), k)
                assert.equal(ls.markerEdgecolor, ls.lineColor, k)
                assert.equal(ls.markerFacecolor, getColor(i, { ...opt, opacity: 0.2 }), k)
                assert.equal(rgbOf(ls.markerFacecolor), rgbOf(ls.lineColor), k)
                assert.notEqual(rgbOf(ls.markerFacecolor), rgbOf(getColor(i)), `鑑別前提: 與預設色表之第i色不同 ${k}`)
            }
        }
    })

    it('opt.opacity只用於線色與邊線色, 填滿色固定0.2', function() {
        let ls = getLineSetting(1, { opacity: 0.6 })
        assert.equal(alphaOf(ls.lineColor), 0.6)
        assert.equal(alphaOf(ls.markerEdgecolor), 0.6)
        assert.equal(alphaOf(ls.markerFacecolor), 0.2)
    })

    it('opt之各鍵(含debug、funLog)只讀一次: 每次讀取回不同值者, 線色與填滿色仍為同一色', function() {
        let n = {}
        let opt = {}
        let vals = { listL: [[0.5], [0.9]], listS: [[0.8], [0.1]], hueSliceNum: [12, 3], opacity: [0.6, 1], debug: [false, true], funLog: [null, null] }
        for (let k of Object.keys(vals)) {
            n[k] = 0
            Object.defineProperty(opt, k, {
                enumerable: true,
                get() {
                    return vals[k][Math.min(n[k]++, 1)]
                },
            })
        }
        let ls = getLineSetting(1, opt)
        assert.deepEqual(n, { listL: 1, listS: 1, hueSliceNum: 1, opacity: 1, debug: 1, funLog: 1 })
        assert.deepEqual(ls, getLineSetting(1, { listL: [0.5], listS: [0.8], hueSliceNum: 12, opacity: 0.6 }))
    })

    //spec(帳本R16): 線色與填滿色取自同一色表, 色表陣列之長度與元素於一次呼叫中各只讀一次
    it('listL、listS於警告回呼(funLog)中被就地改寫者, 線色與填滿色仍為呼叫當下色表之同一色', function() {
        for (let key of ['listL', 'listS']) {
            let called = 0
            let list = [0.5]
            let opt = {
                [key]: list,
                opacity: -1, //線色之讀取即觸發警告, 先於填滿色之計算
                debug: true,
                funLog() {
                    called++
                    list[0] = 0.9
                },
            }
            getOptReader.resetWarned()
            let ls = getLineSetting(1, opt)
            assert.ok(called > 0, '前提: funLog須被呼叫')
            assert.deepEqual(ls, getLineSetting(1, { [key]: [0.5] }), key)
            assert.notDeepEqual(ls, getLineSetting(1, { [key]: [0.9] }), `鑑別前提: 改寫後之色表結果不同 ${key}`)
        }
    })

    it('listL、listS之長度與各元素各只讀一次: 第2次起讀得他值者以第1次為準, 第1次讀得無效者整個用預設', function() {
        //mkList, 長度與各元素第1次回傳vs1之值、其後回傳vs2之值之陣列, 並計讀取次數
        let mkList = (vs1, vs2) => {
            let n = {}
            let list = new Proxy([], {
                get(t, k) {
                    n[k] = (n[k] || 0) + 1
                    let vs = n[k] === 1 ? vs1 : vs2
                    return k === 'length' ? vs.length : vs[k]
                },
            })
            return { list, n }
        }
        for (let key of ['listL', 'listS']) {
            let a = mkList(['0.5', 0.3], [0.9, 0.8, 0.7])
            assert.deepEqual(getLineSetting(6, { [key]: a.list }), getLineSetting(6, { [key]: [0.5, 0.3] }), key)
            assert.deepEqual(a.n, { length: 1, 0: 1, 1: 1 }, key)
            let b = mkList([0.5, 'x', 0.3], [0.9, 0.8, 0.7])
            assert.deepEqual(getLineSetting(6, { [key]: b.list }), getLineSetting(6), `${key}: 第1次讀得無效`)
            assert.deepEqual(b.n, { length: 1, 0: 1, 1: 1 }, `${key}: 遇無效元素即停`)
        }
    })

    it('listL、listS無效(空陣列、含無效元素、讀取元素拋錯、非陣列、長度非陣列長度或小於實際長度)時線色與填滿色皆用預設, 且各警告一則', function() {
        let boom = Object.defineProperty([0.5], '0', {
            get() {
                throw new Error('boom')
            },
        })
        let withLen = (len) => new Proxy([0.55, 0.65], { get: (t, k, r) => (k === 'length' ? len : Reflect.get(t, k, r)) })
        for (let key of ['listL', 'listS']) {
            assert.notDeepEqual(getLineSetting(1, { [key]: withLen(2) }), getLineSetting(1), `鑑別前提: 照實回報者採用 ${key}`)
            for (let v of [[], ['x'], [0.5, 2], boom, 'abc', { 0: 0.5, length: 1 }, withLen(0), withLen(1), withLen(NaN), withLen('2')]) {
                let msgs = []
                getOptReader.resetWarned()
                let ls = getLineSetting(1, { [key]: v, debug: true, funLog: (msg) => msgs.push(msg) })
                assert.deepEqual(ls, getLineSetting(1), key)
                assert.equal(msgs.length, 1, key)
                assert.ok(msgs[0].includes(`invalid opt.${key}:`), msgs[0])
            }
        }
    })

    it('不可列舉之自有listL、listS不轉交(線色與填滿色皆用預設色表), 可列舉者採用(對照)', function() {
        for (let key of ['listL', 'listS']) {
            let mk = (enumerable) => Object.defineProperty({}, key, { value: [0.45], enumerable })
            assert.deepEqual(getLineSetting(1, mk(false)), getLineSetting(1), key)
            assert.notDeepEqual(getLineSetting(1, mk(true)), getLineSetting(1), key)
        }
    })

    //spec(帳本R16): 色表取副本, 兩色共用; 不寫入傳入之陣列
    it('listL、listS取副本: 元素每次讀取回不同值者兩色仍取自第1次讀得之色表; 呼叫後改動傳入之陣列不影響已得之結果', function() {
        for (let key of ['listL', 'listS']) {
            let n = 0
            let list = Object.defineProperty([0], '0', {
                enumerable: true,
                configurable: true,
                get() {
                    n++
                    return n === 1 ? 0.45 : 0.95
                },
            })
            let ls = getLineSetting(1, { [key]: list })
            let expected = getLineSetting(1, { [key]: [0.45] })
            assert.deepEqual(ls, expected, key)
            assert.equal(n, 1, key)
            Object.defineProperty(list, '0', { value: 0.95 })
            assert.deepEqual(ls, expected, key)
            assert.notDeepEqual(getLineSetting(1, { [key]: list }), expected, `鑑別前提: 改動後之色表結果不同 ${key}`)
        }
    })

    it('opt非一般物件(陣列、字串、類別實例、Map、null)時線色與填滿色皆用預設色表', function() {
        class K {
            constructor() {
                this.listL = [0.5]
            }
        }
        let arr = Object.assign([], { listL: [0.5] })
        for (let opt of [null, undefined, 'abc', 5, arr, new K(), new Map([['listL', [0.5]]])]) {
            assert.deepEqual(getLineSetting(1, opt), getLineSetting(1))
        }
    })

    it('opt之某鍵讀取拋錯者該鍵用預設, 不拋錯', function() {
        let opt = {
            hueSliceNum: 12,
            get listL() {
                throw new Error('boom')
            },
        }
        assert.deepEqual(getLineSetting(1, opt), getLineSetting(1, { hueSliceNum: 12 }))
    })

    it('opt.opacity讀取拋錯者線色用預設透明度1, 填滿色仍為0.2, 不拋錯', function() {
        let opt = {
            hueSliceNum: 12,
            get opacity() {
                throw new Error('boom')
            },
        }
        let ls = getLineSetting(1, opt)
        assert.deepEqual(ls, getLineSetting(1, { hueSliceNum: 12 }))
        assert.deepEqual([alphaOf(ls.lineColor), alphaOf(ls.markerFacecolor)], [1, 0.2])
    })

    it('i無效時於讀取opt之前即拋錯: opt之各鍵(含debug、funLog)皆未被讀取', function() {
        let mk = () => {
            let ks = []
            let opt = {}
            for (let k of ['listL', 'listS', 'hueSliceNum', 'opacity', 'debug', 'funLog']) {
                Object.defineProperty(opt, k, {
                    enumerable: true,
                    get() {
                        ks.push(k)
                        return undefined
                    },
                })
            }
            return { ks, opt }
        }
        let bad = mk()
        assert.throws(() => getLineSetting(-1, bad.opt), { message: 'invalid i: must be a non-negative integer' })
        assert.deepEqual(bad.ks, [])
        //對照: i有效時各鍵確會被讀取
        let good = mk()
        getLineSetting(1, good.opt)
        assert.deepEqual([...good.ks].sort(), ['debug', 'funLog', 'hueSliceNum', 'listL', 'listS', 'opacity'])
    })

    it('不改寫傳入之opt(凍結者亦可用)', function() {
        let opt = Object.freeze({ listL: [0.5], opacity: 0.6 })
        let ls = getLineSetting(1, opt)
        assert.deepEqual(opt, { listL: [0.5], opacity: 0.6 })
        assert.equal(ls.lineColor, getColor(1, opt))
    })

})
