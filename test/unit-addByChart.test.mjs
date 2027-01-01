import assert from 'assert'
import addCircleByChart from '../src/addCircleByChart.mjs'
import addIndicatorTextByChart from '../src/addIndicatorTextByChart.mjs'
import addLineByChart from '../src/addLineByChart.mjs'
import addPolygonByChart from '../src/addPolygonByChart.mjs'
import addPolylineByChart from '../src/addPolylineByChart.mjs'
import addRectByChart from '../src/addRectByChart.mjs'
import addRectCenterTextByChart from '../src/addRectCenterTextByChart.mjs'
import addRectTextByChart from '../src/addRectTextByChart.mjs'
import addTextByChart from '../src/addTextByChart.mjs'
import getFontfamily from '../src/getFontfamily.mjs'
import { fakeChart, enc, attrOf, newOf } from './tools/fakeChart.mjs'


//spec(裁示1): 全部add*ByChart之座標(位置、尺寸、半徑、ps)為一般參數, 無效即拋固定詞彙之錯誤、且一個renderer呼叫都不發出(不畫到一半)
//spec(裁示7): 其餘選項一律經getOptReader(只讀自有屬性; 超出範圍用預設, 不夾; 'rigth'不再收)
//spec(不得改變): 有效輸入時送給renderer之參數與改前逐值相同(下列期望值為改前版之實測輸出)
let SECRET = 'SECRET-12345'


//期望之renderer呼叫記錄(改前版對有效輸入之輸出)
let R = {
    circle: (x, y, r, a = {}) => [
        { kind: 'circle', op: 'new', args: [x, y, r] },
        { kind: 'circle', op: 'attr', args: [{ 'name': 'hcextra', 'fill': 'transparent', 'stroke-width': 1, 'stroke': '#000', 'zIndex': undefined, ...a }] },
        { kind: 'circle', op: 'add', args: [0] },
    ],
    line: (x1, y1, x2, y2, a = {}) => [
        { kind: 'path', op: 'new', args: [['M', x1, y1, 'L', x2, y2]] },
        { kind: 'path', op: 'attr', args: [{ 'name': 'hcextra', 'stroke-width': 2, 'stroke': '#000', 'zIndex': undefined, ...a }] },
        { kind: 'path', op: 'add', args: [0] },
    ],
    poly: (p, a = {}) => [
        { kind: 'path', op: 'new', args: [p] },
        { kind: 'path', op: 'attr', args: [{ 'name': 'hcextra', 'stroke-width': 2, 'stroke': '#000', 'fill': 'transparent', 'zIndex': undefined, ...a }] },
        { kind: 'path', op: 'add', args: [0] },
    ],
    rect: (x, y, w, h, a = {}) => [
        { kind: 'rect', op: 'new', args: [x, y, w, h] },
        { kind: 'rect', op: 'attr', args: [{ 'name': 'hcextra', 'fill': 'transparent', 'stroke-width': 1, 'stroke': '#000', 'r': 0, 'zIndex': undefined, ...a }] },
        { kind: 'rect', op: 'add', args: [0] },
    ],
    text: (x, y, t, css = {}, a = {}, g = {}) => [
        { kind: 'g', op: 'new', args: [] },
        { kind: 'g', op: 'add', args: [0] },
        { kind: 'g', op: 'attr', args: [{ transform: `translate(${x},${y})`, zIndex: undefined, ...g }] },
        { kind: 'text', op: 'new', args: [t, 0, 0] },
        { kind: 'text', op: 'css', args: [{ color: '#000', fontFamily: getFontfamily(), fontSize: '11pt', ...css }] },
        { kind: 'text', op: 'attr', args: [{ 'name': 'hcextra', 'text-anchor': 'middle', 'alignment-baseline': 'central', 'zIndex': undefined, ...a }] },
        { kind: 'text', op: 'add', args: [1] },
    ],
}


//run, 執行並回傳記錄
let run = (f) => {
    let c = fakeChart()
    f(c)
    return enc(c.rec)
}


//throwsNoDraw, 斷言拋出固定詞彙之錯誤(逐字等於msg、不含輸入值)且一個renderer呼叫都沒有
let throwsNoDraw = (f, msg) => {
    let c = fakeChart()
    assert.throws(() => f(c), (err) => {
        assert.ok(err instanceof Error)
        assert.strictEqual(err.message, msg)
        assert.ok(!err.message.includes(SECRET), '訊息不得回顯輸入值')
        return true
    })
    assert.strictEqual(c.rec.length, 0, '拋錯前不得已畫出任何元素')
}


//BAD_NUM與GOOD_NONNEG, 非負數選項之無效值(用預設)與有效值(轉為數值)
let EXOTIC = [10n, Symbol('s'), Object(5), Object(1n), Object('5'), '1_000', '5 5'] //V24: BigInt、Symbol、包裝物件、含底線或內部空白之字串, 皆非有效數字
let BAD_NUM = [Infinity, -Infinity, NaN, '0x10', 'abc', '', '-', true, false, {}, [], null, undefined, ...EXOTIC]
let BAD_NONNEG = [...BAD_NUM, -3, -0.0001, '-1']
let GOOD_NONNEG = [[0, 0], ['0', 0], [-0, 0], [0.5, 0.5], [2.5, 2.5], ['3', 3], [' 4 ', 4], [1000, 1000]]
let BAD_STR = ['', 5, null, undefined, true, {}, [], NaN]


