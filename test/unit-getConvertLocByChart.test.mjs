import assert from 'assert'
import { spawnSync } from 'child_process'
import { fileURLToPath } from 'url'
import getOptReader from 'wsemi/src/getOptReader.mjs'
import getAxisLimitByChart from '../src/getAxisLimitByChart.mjs'
import getConvertLocByChart from '../src/getConvertLocByChart.mjs'


//繪圖區100x100、兩軸範圍[1,2]之圖物件替身
let mk = (o = {}) => ({ plotLeft: 0, plotTop: 0, plotWidth: 100, plotHeight: 100, xAxis: [{ min: 1, max: 2 }], yAxis: [{ min: 1, max: 2 }], ...o })
let chart = mk()
let SECRET = 'SECRET-12345'


//withConsoleSpy, 執行f並回傳其間之console輸出記錄
let withConsoleSpy = (f) => {
    let logs = []
    let ori = {}
    for (let k of ['log', 'warn', 'error', 'info', 'debug']) {
        ori[k] = console[k]
        console[k] = (...a) => logs.push([k, ...a])
    }
    try {
        f()
    }
    finally {
        for (let k of Object.keys(ori)) {
            console[k] = ori[k]
        }
    }
    return logs
}


//opt.cvLim為使用端轉換座標範圍之函數; 非函數者略過, 沿用圖之軸範圍
describe('unit-getConvertLocByChart', function() {

    it('cvLim為函數時以圖之軸範圍呼叫之, 並以其回傳之範圍換算座標', function() {
        let got = null
        let cvLim = (lims) => {
            got = lims
            return { xLimMin: 0, xLimMax: 10, yLimMin: 0, yLimMax: 10 }
        }
        let r = getConvertLocByChart(chart, { cvLim })
        assert.deepStrictEqual(got, { xLimMin: 1, xLimMax: 2, yLimMin: 1, yLimMax: 2 })
        assert.deepStrictEqual(r.cvp([5, 5]), [50, 50])
    })

    it('cvLim未給或非函數時沿用圖之軸範圍', function() {
        for (let cvLim of [undefined, null, 'abc', { a: 1 }, 123]) {
            let r = getConvertLocByChart(chart, { cvLim })
            assert.deepStrictEqual(r.lims, { xLimMin: 1, xLimMax: 2, yLimMin: 1, yLimMax: 2 })
            assert.deepStrictEqual(r.cvp([1.5, 1.5]), [50, 50])
        }
    })

    //spec(裁示4): cvLim之回傳值須為含四個有限數字之物件, 否則拋固定詞彙之錯誤(了結帳本R4之待裁示)
    describe('cvLim之回傳值須為含四個有限數字之物件', function() {

        let MSG = 'invalid opt.cvLim: must be a function returning an object of valid numbers xLimMin, xLimMax, yLimMin and yLimMax'
        let good = { xLimMin: 0, xLimMax: 10, yLimMin: 0, yLimMax: 10 }

        it('回傳不合格者拋固定詞彙之錯誤(未回傳、null、非物件、缺欄位、非有限數字、陣列、函數、Promise)', function() {
            let bads = [
                undefined, null, 5, 'abc', true, [], [0, 10, 0, 10], () => good,
                {},
                { xLimMin: 0, xLimMax: 10, yLimMin: 0 },
                { xLimMin: 0, xLimMax: 10, yLimMax: 10 },
                { xLimMin: 0, yLimMin: 0, yLimMax: 10 },
                { xLimMax: 10, yLimMin: 0, yLimMax: 10 },
                { ...good, xLimMin: NaN },
                { ...good, xLimMax: Infinity },
                { ...good, yLimMin: -Infinity },
                { ...good, yLimMax: null },
                { ...good, yLimMax: undefined },
                { ...good, xLimMin: '0x10' },
                { ...good, xLimMin: 'abc' },
                { ...good, xLimMin: '' },
                { ...good, xLimMin: true },
                { ...good, xLimMin: SECRET },
                { ...good, xLimMin: 10n },
                { ...good, xLimMin: Symbol('s') },
                { ...good, xLimMin: Object(5) },
                { ...good, xLimMin: '1_000' },
                Promise.resolve(good),
                Object.assign(() => good, good), //函數即使帶有四個欄位亦非物件
            ]
            for (let r of bads) {
                assert.throws(() => getConvertLocByChart(chart, { cvLim: () => r }), (err) => {
                    assert.strictEqual(err.message, MSG)
                    assert.ok(!err.message.includes(SECRET))
                    return true
                })
            }
        })

        it('async函數、async generator函數、generator函數之回傳(Promise或迭代器)皆被擋下', function() {
            let fs = [
                async () => good,
                async function* () {
                    yield good
                },
                function* () {
                    yield good
                },
            ]
            for (let cvLim of fs) {
                assert.throws(() => getConvertLocByChart(chart, { cvLim }), (err) => err.message === MSG)
            }
        })

        //spec(帳本R4): 回傳Promise者拋固定詞彙之錯誤, 且該Promise其後拒絕時不留下未處理之拒絕(Node預設會使行程結束)
        it('回傳Promise而其拒絕(當下或其後)者: 同步拋固定詞彙之錯誤, 不留下未處理之拒絕, 不呼叫一般thenable之then', function() {
            let r = spawnSync(process.execPath, [fileURLToPath(new URL('./tools/cvLimRejectRunner.mjs', import.meta.url))], {
                encoding: 'utf8',
                windowsHide: true,
                timeout: 60000,
            })
            assert.strictEqual(r.status, 0, r.stderr)
            let { results, seen, thenCalls } = JSON.parse(r.stdout)
            assert.deepStrictEqual(results, [
                ['async', MSG, null],
                ['later', MSG, null],
                ['sub', MSG, null],
                ['realm', MSG, null],
                ['resolved', MSG, null],
                ['withLims', null, { xLimMin: 1, xLimMax: 2, yLimMin: 3, yLimMax: 4 }],
                ['thenable', MSG, null],
            ])
            assert.deepStrictEqual(seen, ['control'], '僅對照之拒絕未處理')
            assert.strictEqual(thenCalls, 0)
        })

        it('已撤銷之函數Proxy被呼叫時拋錯(不再靜默略過)', function() {
            let { proxy, revoke } = Proxy.revocable(() => good, {})
            revoke()
            assert.throws(() => getConvertLocByChart(chart, { cvLim: proxy }), TypeError)
        })

        it('cvLim自身拋出之錯誤原樣向外拋(不被改寫)', function() {
            let e = new Error('from user')
            assert.throws(() => getConvertLocByChart(chart, {
                cvLim: () => {
                    throw e
                }
            }), (err) => err === e)
        })

        it('合格之回傳: 字串型數字轉為數值, 多餘欄位忽略, lims為轉換後之四個數字', function() {
            let r = getConvertLocByChart(chart, { cvLim: () => ({ xLimMin: '0', xLimMax: ' 10 ', yLimMin: 0, yLimMax: '1e1', extra: 1 }) })
            assert.deepStrictEqual(r.lims, { xLimMin: 0, xLimMax: 10, yLimMin: 0, yLimMax: 10 })
            assert.deepStrictEqual(r.cvp([5, 5]), [50, 50])
        })

        it('範圍為0或反向(min大於max)之回傳可通過(有限數字即可); 換算時才依範圍檢查', function() {
            let r = getConvertLocByChart(chart, { cvLim: () => ({ xLimMin: 5, xLimMax: 5, yLimMin: 10, yLimMax: 0 }) })
            assert.deepStrictEqual(r.lims, { xLimMin: 5, xLimMax: 5, yLimMin: 10, yLimMax: 0 })
        })

    })

    describe('cvp: 換算(有效輸入之輸出與改前逐值相同)', function() {

        //改前之換算式(獨立對照): xr=(x-xmin)/(xmax-xmin), yr同; invXY時互換; xn=xr*rw+rl, yn=(1-yr)*rh+rt
        let ref = (c, p, invXY = false) => {
            let xmin = c.xAxis[0].min
            let xmax = c.xAxis[0].max
            let ymin = c.yAxis[0].min
            let ymax = c.yAxis[0].max
            let xr = (p[0] - xmin) / (xmax - xmin)
            let yr = (p[1] - ymin) / (ymax - ymin)
            if (invXY) {
                let t = xr
                xr = yr
                yr = t
            }
            return [xr * c.plotWidth + c.plotLeft, (1 - yr) * c.plotHeight + c.plotTop]
        }

        it('單點: 一般、零、負、小數、時間軸大數', function() {
            let cs = [
                mk({ plotLeft: 50, plotTop: 20, plotWidth: 400, plotHeight: 300, xAxis: [{ min: 0, max: 10 }], yAxis: [{ min: -5, max: 5 }] }),
                mk({ plotLeft: 3.5, plotTop: 7.25, plotWidth: 123.4, plotHeight: 56.7, xAxis: [{ min: 1.7e12, max: 1.8e12 }], yAxis: [{ min: 0.001, max: 0.002 }] }),
            ]
            let ps = [[0, 0], [5, 0], [0, -5], [-3, 2.5], [10, 5], [1.75e12, 0.0015], [1.7e12, 0.001]]
            for (let c of cs) {
                let { cvp } = getConvertLocByChart(c)
                for (let p of ps) {
                    assert.deepStrictEqual(cvp(p), ref(c, p), JSON.stringify(p))
                    assert.deepStrictEqual(cvp(p, true), ref(c, p, true), JSON.stringify(p))
                    assert.deepStrictEqual(cvp(p, false), ref(c, p, false), JSON.stringify(p))
                }
            }
        })

        it('多點(點陣列)逐點換算; 型別陣列可', function() {
            let c = mk({ plotLeft: 50, plotTop: 20, plotWidth: 400, plotHeight: 300, xAxis: [{ min: 0, max: 10 }], yAxis: [{ min: -5, max: 5 }] })
            let { cvp } = getConvertLocByChart(c)
            let ps = [[0, 0], [5, 1], [10, -5]]
            assert.deepStrictEqual(cvp(ps), ps.map((p) => ref(c, p)))
            assert.deepStrictEqual(cvp(ps, true), ps.map((p) => ref(c, p, true)))
            assert.deepStrictEqual(cvp([new Float64Array([5, 1]), new Float64Array([0, 0])]), [ref(c, [5, 1]), ref(c, [0, 0])])
            assert.deepStrictEqual(cvp(new Float64Array([5, 1])), ref(c, [5, 1]))
        })

        it('座標之字串型數字轉為數值後換算', function() {
            let c = mk({ xAxis: [{ min: 0, max: 10 }], yAxis: [{ min: 0, max: 10 }] })
            let { cvp } = getConvertLocByChart(c)
            assert.deepStrictEqual(cvp(['5', ' 5 ']), [50, 50])
            assert.deepStrictEqual(cvp([['0', 0], ['10', '1e1']]), [[0, 100], [100, 0]])
        })

        it('invXY僅布林true時互換; 其餘值(1、\'true\'、null)用預設false', function() {
            let c = mk({ xAxis: [{ min: 0, max: 10 }], yAxis: [{ min: 0, max: 20 }] })
            let { cvp } = getConvertLocByChart(c)
            assert.deepStrictEqual(cvp([2, 10], true), ref(c, [2, 10], true))
            assert.notDeepStrictEqual(cvp([2, 10], true), cvp([2, 10], false), '前提: 互換後結果不同')
            for (let v of [1, 'true', null, undefined, 'y', {}, 0, false]) {
                assert.deepStrictEqual(cvp([2, 10], v), cvp([2, 10], false), String(v))
            }
        })

    })

    //spec(帳本R8): 空陣列代表沒有任何點, 回傳空陣列, 不論軸有無範圍、繪圖區是否有效
    it('cvp: 空陣列(含空之型別陣列)回傳[]; 圖沒有範圍或繪圖區無效時亦同, 有點者仍拋錯', function() {
        for (let c of [chart, mk({ xAxis: [{}], yAxis: [{}] }), mk({ plotWidth: NaN })]) {
            let { cvp } = getConvertLocByChart(c)
            for (let p of [[], new Float64Array(0)]) {
                assert.deepStrictEqual(cvp(p), [])
                assert.deepStrictEqual(cvp(p, true), [])
            }
        }
        assert.throws(() => getConvertLocByChart(mk({ xAxis: [{}] })).cvp([1, 1]), { message: 'the x axis has no range' })
        assert.throws(() => getConvertLocByChart(chart).cvp([[]]), { message: 'invalid p[0][0]: must be a valid number' })
    })

    //spec(帳本R8): 換算對應到軸於呼叫當下兩界之像素(axis.toPixels), 不是整個繪圖區
    describe('cvp: 依軸實際之位置換算', function() {

        //Ax, 仿Highcharts之軸: pos與len為軸之起點與長度, pad為兩側留白(長條圖), log為對數軸(min、max為log10後之值)
        class Ax {
            constructor(o) {
                Object.assign(this, { min: 0, max: 10, pos: 50, len: 400, horiz: true, reversed: false, pad: 0 }, o)
                if (o.log) {
                    this.logarithmic = {}
                }
            }

            toPixels(v) {
                let r = ((this.log ? Math.log10(v) : v) - this.min) / (this.max - this.min)
                let off = this.pad + r * (this.len - 2 * this.pad)
                return this.horiz !== this.reversed ? this.pos + off : this.pos + this.len - off
            }
        }
        let X = (o = {}) => new Ax(o)
        let Y = (o = {}) => new Ax({ pos: 20, len: 300, horiz: false, ...o })
        let mkc = (x, y, o = {}) => mk({ plotLeft: 50, plotTop: 20, plotWidth: 400, plotHeight: 300, xAxis: [x], yAxis: [y], ...o })
        let near = (a, b, msg) => {
            assert.strictEqual(a.length, b.length, msg)
            a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `${msg}: ${v} 應為 ${b[i]}`))
        }

        //期望值皆為手算: x軸像素50~450, y軸像素320(下)~20(上)
        let ROWS = [
            ['一般', X(), Y(), [[[0, 0], [50, 320]], [[5, 2], [250, 260]], [[10, 10], [450, 20]], [[-1, 11], [10, -10]]]],
            ['y軸反向', X(), Y({ reversed: true }), [[[0, 0], [50, 20]], [[5, 2], [250, 80]]]],
            ['x軸反向', X({ reversed: true }), Y(), [[[0, 0], [450, 320]], [[2, 2], [370, 260]]]],
            ['y軸對數(1~100)', X(), Y({ log: true, max: 2 }), [[[5, 1], [250, 320]], [[5, 10], [250, 170]], [[5, 100], [250, 20]]]],
            ['x軸對數且反向(1~10000)', X({ log: true, max: 4, reversed: true }), Y(), [[[100, 5], [250, 170]], [[1, 0], [450, 320]]]],
            ['長條圖兩側留白40', X({ max: 4, pad: 40 }), Y(), [[[0, 0], [90, 320]], [[1, 0], [170, 320]], [[4, 0], [410, 320]]]],
            ['下窗格', X(), Y({ pos: 170, len: 150 }), [[[5, 0], [250, 320]], [[5, 10], [250, 170]]]],
            ['上窗格', X(), Y({ len: 120 }), [[[5, 0], [250, 140]], [[5, 10], [250, 20]]]],
        ]
        for (let [name, x, y, ps] of ROWS) {
            it(`${name}; cvLim原樣回傳軸範圍者結果相同`, function() {
                let c = mkc(x, y)
                let a = getConvertLocByChart(c).cvp
                let b = getConvertLocByChart(c, { cvLim: (lims) => ({ ...lims }) }).cvp
                for (let [p, r] of ps) {
                    near(a(p), r, JSON.stringify(p))
                    near(b(p), r, `cvLim ${JSON.stringify(p)}`)
                }
                near(a(ps.map((v) => v[0])).flat(), ps.map((v) => v[1]).flat(), '點陣列')
            })
        }

        it('各軸各自換算: 只有一軸有toPixels者, 另一軸以整個繪圖區換算', function() {
            near(getConvertLocByChart(mkc(X({ reversed: true }), { min: 0, max: 10 })).cvp([2, 2]), [370, 260], 'x')
            near(getConvertLocByChart(mkc({ min: 0, max: 10 }, Y({ reversed: true }))).cvp([2, 2]), [130, 80], 'y')
            near(getConvertLocByChart(mkc(X(), { min: 0, max: 2, logarithmic: {}, reversed: true })).cvp([5, 1]), [250, 170], '沒有toPixels者不理會對數與反向')
        })

        it('cvLim所給之界取代軸之界: 對應到該軸兩界之像素; 對數軸所給者為log10後之值', function() {
            let lim = (o) => ({ cvLim: (lims) => ({ ...lims, ...o }) })
            near(getConvertLocByChart(mkc(X({ max: 4, pad: 40 }), Y()), lim({ xLimMin: 100, xLimMax: 200 })).cvp([[100, 0], [150, 0], [200, 0]]).flat(), [90, 320, 250, 320, 410, 320], '留白')
            near(getConvertLocByChart(mkc(X(), Y({ reversed: true, pos: 170, len: 150 })), lim({ yLimMax: 100 })).cvp([[0, 0], [0, 100]]).flat(), [50, 170, 50, 320], '反向之窗格')
            near(getConvertLocByChart(mkc(X(), Y({ log: true, max: 2 })), lim({ yLimMax: 3 })).cvp([[0, 1000], [0, 1]]).flat(), [50, 20, 50, 320], '對數')
        })

        it('軸之界未定或兩界相同而由cvLim給界者, 對應到軸之位置與長度(含方向)', function() {
            let cvLim = () => ({ xLimMin: 0, xLimMax: 10, yLimMin: 0, yLimMax: 10 })
            for (let o of [{ min: undefined, max: undefined }, { min: 5, max: 5 }, { min: undefined }]) {
                near(getConvertLocByChart(mkc(X({ ...o, pos: 60, len: 100 }), Y({ ...o, pos: 170, len: 150 })), { cvLim }).cvp([2, 2]), [80, 290], '正向')
                near(getConvertLocByChart(mkc(X({ ...o, pos: 60, len: 100, reversed: true }), Y({ ...o, pos: 170, len: 150, reversed: true })), { cvLim }).cvp([2, 2]), [140, 200], '反向')
            }

            //對數軸: 給定之界為取log10後之值, cvp之座標仍給原值
            let lims = () => ({ xLimMin: 0, xLimMax: 4, yLimMin: 0, yLimMax: 4 })
            let o = { log: true, min: undefined, max: undefined }
            for (let [reversed, want] of [[false, [85, 282.5]], [true, [135, 207.5]]]) {
                let c = mkc(X({ ...o, pos: 60, len: 100, reversed }), Y({ ...o, pos: 170, len: 150, reversed }))
                near(getConvertLocByChart(c, { cvLim: lims }).cvp([10, 10]), want, `對數${reversed}`)
            }
        })

        it('較舊之Highcharts以axis.isLog表示對數軸者同', function() {
            let y = Y({ log: true, max: 2 })
            delete y.logarithmic
            y.isLog = true
            near(getConvertLocByChart(mkc(X(), y)).cvp([5, 10]), [250, 170], 'isLog')
        })

        it('對數軸上不大於0之值、toPixels拋錯或回傳非有限數字者: 取得cvp不拋錯, 換算時拋錯而不畫錯位置', function() {
            let msg = { message: 'the converted location is not finite' }
            for (let v of [0, -1]) {
                assert.throws(() => getConvertLocByChart(mkc(X(), Y({ log: true, max: 2 }))).cvp([5, v]), msg)
            }
            let boom = () => {
                throw new Error(SECRET)
            }
            for (let f of [boom, () => NaN, () => undefined]) {
                let { lims, cvp } = getConvertLocByChart(mkc(X(), Y({ toPixels: f })))
                assert.strictEqual(lims.yLimMax, 10)
                assert.throws(() => cvp([5, 5]), msg)
            }
        })

        it('為呼叫當下之值: 其後(含於cvLim內)改軸之方向、位置者不影響已取得之cvp', function() {
            let y = Y()
            let c = mkc(X(), y)
            let { cvp } = getConvertLocByChart(c)
            let r = getConvertLocByChart(c, {
                cvLim: (lims) => {
                    y.reversed = true
                    return lims
                },
            })
            near(r.cvp([5, 2]), [250, 260], 'cvLim內改變')
            near(cvp([5, 2]), [250, 260], '取得後改變')
            near(getConvertLocByChart(c).cvp([5, 2]), [250, 80], '前提: 重新取得者不同')
        })

        it('inverted與polar之圖、invXY為true者維持以整個繪圖區換算', function() {
            let x = X({ reversed: true })
            let y = Y({ reversed: true })
            let plain = getConvertLocByChart(mkc({ min: 0, max: 10 }, { min: 0, max: 10 })).cvp
            assert.deepStrictEqual(getConvertLocByChart(mkc(x, y)).cvp([2, 3], true), plain([2, 3], true))
            for (let k of ['inverted', 'polar']) {
                let { cvp } = getConvertLocByChart(mkc(x, y, { [k]: true }))
                assert.deepStrictEqual(cvp([2, 3]), plain([2, 3]), k)
                assert.deepStrictEqual(cvp([2, 3], true), plain([2, 3], true), k)
                assert.notDeepStrictEqual(getConvertLocByChart(mkc(x, y, { [k]: false })).cvp([2, 3]), plain([2, 3]), '前提: 非該類圖者不同')
            }
        })

    })

    describe('cvp: 無效之點(缺值不得被換算成NaN、Infinity而畫到錯誤位置)', function() {

        let c = mk({ xAxis: [{ min: 0, max: 10 }], yAxis: [{ min: 0, max: 10 }] })
        let { cvp } = getConvertLocByChart(c)

        it('p非陣列即拋錯', function() {
            for (let p of [undefined, null, 'abc', 5, {}, { 0: 1, 1: 2 }, true]) {
                assert.throws(() => cvp(p), (err) => err.message === 'invalid p: must be an array', String(p))
            }
        })

        it('單點之座標須為有限數字(含缺項、NaN、無限大、標記字串、十六進位)', function() {
            for (let v of [undefined, null, NaN, Infinity, -Infinity, '-', '', 'abc', '0x10', '1e400', true, SECRET, 10n, Symbol('s'), Object(5), Object(1n), '1_000', '5 5']) {
                assert.throws(() => cvp([v, 5]), (err) => {
                    assert.strictEqual(err.message, 'invalid p[0]: must be a valid number')
                    assert.ok(!err.message.includes(SECRET))
                    return true
                })
                assert.throws(() => cvp([5, v]), (err) => err.message === 'invalid p[1]: must be a valid number')
            }
            assert.throws(() => cvp([1]), (err) => err.message === 'invalid p[1]: must be a valid number')
        })

        it('多點之各點須為陣列且座標有效(錯誤訊息指出索引)', function() {
            assert.throws(() => cvp([[1, 2], [3, NaN]]), (err) => err.message === 'invalid p[1][1]: must be a valid number')
            assert.throws(() => cvp([[1, 2], [Infinity, 3]]), (err) => err.message === 'invalid p[1][0]: must be a valid number')
            assert.throws(() => cvp([[1, 2], [3]]), (err) => err.message === 'invalid p[1][1]: must be a valid number')
            assert.throws(() => cvp([[1, 2], 5]), (err) => err.message === 'invalid p[1]: must be an array')
            assert.throws(() => cvp([[1, 2], null]), (err) => err.message === 'invalid p[1]: must be an array')
            assert.throws(() => cvp([[1, 2], { 0: 1, 1: 2 }]), (err) => err.message === 'invalid p[1]: must be an array')
        })

        it('已撤銷之Proxy與讀取拋錯之座標視為無效而拋固定詞彙', function() {
            let { proxy, revoke } = Proxy.revocable([1, 2], {})
            revoke()
            assert.throws(() => cvp(proxy), (err) => err.message === 'invalid p: must be an array')
            let g = [1, 2]
            Object.defineProperty(g, '1', {
                get() {
                    throw new Error(SECRET)
                }
            })
            assert.throws(() => cvp(g), (err) => err.message === 'invalid p[1]: must be a valid number')
        })

        it('點陣列之點數只讀一次(Proxy每次讀長度回不同值時以第1次為準, 逐點皆檢測並換算); 讀取長度拋錯者歸入固定詞彙之錯誤', function() {
            let n = 0
            let flaky = (target, lens) => new Proxy(target, {
                get(t, k, r) {
                    if (k === 'length') {
                        n++
                        return lens[Math.min(n - 1, lens.length - 1)]
                    }
                    return Reflect.get(t, k, r)
                },
            })
            //第1次讀得2、其後讀得1: 兩點皆換算(舊版逐圈重讀長度而只換算第1點)
            n = 0
            assert.deepStrictEqual(cvp(flaky([[1, 1], [2, 2]], [2, 1])), [[10, 90], [20, 80]])
            assert.strictEqual(n, 1, 'length只讀一次')
            //第1次讀得3、其後讀得1: 第2點無效須拋錯(舊版略過其檢測)
            n = 0
            assert.throws(() => cvp(flaky([[1, 1], [2, 2], [NaN, 3]], [3, 1])), (err) => err.message === 'invalid p[2][0]: must be a valid number')
            assert.strictEqual(n, 1)
            //讀取長度拋錯(點陣列與單點皆然): 固定詞彙之錯誤, 不回顯拋出之訊息
            let throwLen = (target) => new Proxy(target, {
                get(t, k, r) {
                    if (k === 'length') {
                        throw new Error(SECRET)
                    }
                    return Reflect.get(t, k, r)
                },
            })
            assert.throws(() => cvp(throwLen([[1, 1], [2, 2]])), (err) => err.message === 'invalid p: must be an array')
        })

        it('各點與其座標只讀一次: 分類(單點或點陣列)與其後之檢測、換算共用索引0之同一次讀取; 第1次讀取拋錯者不被其後之有效值蓋過', function() {
            //繪圖區100x100、兩軸0~10: [1,2]→[10,80]、[3,4]→[30,60]、[9,8]→[90,20]
            //點陣列之索引0: 第1次讀得[1,2]、其後讀得[9,8]; 以第1次為準(舊版重讀而得[9,8])
            let reads = 0
            let pts = [[1, 2], [3, 4]]
            Object.defineProperty(pts, '0', { get: () => (++reads === 1 ? [1, 2] : [9, 8]) })
            assert.deepStrictEqual(cvp(pts), [[10, 80], [30, 60]])
            assert.strictEqual(reads, 1, '點陣列之索引0只讀一次')
            //單點之索引0: 第1次讀取拋錯、其後回有效值; 視為無效(固定詞彙, 不回顯拋出之訊息), 不被其後之有效值蓋過(舊版重讀而通過)
            reads = 0
            let pt = [1, 2]
            Object.defineProperty(pt, '0', {
                get() {
                    if (++reads === 1) {
                        throw new Error(SECRET)
                    }
                    return 9
                },
            })
            assert.throws(() => cvp(pt), (err) => err.message === 'invalid p[0]: must be a valid number')
            assert.strictEqual(reads, 1, '單點之索引0只讀一次')
            //單點之兩個座標各只讀一次, 讀得之值照用
            let counted = (cnt, i, v) => ({
                get() {
                    cnt[i]++
                    return v
                },
            })
            let r = [0, 0]
            let p1 = [0, 0]
            Object.defineProperty(p1, '0', counted(r, 0, 1))
            Object.defineProperty(p1, '1', counted(r, 1, 2))
            assert.deepStrictEqual(cvp(p1), [10, 80])
            assert.deepStrictEqual(r, [1, 1])
            //點陣列中各點之兩個座標各只讀一次, 各點只讀一次
            let rq = [0, 0]
            let rp = [0]
            let q = [0, 0]
            Object.defineProperty(q, '0', counted(rq, 0, 3))
            Object.defineProperty(q, '1', counted(rq, 1, 4))
            let ps = [[1, 2], q]
            Object.defineProperty(ps, '1', counted(rp, 0, q))
            assert.deepStrictEqual(cvp(ps), [[10, 80], [30, 60]])
            assert.deepStrictEqual([rq, rp], [[1, 1], [1]])
            //對照: 讀取不變之輸入之結果與一般陣列相同(證明上列取值路徑可得有效換算)
            assert.deepStrictEqual(cvp([[1, 2], [3, 4]]), [[10, 80], [30, 60]])
            assert.deepStrictEqual(cvp([1, 2]), [10, 80])
        })

        it('原型鏈含已撤銷之Proxy之型別陣列(判定時讀取拋錯)視為非陣列而拋固定詞彙, 不拋原生錯誤', function() {
            let t = new Float64Array([1, 2])
            let { proxy, revoke } = Proxy.revocable({}, {})
            revoke()
            Object.setPrototypeOf(t, proxy)
            assert.throws(() => cvp(t), (err) => err.message === 'invalid p: must be an array')
        })

        it('無效輸入時不輸出console', function() {
            let logs = withConsoleSpy(() => {
                for (let p of [SECRET, [SECRET, 1], [[1, 2], SECRET], undefined, []]) {
                    try {
                        cvp(p)
                    }
                    catch (e) { /* 預期拋錯 */ }
                }
            })
            assert.deepStrictEqual(logs, [])
        })

    })

    describe('cvp: 軸沒有範圍或繪圖區無效時拋錯, 不回NaN或Infinity', function() {

        it('軸之min=max(單一值)、皆未定(空圖)、null、NaN、無限大: 該軸沒有範圍', function() {
            let ranges = [
                { min: 5, max: 5 },
                {},
                { min: undefined, max: undefined },
                { min: null, max: null },
                { min: NaN, max: NaN },
                { min: 0, max: 0 },
                { min: -Infinity, max: 5 },
                { min: 0, max: Infinity },
                { min: -Infinity, max: Infinity },
            ]
            for (let r of ranges) {
                let ok = { min: 0, max: 10 }
                let rx = getConvertLocByChart(mk({ xAxis: [r], yAxis: [ok] }))
                assert.throws(() => rx.cvp([1, 1]), (err) => err.message === 'the x axis has no range', JSON.stringify(r))
                let ry = getConvertLocByChart(mk({ xAxis: [ok], yAxis: [r] }))
                assert.throws(() => ry.cvp([1, 1]), (err) => err.message === 'the y axis has no range', JSON.stringify(r))
                assert.throws(() => ry.cvp([[1, 1], [2, 2]]), (err) => err.message === 'the y axis has no range')
                assert.throws(() => ry.cvp([1, 1], true), (err) => err.message === 'the y axis has no range')
            }
        })

        it('兩軸皆無範圍時指出x軸; 取得lims不拋錯(呼叫端可先看lims)', function() {
            let r = getConvertLocByChart(mk({ xAxis: [{}], yAxis: [{}] }))
            assert.deepStrictEqual(r.lims, { xLimMin: 0, xLimMax: 0, yLimMin: 0, yLimMax: 0 })
            assert.throws(() => r.cvp([1, 1]), (err) => err.message === 'the x axis has no range')
        })

        it('單側軸界未定(另一界有值)者該軸沒有範圍: cvp拋錯, 不以0代替未定之界而換算; lims仍以0表示未定之界', function() {
            let ok = { min: 0, max: 10 }
            let halves = [
                { min: undefined, max: 100 },
                { min: null, max: 100 },
                { min: NaN, max: 100 },
                { min: 'abc', max: 100 },
                { min: 10n, max: 100 },
                { min: Symbol('s'), max: 100 },
                { min: -Infinity, max: 100 },
                { min: {}, max: 100 },
                { min: 5, max: undefined },
                { min: 5, max: null },
                { min: 5, max: NaN },
                { min: 5, max: 10n },
                { min: 0, max: undefined },
                { min: -5, max: Infinity },
            ]
            for (let k = 0; k < halves.length; k++) {
                let r = halves[k]
                let rx = getConvertLocByChart(mk({ xAxis: [r], yAxis: [ok] }))
                assert.throws(() => rx.cvp([1, 1]), (err) => err.message === 'the x axis has no range', `x ${k}`)
                let ry = getConvertLocByChart(mk({ xAxis: [ok], yAxis: [r] }))
                assert.throws(() => ry.cvp([[1, 1], [2, 2]]), (err) => err.message === 'the y axis has no range', `y ${k}`)
            }
            let r = getConvertLocByChart(mk({ xAxis: [{ min: undefined, max: 100 }], yAxis: [{ min: 0, max: 10 }] }))
            assert.deepStrictEqual(r.lims, { xLimMin: 0, xLimMax: 100, yLimMin: 0, yLimMax: 10 })
        })

        it('數字字串之軸界轉為數值而可換算; cvLim回傳有效之界時取代未定之界(單側未定者可換算)', function() {
            let s = getConvertLocByChart(mk({ xAxis: [{ min: '0', max: ' 1e2 ' }], yAxis: [{ min: '0', max: '10' }] }))
            assert.deepStrictEqual(s.lims, { xLimMin: 0, xLimMax: 100, yLimMin: 0, yLimMax: 10 })
            assert.deepStrictEqual(s.cvp([50, 5]), [50, 50])
            let c = getConvertLocByChart(mk({ xAxis: [{ min: undefined, max: 100 }], yAxis: [{ min: 0, max: undefined }] }), {
                cvLim: (l) => ({ xLimMin: 0, xLimMax: l.xLimMax, yLimMin: 0, yLimMax: 10 }),
            })
            assert.deepStrictEqual(c.lims, { xLimMin: 0, xLimMax: 100, yLimMin: 0, yLimMax: 10 })
            assert.deepStrictEqual(c.cvp([50, 5]), [50, 50])
        })

        it('換算結果非有限(範圍極小而比率溢位、繪圖區極大而相加溢位)者拋錯, 不回Infinity', function() {
            let msg = 'the converted location is not finite'
            let M = Number.MAX_VALUE
            let tinyX = getConvertLocByChart(mk({ xAxis: [{ min: 0, max: Number.MIN_VALUE }] }))
            assert.throws(() => tinyX.cvp([1, 1.5]), (err) => err.message === msg)
            assert.throws(() => tinyX.cvp([[1.5, 1.5], [1, 1.5]]), (err) => err.message === msg)
            let tinyY = getConvertLocByChart(mk({ yAxis: [{ min: 0, max: Number.MIN_VALUE }] }))
            assert.throws(() => tinyY.cvp([1.5, 1]), (err) => err.message === msg)
            let bigX = getConvertLocByChart(mk({ plotLeft: M, plotWidth: M }))
            assert.throws(() => bigX.cvp([2, 1.5]), (err) => err.message === msg)
            let bigY = getConvertLocByChart(mk({ plotTop: M, plotHeight: M }))
            assert.throws(() => bigY.cvp([1.5, 1]), (err) => err.message === msg)
            assert.throws(() => bigY.cvp([1, 1.5], true), (err) => err.message === msg)
            //未溢位之極大有限值照常換算
            let ok = getConvertLocByChart(mk({ plotLeft: 1e308, plotWidth: 1e307 }))
            let p = ok.cvp([2, 1.5])
            assert.ok(Number.isFinite(p[0]) && Math.abs(p[0] - 1.1e308) < 1e293 && p[1] === 50, '未溢位者之結果')
        })

        it('範圍為反向(min大於max, 有限且非0)者可換算', function() {
            let r = getConvertLocByChart(mk({ xAxis: [{ min: 10, max: 0 }], yAxis: [{ min: 0, max: 10 }] }))
            assert.deepStrictEqual(r.cvp([10, 0]), [0, 100])
        })

        it('繪圖區之尺寸未定或無效者換算時拋錯(取得lims不拋錯)', function() {
            for (let k of ['plotLeft', 'plotTop', 'plotWidth', 'plotHeight']) {
                for (let v of [undefined, null, NaN, Infinity, 'abc', '10']) {
                    let r = getConvertLocByChart(mk({ [k]: v }))
                    assert.deepStrictEqual(r.lims, { xLimMin: 1, xLimMax: 2, yLimMin: 1, yLimMax: 2 })
                    assert.throws(() => r.cvp([1.5, 1.5]), (err) => err.message === 'invalid chart: must have a valid plot area', `${k}=${String(v)}`)
                }
            }
        })

    })

})


