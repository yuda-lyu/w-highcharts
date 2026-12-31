import assert from 'assert/strict'
import getOptReader from 'wsemi/src/getOptReader.mjs'
import addIndicatorTextByChart from '../src/addIndicatorTextByChart.mjs'
import addPolylineByChart from '../src/addPolylineByChart.mjs'
import addRectCenterTextByChart from '../src/addRectCenterTextByChart.mjs'
import addRectTextByChart from '../src/addRectTextByChart.mjs'
import addTextByChart from '../src/addTextByChart.mjs'
import getAxisLimitByChart from '../src/getAxisLimitByChart.mjs'
import getConvertLocByChart from '../src/getConvertLocByChart.mjs'
import getLineSetting from '../src/getLineSetting.mjs'
import { fakeChart, enc } from './tools/fakeChart.mjs'


//spec(帳本R7; 輸入參數之檢測機制V11): opt之每個鍵於一次對外呼叫中只讀一次, 含把同一opt轉交多個子函數、或多次轉交同一子函數者; 各子函數所用之值皆為第1次讀得者


//F1, F2, 兩次讀取所得之警告輸出函數
let F1 = () => {}
let F2 = () => {}


//ROWS, [函數, 呼叫, 各鍵第1次讀得之值, 各鍵第2次起讀得之值]
//各鍵皆為該函數與其子函數所讀之全部選項(加debug與funLog); debug第1次為true, 使funLog亦被讀取
let LINE1 = { lineWidth: 3, lineColor: 'red', lineStyle: 'Dash', zIndex: 5, debug: true, funLog: F1 }
let LINE2 = { lineWidth: 9, lineColor: 'blue', lineStyle: 'Dot', zIndex: 8, debug: false, funLog: F2 }
let TEXT1 = { fontSize: 14, textAlign: 'left', zIndex: 5, style: { color: 'red' }, attr: { a: 1 }, debug: true, funLog: F1 }
let TEXT2 = { fontSize: 20, textAlign: 'right', zIndex: 8, style: { color: 'blue' }, attr: { a: 2 }, debug: false, funLog: F2 }
let RECT1 = { edgeWidth: 3, edgeColor: 'red', faceColor: 'pink', radius: 4, ...TEXT1 }
let RECT2 = { edgeWidth: 9, edgeColor: 'blue', faceColor: 'gray', radius: 6, ...TEXT2 }
let LIM1 = (lims) => ({ ...lims, xLimMax: 100 })
let LIM2 = (lims) => ({ ...lims, xLimMax: 200 })
let two = () => fakeChart({ xAxis: [{ min: 0, max: 10 }, { min: 0, max: 20 }], yAxis: [{ min: 0, max: 10 }, { min: 0, max: 20 }] })
let draw = (f) => (opt) => {
    let c = fakeChart()
    f(c, opt)
    return enc(c.rec)
}
let ROWS = [
    ['addPolylineByChart(3段)', draw((c, opt) => addPolylineByChart(c, [[0, 0], [10, 0], [20, 0], [30, 0]], opt)), LINE1, LINE2],
    ['addRectTextByChart', draw((c, opt) => addRectTextByChart(c, [10, 20], [30, 40], 't', opt)), RECT1, RECT2],
    ['addRectCenterTextByChart', draw((c, opt) => addRectCenterTextByChart(c, [10, 20], [30, 40], 't', opt)), RECT1, RECT2],
    ['addIndicatorTextByChart', draw((c, opt) => addIndicatorTextByChart(c, [[1, 2], [3, 4]], [5, 6], [7, 8], 't', opt)), { ...LINE1, circleColor: 'red', connAlign: 'right', shiftLen: 7, circleSize: 3, ...TEXT1 }, { ...LINE2, circleColor: 'blue', connAlign: 'left', shiftLen: 9, circleSize: 5, ...TEXT2 }],
    ['getLineSetting', (opt) => getLineSetting(1, opt), { listL: [0.5], listS: [0.8], hueSliceNum: 12, opacity: 0.6, debug: true, funLog: F1 }, { listL: [0.9], listS: [0.1], hueSliceNum: 3, opacity: 1, debug: false, funLog: F2 }],
    ['getConvertLocByChart', (opt) => {
        let { lims, cvp } = getConvertLocByChart(two(), opt)
        return { lims, p: cvp([5, 5]) }
    }, { indXAxis: 1, indYAxis: 1, cvLim: LIM1, debug: true, funLog: F1 }, { indXAxis: 0, indYAxis: 0, cvLim: LIM2, debug: false, funLog: F2 }],
]