describe('unit-addByChart: 有效輸入時送給renderer之參數與改前逐值相同', function() {

    it('addCircleByChart', function() {
        assert.deepStrictEqual(run((c) => addCircleByChart(c, [10, 20], 5)), enc(R.circle(10, 20, 5)))
        assert.deepStrictEqual(run((c) => addCircleByChart(c, { x: 0, y: 0 }, 0)), enc(R.circle(0, 0, 0)))
        assert.deepStrictEqual(run((c) => addCircleByChart(c, { x: -1.5, y: 2 }, 5, { edgeWidth: 3, edgeColor: 'red', faceColor: 'blue', zIndex: 4 })), enc(R.circle(-1.5, 2, 5, { 'stroke-width': 3, 'stroke': 'red', 'fill': 'blue', 'zIndex': 4 })))
    })

    it('addLineByChart', function() {
        assert.deepStrictEqual(run((c) => addLineByChart(c, [1, 2], [3, 4])), enc(R.line(1, 2, 3, 4)))
        assert.deepStrictEqual(run((c) => addLineByChart(c, { x: 0, y: 0 }, { x: 0, y: 0 })), enc(R.line(0, 0, 0, 0)))
        assert.deepStrictEqual(run((c) => addLineByChart(c, [1, 2], [3, 4], { lineWidth: 5, lineColor: 'red', lineStyle: 'Dash', zIndex: 2 })), enc(R.line(1, 2, 3, 4, { 'stroke-width': 5, 'stroke': 'red', 'stroke-dasharray': '4,3', 'zIndex': 2 })))
    })

    it('addPolygonByChart', function() {
        let ps = [[0, 0], [10, 0], [10, 10]]
        assert.deepStrictEqual(run((c) => addPolygonByChart(c, ps)), enc(R.poly(['M', 0, 0, 'L', 10, 0, 'L', 10, 10, 'Z'])))
        assert.deepStrictEqual(run((c) => addPolygonByChart(c, ps, { edgeWidth: 1, edgeColor: 'red', faceColor: 'blue', zIndex: 1 })), enc(R.poly(['M', 0, 0, 'L', 10, 0, 'L', 10, 10, 'Z'], { 'stroke-width': 1, 'stroke': 'red', 'fill': 'blue', 'zIndex': 1 })))
    })

    //spec(README, JSDoc): 頂點3個以上而首尾不同者閉合; 首尾相同、不足3點者依所給之點畫出
    it('addPolygonByChart: 首尾不同(只差x、只差y皆算)者閉合; 首尾相同與不足3點者不加閉合', function() {
        let d = (ps) => {
            let c = fakeChart()
            addPolygonByChart(c, ps)
            return c.rec[0].args[0]
        }
        assert.deepStrictEqual(d([[0, 0], [9, 5], [4, 0]]).slice(-4), ['L', 4, 0, 'Z'], '只差x')
        assert.deepStrictEqual(d([[0, 0], [9, 5], [0, 4]]).slice(-4), ['L', 0, 4, 'Z'], '只差y')
        assert.deepStrictEqual(d([[0, 0], [9, 0], [9, 9], [0, 9]]).filter((v) => v === 'Z').length, 1, '4點')
        assert.deepStrictEqual(d([[1, 2], [9, 0], [9, 9], { x: '1', y: 2 }]), ['M', 1, 2, 'L', 9, 0, 'L', 9, 9, 'L', 1, 2], '首尾相同')
        assert.deepStrictEqual(d([[0, 0], [9, 0]]), ['M', 0, 0, 'L', 9, 0], '2點')
        assert.deepStrictEqual(d([[3, 4]]), ['M', 3, 4], '1點')
    })

    it('addPolygonByChart: 空陣列(無點)維持畫出空路徑, 與改前相同', function() {
        assert.deepStrictEqual(run((c) => addPolygonByChart(c, [])), enc(R.poly([])))
    })

    it('addPolylineByChart: 相鄰兩點各畫一線; 少於2點不畫', function() {
        assert.deepStrictEqual(run((c) => addPolylineByChart(c, [[0, 0], [10, 0], [10, 10]])), enc([...R.line(0, 0, 10, 0), ...R.line(10, 0, 10, 10)]))
        assert.deepStrictEqual(run((c) => addPolylineByChart(c, [[0, 0]])), [])
        assert.deepStrictEqual(run((c) => addPolylineByChart(c, [])), [])
    })

    it('addRectByChart', function() {
        assert.deepStrictEqual(run((c) => addRectByChart(c, [10, 20], [30, 40])), enc(R.rect(10, 20, 30, 40)))
        assert.deepStrictEqual(run((c) => addRectByChart(c, { x: 0, y: 0 }, { w: 0, h: 0 })), enc(R.rect(0, 0, 0, 0)))
        assert.deepStrictEqual(run((c) => addRectByChart(c, [10, 20], [30, 40], { edgeWidth: 2, edgeColor: 'red', faceColor: 'blue', radius: 3, zIndex: 5 })), enc(R.rect(10, 20, 30, 40, { 'stroke-width': 2, 'stroke': 'red', 'fill': 'blue', 'r': 3, 'zIndex': 5 })))
    })

    it('addTextByChart', function() {
        assert.deepStrictEqual(run((c) => addTextByChart(c, [10, 20], 't')), enc(R.text(10, 20, 't')))
        assert.deepStrictEqual(run((c) => addTextByChart(c, { x: 0, y: 0 }, 't', { fontSize: 14, textAlign: 'left', zIndex: 3, style: { color: 'red' }, attr: { 'font-weight': 'bold' } })), enc(R.text(0, 0, 't', { color: 'red', fontSize: '14pt' }, { 'text-anchor': 'start', 'zIndex': 3, 'font-weight': 'bold' }, { zIndex: 3 })))
        assert.deepStrictEqual(run((c) => addTextByChart(c, [1, 2], 't', { textAlign: 'center' })), enc(R.text(1, 2, 't')))
    })

    it('addRectTextByChart: 矩形加置中之文字', function() {
        assert.deepStrictEqual(run((c) => addRectTextByChart(c, [10, 20], [30, 40], 't')), enc([...R.rect(10, 20, 30, 40), ...R.text(25, 40, 't')]))
        assert.deepStrictEqual(run((c) => addRectTextByChart(c, { x: 0, y: 0 }, { w: 0, h: 0 }, 't')), enc([...R.rect(0, 0, 0, 0), ...R.text(0, 0, 't')]))
    })

    it('addRectCenterTextByChart: 以中心點定位之矩形加文字', function() {
        assert.deepStrictEqual(run((c) => addRectCenterTextByChart(c, [100, 200], [60, 20], 't')), enc([...R.rect(70, 190, 60, 20), ...R.text(100, 200, 't')]))
        assert.deepStrictEqual(run((c) => addRectCenterTextByChart(c, [0, 0], [0, 0], 't')), enc([...R.rect(0, 0, 0, 0), ...R.text(0, 0, 't')]))
    })

    it('addIndicatorTextByChart: 單點(預設connAlign為left)', function() {
        let w = { 'stroke-width': 1, 'stroke': '#aaa' }
        let exp = [
            ...R.line(100, 200, 130, 180, w),
            ...R.line(130, 180, 150, 180, w),
            ...R.circle(150, 180, 4, { 'stroke-width': 0, 'fill': '#999' }),
            ...R.text(184, 180, 'T'),
        ]
        assert.deepStrictEqual(run((c) => addIndicatorTextByChart(c, [[100, 200]], [30, -20], [60, 20], 'T')), enc(exp))
    })

    it('addIndicatorTextByChart: 兩點與connAlign為right', function() {
        let w = { 'stroke-width': 1, 'stroke': '#aaa' }
        let exp = [
            ...R.line(100, 200, 130, 180, w),
            ...R.line(110, 210, 130, 180, w),
            ...R.line(130, 180, 110, 180, w),
            ...R.circle(110, 180, 4, { 'stroke-width': 0, 'fill': '#999' }),
            ...R.text(76, 180, 'T'),
        ]
        assert.deepStrictEqual(run((c) => addIndicatorTextByChart(c, [[100, 200], [110, 210]], [30, -20], [60, 20], 'T', { connAlign: 'right' })), enc(exp))
    })

    it('addIndicatorTextByChart: 選項(lineWidth、lineColor、circleColor、shiftLen、circleSize)', function() {
        let w = { 'stroke-width': 3, 'stroke': 'red' }
        let exp = [
            ...R.line(0, 0, 0, 0, w),
            ...R.line(0, 0, 10, 0, w),
            ...R.circle(10, 0, 2, { 'stroke-width': 0, 'fill': 'blue' }),
            ...R.text(12, 0, 'T'),
        ]
        assert.deepStrictEqual(run((c) => addIndicatorTextByChart(c, [[0, 0]], [0, 0], [0, 0], 'T', { lineWidth: 3, lineColor: 'red', circleColor: 'blue', shiftLen: 10, circleSize: 2 })), enc(exp))
    })

    //組合函數須把opt原樣轉給所呼叫之底層函數(接線; 以真實底層函數而非替身驗證, 帳本R7之呼叫點全集)
    it('addPolylineByChart: opt轉給每一條線(addLineByChart)', function() {
        let a = { 'stroke-width': 5, 'stroke': 'red', 'stroke-dasharray': '4,3', 'zIndex': 2 }
        let opt = { lineWidth: 5, lineColor: 'red', lineStyle: 'Dash', zIndex: 2 }
        assert.deepStrictEqual(run((c) => addPolylineByChart(c, [[0, 0], [10, 0], [10, 10]], opt)), enc([...R.line(0, 0, 10, 0, a), ...R.line(10, 0, 10, 10, a)]))
    })

    it('addRectTextByChart: opt轉給矩形(addRectByChart)與文字(addTextByChart)', function() {
        let opt = { edgeWidth: 2, edgeColor: 'red', faceColor: 'blue', radius: 3, zIndex: 5, fontSize: 14, textAlign: 'left', style: { color: 'green' }, attr: { 'font-weight': 'bold' } }
        let rect = R.rect(10, 20, 30, 40, { 'stroke-width': 2, 'stroke': 'red', 'fill': 'blue', 'r': 3, 'zIndex': 5 })
        let text = R.text(25, 40, 't', { color: 'green', fontSize: '14pt' }, { 'text-anchor': 'start', 'zIndex': 5, 'font-weight': 'bold' }, { zIndex: 5 })
        assert.deepStrictEqual(run((c) => addRectTextByChart(c, [10, 20], [30, 40], 't', opt)), enc([...rect, ...text]))
    })

    it('addRectCenterTextByChart: opt轉給矩形(addRectByChart)與文字(addTextByChart)', function() {
        let opt = { edgeWidth: 2, edgeColor: 'red', faceColor: 'blue', radius: 3, zIndex: 5, fontSize: 14, textAlign: 'left', style: { color: 'green' }, attr: { 'font-weight': 'bold' } }
        let rect = R.rect(70, 190, 60, 20, { 'stroke-width': 2, 'stroke': 'red', 'fill': 'blue', 'r': 3, 'zIndex': 5 })
        let text = R.text(100, 200, 't', { color: 'green', fontSize: '14pt' }, { 'text-anchor': 'start', 'zIndex': 5, 'font-weight': 'bold' }, { zIndex: 5 })
        assert.deepStrictEqual(run((c) => addRectCenterTextByChart(c, [100, 200], [60, 20], 't', opt)), enc([...rect, ...text]))
    })

    it('addIndicatorTextByChart: opt中文字之選項(fontSize、textAlign、style、attr)轉給addTextByChart', function() {
        let w = { 'stroke-width': 1, 'stroke': '#aaa' }
        let exp = [
            ...R.line(0, 0, 0, 0, w),
            ...R.line(0, 0, 20, 0, w),
            ...R.circle(20, 0, 4, { 'stroke-width': 0, 'fill': '#999' }),
            ...R.text(24, 0, 'T', { color: 'green', fontSize: '14pt' }, { 'text-anchor': 'start', 'font-weight': 'bold' }),
        ]
        let opt = { fontSize: 14, textAlign: 'left', style: { color: 'green' }, attr: { 'font-weight': 'bold' } }
        assert.deepStrictEqual(run((c) => addIndicatorTextByChart(c, [[0, 0]], [0, 0], [0, 0], 'T', opt)), enc(exp))
    })

})


