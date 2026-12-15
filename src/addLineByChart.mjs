import getOptReader from 'wsemi/src/getOptReader.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import { readPoint } from './_readPair.mjs'
import { chkRenderer } from './_plotArea.mjs'
import getStrokeFromLineStyle from './getStrokeFromLineStyle.mjs'


/**
 * 於圖上加入線段
 *
 * 座標為一般參數，無效即拋錯(固定詞彙，不含輸入值)，且拋錯時不畫出任何元素
 *
 * @param {Object} chart 輸入Highcharts圖物件
 * @param {Object|Array} p1 輸入起點座標，為{ x, y }物件或[x, y]陣列，單位為像素
 * @param {Object|Array} p2 輸入終點座標，為{ x, y }物件或[x, y]陣列，單位為像素
 * @param {Object} [opt={}] 輸入設定物件，只讀其自有屬性，非一般物件時全用預設
 * @param {Number} [opt.lineWidth=2] 輸入線寬數字，須為不小於0之數字，超出範圍用預設，預設2
 * @param {String} [opt.lineColor='#000'] 輸入線色字串，須為非空字串，預設'#000'
 * @param {String} [opt.lineStyle='Solid'] 輸入線型字串，須為非空字串，預設'Solid'
 * @param {Number} [opt.zIndex=undefined] 輸入層級數字，須為數字，預設undefined
 */
function addLineByChart(chart, p1, p2, opt = {}) {

    //chart, 一般參數先於選項讀取檢測(無效即拋錯, 不留副作用, 如不觸發選項之警告回呼)
    let ren = chkRenderer(chart)

    //cx1,cy1,cx2,cy2
    let [cx1, cy1] = readPoint(p1, 'p1')
    let [cx2, cy2] = readPoint(p2, 'p2')

    //rd
    let rd = getOptReader('w-highcharts addLineByChart', opt)

    //lineWidth
    let lineWidth = rd.num('lineWidth', 2, { min: 0 }, 'a non-negative number')

    //lineColor
    let lineColor = rd('lineColor', '#000', isestr, 'a non-empty string', '\'#000\'')

    //lineStyle
    let lineStyle = rd('lineStyle', 'Solid', isestr, 'a non-empty string', '\'Solid\'')

    //zIndex
    let zIndex = rd.num('zIndex', undefined, {}, 'a number')

    //attr
    let attr = {
        'name': 'hcextra',
        'stroke-width': lineWidth,
        'stroke': lineColor,
        ...getStrokeFromLineStyle(lineStyle),
        zIndex, //attr不能用z-index
    }

    //line
    ren.path(['M', cx1, cy1, 'L', cx2, cy2])
        .attr(attr)
        .add()

}


export default addLineByChart
