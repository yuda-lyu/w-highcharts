import assert from 'assert'
import renderNoDataByChart from '../src/renderNoDataByChart.mjs'
import addRectCenterTextByChart from '../src/addRectCenterTextByChart.mjs'
import { fakeChart, enc, attrOf, newOf } from './tools/fakeChart.mjs'


//spec(裁示2): 無資料框之位置取繪圖區中心(plotLeft+plotWidth/2, plotTop+plotHeight/2), 不經軸範圍換算; invXY與cvLim對它不再有任何作用
//spec(不得改變): 框與文字之尺寸、文字、顏色與zIndex不變
let SECRET = 'SECRET-12345'
let TEXT = '<tspan x="0" dy="-0.1rem">無有效資料</tspan><tspan x="0" dy="1.0rem" style="font-size:10pt;">No data</tspan>'
let OPT = { edgeColor: '#f26', faceColor: '#fff', zIndex: 10 }
let SIZE = { w: 100, h: 40 }


//expectAt, 於(cx, cy)以addRectCenterTextByChart畫出之完整記錄(該函數於有效輸入時之輸出另由unit-addByChart釘住)
let expectAt = (cx, cy, cfg = {}) => {
    let c = fakeChart(cfg)
    addRectCenterTextByChart(c, [cx, cy], SIZE, TEXT, OPT)
    return enc(c.rec)
}


//run, 回傳renderNoDataByChart之記錄
let run = (cfg = {}, opt) => {
    let c = fakeChart(cfg)
    if (opt === undefined) {
        renderNoDataByChart(c)
    }
    else {
        renderNoDataByChart(c, opt)
    }
    return enc(c.rec)
}


//pos, 自記錄取出框左上角與文字平移之數值(供容許浮點誤差之比對)
let pos = (c) => {
    let r = newOf(c, 'rect', 0)
    let m = /^translate\((.+),(.+)\)$/.exec(attrOf(c, 'g', 0).transform)
    assert.ok(m, '文字須以translate(x,y)定位')
    return { rx: r[0] + SIZE.w / 2, ry: r[1] + SIZE.h / 2, tx: Number(m[1]), ty: Number(m[2]) }
}


//near, 容許浮點誤差(相對1e-9)
let near = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(b))


//oldCenter, 改前之換算(獨立對照): 以第0軸之min與max(缺者為0)為範圍, 套用cvLim後取中點, 再依invXY換算為像素座標
let oldCenter = (c, opt = {}) => {
    let lims = {
        xLimMin: c.xAxis[0].min || 0,
        xLimMax: c.xAxis[0].max || 0,
        yLimMin: c.yAxis[0].min || 0,
        yLimMax: c.yAxis[0].max || 0,
    }
    if (typeof opt.cvLim === 'function') {
        lims = opt.cvLim(lims)
    }
    let xmean = (lims.xLimMin + lims.xLimMax) / 2
    let ymean = (lims.yLimMin + lims.yLimMax) / 2
    let xr = (xmean - lims.xLimMin) / (lims.xLimMax - lims.xLimMin)
    let yr = (ymean - lims.yLimMin) / (lims.yLimMax - lims.yLimMin)
    if (opt.invXY === true) {
        let t = xr
        xr = yr
        yr = t
    }
    return [xr * c.plotWidth + c.plotLeft, (1 - yr) * c.plotHeight + c.plotTop]
}


