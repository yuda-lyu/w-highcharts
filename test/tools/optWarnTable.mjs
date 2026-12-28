import addCircleByChart from '../../src/addCircleByChart.mjs'
import addIndicatorTextByChart from '../../src/addIndicatorTextByChart.mjs'
import addLineByChart from '../../src/addLineByChart.mjs'
import addPolygonByChart from '../../src/addPolygonByChart.mjs'
import addPolylineByChart from '../../src/addPolylineByChart.mjs'
import addRectByChart from '../../src/addRectByChart.mjs'
import addRectCenterTextByChart from '../../src/addRectCenterTextByChart.mjs'
import addRectTextByChart from '../../src/addRectTextByChart.mjs'
import addTextByChart from '../../src/addTextByChart.mjs'
import getAxisLimitByChart from '../../src/getAxisLimitByChart.mjs'
import getColor from '../../src/getColor.mjs'
import getConvertLocByChart from '../../src/getConvertLocByChart.mjs'
import getLineSetting from '../../src/getLineSetting.mjs'
import renderTimeTick from '../../src/renderTimeTick.mjs'
import { fakeChart } from './fakeChart.mjs'


//選項警告之測試資料(供unit-optWarn.test.mjs與子行程執行器optWarnRunner.mjs共用): 各函數之呼叫與選項表
//選項表與規則帳本R7一致: [函數, 鍵, 含特徵字串之無效值, 種類描述, 所採預設之描述]


//SECRET, 特徵字串, 無效值中含之, 用以斷言警告不回顯輸入值
let SECRET = 'SECRET-12345'


//CALLS, 各函數之呼叫(餵一個有效且無害之呼叫, opt由呼叫端傳入)
let CALLS = {
    addCircleByChart: (opt) => addCircleByChart(fakeChart(), [0, 0], 1, opt),
    addLineByChart: (opt) => addLineByChart(fakeChart(), [0, 0], [1, 1], opt),
    addPolygonByChart: (opt) => addPolygonByChart(fakeChart(), [[0, 0], [1, 1]], opt),
    addPolylineByChart: (opt) => addPolylineByChart(fakeChart(), [[0, 0], [1, 1]], opt),
    addRectByChart: (opt) => addRectByChart(fakeChart(), [0, 0], [1, 1], opt),
    addTextByChart: (opt) => addTextByChart(fakeChart(), [0, 0], 't', opt),
    addRectTextByChart: (opt) => addRectTextByChart(fakeChart(), [0, 0], [1, 1], 't', opt),
    addRectCenterTextByChart: (opt) => addRectCenterTextByChart(fakeChart(), [0, 0], [1, 1], 't', opt),
    addIndicatorTextByChart: (opt) => addIndicatorTextByChart(fakeChart(), [[0, 0]], [0, 0], [0, 0], 't', opt),
    getAxisLimitByChart: (opt) => getAxisLimitByChart(fakeChart(), opt),
    getConvertLocByChart: (opt) => getConvertLocByChart(fakeChart(), opt),
    getColor: (opt) => getColor(0, opt),
    getLineSetting: (opt) => getLineSetting(0, opt),
    renderTimeTick: (opt) => renderTimeTick({ value: 0, dateTimeLabelFormat: '%Y' }, opt),
}


//GOODS, 各函數之有效選項(不應警告)
let GOODS = {
    addCircleByChart: { edgeWidth: 2, edgeColor: 'red', faceColor: 'blue', zIndex: 1 },
    addLineByChart: { lineWidth: 2, lineColor: 'red', lineStyle: 'Dash', zIndex: 1 },
    addPolygonByChart: { edgeWidth: 2, edgeColor: 'red', faceColor: 'blue', zIndex: 1 },
    addRectByChart: { edgeWidth: 2, edgeColor: 'red', faceColor: 'blue', radius: 3, zIndex: 1 },
    addTextByChart: { fontSize: 12, textAlign: 'right', zIndex: 1, style: { color: 'red' }, attr: { a: 1 } },
    addIndicatorTextByChart: { lineWidth: 2, lineColor: 'red', lineStyle: 'Dash', circleColor: 'red', connAlign: 'right', shiftLen: 5, circleSize: 3, zIndex: 1 },
    getAxisLimitByChart: { indXAxis: 0, indYAxis: 0 },
    getConvertLocByChart: { cvLim: (lims) => lims },
    getColor: { listL: [0.5], listS: [0.5], opacity: 0.5, hueSliceNum: 3 },
    getLineSetting: { listL: [0.5], listS: [0.5], opacity: 0.5, hueSliceNum: 3 },
    renderTimeTick: { format: '%Y', useRenderTimeFirstTickToDay: true },
}


