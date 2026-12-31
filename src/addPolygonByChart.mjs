import getOptReader from 'wsemi/src/getOptReader.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import { readPoints } from './_readPair.mjs'
import { chkRenderer } from './_plotArea.mjs'


/**
 * 於圖上加入多邊形
 *
 * 頂點為3個以上而首尾兩點不同者自動閉合(邊線含末點至首點之一段)；首尾兩點相同者依所給之點畫出；
 * 座標為一般參數，無效即拋錯(固定詞彙，不含輸入值)，各點先全部檢測過才畫，拋錯時不畫出任何元素
 *
 * @param {Object} chart 輸入Highcharts圖物件
 * @param {Array} ps 輸入各頂點座標陣列，各點為{ x, y }物件或[x, y]陣列，單位為像素；空陣列時畫出空路徑
 * @param {Object} [opt={}] 輸入設定物件，只讀其自有屬性，非一般物件時全用預設
 * @param {Number} [opt.edgeWidth=2] 輸入邊線寬度數字，須為不小於0之數字，超出範圍用預設，預設2
 * @param {String} [opt.edgeColor='#000'] 輸入邊線顏色字串，須為非空字串，預設'#000'
 * @param {String} [opt.faceColor='transparent'] 輸入填滿顏色字串，須為非空字串，預設'transparent'
 * @param {Number} [opt.zIndex=undefined] 輸入層級數字，須為數字，預設undefined
 */
function addPolygonByChart(chart, ps, opt = {}) {

    //chart, 一般參數先於選項讀取檢測(無效即拋錯, 不留副作用, 如不觸發選項之警告回呼)
    let ren = chkRenderer(chart)

    //pts
    let pts = readPoints(ps, 'ps')

    //rd
    let rd = getOptReader('w-highcharts addPolygonByChart', opt)

    //edgeWidth
    let edgeWidth = rd.num('edgeWidth', 2, { min: 0 }, 'a non-negative number')

    //edgeColor
    let edgeColor = rd('edgeColor', '#000', isestr, 'a non-empty string', '\'#000\'')

    //faceColor
    let faceColor = rd('faceColor', 'transparent', isestr, 'a non-empty string', '\'transparent\'')

    //zIndex
    let zIndex = rd.num('zIndex', undefined, {}, 'a number')

    //p
    let p = []
    for (let k = 0; k < pts.length; k++) {
        p.push(k === 0 ? 'M' : 'L')
        p.push(pts[k][0])
        p.push(pts[k][1])
    }

    //閉合, 頂點3個以上而首尾不同者, 使邊線含末點至首點之一段
    let pa = pts[0]
    let pz = pts[pts.length - 1]
    if (pts.length >= 3 && (pa[0] !== pz[0] || pa[1] !== pz[1])) {
        p.push('Z')
    }

    //line
    ren.path(p)
        .attr({
            'name': 'hcextra',
            'stroke-width': edgeWidth,
            'stroke': edgeColor,
            'fill': faceColor,
            zIndex, //attr不能用z-index
        })
        .add()

}


export default addPolygonByChart
