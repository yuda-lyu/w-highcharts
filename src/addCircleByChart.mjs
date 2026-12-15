import getOptReader from 'wsemi/src/getOptReader.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import { readPoint, readNonNeg } from './_readPair.mjs'
import { chkRenderer } from './_plotArea.mjs'


/**
 * 於圖上加入圓
 *
 * 座標與半徑為一般參數，無效即拋錯(固定詞彙，不含輸入值)，且拋錯時不畫出任何元素
 *
 * @param {Object} chart 輸入Highcharts圖物件
 * @param {Object|Array} p 輸入圓心座標，為{ x, y }物件或[x, y]陣列，單位為像素
 * @param {Number} size 輸入圓半徑，須為不小於0之有限數字(字串型數字可)，單位為像素
 * @param {Object} [opt={}] 輸入設定物件，只讀其自有屬性，非一般物件時全用預設
 * @param {Number} [opt.edgeWidth=1] 輸入邊線寬度數字，須為不小於0之數字，超出範圍用預設，預設1
 * @param {String} [opt.edgeColor='#000'] 輸入邊線顏色字串，須為非空字串，預設'#000'
 * @param {String} [opt.faceColor='transparent'] 輸入填滿顏色字串，須為非空字串，預設'transparent'
 * @param {Number} [opt.zIndex=undefined] 輸入層級數字，須為數字，預設undefined
 */
function addCircleByChart(chart, p, size, opt = {}) {

    //chart, 一般參數先於選項讀取檢測(無效即拋錯, 不留副作用, 如不觸發選項之警告回呼)
    let ren = chkRenderer(chart)

    //x, y
    let [x, y] = readPoint(p, 'p')

    //r
    let r = readNonNeg(size, 'size')

    //rd
    let rd = getOptReader('w-highcharts addCircleByChart', opt)

    //edgeWidth
    let edgeWidth = rd.num('edgeWidth', 1, { min: 0 }, 'a non-negative number')

    //edgeColor
    let edgeColor = rd('edgeColor', '#000', isestr, 'a non-empty string', '\'#000\'')

    //faceColor
    let faceColor = rd('faceColor', 'transparent', isestr, 'a non-empty string', '\'transparent\'')

    //zIndex
    let zIndex = rd.num('zIndex', undefined, {}, 'a number')

    //circle, 使用入口檢測時取得之renderer(不重讀chart.renderer)
    ren.circle(x, y, r)
        .attr({
            'name': 'hcextra',
            'fill': faceColor,
            'stroke-width': edgeWidth,
            'stroke': edgeColor,
            zIndex, //attr不能用z-index
        })
        .add()

}


export default addCircleByChart
