import assert from 'assert/strict'
import iniMarkers from '../src/iniMarkers.mjs'
import getMarkers from '../src/getMarkers.mjs'


//spec(JSDoc與帳本R13): 有傳入Highcharts者註冊至傳入者, 未傳(undefined、null)者註冊至window.Highcharts; 回傳標記物件(SVGRenderer.prototype.symbols)
//spec(帳本R5): 傳入者或全域無可用之標記物件時拋固定詞彙之錯誤, 不回顯輸入值
let SECRET = 'SECRET-12345'
let MSG = 'invalid Highcharts: must have a valid SVGRenderer'


//BUILTIN, Highcharts自身已提供之標記(不由本套件註冊)
let BUILTIN = ['circle', 'square', 'diamond', 'triangle', 'triangle-down']


//mkHc, Highcharts替身: 只含標記註冊處, 並帶一個既有標記
let mkHc = () => {
    class SVGRenderer {}
    SVGRenderer.prototype.symbols = { circle: () => ['M', 0, 0] }
    return { SVGRenderer }
}
let symbolsOf = (hc) => hc.SVGRenderer.prototype.symbols


describe('unit-iniMarkers', function() {

    let hadWindow
    let oriWindow

    //Node無window, 以替身供getHighchart取得window.Highcharts; 結束後還原
    beforeEach(function() {
        hadWindow = Object.prototype.hasOwnProperty.call(globalThis, 'window')
        oriWindow = globalThis.window
        delete globalThis.window
    })

    afterEach(function() {
        if (hadWindow) {
            globalThis.window = oriWindow
        }
        else {
            delete globalThis.window
        }
    })

    it('傳入Highcharts且無全域者, 註冊至傳入者並回傳其標記物件', function() {
        let hc = mkHc()
        let r = iniMarkers(hc)
        assert.ok(r === symbolsOf(hc), '回傳者須為傳入者之標記物件')
        assert.equal(typeof r.heart, 'function')
    })

    it('傳入者與全域為不同物件時, 只註冊至傳入者, 全域不變', function() {
        let glb = mkHc()
        globalThis.window = { Highcharts: glb }
        let hc = mkHc()
        assert.ok(iniMarkers(hc) === symbolsOf(hc))
        assert.equal(typeof symbolsOf(hc).star, 'function')
        assert.deepEqual(Object.keys(symbolsOf(glb)), ['circle'])
    })

    it('未傳、undefined、null者註冊至window.Highcharts並回傳其標記物件', function() {
        for (let args of [[], [undefined], [null]]) {
            let glb = mkHc()
            globalThis.window = { Highcharts: glb }
            assert.ok(iniMarkers(...args) === symbolsOf(glb))
            assert.equal(typeof symbolsOf(glb).heart, 'function')
        }
    })

    it('註冊本套件標記清單(getMarkers)中非Highcharts內建之全部標記, 各可產生由有限數字與字串組成之路徑; 既有標記保留', function() {
        let hc = mkHc()
        let circle = symbolsOf(hc).circle
        let r = iniMarkers(hc)
        assert.ok(r.circle === circle, '既有標記不得被取代')
        let names = getMarkers().map((v) => v[0]).filter((v) => !BUILTIN.includes(v))
        assert.ok(names.length >= 19, `標記數: ${names.length}`)
        for (let name of names) {
            assert.equal(typeof r[name], 'function', name)
            let p = r[name](10, 20, 8, 8)
            assert.ok(Array.isArray(p) && p.length > 3, name)
            assert.ok(p[0] === 'M' || p[0] === 'm', name)
            assert.ok(p.every((v) => typeof v === 'string' || Number.isFinite(v)), name)
        }
    })

    //spec(帳本R13): 檢測、註冊與回傳用同一次讀得之標記物件
    it('SVGRenderer、prototype、symbols各只讀一次: 第2次起讀得他物、null或拋錯者, 全部標記仍註冊至第1次讀得之標記物件並回傳之', function() {
        let names = Object.keys(iniMarkers(mkHc())).filter((v) => v !== 'circle')
        assert.ok(names.length >= 19, `標記數: ${names.length}`)
        let boom = () => {
            throw new Error(SECRET)
        }
        for (let at of ['SVGRenderer', 'prototype', 'symbols']) {
            for (let [kind, later] of [['他物', (o) => o], ['null', () => null], ['拋錯', boom]]) {
                let n = { SVGRenderer: 0, prototype: 0, symbols: 0 }
                let s1 = {}
                let s2 = {}
                //wrap, 以存取器提供key: 第1次回傳v1, 其後僅at所指之層回傳later(v2), 其餘層仍為v1
                let wrap = (key, v1, v2) => Object.defineProperty({}, key, {
                    get() {
                        n[key]++
                        return n[key] === 1 || key !== at ? v1 : later(v2)
                    },
                })
                let pro = wrap('symbols', s1, s2)
                let svg = wrap('prototype', pro, { symbols: s2 })
                let hc = wrap('SVGRenderer', svg, { prototype: { symbols: s2 } })
                let tag = `${at} ${kind}`
                let r = iniMarkers(hc)
                assert.deepEqual(n, { SVGRenderer: 1, prototype: 1, symbols: 1 }, tag)
                assert.ok(r === s1, `${tag}: 回傳第1次讀得者`)
                assert.deepEqual(Object.keys(s1), names, tag)
                assert.deepEqual(Object.keys(s2), [], tag)
            }
        }
    })

    it('傳入者無可用之標記物件時拋固定詞彙之錯誤, 不改用全域、不改動全域、不回顯輸入值', function() {
        let glb = mkHc()
        globalThis.window = { Highcharts: glb }
        let throwing = {
            get SVGRenderer() {
                throw new Error(SECRET)
            },
        }
        let noSymbols = { SVGRenderer: class {} }
        let badSymbols = { SVGRenderer: { prototype: { symbols: SECRET } } }
        let nullSymbols = { SVGRenderer: { prototype: { symbols: null } } }
        for (let bad of [{}, SECRET, 0, false, '', 5, [], () => 1, throwing, noSymbols, badSymbols, nullSymbols, { SVGRenderer: null }]) {
            assert.throws(() => iniMarkers(bad), (err) => {
                assert.ok(err instanceof Error)
                assert.equal(err.message, MSG)
                return true
            })
        }
        assert.deepEqual(Object.keys(symbolsOf(glb)), ['circle'])
    })

    it('未傳而全域亦無可用之Highcharts時(無window、window無Highcharts)拋固定詞彙之錯誤, 不拋原生TypeError', function() {
        let chk = (err) => {
            assert.equal(err.name, 'Error')
            assert.equal(err.message, MSG)
            return true
        }
        assert.throws(() => iniMarkers(), chk)
        globalThis.window = {}
        assert.throws(() => iniMarkers(), chk)
        assert.throws(() => iniMarkers(null), chk)
    })

})