//TEXTS, 含文字之函數: [函數, 呼叫, 給-1即警告之鍵(先於style與attr之讀取)]
let TEXTS = [
    ['addRectTextByChart', (c, opt) => addRectTextByChart(c, [10, 20], [30, 40], 't', opt), 'edgeWidth'],
    ['addRectCenterTextByChart', (c, opt) => addRectCenterTextByChart(c, [10, 20], [30, 40], 't', opt), 'edgeWidth'],
    ['addIndicatorTextByChart', (c, opt) => addIndicatorTextByChart(c, [[1, 2]], [5, 6], [7, 8], 't', opt), 'lineWidth'],
    ['addTextByChart', (c, opt) => addTextByChart(c, [1, 2], 't', opt), 'fontSize'],
]


//flakyOpt, 各鍵第1次讀得v1之值、第2次起讀得v2之值之設定物件, 並計各鍵之讀取次數
let flakyOpt = (v1, v2) => {
    let n = {}
    let opt = {}
    for (let k of Object.keys(v1)) {
        n[k] = 0
        Object.defineProperty(opt, k, {
            enumerable: true,
            get() {
                n[k]++
                return n[k] === 1 ? v1[k] : v2[k]
            },
        })
    }
    return { opt, n }
}


describe('unit-optOnce: opt之每個鍵於一次呼叫中只讀一次', function() {

    for (let [name, call, v1, v2] of ROWS) {

        it(`${name}: 各鍵(含debug、funLog)恰讀一次, 結果全依第1次讀得之值`, function() {
            let expected = call({ ...v1 })
            assert.notDeepEqual(expected, call({ ...v2 }), '鑑別前提: 兩組值之結果不同')
            let { opt, n } = flakyOpt(v1, v2)
            let r = call(opt)
            assert.deepEqual(n, Object.fromEntries(Object.keys(v1).map((k) => [k, 1])))
            assert.deepEqual(r, expected)
        })

    }

    it('addPolylineByChart: 少於2點而不畫者不讀opt', function() {
        for (let ps of [[], [[1, 2]]]) {
            let { opt, n } = flakyOpt(LINE1, LINE2)
            addPolylineByChart(fakeChart(), ps, opt)
            assert.ok(Object.values(n).every((v) => v === 0), JSON.stringify(n))
        }
    })

    it('警告回呼(funLog)於呼叫中改寫opt者, 不影響同一次呼叫中其後畫出之元素', function() {
        let mk = (more) => {
            let called = 0
            let opt = {
                debug: true,
                zIndex: 1,
                ...more,
                funLog() {
                    called++
                    Object.assign(opt, { lineStyle: 'Dash', lineColor: 'red', zIndex: 9, fontSize: 30 })
                },
            }
            return { opt, called: () => called }
        }
        for (let [name, f, bad] of [
            ['addPolylineByChart', (c, opt) => addPolylineByChart(c, [[0, 0], [10, 0], [20, 0]], opt), 'lineWidth'],
            ['addRectTextByChart', (c, opt) => addRectTextByChart(c, [10, 20], [30, 40], 't', opt), 'edgeWidth'],
            ['addRectCenterTextByChart', (c, opt) => addRectCenterTextByChart(c, [10, 20], [30, 40], 't', opt), 'edgeWidth'],
        ]) {
            let base = fakeChart()
            f(base, { zIndex: 1 })
            let c = fakeChart()
            let { opt, called } = mk({ [bad]: -1 })
            getOptReader.resetWarned() //同一標籤與鍵之警告每行程一次, 不重設則其後之函數不會呼叫funLog
            f(c, opt)
            assert.ok(called() > 0, `前提: ${name}之funLog須被呼叫`)
            assert.deepEqual(enc(c.rec), enc(base.rec), name)
        }
    })

    //spec(帳本R7): 交給下層函數之設定於讀取任何會警告之鍵之前取得, 故回呼中新增、刪除、改寫之鍵不影響下層
    it('addIndicatorTextByChart: 警告回呼(funLog)中新增、刪除、改寫opt之鍵者, 文字與各元素之層級仍依呼叫當下之opt', function() {
        let call = (opt) => {
            let c = fakeChart()
            addIndicatorTextByChart(c, [[1, 2], [3, 4]], [5, 6], [7, 8], 't', opt)
            return enc(c.rec)
        }
        let vals = { zIndex: 5, textAlign: 'left', lineColor: 'red', style: { color: 'red' } }
        let called = 0
        let opt = {
            ...vals,
            lineWidth: -1, //最先讀取之鍵, 其警告先於其餘各鍵之讀取
            debug: true,
            funLog() {
                called++
                delete opt.zIndex
                delete opt.textAlign
                Object.assign(opt, { fontSize: 30, attr: { a: 1 }, lineColor: 'blue', style: { color: 'blue' } })
            },
        }
        getOptReader.resetWarned()
        let r = call(opt)
        assert.ok(called > 0, '前提: funLog須被呼叫')
        assert.deepEqual(r, call(vals))
        assert.notDeepEqual(r, call({ textAlign: 'center', fontSize: 30, lineColor: 'blue' }), '鑑別前提: 改寫後之設定結果不同')
    })

    it('addIndicatorTextByChart: 呼叫時未給zIndex而於警告回呼中新增者, 全部元素皆不帶層級', function() {
        let called = 0
        let opt = {
            lineWidth: -1,
            debug: true,
            funLog() {
                called++
                opt.zIndex = 9
            },
        }
        let c = fakeChart()
        getOptReader.resetWarned()
        addIndicatorTextByChart(c, [[1, 2]], [5, 6], [7, 8], 't', opt)
        assert.ok(called > 0, '前提: funLog須被呼叫')
        let rs = c.rec.filter((r) => r.op === 'attr')
        assert.deepEqual(rs.map((r) => [r.kind, r.args[0].zIndex]), [['path', undefined], ['path', undefined], ['circle', undefined], ['g', undefined], ['text', undefined]])
    })

    it('getConvertLocByChart: 警告回呼(funLog)中新增、刪除、改寫cvLim者, 仍依呼叫當下之opt', function() {
        let run = (more, change) => {
            let called = 0
            let opt = {
                ...more,
                indXAxis: -1, //最先讀取之鍵, 其警告先於cvLim之讀取
                debug: true,
                funLog() {
                    called++
                    change(opt)
                },
            }
            getOptReader.resetWarned()
            let { lims } = getConvertLocByChart(two(), opt)
            assert.ok(called > 0, '前提: funLog須被呼叫')
            return lims
        }
        let lims0 = { xLimMin: 0, xLimMax: 10, yLimMin: 0, yLimMax: 10 }
        assert.deepEqual(run({}, (opt) => {
            opt.cvLim = LIM2
        }), lims0, '新增')
        assert.deepEqual(run({ cvLim: LIM1 }, (opt) => {
            delete opt.cvLim
        }), { ...lims0, xLimMax: 100 }, '刪除')
        assert.deepEqual(run({ cvLim: LIM1 }, (opt) => {
            opt.cvLim = LIM2
        }), { ...lims0, xLimMax: 100 }, '改寫')
    })

    it('getAxisLimitByChart不讀非其選項之鍵(如cvLim); getConvertLocByChart於圖無軸時不讀opt之任何鍵', function() {
        let vals = { indXAxis: 1, indYAxis: 1, cvLim: LIM1, debug: false, funLog: F1 }
        let { opt, n } = flakyOpt(vals, vals)
        getAxisLimitByChart(two(), opt)
        assert.deepEqual(n, { indXAxis: 1, indYAxis: 1, cvLim: 0, debug: 1, funLog: 0 })
        let bad = flakyOpt(vals, vals)
        assert.throws(() => getConvertLocByChart(fakeChart({ yAxis: [] }), bad.opt), { message: 'invalid chart.yAxis: must be a non-empty array' })
        assert.deepEqual(bad.n, { indXAxis: 0, indYAxis: 0, cvLim: 0, debug: 0, funLog: 0 })
    })

    it('opt之某鍵讀取拋錯者該鍵用預設(經轉交之子函數亦同), 不拋錯, 其餘鍵照用; 該鍵只讀一次, 各子函數各警告一則', function() {
        for (let [name, f] of TEXTS.slice(0, 2)) {
            let n = 0
            let msgs = []
            let c = fakeChart()
            getOptReader.resetWarned()
            f(c, {
                edgeColor: 'red',
                get zIndex() {
                    n++
                    throw new Error('boom')
                },
                debug: true,
                funLog: (msg) => msgs.push(msg),
            })
            let base = fakeChart()
            f(base, { edgeColor: 'red' })
            assert.deepEqual(enc(c.rec), enc(base.rec), name)
            assert.equal(n, 1, `${name}: 讀取次數`)
            assert.deepEqual(msgs.map((m) => /^\[w-highcharts (\w+)\] invalid (opt\.\w+):/.exec(m).slice(1)), [['addRectByChart', 'opt.zIndex'], ['addTextByChart', 'opt.zIndex']], name)
        }
    })

    //spec(帳本R7): style與attr之內容亦為呼叫當下者, 其後之警告回呼就地改寫、新增、刪除其鍵者不影響
    it('style、attr之內容於警告回呼(funLog)中被就地改寫者, 文字仍依呼叫當下之內容; 傳入之物件不被改動', function() {
        for (let [name, f, bad] of TEXTS) {
            for (let key of ['style', 'attr']) {
                let called = 0
                let v0 = () => ({ color: 'red', opacity: 0.5 })
                let obj = v0()
                let c = fakeChart()
                getOptReader.resetWarned()
                f(c, {
                    [key]: obj,
                    [bad]: -1,
                    debug: true,
                    funLog() {
                        called++
                        obj.color = 'blue'
                        obj.more = 1
                        delete obj.opacity
                    },
                })
                assert.ok(called > 0, `前提: ${name}之funLog須被呼叫`)
                let base = fakeChart()
                f(base, { [key]: v0() })
                assert.deepEqual(enc(c.rec), enc(base.rec), `${name} ${key}`)

                //回呼清空內容者亦同, 不因此視為無效
                let obj2 = v0()
                let c2 = fakeChart()
                getOptReader.resetWarned()
                f(c2, {
                    [key]: obj2,
                    [bad]: -1,
                    debug: true,
                    funLog() {
                        delete obj2.color
                        delete obj2.opacity
                    },
                })
                assert.deepEqual(enc(c2.rec), enc(base.rec), `${name} ${key} 清空`)

                let frozen = Object.freeze(v0())
                let c3 = fakeChart()
                f(c3, { [key]: frozen })
                assert.deepEqual(enc(c3.rec), enc(base.rec), `${name} ${key} 凍結者照用`)
            }
        }
    })

    it('style、attr之各鍵只讀一次, 只取自有可列舉鍵(含Symbol鍵); 讀取拋錯者原樣拋出同一錯誤, 已畫出之元素與未含該鍵時相同', function() {
        let sy = Symbol('k')
        for (let [name, f] of TEXTS) {
            for (let key of ['style', 'attr']) {
                let n = 0
                let obj = Object.create({ inherited: 1 })
                Object.defineProperty(obj, 'hidden', { value: 1, enumerable: false })
                Object.defineProperty(obj, 'color', {
                    enumerable: true,
                    get() {
                        n++
                        return n === 1 ? 'red' : 'blue'
                    },
                })
                obj[sy] = 7
                let c = fakeChart()
                f(c, { [key]: obj })
                assert.equal(n, 1, `${name} ${key}: 讀取次數`)
                let got = c.rec.filter((r) => r.kind === 'text' && r.op === (key === 'style' ? 'css' : 'attr'))[0].args[0]
                assert.equal(got.color, 'red', name)
                assert.equal(got[sy], 7, name)
                assert.ok(!('hidden' in got) && !('inherited' in got), name)

                let e = new Error('boom')
                let c2 = fakeChart()
                assert.throws(() => f(c2, {
                    [key]: {
                        color: 'red',
                        get bad() {
                            throw e
                        },
                    },
                }), (err) => err === e, name)
                let base = fakeChart()
                f(base, {})
                assert.deepEqual(enc(c2.rec), enc(base.rec).slice(0, c2.rec.length), name)
                assert.ok(!c2.rec.some((r) => r.kind === 'g' || r.kind === 'text'), `${name}: 不留文字群組`)
                assert.equal(c2.rec.length > 0, name !== 'addTextByChart', `${name}: 矩形、線與圓之繪製不變`)
            }
        }
    })

})