describe('unit-renderNoDataByChart', function() {

    it('框與文字畫在繪圖區中心, 尺寸100x40、文字、顏色與zIndex與改前相同(具體數值)', function() {
        //預設圖: plotLeft 50, plotTop 20, plotWidth 400, plotHeight 300 => 中心(250, 170)
        let c = fakeChart()
        renderNoDataByChart(c)
        assert.deepStrictEqual(newOf(c, 'rect', 0), [200, 150, 100, 40])
        assert.deepStrictEqual(enc(attrOf(c, 'rect', 0)), enc({ 'name': 'hcextra', 'fill': '#fff', 'stroke-width': 1, 'stroke': '#f26', 'r': 0, 'zIndex': 10 }))
        assert.strictEqual(attrOf(c, 'g', 0).transform, 'translate(250,170)')
        assert.strictEqual(attrOf(c, 'g', 0).zIndex, 10)
        assert.strictEqual(newOf(c, 'text', 0)[0], TEXT)
        assert.deepStrictEqual(enc(c.rec), expectAt(250, 170))
    })

    it('中心 = 繪圖區之左上角加半個寬高(多組不相等之尺寸與位置, 含小數與負值位置)', function() {
        let plots = [
            { plotLeft: 0, plotTop: 0, plotWidth: 200, plotHeight: 100 },
            { plotLeft: 13, plotTop: 7, plotWidth: 301, plotHeight: 97 },
            { plotLeft: 10.5, plotTop: 3.25, plotWidth: 99.5, plotHeight: 40.5 },
            { plotLeft: -20, plotTop: -30, plotWidth: 60, plotHeight: 80 },
            { plotLeft: 1000, plotTop: 2000, plotWidth: 5, plotHeight: 9 },
        ]
        for (let p of plots) {
            assert.deepStrictEqual(run(p), expectAt(p.plotLeft + p.plotWidth / 2, p.plotTop + p.plotHeight / 2, p), JSON.stringify(p))
        }
        //兩軸之位置互異, 取錯軸(把寬當高)者必不同
        let a = run({ plotLeft: 10, plotTop: 20, plotWidth: 300, plotHeight: 100 })
        let b = run({ plotLeft: 20, plotTop: 10, plotWidth: 100, plotHeight: 300 })
        assert.notDeepStrictEqual(a, b)
    })

    it('繪圖區寬或高為0(有限數字)時畫在左上角位置, 不拋錯', function() {
        assert.deepStrictEqual(run({ plotLeft: 30, plotTop: 40, plotWidth: 0, plotHeight: 0 }), expectAt(30, 40, { plotLeft: 30, plotTop: 40, plotWidth: 0, plotHeight: 0 }))
        assert.deepStrictEqual(run({ plotLeft: 30, plotTop: 40, plotWidth: 0, plotHeight: 20 }), expectAt(30, 50, { plotLeft: 30, plotTop: 40, plotWidth: 0, plotHeight: 20 }))
    })

    //spec(裁示2): 須證明軸有範圍時, 與改前之換算結果相同
    it('軸有範圍時, 位置與改前之換算(含invXY、cvLim)相同(容許浮點誤差)', function() {
        let ranges = [[0, 10], [-5, 5], [1000, 2000], [0.1, 0.7], [-0.001, 0.003], [10, 0], [1, 2], [1e6, 1e6 + 7], [-1e9, 1e9]]
        let plots = [
            { plotLeft: 50, plotTop: 20, plotWidth: 400, plotHeight: 300 },
            { plotLeft: 0, plotTop: 0, plotWidth: 100, plotHeight: 100 },
            { plotLeft: 13.5, plotTop: 7.25, plotWidth: 301, plotHeight: 97 },
        ]
        let opts = [
            undefined,
            {},
            { invXY: true },
            { invXY: false },
            { cvLim: (l) => ({ xLimMin: l.xLimMin - 1, xLimMax: l.xLimMax + 1, yLimMin: l.yLimMin * 2 - 3, yLimMax: l.yLimMax * 2 + 5 }) },
            { invXY: true, cvLim: (l) => ({ xLimMin: l.xLimMin - 4, xLimMax: l.xLimMax + 9, yLimMin: l.yLimMin * 3, yLimMax: l.yLimMax * 3 + 1 }) },
        ]
        let n = 0
        for (let [x0, x1] of ranges) {
            for (let [y0, y1] of ranges) {
                for (let p of plots) {
                    for (let opt of opts) {
                        let c = fakeChart({ ...p, xAxis: [{ min: x0, max: x1 }], yAxis: [{ min: y0, max: y1 }] })
                        if (opt === undefined) {
                            renderNoDataByChart(c)
                        }
                        else {
                            renderNoDataByChart(c, opt)
                        }
                        let [ox, oy] = oldCenter(c, opt)
                        let g = pos(c)
                        let tag = JSON.stringify({ x0, x1, y0, y1, p, invXY: opt && opt.invXY })
                        assert.ok(near(g.rx, ox) && near(g.ry, oy) && near(g.tx, ox) && near(g.ty, oy), `${tag}: got (${g.tx}, ${g.ty}) rect(${g.rx}, ${g.ry}) old(${ox}, ${oy})`)
                        n++
                    }
                }
            }
        }
        assert.ok(n === ranges.length * ranges.length * plots.length * opts.length && n > 1000, '須實際比對全部組合')
    })

    //spec(裁示2): 改前於空圖(軸無範圍)時畫在[-50,-20]而不在繪圖區內, 此為缺陷之來源
    it('空圖(軸無min與max、範圍為0、或軸缺漏)時仍畫在繪圖區中心', function() {
        let want = expectAt(250, 170)
        let axes = [
            { xAxis: [{}], yAxis: [{}] },
            { xAxis: [{ min: null, max: null }], yAxis: [{ min: undefined, max: undefined }] },
            { xAxis: [{ min: 5, max: 5 }], yAxis: [{ min: 0, max: 0 }] },
            { xAxis: [{ min: NaN, max: Infinity }], yAxis: [{ min: -Infinity, max: NaN }] },
            { xAxis: [{ min: 0, max: 10 }], yAxis: [{}] },
            { xAxis: [], yAxis: [] },
            { xAxis: undefined, yAxis: undefined },
        ]
        for (let a of axes) {
            assert.deepStrictEqual(run(a), want, JSON.stringify(a))
            assert.deepStrictEqual(run(a, { invXY: true }), want, `invXY ${JSON.stringify(a)}`)
        }
    })

    it('invXY與cvLim對位置不再有作用: 任何值皆畫在同一處, cvLim不被呼叫、不論其回傳或拋錯', function() {
        let want = run()
        let called = 0
        let opts = [
            { invXY: true },
            { invXY: false },
            { invXY: 'true' },
            { invXY: 1 },
            {
                cvLim: () => {
                    called++; return { xLimMin: 0, xLimMax: 1, yLimMin: 0, yLimMax: 1 }
                }
            },
            {
                cvLim: () => {
                    called++; return null
                }
            },
            {
                cvLim: () => {
                    called++; throw new Error(SECRET)
                }
            },
            {
                invXY: true,
                cvLim: () => {
                    called++; return 'abc'
                }
            },
            { indXAxis: 5, indYAxis: 9 },
            { indXAxis: '1', indYAxis: -2 },
        ]
        for (let opt of opts) {
            assert.deepStrictEqual(run({}, opt), want, Object.keys(opt).join(','))
        }
        assert.strictEqual(called, 0, 'cvLim不應被呼叫')
    })

    it('opt為undefined、null、陣列、字串或數字時不影響畫出之結果', function() {
        let want = run()
        for (let opt of [null, [], 'abc', 5, true, [1, 2], () => 1]) {
            assert.deepStrictEqual(run({}, opt), want, String(typeof opt))
        }
    })

    it('inverted圖(chart.inverted為true)亦畫在繪圖區中心', function() {
        assert.deepStrictEqual(run({ inverted: true }), expectAt(250, 170))
        assert.deepStrictEqual(run({ inverted: true, xAxis: [{}], yAxis: [{}] }, { invXY: true }), expectAt(250, 170))
    })

    it('繪圖區尺寸未定或無效(含圖物件本身無效)時拋固定詞彙之錯誤, 且一個renderer呼叫都不發出', function() {
        let MSG = 'invalid chart: must have a valid plot area'
        for (let k of ['plotLeft', 'plotTop', 'plotWidth', 'plotHeight']) {
            for (let v of [undefined, null, NaN, Infinity, -Infinity, 'abc', '10', true, {}, [], SECRET]) {
                let c = fakeChart({ [k]: v })
                assert.throws(() => renderNoDataByChart(c), (err) => {
                    assert.ok(err instanceof Error)
                    assert.ok(err.message === MSG, `${k}=${typeof v}`)
                    assert.ok(!err.message.includes(SECRET), '訊息不得回顯輸入值')
                    return true
                })
                assert.strictEqual(c.rec.length, 0, `${k}: 拋錯前不得已畫出任何元素`)
            }
        }
        let rv = Proxy.revocable({}, {})
        rv.revoke()
        let fn = Object.assign(() => {}, { plotLeft: 0, plotTop: 0, plotWidth: 100, plotHeight: 100 }) //函數即使帶有繪圖區屬性亦非圖物件
        for (let c of [undefined, null, 5, 'abc', true, {}, [], fn, rv.proxy, 10n, Symbol('s')]) {
            assert.throws(() => renderNoDataByChart(c), (err) => err.message === MSG, String(typeof c))
        }
    })

    it('繪圖區寬或高為負、或左上角與半個寬高相加溢位時拋同一固定詞彙之錯誤, 且一個renderer呼叫都不發出; 寬高為0與-0可', function() {
        let MSG = 'invalid chart: must have a valid plot area'
        let bads = [
            { plotWidth: -1 },
            { plotHeight: -1 },
            { plotWidth: -200, plotHeight: -100 },
            { plotWidth: -Number.MIN_VALUE },
            { plotHeight: -Number.MAX_VALUE },
            { plotLeft: 1.5e308, plotWidth: 1e308 }, //左上角與半個寬度各自有限, 相加溢位
            { plotTop: 1.5e308, plotHeight: 1e308 },
        ]
        for (let p of bads) {
            let c = fakeChart(p)
            assert.throws(() => renderNoDataByChart(c), (err) => {
                assert.ok(err instanceof Error)
                assert.strictEqual(err.message, MSG, JSON.stringify(p))
                return true
            })
            assert.strictEqual(c.rec.length, 0, `${JSON.stringify(p)}: 拋錯前不得已畫出任何元素`)
        }
        for (let p of [{ plotWidth: 0 }, { plotHeight: 0 }, { plotWidth: -0, plotHeight: -0 }]) {
            let c = fakeChart(p)
            renderNoDataByChart(c)
            assert.ok(c.rec.length > 0, `${JSON.stringify(p)}: 寬高為0(含-0)可畫`)
        }
    })

    //spec(帳本R18): 同一圖同時只有一組提示框; 回傳{ remove }供移除, 圖已銷毀時不拋錯
    describe('重複呼叫與移除', function() {

        //mkLive, 記錄仍在圖上之元素(加入時列入, destroy時移出)與動作次序之圖物件; onDestroy可使元素之移除拋錯
        let mkLive = (cfg = {}, onDestroy = () => {}) => {
            let live = []
            let ops = []
            let mkEl = (kind) => {
                let o = {
                    kind,
                    attr: () => o,
                    css: () => o,
                    add: (g) => {
                        ops.push(`add ${kind}`)
                        live.push({ o, g })
                        return o
                    },
                    destroy: () => {
                        ops.push(`destroy ${kind}`)
                        onDestroy(kind)
                        live = live.filter((v) => v.o !== o && v.g !== o) //移除群組者其內之文字隨之移除
                    },
                }
                return o
            }
            class Ren {
                make(kind) {
                    return mkEl(kind)
                }

                rect() {
                    return this.make('rect')
                }

                g() {
                    return this.make('g')
                }

                text() {
                    return this.make('text')
                }
            }
            let chart = { ...fakeChart(), renderer: new Ren(), ...cfg }
            return { chart, ops, kinds: () => live.map((v) => v.o.kind) }
        }
        let ONE = ['rect', 'g', 'text']
        let ADD = ['add rect', 'add g', 'add text']
        let DEL = ['destroy rect', 'destroy g']

        it('同一圖重複呼叫(如於重繪時)者只留最後一組: 先移除前一次所加之元素再加', function() {
            let { chart, ops, kinds } = mkLive()
            renderNoDataByChart(chart)
            assert.deepStrictEqual(ops, ADD)
            renderNoDataByChart(chart)
            assert.deepStrictEqual(ops, [...ADD, ...DEL, ...ADD])
            for (let k = 0; k < 5; k++) {
                renderNoDataByChart(chart)
            }
            assert.deepStrictEqual(kinds(), ONE)
        })

        it('重複呼叫時依當下之繪圖區重新定位', function() {
            let c = fakeChart()
            renderNoDataByChart(c)
            c.plotWidth = 200
            renderNoDataByChart(c)
            assert.deepStrictEqual(newOf(c, 'rect', 0), [200, 150, 100, 40])
            assert.deepStrictEqual(newOf(c, 'rect', 1), [100, 150, 100, 40])
        })

        it('回傳物件之remove移除該圖目前之提示框; 重複移除不動作; 移除後可再畫', function() {
            let { chart, ops, kinds } = mkLive()
            let r = renderNoDataByChart(chart)
            assert.deepStrictEqual(Object.keys(r), ['remove'])
            assert.strictEqual(r.remove(), undefined)
            assert.deepStrictEqual(kinds(), [])
            r.remove()
            assert.deepStrictEqual(ops, [...ADD, ...DEL], '每個元素只移除一次')
            renderNoDataByChart(chart)
            assert.deepStrictEqual(kinds(), ONE)
            r.remove()
            assert.deepStrictEqual(kinds(), [], '先前取得者亦移除其後再次呼叫所畫之提示框')
        })

        it('各圖互不影響', function() {
            let a = mkLive()
            let b = mkLive()
            let ra = renderNoDataByChart(a.chart)
            renderNoDataByChart(b.chart)
            renderNoDataByChart(a.chart)
            assert.deepStrictEqual([a.kinds(), b.kinds()], [ONE, ONE])
            ra.remove()
            assert.deepStrictEqual([a.kinds(), b.kinds()], [[], ONE])
        })

        it('元素之移除拋錯(如圖已銷毀)者remove與再次呼叫皆不拋錯, 且其餘元素照移除', function() {
            let boom = (kind) => {
                if (kind === 'rect') {
                    throw new Error('destroyed')
                }
            }
            let a = mkLive({}, boom)
            renderNoDataByChart(a.chart).remove()
            assert.deepStrictEqual(a.ops, [...ADD, ...DEL])
            assert.deepStrictEqual(a.kinds(), ['rect'], '前提: 矩形之移除確已拋錯')
            let b = mkLive({}, boom)
            renderNoDataByChart(b.chart)
            renderNoDataByChart(b.chart)
            assert.deepStrictEqual(b.ops, [...ADD, ...DEL, ...ADD])
        })

        it('圖銷毀後(各屬性已刪除)remove不拋錯; 於已銷毀之圖上再畫則同繪圖區無效而拋固定詞彙之錯誤', function() {
            let { chart, kinds } = mkLive()
            let r = renderNoDataByChart(chart)
            for (let k of Object.keys(chart)) {
                delete chart[k]
            }
            assert.throws(() => renderNoDataByChart(chart), { message: 'invalid chart: must have a valid plot area' })
            r.remove()
            assert.deepStrictEqual(kinds(), [])
        })

        it('再次呼叫時圖無效(繪圖區無效、renderer無效)者拋錯, 且不移除已有之提示框', function() {
            for (let [key, v, msg] of [
                ['plotWidth', NaN, 'invalid chart: must have a valid plot area'],
                ['plotLeft', 1.79e308, 'invalid chart: must have a valid plot area'],
                ['renderer', null, 'invalid chart: must have a valid renderer'],
            ]) {
                let { chart, kinds, ops } = mkLive()
                renderNoDataByChart(chart)
                chart[key] = v
                if (key === 'plotLeft') {
                    chart.plotWidth = 1.79e308
                }
                assert.throws(() => renderNoDataByChart(chart), { message: msg }, key)
                assert.deepStrictEqual(kinds(), ONE, key)
                assert.deepStrictEqual(ops, ADD, key)
            }
        })

        it('繪製途中拋錯者原樣向外拋, 其已加入之元素於下次呼叫時移除', function() {
            let { chart, kinds } = mkLive()
            let e = new Error('text failed')
            chart.renderer.text = () => {
                throw e
            }
            assert.throws(() => renderNoDataByChart(chart), (err) => err === e)
            assert.deepStrictEqual(kinds(), ['rect'])
            delete chart.renderer.text
            renderNoDataByChart(chart)
            assert.deepStrictEqual(kinds(), ONE)
        })

        //spec(帳本R18): 每個元素只銷毀一次, 含繪製途中拋錯而由addTextByChart自行移除之群組
        it('繪製途中拋錯者, 其後再次呼叫與remove對每個元素各只銷毀一次', function() {
            let boom = () => {
                throw new Error('failed')
            }
            for (let [name, mod, first] of [
                ['文字', (ren) => {
                    ren.text = boom
                }, ['add rect', 'add g', 'destroy g']],
                ['群組之加入', (ren) => {
                    ren.g = () => ({ add: boom, destroy: () => ren.ops.push('destroy g') })
                }, ['add rect', 'destroy g']],
                ['群組之建立', (ren) => {
                    ren.g = boom
                }, ['add rect']],
            ]) {
                let { chart, ops, kinds } = mkLive()
                let ren = chart.renderer
                ren.ops = ops
                mod(ren)
                assert.throws(() => renderNoDataByChart(chart), { message: 'failed' }, name)
                assert.deepStrictEqual(ops, first, name)
                delete ren.text
                delete ren.g
                let r = renderNoDataByChart(chart)
                assert.deepStrictEqual(ops, [...first, 'destroy rect', ...ADD], name)
                r.remove()
                assert.deepStrictEqual(ops, [...first, 'destroy rect', ...ADD, ...DEL], name)
                assert.deepStrictEqual(kinds(), [], name)
            }
        })

        it('chart.renderer於一次呼叫中只讀一次; 繪圖區與renderer皆無效時先報繪圖區', function() {
            let { chart, kinds } = mkLive()
            let ren = chart.renderer
            let n = 0
            Object.defineProperty(chart, 'renderer', {
                get() {
                    n++
                    return n === 1 ? ren : null
                },
            })
            renderNoDataByChart(chart)
            assert.strictEqual(n, 1)
            assert.deepStrictEqual(kinds(), ONE)
            assert.throws(() => renderNoDataByChart(fakeChart({ renderer: null, plotLeft: NaN })), { message: 'invalid chart: must have a valid plot area' })
        })

    })

    it('不輸出任何console訊息(含無效輸入、opt內之無效值)', function() {
        let logs = []
        let ori = {}
        for (let k of ['log', 'warn', 'error', 'info', 'debug']) {
            ori[k] = console[k]
            console[k] = (...a) => logs.push([k, ...a])
        }
        try {
            renderNoDataByChart(fakeChart(), { invXY: SECRET, cvLim: SECRET })
            renderNoDataByChart(fakeChart({ xAxis: [{}], yAxis: [{}] }))
            assert.throws(() => renderNoDataByChart(fakeChart({ plotLeft: SECRET })))
        }
        finally {
            for (let k of Object.keys(ori)) {
                console[k] = ori[k]
            }
        }
        assert.deepStrictEqual(logs, [])
    })

})