//座標之無效值: 各add*ByChart每個座標參數至少一案, 拋固定詞彙、指出參數名與分量, 且不畫任何元素
describe('unit-addByChart: 座標無效即拋錯且不畫到一半', function() {

    let P = 'a valid number'
    let N = 'a non-negative number'

    it('addCircleByChart: p與size(半徑)', function() {
        throwsNoDraw((c) => addCircleByChart(c, undefined, 5), 'invalid p: must be an object or an array')
        throwsNoDraw((c) => addCircleByChart(c, [1], 5), `invalid p.y: must be ${P}`)
        throwsNoDraw((c) => addCircleByChart(c, { x: '-', y: 1 }, 5), `invalid p.x: must be ${P}`)
        for (let s of [undefined, null, '-', '', NaN, Infinity, '0x10', true, -1, SECRET]) {
            throwsNoDraw((c) => addCircleByChart(c, [1, 2], s), `invalid size: must be ${N}`)
        }
    })

    it('addCircleByChart: 半徑0、\'0\'、-0為合法, 字串型數字轉為數值', function() {
        for (let s of [0, '0', -0]) {
            let c = fakeChart()
            addCircleByChart(c, [1, 2], s)
            let a = newOf(c, 'circle')
            assert.ok(Object.is(a[2], 0), '半徑為+0')
        }
        let c = fakeChart()
        addCircleByChart(c, [1, 2], ' 7 ')
        assert.deepStrictEqual(newOf(c, 'circle'), [1, 2, 7])
    })

    it('addLineByChart: p1與p2', function() {
        throwsNoDraw((c) => addLineByChart(c, undefined, [1, 2]), 'invalid p1: must be an object or an array')
        throwsNoDraw((c) => addLineByChart(c, [1, NaN], [1, 2]), `invalid p1.y: must be ${P}`)
        throwsNoDraw((c) => addLineByChart(c, [1, 2], null), 'invalid p2: must be an object or an array')
        throwsNoDraw((c) => addLineByChart(c, [1, 2], { x: Infinity, y: 0 }), `invalid p2.x: must be ${P}`)
    })

    it('addPolygonByChart: ps須為陣列, 各點須有效(指出索引), 先全部驗過才畫', function() {
        for (let ps of [undefined, null, {}, 'abc', 5, { 0: [1, 2] }]) {
            throwsNoDraw((c) => addPolygonByChart(c, ps), 'invalid ps: must be an array')
        }
        throwsNoDraw((c) => addPolygonByChart(c, [[0, 0], [10, 0], [10, undefined]]), `invalid ps[2].y: must be ${P}`)
        throwsNoDraw((c) => addPolygonByChart(c, [[0, 0], null, [10, 10]]), 'invalid ps[1]: must be an object or an array')
        throwsNoDraw((c) => addPolygonByChart(c, [[0, 0], { x: 'a', y: 1 }]), `invalid ps[1].x: must be ${P}`)
    })

    it('addPolygonByChart: 點可為{x,y}物件, 與陣列等價', function() {
        assert.deepStrictEqual(run((c) => addPolygonByChart(c, [{ x: 0, y: 0 }, { x: '10', y: 0 }])), enc(R.poly(['M', 0, 0, 'L', 10, 0])))
    })

    it('addPolylineByChart: ps須為陣列, 各點須有效, 先全部驗過才畫(第3點無效時第1條線也不畫)', function() {
        for (let ps of [undefined, null, {}, 'abc']) {
            throwsNoDraw((c) => addPolylineByChart(c, ps), 'invalid ps: must be an array')
        }
        throwsNoDraw((c) => addPolylineByChart(c, [[0, 0], [10, 0], [10, 'x']]), `invalid ps[2].y: must be ${P}`)
        throwsNoDraw((c) => addPolylineByChart(c, [[0, 0], [10, 0], 5]), 'invalid ps[2]: must be an object or an array')
    })

    it('addRectByChart: rectLeftTop與rectSize(尺寸須>=0)', function() {
        throwsNoDraw((c) => addRectByChart(c, undefined, [1, 2]), 'invalid rectLeftTop: must be an object or an array')
        throwsNoDraw((c) => addRectByChart(c, [1, null], [1, 2]), `invalid rectLeftTop.y: must be ${P}`)
        throwsNoDraw((c) => addRectByChart(c, [1, 2], undefined), 'invalid rectSize: must be an object or an array')
        throwsNoDraw((c) => addRectByChart(c, [1, 2], [-3, 5]), `invalid rectSize.w: must be ${N}`)
        throwsNoDraw((c) => addRectByChart(c, [1, 2], { w: 3, h: 'x' }), `invalid rectSize.h: must be ${N}`)
    })

    it('addTextByChart: p', function() {
        throwsNoDraw((c) => addTextByChart(c, undefined, 't'), 'invalid p: must be an object or an array')
        throwsNoDraw((c) => addTextByChart(c, [1, 'abc'], 't'), `invalid p.y: must be ${P}`)
        throwsNoDraw((c) => addTextByChart(c, { x: null, y: 2 }, 't'), `invalid p.x: must be ${P}`)
    })

    it('addRectTextByChart: rectLeftTop與rectSize', function() {
        throwsNoDraw((c) => addRectTextByChart(c, undefined, [1, 2], 't'), 'invalid rectLeftTop: must be an object or an array')
        throwsNoDraw((c) => addRectTextByChart(c, [1, 2], [1, -1], 't'), `invalid rectSize.h: must be ${N}`)
        throwsNoDraw((c) => addRectTextByChart(c, [NaN, 2], [1, 1], 't'), `invalid rectLeftTop.x: must be ${P}`)
    })

    it('addRectCenterTextByChart: p與rectSize', function() {
        throwsNoDraw((c) => addRectCenterTextByChart(c, undefined, [1, 2], 't'), 'invalid p: must be an object or an array')
        throwsNoDraw((c) => addRectCenterTextByChart(c, [1, 2], [-1, 1], 't'), `invalid rectSize.w: must be ${N}`)
        throwsNoDraw((c) => addRectCenterTextByChart(c, [1, Infinity], [1, 1], 't'), `invalid p.y: must be ${P}`)
    })

    it('addIndicatorTextByChart: ps(1或2點)、rectShift、rectSize', function() {
        //以'鍵 in o'判斷是否給了(不用||: undefined與null須原樣傳入被測函數)
        let ok = (c, o = {}) => addIndicatorTextByChart(c, 'ps' in o ? o.ps : [[1, 2]], 'rectShift' in o ? o.rectShift : [1, 1], 'rectSize' in o ? o.rectSize : [1, 1], 't')
        let psMsg = 'invalid ps: must be an array of 1 or 2 points'
        for (let ps of [undefined, null, 'abc', {}, [], [[1, 2], [3, 4], [5, 6]], { length: 1, 0: [1, 2] }]) {
            throwsNoDraw((c) => ok(c, { ps }), psMsg)
        }
        throwsNoDraw((c) => ok(c, { ps: [[1, undefined]] }), `invalid ps[0].y: must be ${P}`)
        throwsNoDraw((c) => ok(c, { ps: [[1, 2], [NaN, 2]] }), `invalid ps[1].x: must be ${P}`)
        throwsNoDraw((c) => ok(c, { ps: [[1, 2], null] }), 'invalid ps[1]: must be an object or an array')
        throwsNoDraw((c) => ok(c, { rectShift: null }), 'invalid rectShift: must be an object or an array')
        throwsNoDraw((c) => ok(c, { rectShift: [1, 'x'] }), `invalid rectShift.y: must be ${P}`)
        throwsNoDraw((c) => ok(c, { rectSize: [-1, 1] }), `invalid rectSize.w: must be ${N}`)
        throwsNoDraw((c) => ok(c, { rectSize: [1, null] }), `invalid rectSize.h: must be ${N}`)
    })

    it('V24: BigInt、Symbol、包裝物件、含底線或內部空白之字串於各座標、尺寸與半徑皆為無效(固定詞彙, 不拋原生錯誤, 不畫)', function() {
        for (let v of EXOTIC) {
            throwsNoDraw((c) => addCircleByChart(c, [v, 2], 5), `invalid p.x: must be ${P}`)
            throwsNoDraw((c) => addCircleByChart(c, [1, 2], v), `invalid size: must be ${N}`)
            throwsNoDraw((c) => addLineByChart(c, [1, 2], { x: 1, y: v }), `invalid p2.y: must be ${P}`)
            throwsNoDraw((c) => addPolygonByChart(c, [[0, 0], [v, 1]]), `invalid ps[1].x: must be ${P}`)
            throwsNoDraw((c) => addPolylineByChart(c, [[0, 0], [1, v]]), `invalid ps[1].y: must be ${P}`)
            throwsNoDraw((c) => addRectByChart(c, [v, 2], [1, 2]), `invalid rectLeftTop.x: must be ${P}`)
            throwsNoDraw((c) => addRectByChart(c, [1, 2], [1, v]), `invalid rectSize.h: must be ${N}`)
            throwsNoDraw((c) => addTextByChart(c, [1, v], 't'), `invalid p.y: must be ${P}`)
            throwsNoDraw((c) => addRectTextByChart(c, [v, 2], [1, 1], 't'), `invalid rectLeftTop.x: must be ${P}`)
            throwsNoDraw((c) => addRectCenterTextByChart(c, [1, 2], [v, 1], 't'), `invalid rectSize.w: must be ${N}`)
            throwsNoDraw((c) => addIndicatorTextByChart(c, [[1, v]], [1, 1], [1, 1], 't'), `invalid ps[0].y: must be ${P}`)
            throwsNoDraw((c) => addIndicatorTextByChart(c, [[1, 2]], [v, 1], [1, 1], 't'), `invalid rectShift.x: must be ${P}`)
            throwsNoDraw((c) => addIndicatorTextByChart(c, [[1, 2]], [1, 1], [1, v], 't'), `invalid rectSize.h: must be ${N}`)
        }
    })

    it('組合後超出有限範圍者於畫出任何元素之前即拋錯(rectText、rectCenterText、indicatorText)', function() {
        let big = 1.7e308
        throwsNoDraw((c) => addRectTextByChart(c, [big, 0], [big, 1], 't'), 'invalid rectLeftTop and rectSize: must produce finite coordinates')
        throwsNoDraw((c) => addRectCenterTextByChart(c, [-big, 0], [big, 1], 't'), 'invalid p and rectSize: must produce finite coordinates')
        throwsNoDraw((c) => addIndicatorTextByChart(c, [[big, 0]], [big, 0], [1, 1], 't'), 'invalid ps, rectShift and rectSize: must produce finite coordinates')
    })

    it('addIndicatorTextByChart: 指向處與拉遠處皆有限、僅後續之平移點、矩形或文字定位溢位者, 亦於畫出指示線之前即拋錯', function() {
        let msg = 'invalid ps, rectShift and rectSize: must produce finite coordinates'
        //平移點溢位(nx、ny有限): 拉遠處1e308, 平移線長1.7e308
        throwsNoDraw((c) => addIndicatorTextByChart(c, [[1e308, 0]], [0, 0], [1, 1], 't', { shiftLen: 1.7e308 }), msg)
        //向右: 平移點與矩形左上角溢位
        throwsNoDraw((c) => addIndicatorTextByChart(c, [[-1e308, 0]], [0, 0], [1.7e308, 1], 't', { connAlign: 'right' }), msg)
        //僅文字定位x溢位: 矩形左上角x有限(1e308), 其與半寬(8.5e307)之和溢位
        throwsNoDraw((c) => addIndicatorTextByChart(c, [[1e308, 0]], [0, 0], [1.7e308, 1], 't', { shiftLen: 0, circleSize: 0 }), msg)
        //矩形上緣y溢位(拉遠處y有限)
        throwsNoDraw((c) => addIndicatorTextByChart(c, [[0, -1e308]], [0, 0], [1, 1.7e308], 't'), msg)
        //對照: 同一組合在未溢位之尺寸下可畫(畫出2條線、1圓、群組與文字)
        let c = fakeChart()
        addIndicatorTextByChart(c, [[1e308, 0]], [0, 0], [1.7e300, 1], 't', { shiftLen: 0, circleSize: 0 })
        assert.strictEqual(c.rec.filter((r) => r.op === 'new').length, 5)
        //矩形上緣y之預檢以半高計: 拉遠處y為-1e308、高1.2e308(半高6e307, 上緣-1.6e308仍有限)者照常畫出, 不得以全高計而誤拒
        let c2 = fakeChart()
        addIndicatorTextByChart(c2, [[0, -1e308]], [0, 0], [1, 1.2e308], 't')
        assert.strictEqual(c2.rec.filter((r) => r.op === 'new').length, 5)
        //預檢以半高計且先於選項之讀取: 上緣y溢位(-1.85e308)時, 即使選項無效且debug為true, 警告回呼一次都不被呼叫
        let n = 0
        let funLog = () => {
            n++
        }
        assert.throws(() => addIndicatorTextByChart(fakeChart(), [[0, -1e308]], [0, 0], [1, 1.7e308], 't', { debug: true, lineWidth: -1, funLog }), (err) => err.message === msg)
        assert.strictEqual(n, 0, '預檢須先於選項之讀取(不觸發警告回呼)')
    })

    it('點列為Proxy時點數只讀一次(每次讀取回不同長度亦不略過檢測); 讀取長度或元素拋錯者歸入固定詞彙之參數錯誤', function() {
        //flaky, 每次讀取length依序回傳lens之值(其餘原樣)
        let flaky = (target, lens) => {
            let n = 0
            return new Proxy(target, {
                get(t, k, r) {
                    if (k === 'length') {
                        return lens[Math.min(n++, lens.length - 1)]
                    }
                    return Reflect.get(t, k, r)
                },
            })
        }
        //throwLen, 讀取length即拋錯(錯誤訊息含特徵字串, 不得回顯)
        let throwLen = (target) => new Proxy(target, {
            get(t, k, r) {
                if (k === 'length') {
                    throw new Error(SECRET)
                }
                return Reflect.get(t, k, r)
            },
        })
        //badEl, 第1個元素之讀取拋錯
        let badEl = () => {
            let a = [[1, 2], null]
            Object.defineProperty(a, 1, {
                get() {
                    throw new Error(SECRET)
                },
            })
            return a
        }
        //指示線: 讀到2點後之第2點無效須拋錯(舊版於重讀長度得1而略過第2點之檢測)
        throwsNoDraw((c) => addIndicatorTextByChart(c, flaky([[10, 20], [NaN, 40]], [2, 2, 1]), [1, 1], [1, 1], 't'), `invalid ps[1].x: must be ${P}`)
        throwsNoDraw((c) => addIndicatorTextByChart(c, throwLen([[1, 2]]), [1, 1], [1, 1], 't'), 'invalid ps: must be an array of 1 or 2 points')
        throwsNoDraw((c) => addIndicatorTextByChart(c, badEl(), [1, 1], [1, 1], 't'), 'invalid ps[1]: must be an object or an array')
        //折線與多邊形: 各點數量以第1次讀取為準, 逐點皆檢測
        throwsNoDraw((c) => addPolylineByChart(c, flaky([[0, 0], [1, 1], [NaN, 2]], [3, 1]), {}), `invalid ps[2].x: must be ${P}`)
        throwsNoDraw((c) => addPolygonByChart(c, flaky([[0, 0], [1, 1], [NaN, 2]], [3, 1])), `invalid ps[2].x: must be ${P}`)
        for (let f of [addPolylineByChart, addPolygonByChart]) {
            throwsNoDraw((c) => f(c, throwLen([[1, 2], [3, 4]])), 'invalid ps: must be an array')
            throwsNoDraw((c) => f(c, badEl()), 'invalid ps[1]: must be an object or an array')
        }
    })

    //spec(帳本R5): 長度小於實際長度(Proxy少報)者歸入固定詞彙之參數錯誤, 不靜默少畫
    it('點列與ps之長度小於實際長度者歸入固定詞彙之參數錯誤, 不畫出任何元素; 照實回報者照畫', function() {
        let withLen = (target, len) => new Proxy(target, { get: (t, k, r) => (k === 'length' ? len : Reflect.get(t, k, r)) })
        for (let len of [0, 1, 2]) {
            for (let f of [addPolylineByChart, addPolygonByChart]) {
                throwsNoDraw((c) => f(c, withLen([[0, 0], [1, 1], [2, 2]], len)), 'invalid ps: must be an array')
            }
            throwsNoDraw((c) => addIndicatorTextByChart(c, withLen([[1, 2], [3, 4], [5, 6]], len), [1, 1], [1, 1], 't'), 'invalid ps: must be an array of 1 or 2 points')
        }
        throwsNoDraw((c) => addIndicatorTextByChart(c, withLen([[1, 2], [3, 4]], 1), [1, 1], [1, 1], 't'), 'invalid ps: must be an array of 1 or 2 points')
        let a = fakeChart()
        let b = fakeChart()
        addIndicatorTextByChart(a, withLen([[1, 2], [3, 4]], 2), [1, 1], [1, 1], 't')
        addIndicatorTextByChart(b, [[1, 2], [3, 4]], [1, 1], [1, 1], 't')
        assert.ok(a.rec.length > 0)
        assert.strictEqual(a.rec.length, b.rec.length)
    })

    it('點列與ps之長度讀得陣列長度以外之值(-1、-0.5、1.5、NaN、無限大、2^32以上、字串)者歸入固定詞彙之參數錯誤, 不略過(如當成空陣列)亦不逐元素讀入', function() {
        for (let len of [-1, -0.5, 1.5, NaN, Infinity, 2 ** 32, 2 ** 53, '2']) {
            let withLen = (target) => new Proxy(target, {
                get(t, k, r) {
                    return k === 'length' ? len : Reflect.get(t, k, r)
                },
            })
            for (let f of [addPolylineByChart, addPolygonByChart]) {
                throwsNoDraw((c) => f(c, withLen([[0, 0], [1, 1]])), 'invalid ps: must be an array')
            }
            throwsNoDraw((c) => addIndicatorTextByChart(c, withLen([[1, 2]]), [1, 1], [1, 1], 't'), 'invalid ps: must be an array of 1 or 2 points')
        }
        //對照: 長度為有效之整數時照常(長度0之折線與多邊形與空陣列同, 指示線須1或2點)
        let ok = fakeChart()
        addPolylineByChart(ok, new Proxy([[0, 0], [1, 1]], { get: (t, k, r) => (k === 'length' ? 2 : Reflect.get(t, k, r)) }))
        assert.ok(ok.rec.length > 0, '長度2之點列須畫出元素')
    })

    it('addTextByChart: style或attr之讀取拋錯(展開時才讀其getter)時, 拋錯前不畫出任何元素(不留空群組)', function() {
        let bad = () => ({
            get color() {
                throw new Error('INPUT-MARKER')
            },
        })
        for (let key of ['style', 'attr']) {
            let c = fakeChart()
            assert.throws(() => addTextByChart(c, [1, 2], 't', { [key]: bad() }), (err) => err.message === 'INPUT-MARKER', key)
            assert.strictEqual(c.rec.length, 0, `${key}: 拋錯前不得已畫出任何元素`)
        }
    })

    it('addTextByChart: 加入群組後才拋錯(如text無法轉為字串)時, 移除已加入圖之群組並原樣向外拋該錯誤; 不拋錯者不移除', function() {
        let err0 = new Error('boom')
        let fail = () => {
            throw err0
        }
        //於建立文字、設定css、設定attr、加入群組、設定群組屬性之各步驟拋錯
        let el = { css: () => el, attr: () => el, add: () => el }
        for (let [name, mk] of [
            ['text', () => fail()],
            ['css', () => ({ ...el, css: fail })],
            ['attr', () => ({ ...el, css: () => ({ ...el, attr: fail }) })],
            ['add', () => ({ ...el, css: () => ({ ...el, attr: () => ({ ...el, add: fail }) }) })],
        ]) {
            let c = fakeChart()
            c.renderer.text = mk
            assert.throws(() => addTextByChart(c, [1, 2], 't'), (err) => err === err0, name)
            assert.deepStrictEqual(c.rec.map((r) => `${r.kind}.${r.op}`), ['g.new', 'g.add', 'g.attr', 'g.destroy'], name)
        }
        let c = fakeChart()
        let g = c.renderer.g
        c.renderer.g = () => {
            let o = g()
            o.attr = fail
            return o
        }
        assert.throws(() => addTextByChart(c, [1, 2], 't'), (err) => err === err0)
        assert.deepStrictEqual(c.rec.map((r) => `${r.kind}.${r.op}`), ['g.new', 'g.add', 'g.destroy'])
        //對照: 不拋錯者不移除
        let ok = fakeChart()
        addTextByChart(ok, [1, 2], 't')
        assert.ok(!ok.rec.some((r) => r.op === 'destroy'))
    })

    it('addTextByChart: 文字加入該次建立之群組(文字之位置由群組之transform決定), 群組直接加入圖', function() {
        let c = fakeChart()
        let made = {}
        let parents = {}
        for (let kind of ['g', 'text']) {
            let f = c.renderer[kind]
            c.renderer[kind] = (...a) => {
                let o = f(...a)
                o.add = (...b) => {
                    parents[kind] = b
                    return o
                }
                made[kind] = o
                return o
            }
        }
        addTextByChart(c, [1, 2], 't')
        assert.strictEqual(parents.g.length, 0, '群組直接加入圖')
        assert.strictEqual(parents.text.length, 1)
        assert.ok(parents.text[0] === made.g, '文字須加入該群組')
    })

})


