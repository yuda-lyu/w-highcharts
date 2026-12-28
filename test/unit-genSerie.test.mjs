import assert from 'assert'
import genSerie from '../src/genSerie.mjs'
import getLineSetting from '../src/getLineSetting.mjs'


//spec(不得改變): 七種displayDataMode於有效輸入時之輸出與改前逐值相同(下列期望值為改前版之實測輸出)
//spec(裁示9): displayDataMode無效時拋固定詞彙之錯誤(可列出有效值, 不回顯輸入值), 且不輸出console
let SECRET = 'SECRET-12345'
let MSG = 'invalid displayDataMode: must be one of line, line(grey), marker, markers, dot point, small point, marker point'
let data = [[1, 2], [3, 4]]


//scatter, 散點系列之共同欄位
let scatter = (marker) => ({
    type: 'scatter',
    name: 'n',
    data,
    lineWidth: 0,
    color: 'transparent',
    dashStyle: null,
    marker,
})


describe('unit-genSerie', function() {

    it('line與line(grey): 折線, 線寬1, 不顯示標記, 顏色各異', function() {
        assert.deepStrictEqual(genSerie('line', 'n', data), { type: 'line', name: 'n', data, lineWidth: 1, color: 'rgba(100, 140, 220, 1)', marker: { enabled: false } })
        assert.deepStrictEqual(genSerie('line(grey)', 'n', data), { type: 'line', name: 'n', data, lineWidth: 1, color: '#999', marker: { enabled: false } })
    })

    it('marker、dot point、small point、marker point: 散點與各自之標記設定', function() {
        assert.deepStrictEqual(genSerie('marker', 'n', data), scatter({ enabled: true, symbol: 'circle', radius: 4, lineWidth: 0, fillColor: 'rgba(100,170,255,1)', lineColor: 'rgba(20,100,200,1)' }))
        assert.deepStrictEqual(genSerie('dot point', 'n', data), scatter({ enabled: true, symbol: 'circle', radius: 2, lineWidth: 0, fillColor: 'rgba(255, 34, 102, 1)', lineColor: 'transparent' }))
        assert.deepStrictEqual(genSerie('small point', 'n', data), scatter({ enabled: true, symbol: 'circle', radius: 1, lineWidth: 0, fillColor: 'rgba(100, 140, 220, 1)', lineColor: 'transparent' }))
        assert.deepStrictEqual(genSerie('marker point', 'n', data), scatter({ enabled: true, symbol: 'circle', radius: 4, lineWidth: 1, fillColor: 'transparent', lineColor: '#f26' }))
    })

    it('markers: 依第i組線條設定(顏色與標記)取值, 各i之結果不同', function() {
        let seen = new Set()
        for (let i of [0, 1, 2, 3, 7, 11, 100, '3']) {
            let ls = getLineSetting(i)
            let s = genSerie('markers', 'n', data, i)
            assert.deepStrictEqual(s, scatter({ enabled: true, symbol: ls.marker, radius: ls.markerSize, lineWidth: 1, fillColor: ls.markerFacecolor, lineColor: ls.markerEdgecolor }), String(i))
            seen.add(JSON.stringify(s.marker))
        }
        assert.ok(seen.size >= 4, '鑑別前提: 各i取到多種標記設定')
    })

    it('i只於markers模式必給: 該模式未給或無效時拋固定詞彙之錯誤; 其他模式不使用i, 未給或無效皆照常', function() {
        for (let i of [undefined, null, -1, 1.5, 'abc']) {
            assert.throws(() => genSerie('markers', 'n', data, i), (err) => err.message === 'invalid i: must be a non-negative integer', String(i))
        }
        for (let mode of ['line', 'line(grey)', 'marker', 'dot point', 'small point', 'marker point']) {
            assert.deepStrictEqual(genSerie(mode, 'n', data, -1), genSerie(mode, 'n', data), mode)
        }
    })

    it('name與data原樣放入(同一參照), 不複製、不檢查', function() {
        let d = [{ x: 1, y: 2 }]
        for (let mode of ['line', 'line(grey)', 'marker', 'markers', 'dot point', 'small point', 'marker point']) {
            let s = genSerie(mode, 'nm', d, 0)
            assert.strictEqual(s.data, d, mode)
            assert.strictEqual(s.name, 'nm', mode)
        }
    })

    it('displayDataMode無效者拋固定詞彙之錯誤, 訊息列出有效值而不回顯輸入值', function() {
        let bads = [undefined, null, '', ' ', 'LINE', 'Line', 'line ', ' line', 'lines', 'bar', 'marker  point', 'markerpoint', 5, 0, true, {}, [], ['line'], {
            toString() {
                return 'line'
            }
        }, SECRET, `x${SECRET}`]
        for (let bad of bads) {
            assert.throws(() => genSerie(bad, 'n', data, 0), (err) => {
                assert.ok(err instanceof Error)
                assert.ok(err.message === MSG, typeof bad)
                assert.ok(!err.message.includes(SECRET), '訊息不得回顯輸入值')
                return true
            })
        }
        assert.throws(() => genSerie(), (err) => err.message === MSG)
    })

    it('不輸出任何console訊息(有效或無效之displayDataMode)', function() {
        let logs = []
        let ori = {}
        for (let k of ['log', 'warn', 'error', 'info', 'debug']) {
            ori[k] = console[k]
            console[k] = (...a) => logs.push([k, ...a])
        }
        try {
            for (let mode of ['line', 'line(grey)', 'marker', 'markers', 'dot point', 'small point', 'marker point']) {
                genSerie(mode, 'n', data, 0)
            }
            assert.throws(() => genSerie(SECRET, 'n', data, 0))
            assert.throws(() => genSerie(undefined, 'n', data, 0))
        }
        finally {
            for (let k of Object.keys(ori)) {
                console[k] = ori[k]
            }
        }
        assert.deepStrictEqual(logs, [])
    })

})
