import { readPlotArea, chkPlotArea } from './_plotArea.mjs'
import addRectCenterTextByChart from './addRectCenterTextByChart.mjs'


/**
 * 於圖上繪製無有效資料之提示框(置於繪圖區中心)
 *
 * 位置取繪圖區中心(plotLeft+plotWidth/2, plotTop+plotHeight/2)，不經軸範圍換算，故空圖(軸無範圍)與inverted圖皆畫在繪圖區中心；
 * 繪圖區無效(非有限數字)即拋錯(固定詞彙，不含輸入值)，且拋錯時不畫出任何元素
 *
 * @param {Object} chart 輸入Highcharts圖物件
 * @param {Object} [opt={}] 輸入設定物件，保留供相容，目前無任何選項有作用(原invXY與cvLim已不影響位置)
 */
// eslint-disable-next-line no-unused-vars
function renderNoDataByChart(chart, opt = {}) {

    //rectSize
    let rectSize = { w: 100, h: 40 }

    //area, 繪圖區
    let area = readPlotArea(chart)
    chkPlotArea(area)

    //p, 繪圖區中心(各自有限之左上角與寬高相加可能溢位, 溢位者視為無效之繪圖區)
    let p = [area.rl + area.rw / 2, area.rt + area.rh / 2]
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) {
        throw new Error('invalid chart: must have a valid plot area')
    }

    //addRectCenterTextByChart
    addRectCenterTextByChart(chart, p, rectSize, `<tspan x="0" dy="-0.1rem">無有效資料</tspan><tspan x="0" dy="1.0rem" style="font-size:10pt;">No data</tspan>`, { edgeColor: '#f26', faceColor: '#fff', zIndex: 10 })

}


export default renderNoDataByChart
