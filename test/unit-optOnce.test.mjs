import assert from 'assert/strict'
import getOptReader from 'wsemi/src/getOptReader.mjs'
import addIndicatorTextByChart from '../src/addIndicatorTextByChart.mjs'
import addPolylineByChart from '../src/addPolylineByChart.mjs'
import addRectCenterTextByChart from '../src/addRectCenterTextByChart.mjs'
import addRectTextByChart from '../src/addRectTextByChart.mjs'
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

    it('opt之某鍵讀取拋錯者該鍵用預設(經轉交之子函數亦同), 不拋錯, 其餘鍵照用', function() {
        let c = fakeChart()
        addRectTextByChart(c, [10, 20], [30, 40], 't', {
            edgeColor: 'red',
            get zIndex() {
                throw new Error('boom')
            },
        })
        let base = fakeChart()
        addRectTextByChart(base, [10, 20], [30, 40], 't', { edgeColor: 'red' })
        assert.deepEqual(enc(c.rec), enc(base.rec))
    })

})
