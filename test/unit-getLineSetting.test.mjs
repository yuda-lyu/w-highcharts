import assert from 'assert/strict'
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
