import getOptReader from 'wsemi/src/getOptReader.mjs'
import { readPoint, readSize, chkFinite, restText } from './_readPair.mjs'
import { chkRenderer } from './_plotArea.mjs'
import addRectByChart from './addRectByChart.mjs'
import addTextByChart from './addTextByChart.mjs'


/**
 * 於圖上加入矩形並於其中心加入文字
 *
 * 座標與尺寸為一般參數，無效(含組合後超出有限範圍)即拋錯(固定詞彙，不含輸入值)，且拋錯時不畫出任何元素
 *
 * @param {Object} chart 輸入Highcharts圖物件
 * @param {Object|Array} rectLeftTop 輸入矩形左上角座標，為{ x, y }物件或[x, y]陣列，單位為像素
 * @param {Object|Array} rectSize 輸入矩形尺寸，為{ w, h }物件或[w, h]陣列，各分量須不小於0，單位為像素
 * @param {String} text 輸入文字(可含HTML標籤)
 * @param {Object} [opt={}] 輸入設定物件，同addRectByChart與addTextByChart，各鍵只讀一次，矩形與文字用同一份設定
 */
function addRectTextByChart(chart, rectLeftTop, rectSize, text, opt = {}) {

    //chart, renderer只讀一次(以僅含該renderer之物件交給子函數, 不使其重讀chart.renderer)
    let c = { renderer: chkRenderer(chart) }

    //x, y
    let [x, y] = readPoint(rectLeftTop, 'rectLeftTop')

    //w, h
    let [w, h] = readSize(rectSize, 'rectSize')

    //_lt
    let _lt = { x, y }

    //_p
    let _p = { x: x + w / 2, y: y + h / 2 }
    chkFinite('rectLeftTop and rectSize', [_p.x, _p.y])

    //optSub, 各鍵(含style與attr之內容)只讀一次, 矩形與文字共用讀得之值
    let optSub = restText(getOptReader('w-highcharts addRectTextByChart', opt))

    //addRectByChart
    addRectByChart(c, _lt, { w, h }, optSub)

    //addTextByChart
    addTextByChart(c, _p, text, optSub)

}

export default addRectTextByChart
