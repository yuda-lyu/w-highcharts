import arrLength from 'wsemi/src/arrLength.mjs'
import getOptReader from 'wsemi/src/getOptReader.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import { readPoint, readSize, chkFinite, isArr, at, restText } from './_readPair.mjs'
import { chkRenderer } from './_plotArea.mjs'
import addLineByChart from './addLineByChart.mjs'
import addCircleByChart from './addCircleByChart.mjs'
import addTextByChart from './addTextByChart.mjs'


/**
 * 於圖上加入指向線、拉遠平移線、圓點與文字(指示註記)
 *
 * 座標與尺寸為一般參數，無效(含組合後超出有限範圍)即拋錯(固定詞彙，不含輸入值)，且拋錯時不畫出任何元素
 *
 * @param {Object} chart 輸入Highcharts圖物件
 * @param {Array} ps 輸入指向處座標陣列，須為1或2個點，各點為{ x, y }物件或[x, y]陣列，單位為像素
 * @param {Object|Array} rectShift 輸入由第1個指向處拉遠之平移量，為{ x, y }物件或[x, y]陣列，單位為像素
 * @param {Object|Array} rectSize 輸入文字矩形尺寸，為{ w, h }物件或[w, h]陣列，各分量須不小於0，單位為像素
 * @param {String} text 輸入文字(可含HTML標籤)
 * @param {Object} [opt={}] 輸入設定物件，只讀其自有屬性且各鍵只讀一次，非一般物件時全用預設，亦傳給addTextByChart
 * @param {Number} [opt.lineWidth=1] 輸入線寬數字，須為不小於0之數字，超出範圍用預設，預設1
 * @param {String} [opt.lineColor='#aaa'] 輸入線色字串，須為非空字串，預設'#aaa'
 * @param {String} [opt.lineStyle='Solid'] 輸入線型字串，須為非空字串，預設'Solid'
 * @param {String} [opt.circleColor='#999'] 輸入圓點顏色字串，須為非空字串，預設'#999'
 * @param {String} [opt.connAlign='left'] 輸入連接線方向字串，可選'left'、'right'，其餘用預設，預設'left'
 * @param {Number} [opt.shiftLen=20] 輸入平移線長度數字，須為不小於0之數字，超出範圍用預設，預設20
 * @param {Number} [opt.circleSize=4] 輸入圓點半徑數字，須為不小於0之數字，超出範圍用預設，預設4
 * @param {Number} [opt.zIndex=undefined] 輸入層級數字，用於線、圓點與文字，須為數字，預設undefined
 */
function addIndicatorTextByChart(chart, ps, rectShift, rectSize, text, opt = {}) {

    //chart, 一般參數先於選項讀取檢測(無效即拋錯, 不留副作用, 如不觸發選項之警告回呼); renderer只讀一次(以僅含該renderer之物件交給子函數, 不使其重讀chart.renderer)
    let c = { renderer: chkRenderer(chart) }

    //ps, 指向處(1或2點); 點數僅讀一次
    let np = isArr(ps) ? arrLength(ps) : null
    if (np !== 1 && np !== 2) {
        throw new Error('invalid ps: must be an array of 1 or 2 points')
    }

    //px,py 指向處
    let [px1, py1] = readPoint(at(ps, 0), 'ps[0]')
    let px2 = null
    let py2 = null
    if (np === 2) {
        let r2 = readPoint(at(ps, 1), 'ps[1]')
        px2 = r2[0]
        py2 = r2[1]
    }

    //sx,sy 平移量
    let [sx, sy] = readPoint(rectShift, 'rectShift')

    //w, h
    let [w, h] = readSize(rectSize, 'rectSize')

    //nx,ny 拉遠處, 只依一般參數, 先於選項讀取檢測(溢位即拋錯, 不觸發選項之警告回呼)
    let nx = px1 + sx
    let ny = py1 + sy
    chkFinite('ps, rectShift and rectSize', [nx, ny, ny - h / 2])

    //rd
    let rd = getOptReader('w-highcharts addIndicatorTextByChart', opt)

    //optText, 交給文字之設定, 先於其餘鍵取得(其後之警告回呼增刪、改寫opt或style、attr之內容者不影響); zIndex明確轉交, 使不可列舉之自有zIndex亦用於文字; 不以展開取得(讀取拋錯之鍵展開即拋錯)
    let optText = restText(rd)
    if (rd.status('zIndex') === 'given') {
        optText.zIndex = rd.read('zIndex')
    }

    //lineWidth
    let lineWidth = rd.num('lineWidth', 1, { min: 0 }, 'a non-negative number')

    //lineColor
    let lineColor = rd('lineColor', '#aaa', isestr, 'a non-empty string', '\'#aaa\'')

    //lineStyle
    let lineStyle = rd('lineStyle', 'Solid', isestr, 'a non-empty string', '\'Solid\'')

    //circleColor
    let circleColor = rd('circleColor', '#999', isestr, 'a non-empty string', '\'#999\'')

    //connAlign
    let connAlign = rd.enum('connAlign', 'left', ['left', 'right'], 'one of \'left\', \'right\'')

    //shiftLen
    let shiftLen = rd.num('shiftLen', 20, { min: 0 }, 'a non-negative number')

    //circleSize
    let circleSize = rd.num('circleSize', 4, { min: 0 }, 'a non-negative number')

    //zIndex
    let zIndex = rd.num('zIndex', undefined, {}, 'a number')

    //ntx,nty 拉遠平移圓點處
    let ntx = nx + shiftLen
    if (connAlign === 'right') {
        ntx = nx - shiftLen
    }
    let nty = ny

    //x, y 矩形左上角座標
    let x = ntx + circleSize
    if (connAlign === 'right') {
        x = ntx - w - circleSize
    }
    let y = nty - h / 2

    //文字定位座標
    let tx = x + w / 2
    let ty = y + h / 2

    //組合後之座標須皆為有限數字(各自有效之輸入相加後可能溢位), 於畫出任何元素之前檢測
    chkFinite('ps, rectShift and rectSize', [nx, ny, ntx, nty, x, y, tx, ty])

    //線之設定(指向線與拉遠平移線)
    let optLine = { lineWidth, lineColor, lineStyle, zIndex }

    //addLineByChart 指向線
    addLineByChart(c, { x: px1, y: py1 }, { x: nx, y: ny }, optLine)
    if (px2 !== null && py2 !== null) {
        addLineByChart(c, { x: px2, y: py2 }, { x: nx, y: ny }, optLine)
    }

    //addLineByChart 拉遠平移線
    addLineByChart(c, { x: nx, y: ny }, { x: ntx, y: nty }, optLine)

    //addCircleByChart 拉遠平移圓點
    addCircleByChart(c, { x: ntx, y: nty }, circleSize, { edgeWidth: 0, faceColor: circleColor, zIndex })

    //addTextByChart 文字
    addTextByChart(c, { x: tx, y: ty }, text, optText)

}


export default addIndicatorTextByChart