describe('unit-getAxisLimitByChart', function() {

    let two = (o = {}) => mk({ xAxis: [{ min: 1, max: 2 }, { min: 10, max: 20 }, { min: 100, max: 200 }], yAxis: [{ min: -1, max: -2 }, { min: -10, max: -20 }], ...o })

    it('預設取第0軸之min與max', function() {
        assert.deepStrictEqual(getAxisLimitByChart(two()), { xLimMin: 1, xLimMax: 2, yLimMin: -1, yLimMax: -2 })
        assert.deepStrictEqual(getAxisLimitByChart(two(), {}), { xLimMin: 1, xLimMax: 2, yLimMin: -1, yLimMax: -2 })
        assert.deepStrictEqual(getAxisLimitByChart(two(), null), { xLimMin: 1, xLimMax: 2, yLimMin: -1, yLimMax: -2 })
    })

    it('indXAxis與indYAxis於0至軸數減1之範圍內(整數或整數字串)採用', function() {
        assert.deepStrictEqual(getAxisLimitByChart(two(), { indXAxis: 1, indYAxis: 1 }), { xLimMin: 10, xLimMax: 20, yLimMin: -10, yLimMax: -20 })
        assert.deepStrictEqual(getAxisLimitByChart(two(), { indXAxis: 2 }), { xLimMin: 100, xLimMax: 200, yLimMin: -1, yLimMax: -2 })
        assert.deepStrictEqual(getAxisLimitByChart(two(), { indXAxis: '1', indYAxis: ' 1 ' }), { xLimMin: 10, xLimMax: 20, yLimMin: -10, yLimMax: -20 })
        assert.deepStrictEqual(getAxisLimitByChart(two(), { indXAxis: 0, indYAxis: -0 }), { xLimMin: 1, xLimMax: 2, yLimMin: -1, yLimMax: -2 })
    })

    it('indXAxis與indYAxis之下界為0: 0(含-0、\'0\')為有效值而debug時不警告; 負數(-1)才警告', function() {
        let logs = []
        let funLog = (m) => logs.push(m)
        //警告以tag與鍵於行程內去重, 先重設使本案不受其他案影響
        getOptReader.resetWarned()
        getAxisLimitByChart(two(), { debug: true, funLog, indXAxis: 0, indYAxis: 0 })
        getAxisLimitByChart(two(), { debug: true, funLog, indXAxis: '0', indYAxis: -0 })
        assert.strictEqual(logs.length, 0, JSON.stringify(logs))
        //對照: 無效值才警告(證明上列「不警告」不是因為警告被關閉或已去重)
        getAxisLimitByChart(two(), { debug: true, funLog, indXAxis: -1, indYAxis: -1 })
        assert.ok(logs.length >= 2, JSON.stringify(logs))
        getOptReader.resetWarned()
    })

    it('超出範圍(含Infinity、負數、等於軸數)與無效者用預設0, 不拋錯', function() {
        let def = { xLimMin: 1, xLimMax: 2, yLimMin: -1, yLimMax: -2 }
        for (let v of [3, 2.5, -1, 1.5, Infinity, -Infinity, NaN, '0x1', 'abc', '', '3', true, null, undefined, [], {}, 2 ** 53]) {
            let r = getAxisLimitByChart(two(), { indXAxis: v })
            assert.strictEqual(r.xLimMin, 1, `indXAxis=${String(v)}`)
            r = getAxisLimitByChart(two(), { indYAxis: v })
            assert.strictEqual(r.yLimMin, -1, `indYAxis=${String(v)}`)
        }
        //y軸只有2軸: indYAxis為2即超出
        assert.deepStrictEqual(getAxisLimitByChart(two(), { indYAxis: 2 }), def)
    })

    it('x軸與y軸之軸數各自計(x軸1軸而y軸3軸)', function() {
        let c = mk({ xAxis: [{ min: 1, max: 2 }], yAxis: [{ min: 1, max: 2 }, { min: 3, max: 4 }, { min: 5, max: 6 }] })
        assert.deepStrictEqual(getAxisLimitByChart(c, { indXAxis: 2, indYAxis: 2 }), { xLimMin: 1, xLimMax: 2, yLimMin: 5, yLimMax: 6 })
    })

    it('軸之範圍未定(undefined、null、NaN、0)時該界為0(與改前相同)', function() {
        let c = mk({ xAxis: [{}], yAxis: [{ min: null, max: NaN }] })
        assert.deepStrictEqual(getAxisLimitByChart(c), { xLimMin: 0, xLimMax: 0, yLimMin: 0, yLimMax: 0 })
        let c2 = mk({ xAxis: [{ min: 0, max: 5 }], yAxis: [{ min: -5, max: 0 }] })
        assert.deepStrictEqual(getAxisLimitByChart(c2), { xLimMin: 0, xLimMax: 5, yLimMin: -5, yLimMax: 0 })
    })

    it('軸之界為數字字串者轉為數值; BigInt、Symbol、無限大、非數字字串、物件視為未定而為0', function() {
        let r = getAxisLimitByChart(mk({ xAxis: [{ min: '5', max: ' 1e2 ' }], yAxis: [{ min: 1n, max: Infinity }] }))
        assert.deepStrictEqual(r, { xLimMin: 5, xLimMax: 100, yLimMin: 0, yLimMax: 0 })
        assert.strictEqual(typeof r.xLimMin, 'number')
        let r2 = getAxisLimitByChart(mk({ xAxis: [{ min: Symbol('s'), max: 'abc' }], yAxis: [{ min: {}, max: -Infinity }] }))
        assert.deepStrictEqual(r2, { xLimMin: 0, xLimMax: 0, yLimMin: 0, yLimMax: 0 })
    })

    it('只讀自有屬性; opt為非一般物件時用預設', function() {
        assert.strictEqual(getAxisLimitByChart(two(), Object.create({ indXAxis: 1 })).xLimMin, 1)
        for (let opt of [[], 'abc', 5]) {
            assert.strictEqual(getAxisLimitByChart(two(), opt).xLimMin, 1)
        }
    })

    it('圖無軸(未給、非陣列、空陣列)即拋固定詞彙之錯誤, 不回顯輸入', function() {
        for (let v of [undefined, null, [], {}, 'abc', 5]) {
            assert.throws(() => getAxisLimitByChart(mk({ xAxis: v })), (err) => err.message === 'invalid chart.xAxis: must be a non-empty array')
            assert.throws(() => getAxisLimitByChart(mk({ yAxis: v })), (err) => err.message === 'invalid chart.yAxis: must be a non-empty array')
        }
        for (let c of [undefined, null, 5, 'abc']) {
            assert.throws(() => getAxisLimitByChart(c), (err) => err.message === 'invalid chart.xAxis: must be a non-empty array')
        }
    })

    it('軸陣列與cvp點陣列之長度讀得陣列長度以外之值(-1、-0.5、1.5、NaN、無限大、2^32以上、字串)者歸入固定詞彙之錯誤, 不當成空陣列亦不逐元素讀入', function() {
        for (let len of [-1, -0.5, 1.5, NaN, Infinity, 2 ** 32, 2 ** 53, '1']) {
            let withLen = (target) => new Proxy(target, {
                get(t, k, r) {
                    return k === 'length' ? len : Reflect.get(t, k, r)
                },
            })
            assert.throws(() => getAxisLimitByChart(mk({ xAxis: withLen([{ min: 1, max: 2 }]) })), (err) => err.message === 'invalid chart.xAxis: must be a non-empty array', `xAxis長度為${String(len)}`)
            assert.throws(() => getAxisLimitByChart(mk({ yAxis: withLen([{ min: 1, max: 2 }]) })), (err) => err.message === 'invalid chart.yAxis: must be a non-empty array', `yAxis長度為${String(len)}`)
            assert.throws(() => getConvertLocByChart(mk()).cvp(withLen([[1, 1], [2, 2]])), (err) => err.message === 'invalid p: must be an array', `cvp點陣列長度為${String(len)}`)
        }
    })

    //spec(帳本R5): 長度小於實際長度(Proxy少報)者歸入固定詞彙之錯誤, 不靜默略去其後之軸或點
    it('軸陣列與cvp點陣列之長度小於實際長度者歸入固定詞彙之錯誤; 單點不依長度取值而照常換算', function() {
        let short = (target, len) => new Proxy(target, { get: (t, k, r) => (k === 'length' ? len : Reflect.get(t, k, r)) })
        let axes = () => [{ min: 0, max: 10 }, { min: 0, max: 20 }]
        for (let len of [0, 1]) {
            assert.throws(() => getAxisLimitByChart(mk({ xAxis: short(axes(), len) })), (err) => err.message === 'invalid chart.xAxis: must be a non-empty array', `xAxis ${len}`)
            assert.throws(() => getAxisLimitByChart(mk({ yAxis: short(axes(), len) })), (err) => err.message === 'invalid chart.yAxis: must be a non-empty array', `yAxis ${len}`)
            assert.throws(() => getConvertLocByChart(mk()).cvp(short([[1, 1], [2, 2]], len)), (err) => err.message === 'invalid p: must be an array', `點陣列 ${len}`)
            assert.deepStrictEqual(getConvertLocByChart(mk()).cvp(short([1.5, 1.5], len)), getConvertLocByChart(mk()).cvp([1.5, 1.5]), `單點 ${len}`)
        }
    })

    it('cvp: 字串與{ length }等類陣列不收, 型別陣列之單點照常換算', function() {
        let like = { length: 2, 0: [1, 1], 1: [2, 2] }
        for (let p of ['12', like, { length: 0 }, null, undefined, new DataView(new ArrayBuffer(2))]) {
            assert.throws(() => getConvertLocByChart(mk()).cvp(p), (err) => err.message === 'invalid p: must be an array', Object.prototype.toString.call(p))
        }
        assert.deepStrictEqual(getConvertLocByChart(mk()).cvp(Float64Array.of(1.5, 1.5)), getConvertLocByChart(mk()).cvp([1.5, 1.5]))
    })

    it('cvp: 點陣列之長度為0(即使索引0讀得陣列)者以長度為依據, 回傳空陣列而不拋錯', function() {
        let p = new Proxy([], {
            get(t, k, r) {
                return k === '0' ? [1, 1] : Reflect.get(t, k, r)
            },
        })
        assert.deepStrictEqual(getConvertLocByChart(mk()).cvp(p), [])
        //對照: 長度1之同形Proxy, 索引0之點照常換算
        let p1 = new Proxy([[2, 2]], {})
        assert.deepStrictEqual(getConvertLocByChart(mk()).cvp(p1), [[100, 0]])
    })

    it('圖本身非物件(函數即使帶有軸、已撤銷之Proxy、BigInt、Symbol)即拋固定詞彙之錯誤', function() {
        let rv = Proxy.revocable({}, {})
        rv.revoke()
        let fn = Object.assign(() => {}, mk()) //函數即使帶有xAxis與yAxis亦非圖物件
        for (let c of [fn, rv.proxy, 10n, Symbol('s')]) {
            assert.throws(() => getAxisLimitByChart(c), (err) => err.message === 'invalid chart.xAxis: must be a non-empty array')
            assert.throws(() => getConvertLocByChart(c), (err) => err.message === 'invalid chart.xAxis: must be a non-empty array')
        }
    })

    it('軸本身非物件(函數即使帶有min與max、數字、null、undefined)者各界為0, 不讀其屬性', function() {
        let fn = Object.assign(() => {}, { min: 5, max: 10 })
        for (let a of [fn, 5, null, undefined, 'abc']) {
            let c = mk({ xAxis: [a], yAxis: [a] })
            assert.deepStrictEqual(getAxisLimitByChart(c), { xLimMin: 0, xLimMax: 0, yLimMin: 0, yLimMax: 0 }, String(typeof a))
        }
    })

    it('getConvertLocByChart於圖無軸時同樣拋錯; indXAxis超出時以第0軸換算', function() {
        assert.throws(() => getConvertLocByChart(mk({ xAxis: [] })), (err) => err.message === 'invalid chart.xAxis: must be a non-empty array')
        let r = getConvertLocByChart(two(), { indXAxis: 99 })
        assert.deepStrictEqual(r.lims, { xLimMin: 1, xLimMax: 2, yLimMin: -1, yLimMax: -2 })
        let r2 = getConvertLocByChart(two(), { indXAxis: 1 })
        assert.deepStrictEqual(r2.lims, { xLimMin: 10, xLimMax: 20, yLimMin: -1, yLimMax: -2 })
    })

    it('軸陣列之長度只讀一次(Proxy每次讀長度回不同值時, 索引範圍與非空檢測皆以第1次為準); 讀取長度拋錯者歸入固定詞彙之錯誤', function() {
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
        let xs = [{ min: 1, max: 2 }, { min: 10, max: 20 }]
        //第1次讀得2、其後讀得1: indXAxis=1以2軸為準而採用(舊版重讀長度得1, 判為超出而改用第0軸)
        reads.n = 0
        assert.deepStrictEqual(getAxisLimitByChart(mk({ xAxis: flaky(xs, [2, 1]) }), { indXAxis: 1 }), { xLimMin: 10, xLimMax: 20, yLimMin: 1, yLimMax: 2 })
        assert.strictEqual(reads.n, 1, 'x軸之length只讀一次')
        reads.n = 0
        assert.deepStrictEqual(getConvertLocByChart(mk({ yAxis: flaky([{ min: 1, max: 2 }, { min: 30, max: 40 }], [2, 1]) }), { indYAxis: 1 }).lims, { xLimMin: 1, xLimMax: 2, yLimMin: 30, yLimMax: 40 })
        assert.strictEqual(reads.n, 1, 'y軸之length只讀一次')
        //第1次讀得2、其後讀得0: 非空檢測以第1次為準
        reads.n = 0
        assert.deepStrictEqual(getAxisLimitByChart(mk({ xAxis: flaky(xs, [2, 0]) })), { xLimMin: 1, xLimMax: 2, yLimMin: 1, yLimMax: 2 })
        assert.strictEqual(reads.n, 1)
        //讀取長度拋錯: 固定詞彙之錯誤, 不回顯拋出之訊息
        for (let f of [getAxisLimitByChart, getConvertLocByChart]) {
            assert.throws(() => f(mk({ xAxis: throwLen(xs) })), (err) => err.message === 'invalid chart.xAxis: must be a non-empty array')
            assert.throws(() => f(mk({ yAxis: throwLen(xs) })), (err) => err.message === 'invalid chart.yAxis: must be a non-empty array')
        }
    })

    //spec(帳本R7): 自有鍵不論是否可列舉皆採用, 各只讀一次
    it('getConvertLocByChart: 不可列舉之自有cvLim、debug、funLog亦採用, 各只讀一次', function() {
        let n = {}
        let msgs = []
        let vals = { cvLim: (lims) => ({ ...lims, xLimMax: 100 }), debug: true, funLog: (msg) => msgs.push(msg), indXAxis: -1 }
        let mkOpt = (v) => {
            let opt = {}
            for (let k of Object.keys(v)) {
                n[k] = 0
                Object.defineProperty(opt, k, {
                    enumerable: false,
                    get() {
                        n[k]++
                        return v[k]
                    },
                })
            }
            return opt
        }
        getOptReader.resetWarned()
        assert.deepStrictEqual(getConvertLocByChart(chart, mkOpt(vals)).lims, { xLimMin: 1, xLimMax: 100, yLimMin: 1, yLimMax: 2 })
        assert.deepStrictEqual(n, { cvLim: 1, debug: 1, funLog: 1, indXAxis: 1 })
        assert.deepStrictEqual(msgs.map((m) => /opt\.\w+/.exec(m)[0]), ['opt.indXAxis'])

        //無效之cvLim: 警告經同一個funLog
        msgs.length = 0
        getOptReader.resetWarned()
        getConvertLocByChart(chart, mkOpt({ ...vals, cvLim: 'x', indXAxis: 0 }))
        assert.deepStrictEqual(msgs.map((m) => /opt\.\w+/.exec(m)[0]), ['opt.cvLim'])
    })

    it('getConvertLocByChart: 只讀自有屬性, 繼承之cvLim、indXAxis、indYAxis視為未給(不呼叫繼承之cvLim)', function() {
        let called = 0
        let proto = {
            cvLim: () => {
                called++
                return { xLimMin: 0, xLimMax: 1000, yLimMin: 0, yLimMax: 1000 }
            },
            indXAxis: 1,
            indYAxis: 1,
        }
        let r = getConvertLocByChart(two(), Object.create(proto))
        assert.strictEqual(called, 0, '繼承之cvLim不得被呼叫')
        assert.deepStrictEqual(r.lims, { xLimMin: 1, xLimMax: 2, yLimMin: -1, yLimMax: -2 })
        //對照: 同值為自有鍵時採用
        let r2 = getConvertLocByChart(two(), { ...proto })
        assert.strictEqual(called, 1)
        assert.deepStrictEqual(r2.lims, { xLimMin: 0, xLimMax: 1000, yLimMin: 0, yLimMax: 1000 })
    })

    it('不輸出console', function() {
        let logs = withConsoleSpy(() => {
            getAxisLimitByChart(two(), { indXAxis: SECRET, indYAxis: SECRET })
            getConvertLocByChart(two(), { indXAxis: SECRET })
        })
        assert.deepStrictEqual(logs, [])
    })

})
