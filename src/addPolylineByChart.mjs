import getOptReader from 'wsemi/src/getOptReader.mjs'
import { readPoints } from './_readPair.mjs'
import { chkRenderer } from './_plotArea.mjs'
import addLineByChart from './addLineByChart.mjs'


/**
 * 於圖上加入折線(相鄰兩點各畫一線段)
 *
 * 座標為一般參數，無效即拋錯(固定詞彙，不含輸入值)，各點先全部檢測過才畫，拋錯時不畫出任何元素；少於2點時不畫
 *
 * @param {Object} chart 輸入Highcharts圖物件
 * @param {Array} ps 輸入各點座標陣列，各點為{ x, y }物件或[x, y]陣列，單位為像素
 * @param {Object} [opt={}] 輸入設定物件，同addLineByChart，各鍵只讀一次，全部線段用同一份設定
 */
function addPolylineByChart(chart, ps, opt = {}) {

    //chart, 少於2點時不畫, 但圖無效仍拋錯; renderer只讀一次(以僅含該renderer之物件交給addLineByChart, 不使其重讀chart.renderer)
    let c = { renderer: chkRenderer(chart) }

    //pts
    let pts = readPoints(ps, 'ps')
    if (pts.length < 2) {
        return
    }

    //optLine, 各鍵只讀一次, 全部線段共用讀得之值(不因opt於繪製途中改變而前後線段樣式不一)
    let optLine = getOptReader('w-highcharts addPolylineByChart', opt).rest()

    //addLineByChart
    for (let k = 1; k < pts.length; k++) {
        addLineByChart(c, pts[k - 1], pts[k], optLine)
    }

}


export default addPolylineByChart