//FWD, 將同一opt原樣再轉給其他函數者(addIndicatorTextByChart將opt轉給addTextByChart, 後者亦自讀zIndex), 該鍵之無效值於轉給之函數(其診斷標籤)另警告一則
//每個函數各自讀取自己之選項(診斷標籤不同, getOptReader之去重亦分開), 故為預期之兩則, 順序為本函數先、被轉給者後
let FWD = {
    'addIndicatorTextByChart.zIndex': ['addTextByChart'],
}


//TBL, 選項表
let NN = 'a non-negative number'
let NES = 'a non-empty string'
let OBJ = { s: SECRET }
let TBL = [
    ['addCircleByChart', 'edgeWidth', SECRET, NN, '1'],
    ['addCircleByChart', 'edgeColor', OBJ, NES, '\'#000\''],
    ['addCircleByChart', 'faceColor', OBJ, NES, '\'transparent\''],
    ['addCircleByChart', 'zIndex', SECRET, 'a number', 'undefined'],
    ['addLineByChart', 'lineWidth', SECRET, NN, '2'],
    ['addLineByChart', 'lineColor', OBJ, NES, '\'#000\''],
    ['addLineByChart', 'lineStyle', OBJ, NES, '\'Solid\''],
    ['addLineByChart', 'zIndex', SECRET, 'a number', 'undefined'],
    ['addPolygonByChart', 'edgeWidth', SECRET, NN, '2'],
    ['addPolygonByChart', 'edgeColor', OBJ, NES, '\'#000\''],
    ['addPolygonByChart', 'faceColor', OBJ, NES, '\'transparent\''],
    ['addPolygonByChart', 'zIndex', SECRET, 'a number', 'undefined'],
    ['addRectByChart', 'edgeWidth', SECRET, NN, '1'],
    ['addRectByChart', 'edgeColor', OBJ, NES, '\'#000\''],
    ['addRectByChart', 'faceColor', OBJ, NES, '\'transparent\''],
    ['addRectByChart', 'radius', SECRET, NN, '0'],
    ['addRectByChart', 'zIndex', SECRET, 'a number', 'undefined'],
    ['addTextByChart', 'fontSize', SECRET, 'a number of at least 6', '11'],
    ['addTextByChart', 'textAlign', SECRET, 'one of \'left\', \'center\', \'right\'', '\'center\''],
    ['addTextByChart', 'zIndex', SECRET, 'a number', 'undefined'],
    ['addTextByChart', 'style', [SECRET], 'a non-empty object', '{}'],
    ['addTextByChart', 'attr', [SECRET], 'a non-empty object', '{}'],
    ['addIndicatorTextByChart', 'lineWidth', SECRET, NN, '1'],
    ['addIndicatorTextByChart', 'lineColor', OBJ, NES, '\'#aaa\''],
    ['addIndicatorTextByChart', 'lineStyle', OBJ, NES, '\'Solid\''],
    ['addIndicatorTextByChart', 'circleColor', OBJ, NES, '\'#999\''],
    ['addIndicatorTextByChart', 'connAlign', SECRET, 'one of \'left\', \'right\'', '\'left\''],
    ['addIndicatorTextByChart', 'shiftLen', SECRET, NN, '20'],
    ['addIndicatorTextByChart', 'circleSize', SECRET, NN, '4'],
    ['addIndicatorTextByChart', 'zIndex', SECRET, 'a number', 'undefined'],
    ['getAxisLimitByChart', 'indXAxis', SECRET, 'an integer from 0 to the number of x axes minus 1', '0'],
    ['getAxisLimitByChart', 'indYAxis', SECRET, 'an integer from 0 to the number of y axes minus 1', '0'],
    ['getConvertLocByChart', 'cvLim', SECRET, 'a function', 'null'],
    ['getColor', 'listL', [SECRET], 'a non-empty array of numbers from 0 to 1', '[0.35, 0.7]'],
    ['getColor', 'listS', [SECRET], 'a non-empty array of numbers from 0 to 1', '[0.9, 0.5, 0.2]'],
    ['getColor', 'opacity', SECRET, 'a number from 0 to 1', '1'],
    ['getColor', 'hueSliceNum', SECRET, 'an integer from 1 to 360', '5'],
    ['renderTimeTick', 'format', OBJ, NES, '\'\''],
    ['renderTimeTick', 'useRenderTimeFirstTickToDay', SECRET, 'a boolean', 'false'],
]