//選項: 一律經getOptReader(超出範圍或無效者用預設, 不夾; 字串型數字轉為數值; 不讀繼承鍵)
describe('unit-addByChart: 選項統一經getOptReader', function() {

    //以觀察函數讀出各選項之實際採用值
    let obs = {
        lineWidth: (v) => {
            let c = fakeChart(); addLineByChart(c, [0, 0], [1, 1], { lineWidth: v }); return attrOf(c, 'path')['stroke-width']
        },
        indLineWidth: (v) => {
            let c = fakeChart(); addIndicatorTextByChart(c, [[0, 0]], [0, 0], [0, 0], 't', { lineWidth: v }); return attrOf(c, 'path')['stroke-width']
        },
        edgeWidthCircle: (v) => {
            let c = fakeChart(); addCircleByChart(c, [0, 0], 1, { edgeWidth: v }); return attrOf(c, 'circle')['stroke-width']
        },
        edgeWidthRect: (v) => {
            let c = fakeChart(); addRectByChart(c, [0, 0], [1, 1], { edgeWidth: v }); return attrOf(c, 'rect')['stroke-width']
        },
        edgeWidthPolygon: (v) => {
            let c = fakeChart(); addPolygonByChart(c, [[0, 0], [1, 1]], { edgeWidth: v }); return attrOf(c, 'path')['stroke-width']
        },
        radius: (v) => {
            let c = fakeChart(); addRectByChart(c, [0, 0], [1, 1], { radius: v }); return attrOf(c, 'rect').r
        },
        shiftLen: (v) => {
            let c = fakeChart(); addIndicatorTextByChart(c, [[0, 0]], [0, 0], [0, 0], 't', { shiftLen: v }); return newOf(c, 'circle')[0]
        },
        circleSize: (v) => {
            let c = fakeChart(); addIndicatorTextByChart(c, [[0, 0]], [0, 0], [0, 0], 't', { circleSize: v }); return newOf(c, 'circle')[2]
        },
    }
    //預設值
    let defs = { lineWidth: 2, indLineWidth: 1, edgeWidthCircle: 1, edgeWidthRect: 1, edgeWidthPolygon: 2, radius: 0, shiftLen: 20, circleSize: 4 }

    for (let [key, f] of Object.entries(obs)) {
        it(`${key}: 無效或負值(不夾)用預設${defs[key]}`, function() {
            for (let v of BAD_NONNEG) {
                assert.strictEqual(f(v), defs[key], `${key}=${String(v)}`)
            }
        })
        it(`${key}: 0、'0'、字串型數字為有效值, 轉為數值`, function() {
            for (let [v, exp] of GOOD_NONNEG) {
                let got = f(v)
                assert.ok(Object.is(got, exp), `${key}=${String(v)}得${String(got)}`)
            }
        })
    }

    it('fontSize: 小於6、無效用預設11(不夾至6); 6以上與字串型數字採用', function() {
        let f = (v) => {
            let c = fakeChart(); addTextByChart(c, [0, 0], 't', { fontSize: v }); return c.rec.find((r) => r.kind === 'text' && r.op === 'css').args[0].fontSize
        }
        for (let v of [...BAD_NUM, 5.9999, 5, 0, -3, '5', '0x10']) {
            assert.strictEqual(f(v), '11pt', String(v))
        }
        assert.strictEqual(f(6), '6pt')
        assert.strictEqual(f('8'), '8pt')
        assert.strictEqual(f(12.5), '12.5pt')
        assert.strictEqual(f(' 20 '), '20pt')
    })

    it('zIndex: 預設undefined; NaN、無限大、非數字用預設; 0、負數、字串型數字採用(轉為數值)', function() {
        let fs = {
            circle: (v) => {
                let c = fakeChart(); addCircleByChart(c, [0, 0], 1, { zIndex: v }); return attrOf(c, 'circle').zIndex
            },
            line: (v) => {
                let c = fakeChart(); addLineByChart(c, [0, 0], [1, 1], { zIndex: v }); return attrOf(c, 'path').zIndex
            },
            polygon: (v) => {
                let c = fakeChart(); addPolygonByChart(c, [[0, 0], [1, 1]], { zIndex: v }); return attrOf(c, 'path').zIndex
            },
            rect: (v) => {
                let c = fakeChart(); addRectByChart(c, [0, 0], [1, 1], { zIndex: v }); return attrOf(c, 'rect').zIndex
            },
            textG: (v) => {
                let c = fakeChart(); addTextByChart(c, [0, 0], 't', { zIndex: v }); return attrOf(c, 'g').zIndex
            },
            textT: (v) => {
                let c = fakeChart(); addTextByChart(c, [0, 0], 't', { zIndex: v }); return attrOf(c, 'text').zIndex
            },
        }
        for (let [k, f] of Object.entries(fs)) {
            for (let v of [NaN, Infinity, -Infinity, 'abc', '0x10', '', true, {}, [], null, undefined, ...EXOTIC]) {
                assert.strictEqual(f(v), undefined, `${k} zIndex=${String(v)}`)
            }
            for (let [v, exp] of [[0, 0], [-1, -1], [2.5, 2.5], ['3', 3], [10, 10]]) {
                assert.ok(Object.is(f(v), exp), `${k} zIndex=${String(v)}`)
            }
        }
    })

    it('textAlign: left、center、right採用; 舊拼法rigth與其他值用預設center', function() {
        let f = (v) => {
            let c = fakeChart(); addTextByChart(c, [0, 0], 't', { textAlign: v }); return attrOf(c, 'text')['text-anchor']
        }
        assert.strictEqual(f('left'), 'start')
        assert.strictEqual(f('center'), 'middle')
        assert.strictEqual(f('right'), 'end')
        for (let v of ['rigth', 'LEFT', 'Right', ' left', '', 5, null, undefined, true, {}]) {
            assert.strictEqual(f(v), 'middle', String(v))
        }
    })

    it('connAlign: left、right採用; 其他值用預設left', function() {
        let f = (v) => {
            let c = fakeChart(); addIndicatorTextByChart(c, [[0, 0]], [0, 0], [0, 0], 't', { connAlign: v }); return newOf(c, 'circle')[0]
        }
        assert.strictEqual(f('right'), -20)
        assert.strictEqual(f('left'), 20)
        for (let v of ['center', 'Right', ' right', '', 5, null, undefined, true, {}]) {
            assert.strictEqual(f(v), 20, String(v))
        }
    })

    it('顏色與線型字串: 非空字串採用, 其餘用預設', function() {
        let fs = [
            ['edgeColor', (v) => {
                let c = fakeChart(); addCircleByChart(c, [0, 0], 1, { edgeColor: v }); return attrOf(c, 'circle').stroke
            }, '#000'],
            ['faceColor', (v) => {
                let c = fakeChart(); addCircleByChart(c, [0, 0], 1, { faceColor: v }); return attrOf(c, 'circle').fill
            }, 'transparent'],
            ['rect.edgeColor', (v) => {
                let c = fakeChart(); addRectByChart(c, [0, 0], [1, 1], { edgeColor: v }); return attrOf(c, 'rect').stroke
            }, '#000'],
            ['rect.faceColor', (v) => {
                let c = fakeChart(); addRectByChart(c, [0, 0], [1, 1], { faceColor: v }); return attrOf(c, 'rect').fill
            }, 'transparent'],
            ['polygon.edgeColor', (v) => {
                let c = fakeChart(); addPolygonByChart(c, [[0, 0], [1, 1]], { edgeColor: v }); return attrOf(c, 'path').stroke
            }, '#000'],
            ['polygon.faceColor', (v) => {
                let c = fakeChart(); addPolygonByChart(c, [[0, 0], [1, 1]], { faceColor: v }); return attrOf(c, 'path').fill
            }, 'transparent'],
            ['lineColor', (v) => {
                let c = fakeChart(); addLineByChart(c, [0, 0], [1, 1], { lineColor: v }); return attrOf(c, 'path').stroke
            }, '#000'],
            ['indicator.lineColor', (v) => {
                let c = fakeChart(); addIndicatorTextByChart(c, [[0, 0]], [0, 0], [0, 0], 't', { lineColor: v }); return attrOf(c, 'path').stroke
            }, '#aaa'],
            ['circleColor', (v) => {
                let c = fakeChart(); addIndicatorTextByChart(c, [[0, 0]], [0, 0], [0, 0], 't', { circleColor: v }); return attrOf(c, 'circle').fill
            }, '#999'],
            ['lineStyle', (v) => {
                let c = fakeChart(); addLineByChart(c, [0, 0], [1, 1], { lineStyle: v }); return attrOf(c, 'path')['stroke-dasharray']
            }, undefined],
        ]
        for (let [k, f, def] of fs) {
            for (let v of BAD_STR) {
                assert.strictEqual(f(v), def, `${k}=${String(v)}`)
            }
            let good = k === 'lineStyle' ? 'Dash' : 'red'
            assert.strictEqual(f(good), k === 'lineStyle' ? '4,3' : 'red', k)
        }
    })

    it('addIndicatorTextByChart: lineStyle與zIndex傳給指向線(與改前相同), 未給時用預設', function() {
        let c = fakeChart()
        addIndicatorTextByChart(c, [[0, 0]], [0, 0], [0, 0], 't', { lineStyle: 'Dash', zIndex: 7 })
        for (let n of [0, 1]) {
            let a = attrOf(c, 'path', n)
            assert.strictEqual(a['stroke-dasharray'], '4,3')
            assert.strictEqual(a.zIndex, 7)
        }
    })

    it('addIndicatorTextByChart: zIndex用於指向線、拉遠平移線、圓點、文字群組與文字之全部元素; 未給或無效者全部為undefined', function() {
        for (let [v, z] of [[10, 10], [-1, -1], [0, 0], ['3', 3], [undefined, undefined], ['abc', undefined]]) {
            let c = fakeChart()
            addIndicatorTextByChart(c, [[0, 0], [1, 1]], [0, 0], [0, 0], 't', { zIndex: v })
            let rs = c.rec.filter((r) => r.op === 'attr')
            assert.deepStrictEqual(rs.map((r) => r.kind), ['path', 'path', 'path', 'circle', 'g', 'text'])
            for (let r of rs) {
                assert.strictEqual(r.args[0].zIndex, z, `${r.kind} ${String(v)}`)
            }
        }
    })

    //spec(帳本R17): 全部元素皆帶同一zIndex, 不因該鍵是否可列舉而有一半未帶
    it('addIndicatorTextByChart: 不可列舉之自有zIndex亦用於全部元素; 無效者全部為undefined', function() {
        for (let [v, z] of [[5, 5], ['3', 3], [0, 0], ['abc', undefined]]) {
            let c = fakeChart()
            addIndicatorTextByChart(c, [[0, 0], [1, 1]], [0, 0], [0, 0], 't', Object.defineProperty({}, 'zIndex', { value: v }))
            let rs = c.rec.filter((r) => r.op === 'attr')
            assert.deepStrictEqual(rs.map((r) => [r.kind, r.args[0].zIndex]), ['path', 'path', 'path', 'circle', 'g', 'text'].map((k) => [k, z]), String(v))
        }
    })

    it('addIndicatorTextByChart: zIndex或文字之選項讀取拋錯者該鍵用預設, 不拋錯, 其餘鍵照用', function() {
        let run = (opt) => {
            let c = fakeChart()
            addIndicatorTextByChart(c, [[0, 0]], [0, 0], [0, 0], 't', opt)
            return enc(c.rec)
        }
        let boom = (key, more) => Object.defineProperty({ ...more }, key, {
            enumerable: true,
            get() {
                throw new Error('boom')
            },
        })
        assert.deepStrictEqual(run(boom('zIndex', { fontSize: 20 })), run({ fontSize: 20 }))
        assert.deepStrictEqual(run(boom('style', { zIndex: 5 })), run({ zIndex: 5 }))
    })

    //spec(JSDoc): style與attr合併於後, 與fontSize、textAlign、zIndex同時給時以style、attr為準
    it('addTextByChart: style、attr與fontSize、textAlign、zIndex同時給時以style、attr為準; 群組之層級仍為zIndex', function() {
        let c = fakeChart()
        addTextByChart(c, [0, 0], 't', { fontSize: 20, textAlign: 'right', zIndex: 5, style: { fontSize: '8px', fontFamily: 'Arial' }, attr: { 'text-anchor': 'start', 'zIndex': 9 } })
        let css = c.rec.find((r) => r.kind === 'text' && r.op === 'css').args[0]
        assert.strictEqual(css.fontSize, '8px')
        assert.strictEqual(css.fontFamily, 'Arial')
        assert.strictEqual(attrOf(c, 'text')['text-anchor'], 'start')
        assert.strictEqual(attrOf(c, 'text').zIndex, 9)
        assert.strictEqual(attrOf(c, 'g').zIndex, 5)
    })

    it('style與attr: 非空物件採用, 其餘用預設空物件', function() {
        let f = (o) => {
            let c = fakeChart(); addTextByChart(c, [0, 0], 't', o); return [c.rec.find((r) => r.kind === 'text' && r.op === 'css').args[0], attrOf(c, 'text')]
        }
        let [css, a] = f({ style: { color: 'red' }, attr: { fill: 'blue' } })
        assert.strictEqual(css.color, 'red')
        assert.strictEqual(a.fill, 'blue')
        for (let v of [null, undefined, 5, 'abc', [], {}]) {
            let [css2, a2] = f({ style: v, attr: v })
            assert.strictEqual(css2.color, '#000')
            assert.ok(!('fill' in a2))
            assert.ok(!('0' in css2) && !('0' in a2), String(v)) //字串不逐字展開
        }
    })

    it('opt為undefined、null、非一般物件(陣列、字串、類別實例)時全部用預設而不拋錯', function() {
        class O {
            constructor() {
                this.edgeWidth = 7
            }
        }
        for (let opt of [undefined, null, [], 'abc', 5, new O(), new Map()]) {
            let c = fakeChart()
            addCircleByChart(c, [0, 0], 1, opt)
            assert.strictEqual(attrOf(c, 'circle')['stroke-width'], 1, String(opt))
        }
    })

    it('只讀自有屬性, 繼承鍵視為未給(用預設); getter可讀', function() {
        let c = fakeChart()
        addCircleByChart(c, [0, 0], 1, Object.create({ edgeWidth: 7, edgeColor: 'red' }))
        assert.strictEqual(attrOf(c, 'circle')['stroke-width'], 1)
        assert.strictEqual(attrOf(c, 'circle').stroke, '#000')
        let c2 = fakeChart()
        addCircleByChart(c2, [0, 0], 1, {
            get edgeWidth() {
                return 7
            }
        })
        assert.strictEqual(attrOf(c2, 'circle')['stroke-width'], 7)
        let c3 = fakeChart()
        addCircleByChart(c3, [0, 0], 1, {
            get edgeWidth() {
                throw new Error(SECRET)
            }
        })
        assert.strictEqual(attrOf(c3, 'circle')['stroke-width'], 1)
    })

    it('全部add*ByChart: 繼承鍵(含繼承之有效值)視為未給, 輸出與未給opt逐值相同; 同值為自有鍵時輸出不同(對照, 證明測得出)', function() {
        let textKeys = { fontSize: 20, textAlign: 'right', zIndex: 5, style: { color: 'red' }, attr: { a: 1 } }
        let CASES = [
            ['addCircleByChart', (c, o) => addCircleByChart(c, [1, 2], 3, o), { edgeWidth: 9, edgeColor: 'red', faceColor: 'blue', zIndex: 5 }],
            ['addLineByChart', (c, o) => addLineByChart(c, [1, 2], [3, 4], o), { lineWidth: 9, lineColor: 'red', lineStyle: 'Dash', zIndex: 5 }],
            ['addPolygonByChart', (c, o) => addPolygonByChart(c, [[0, 0], [5, 0], [5, 5]], o), { edgeWidth: 9, edgeColor: 'red', faceColor: 'blue', zIndex: 5 }],
            ['addPolylineByChart', (c, o) => addPolylineByChart(c, [[0, 0], [5, 0], [5, 5]], o), { lineWidth: 9, lineColor: 'red', lineStyle: 'Dash', zIndex: 5 }],
            ['addRectByChart', (c, o) => addRectByChart(c, [1, 2], [3, 4], o), { edgeWidth: 9, edgeColor: 'red', faceColor: 'blue', radius: 7, zIndex: 5 }],
            ['addTextByChart', (c, o) => addTextByChart(c, [1, 2], 't', o), textKeys],
            ['addRectTextByChart', (c, o) => addRectTextByChart(c, [1, 2], [3, 4], 't', o), { edgeWidth: 9, radius: 7, ...textKeys }],
            ['addRectCenterTextByChart', (c, o) => addRectCenterTextByChart(c, [1, 2], [3, 4], 't', o), { edgeWidth: 9, radius: 7, ...textKeys }],
            ['addIndicatorTextByChart', (c, o) => addIndicatorTextByChart(c, [[1, 2]], [3, 4], [5, 6], 't', o), { lineWidth: 9, lineColor: 'red', lineStyle: 'Dash', circleColor: 'red', connAlign: 'right', shiftLen: 50, circleSize: 9, ...textKeys }],
        ]
        for (let [name, f, proto] of CASES) {
            let base = run((c) => f(c, undefined))
            assert.deepStrictEqual(run((c) => f(c, Object.create(proto))), base, `${name}: 繼承鍵不得被讀取`)
            assert.notDeepStrictEqual(run((c) => f(c, { ...proto })), base, `${name}: 同值為自有鍵時須有差異(對照)`)
            //逐鍵: 每個繼承鍵單獨存在於原型鏈時亦不被讀取(任一鍵偷讀原型鏈即使本案失敗)
            for (let k of Object.keys(proto)) {
                assert.deepStrictEqual(run((c) => f(c, Object.create({ [k]: proto[k] }))), base, `${name}.${k}: 繼承鍵不得被讀取`)
            }
        }
    })

    it('chart須有可用之renderer: undefined、null、數字、字串、空物件、renderer為null或數字、已撤銷之Proxy、讀取renderer拋錯者, 於座標與選項之檢測之前拋固定詞彙之錯誤(含不畫任何元素之addPolylineByChart(null, []))', function() {
        let msg = 'invalid chart: must have a valid renderer'
        let revoked = (() => {
            let r = Proxy.revocable({}, {})
            r.revoke()
            return r.proxy
        })()
        let throwing = {}
        Object.defineProperty(throwing, 'renderer', {
            get() {
                throw new Error(SECRET)
            },
        })
        //函式附帶renderer屬性者(typeof為function, 非物件)亦無效
        let fnChart = Object.assign(function () {}, { renderer: fakeChart().renderer })
        let BAD = [undefined, null, 5, 'abc', true, {}, [], { renderer: null }, { renderer: 5 }, { renderer: 'x' }, { renderer: undefined }, revoked, throwing, fnChart]
        let CALLS = [
            ['addCircleByChart', (c) => addCircleByChart(c, [1, 2], 3)],
            ['addLineByChart', (c) => addLineByChart(c, [1, 2], [3, 4])],
            ['addPolygonByChart', (c) => addPolygonByChart(c, [[0, 0], [5, 0], [5, 5]])],
            ['addPolylineByChart', (c) => addPolylineByChart(c, [[0, 0], [5, 0], [5, 5]])],
            ['addPolylineByChart(空陣列)', (c) => addPolylineByChart(c, [])],
            ['addPolylineByChart(單點)', (c) => addPolylineByChart(c, [[1, 2]])],
            ['addRectByChart', (c) => addRectByChart(c, [1, 2], [3, 4])],
            ['addTextByChart', (c) => addTextByChart(c, [1, 2], 't')],
            ['addRectTextByChart', (c) => addRectTextByChart(c, [1, 2], [3, 4], 't')],
            ['addRectCenterTextByChart', (c) => addRectCenterTextByChart(c, [1, 2], [3, 4], 't')],
            ['addIndicatorTextByChart', (c) => addIndicatorTextByChart(c, [[1, 2]], [3, 4], [5, 6], 't')],
            //chart與座標皆無效時, 先報chart(一般參數依參數次序之第1個)
            ['addCircleByChart(座標亦無效)', (c) => addCircleByChart(c, undefined, 'x')],
            ['addLineByChart(座標亦無效)', (c) => addLineByChart(c, undefined, undefined)],
            ['addRectTextByChart(座標亦無效)', (c) => addRectTextByChart(c, undefined, undefined, 't')],
            ['addRectCenterTextByChart(座標亦無效)', (c) => addRectCenterTextByChart(c, undefined, undefined, 't')],
            ['addPolygonByChart(座標亦無效)', (c) => addPolygonByChart(c, 'x')],
            ['addPolylineByChart(座標亦無效)', (c) => addPolylineByChart(c, 'x')],
            ['addRectByChart(座標亦無效)', (c) => addRectByChart(c, undefined, undefined)],
            ['addTextByChart(座標亦無效)', (c) => addTextByChart(c, undefined, 't')],
            ['addIndicatorTextByChart(座標亦無效)', (c) => addIndicatorTextByChart(c, 'x', undefined, undefined, 't')],
        ]
        for (let [name, f] of CALLS) {
            for (let i = 0; i < BAD.length; i++) {
                let err = null
                try {
                    f(BAD[i])
                }
                catch (e) {
                    err = e
                }
                assert.ok(err instanceof Error, `${name} BAD[${i}]: 須拋錯`)
                assert.ok(err.message === msg, `${name} BAD[${i}]: 訊息須為固定詞彙`)
            }
        }
        //renderer有效之對照: 同一組呼叫於有效chart下不拋錯(含空陣列與單點之折線, 不畫)
        for (let [name, f] of CALLS.slice(0, 11)) {
            let c = fakeChart()
            f(c)
            assert.ok(true, name)
        }
    })

    it('chart.renderer只讀一次(含組合函數之子呼叫): 第2次起讀取拋錯或回null之chart, 仍畫出與一般圖逐值相同之完整元素', function() {
        let CALLS = [
            ['addCircleByChart', (c) => addCircleByChart(c, [1, 2], 3, { debug: true, edgeWidth: -1, funLog: () => {} })],
            ['addLineByChart', (c) => addLineByChart(c, [1, 2], [3, 4], { debug: true, lineWidth: -1, funLog: () => {} })],
            ['addPolygonByChart', (c) => addPolygonByChart(c, [[0, 0], [5, 0], [5, 5]])],
            ['addPolylineByChart', (c) => addPolylineByChart(c, [[0, 0], [5, 0], [5, 5]], { debug: true, lineWidth: -1, funLog: () => {} })],
            ['addRectByChart', (c) => addRectByChart(c, [1, 2], [3, 4], { debug: true, radius: -1, funLog: () => {} })],
            ['addTextByChart', (c) => addTextByChart(c, [1, 2], 't')],
            ['addRectTextByChart', (c) => addRectTextByChart(c, [1, 2], [3, 4], 't')],
            ['addRectCenterTextByChart', (c) => addRectCenterTextByChart(c, [1, 2], [3, 4], 't')],
            ['addIndicatorTextByChart(單點)', (c) => addIndicatorTextByChart(c, [[1, 2]], [3, 4], [5, 6], 't')],
            ['addIndicatorTextByChart(兩點)', (c) => addIndicatorTextByChart(c, [[1, 2], [7, 8]], [3, 4], [5, 6], 't')],
        ]
        for (let [name, f] of CALLS) {
            let base = fakeChart()
            f(base)
            let expected = enc(base.rec)
            assert.ok(expected.length > 0, `${name}: 前提(一般圖須畫出元素)`)
            for (let mode of ['throw', 'null']) {
                let c = fakeChart()
                let renderer = c.renderer
                let reads = 0
                let chart = {
                    get renderer() {
                        reads++
                        if (reads === 1) {
                            return renderer
                        }
                        if (mode === 'throw') {
                            throw new Error(SECRET)
                        }
                        return null
                    },
                }
                f(chart)
                assert.strictEqual(reads, 1, `${name}(${mode}): chart.renderer 只讀一次`)
                assert.deepStrictEqual(enc(c.rec), expected, `${name}(${mode}): 畫出之元素須與一般圖相同`)
            }
        }
    })

    it('addIndicatorTextByChart: 拉遠處之y減半高溢位(只依指向處、平移量與矩形高)者於畫出任何元素之前拋錯', function() {
        throwsNoDraw((c) => addIndicatorTextByChart(c, [[0, -1.5e308]], [0, 0], [1, 1.7e308], 't'), 'invalid ps, rectShift and rectSize: must produce finite coordinates')
        throwsNoDraw((c) => addIndicatorTextByChart(c, [[1e308, 0]], [1e308, 0], [1, 1], 't'), 'invalid ps, rectShift and rectSize: must produce finite coordinates')
    })

    it('opt無效時不輸出任何console訊息(不回顯輸入值)', function() {
        let logs = []
        let ori = {}
        for (let k of ['log', 'warn', 'error', 'info', 'debug']) {
            ori[k] = console[k]
            console[k] = (...a) => logs.push([k, ...a])
        }
        try {
            let c = fakeChart()
            addCircleByChart(c, [0, 0], 1, { edgeWidth: SECRET, edgeColor: 5, zIndex: SECRET })
            addTextByChart(c, [0, 0], 't', { fontSize: SECRET, textAlign: SECRET })
            assert.throws(() => addCircleByChart(fakeChart(), SECRET, 1))
        }
        finally {
            for (let k of Object.keys(ori)) {
                console[k] = ori[k]
            }
        }
        assert.deepStrictEqual(logs, [])
    })

})