//ALLBAD, 各函數之全部選項皆給無效值之選項物件(由TBL彙整; 組合函數addRectTextByChart、addRectCenterTextByChart併計其所轉交之addRectByChart與addTextByChart)
//供EARLY使用: 一般參數無效時, 只放單一選項者無法察覺「其他選項被提前讀取」(把某選項之讀取提前到一般參數檢測之前, 該選項無效值之警告即出現), 故每列皆帶全部選項
let ALLBAD = {}
for (let [fn, key, bad] of TBL) {
    ALLBAD[fn] = { ...ALLBAD[fn], [key]: bad }
}
ALLBAD.addPolylineByChart = { ...ALLBAD.addLineByChart }
ALLBAD.getLineSetting = { ...ALLBAD.getColor }
ALLBAD.addRectTextByChart = { ...ALLBAD.addRectByChart, ...ALLBAD.addTextByChart }
ALLBAD.addRectCenterTextByChart = { ...ALLBAD.addRectByChart, ...ALLBAD.addTextByChart }


//EARLY, 一般參數(座標、尺寸、半徑、點列)無效之呼叫: [函數, 無效之參數名, 呼叫(opt), 無效之選項]
//規格(V17): 一般參數之檢測先於任何副作用, 故其無效時即拋錯, 不得先讀取選項而觸發選項之警告回呼(opt.funLog)
//各列之無效選項為該函數全部選項(ALLBAD)再疊上該列自帶者
let EARLY_ROWS = [
    ['addCircleByChart', 'p', (opt) => addCircleByChart(fakeChart(), [NaN, 0], 1, opt), { edgeWidth: SECRET }],
    ['addCircleByChart', 'size', (opt) => addCircleByChart(fakeChart(), [0, 0], -1, opt), { edgeWidth: SECRET }],
    ['addLineByChart', 'p1', (opt) => addLineByChart(fakeChart(), [0, NaN], [1, 1], opt), { lineWidth: SECRET }],
    ['addLineByChart', 'p2', (opt) => addLineByChart(fakeChart(), [0, 0], undefined, opt), { lineWidth: SECRET }],
    ['addPolygonByChart', 'ps', (opt) => addPolygonByChart(fakeChart(), [[0, 0], [NaN, 1]], opt), { edgeWidth: SECRET }],
    ['addPolylineByChart', 'ps', (opt) => addPolylineByChart(fakeChart(), [[0, 0], [NaN, 1]], opt), { lineWidth: SECRET }],
    ['addRectByChart', 'rectLeftTop', (opt) => addRectByChart(fakeChart(), [NaN, 0], [1, 1], opt), { edgeWidth: SECRET }],
    ['addRectByChart', 'rectSize', (opt) => addRectByChart(fakeChart(), [0, 0], [-1, 1], opt), { edgeWidth: SECRET }],
    ['addTextByChart', 'p', (opt) => addTextByChart(fakeChart(), [NaN, 0], 't', opt), { fontSize: SECRET }],
    ['addRectTextByChart', 'rectLeftTop', (opt) => addRectTextByChart(fakeChart(), [NaN, 0], [1, 1], 't', opt), { edgeWidth: SECRET, fontSize: SECRET }],
    ['addRectCenterTextByChart', 'p', (opt) => addRectCenterTextByChart(fakeChart(), [NaN, 0], [1, 1], 't', opt), { edgeWidth: SECRET, fontSize: SECRET }],
    ['addIndicatorTextByChart', 'ps', (opt) => addIndicatorTextByChart(fakeChart(), 'x', [0, 0], [0, 0], 't', opt), { lineWidth: SECRET }],
    ['addIndicatorTextByChart', 'ps[0]', (opt) => addIndicatorTextByChart(fakeChart(), [[NaN, 0]], [0, 0], [0, 0], 't', opt), { lineWidth: SECRET }],
    ['addIndicatorTextByChart', 'ps[1]', (opt) => addIndicatorTextByChart(fakeChart(), [[0, 0], [0, NaN]], [0, 0], [0, 0], 't', opt), { lineWidth: SECRET }],
    ['addIndicatorTextByChart', 'rectShift', (opt) => addIndicatorTextByChart(fakeChart(), [[0, 0]], [NaN, 0], [0, 0], 't', opt), { lineWidth: SECRET }],
    ['addIndicatorTextByChart', 'rectSize', (opt) => addIndicatorTextByChart(fakeChart(), [[0, 0]], [0, 0], [-1, 0], 't', opt), { lineWidth: SECRET }],
    //組合後溢位(皆只依一般參數, 先於選項之讀取)
    ['addRectTextByChart', 'rectLeftTop and rectSize', (opt) => addRectTextByChart(fakeChart(), [1.7e308, 0], [1.7e308, 1], 't', opt), { edgeWidth: SECRET, fontSize: SECRET }],
    ['addRectCenterTextByChart', 'p and rectSize', (opt) => addRectCenterTextByChart(fakeChart(), [-1.7e308, 0], [1.7e308, 1], 't', opt), { edgeWidth: SECRET, fontSize: SECRET }],
    ['addIndicatorTextByChart', 'ps, rectShift and rectSize', (opt) => addIndicatorTextByChart(fakeChart(), [[1e308, 0]], [1e308, 0], [1, 1], 't', opt), { lineWidth: SECRET }],
    ['addIndicatorTextByChart', 'ps, rectShift and rectSize', (opt) => addIndicatorTextByChart(fakeChart(), [[0, -1.5e308]], [0, 0], [1, 1.7e308], 't', opt), { lineWidth: SECRET }],
    //chart無效(須有renderer, 先於座標與選項之檢測; 含不畫任何元素之addPolylineByChart(null, []))
    ['addCircleByChart', 'chart', (opt) => addCircleByChart(null, [0, 0], 1, opt), { edgeWidth: SECRET }],
    ['addLineByChart', 'chart', (opt) => addLineByChart({}, [0, 0], [1, 1], opt), { lineWidth: SECRET }],
    ['addPolygonByChart', 'chart', (opt) => addPolygonByChart(undefined, [[0, 0], [1, 1]], opt), { edgeWidth: SECRET }],
    ['addPolylineByChart', 'chart', (opt) => addPolylineByChart(null, [], opt), { lineWidth: SECRET }],
    ['addRectByChart', 'chart', (opt) => addRectByChart({ renderer: null }, [0, 0], [1, 1], opt), { edgeWidth: SECRET }],
    ['addTextByChart', 'chart', (opt) => addTextByChart(5, [0, 0], 't', opt), { fontSize: SECRET }],
    ['addRectTextByChart', 'chart', (opt) => addRectTextByChart(null, [0, 0], [1, 1], 't', opt), { edgeWidth: SECRET, fontSize: SECRET }],
    ['addRectCenterTextByChart', 'chart', (opt) => addRectCenterTextByChart(null, [0, 0], [1, 1], 't', opt), { edgeWidth: SECRET, fontSize: SECRET }],
    ['addIndicatorTextByChart', 'chart', (opt) => addIndicatorTextByChart(null, [[0, 0]], [0, 0], [0, 0], 't', opt), { lineWidth: SECRET }],
    //getColor、renderTimeTick、getAxisLimitByChart、getConvertLocByChart之一般參數
    ['getColor', 'i', (opt) => getColor(-1, opt), { opacity: SECRET, hueSliceNum: SECRET }],
    ['getLineSetting', 'i', (opt) => getLineSetting(-1, opt), { opacity: SECRET, hueSliceNum: SECRET }],
    ['renderTimeTick', 'v', (opt) => renderTimeTick(null, opt), { format: 5, useRenderTimeFirstTickToDay: SECRET }],
    ['getAxisLimitByChart', 'chart.xAxis', (opt) => getAxisLimitByChart(null, opt), { indXAxis: SECRET }],
    ['getAxisLimitByChart', 'chart.yAxis', (opt) => getAxisLimitByChart(fakeChart({ yAxis: [] }), opt), { indXAxis: SECRET }],
    ['getConvertLocByChart', 'chart.yAxis', (opt) => getConvertLocByChart(fakeChart({ yAxis: [] }), opt), { cvLim: SECRET, indXAxis: SECRET }],
]
let EARLY = EARLY_ROWS.map(([fn, name, call, bad]) => [fn, name, call, { ...ALLBAD[fn], ...bad }])


export { SECRET, CALLS, GOODS, TBL, EARLY, FWD, ALLBAD }
