import arrLength from 'wsemi/src/arrLength.mjs'
import getOptReader from 'wsemi/src/getOptReader.mjs'
import { isArr, at, toNum } from './_readPair.mjs'
import { readProp } from './_plotArea.mjs'


//getAxes, 取圖之軸陣列與軸數(長度只讀一次, 不因讀取回不同值而前後不一致), 須為非空陣列, 否則拋固定詞彙之錯誤
function getAxes(chart, key) {
    let axes = (typeof chart === 'object' && chart !== null) ? readProp(chart, key) : undefined
    let n = isArr(axes) ? arrLength(axes) : null
    if (n === null || n === 0) {
        throw new Error(`invalid chart.${key}: must be a non-empty array`)
    }
    return { axes, n }
}


//getLim, 取軸之某界, 回傳{ v, ok }: 有限數字(含數字字串, 轉為數值)者v為該值且ok為true; 未定(undefined、null、NaN、無限大、BigInt等)者v為0且ok為false
function getLim(axis, key) {
    let raw = (typeof axis === 'object' && axis !== null) ? readProp(axis, key) : undefined
    let n = toNum(raw)
    if (n === null) {
        return { v: 0, ok: false }
    }
    return { v: n, ok: true }
}


/**
 * 取得圖之x與y軸範圍及各軸之兩界是否皆已定(內部用，不匯出至套件進入點；供getConvertLocByChart於單側軸界未定時拒絕換算)
 *
 * @param {Object} chart 輸入Highcharts圖物件，須有非空之xAxis與yAxis陣列，否則拋錯
 * @param {Object} [opt={}] 輸入設定物件，同getAxisLimitByChart
 * @param {Array} [keys=[]] 輸入另供呼叫端使用之鍵名陣列(程式常數)，預設[]代表不取
 * @returns {Object} 回傳{ lims, xOk, yOk, ax, ay, optNext }，lims為含xLimMin、xLimMax、yLimMin、yLimMax之範圍物件，xOk與yOk為該軸之兩界是否皆為有限數字，ax與ay為所取之軸，optNext為keys各鍵已讀得之值之物件(含不可列舉者；供呼叫端取用而不重讀opt；先於任何警告取得，故不受警告回呼增刪、改寫opt影響)
 */
function readAxisLimit(chart, opt = {}, keys = []) {

    //xAxis, yAxis
    let { axes: xAxis, n: nx } = getAxes(chart, 'xAxis')
    let { axes: yAxis, n: ny } = getAxes(chart, 'yAxis')

    //rd
    let rd = getOptReader('w-highcharts getAxisLimitByChart', opt)

    //optNext, 先於其餘鍵取得
    let optNext = rd.pick(keys)

    //indXAxis
    let indXAxis = rd.int('indXAxis', 0, { min: 0, max: nx - 1 }, 'an integer from 0 to the number of x axes minus 1')

    //indYAxis
    let indYAxis = rd.int('indYAxis', 0, { min: 0, max: ny - 1 }, 'an integer from 0 to the number of y axes minus 1')

    //axis
    let ax = at(xAxis, indXAxis)
    let ay = at(yAxis, indYAxis)

    //xLimMin,xLimMax,yLimMin,yLimMax
    let xmin = getLim(ax, 'min')
    let xmax = getLim(ax, 'max')
    let ymin = getLim(ay, 'min')
    let ymax = getLim(ay, 'max')

    return {
        lims: {
            xLimMin: xmin.v,
            xLimMax: xmax.v,
            yLimMin: ymin.v,
            yLimMax: ymax.v,
        },
        xOk: xmin.ok && xmax.ok,
        yOk: ymin.ok && ymax.ok,
        ax,
        ay,
        optNext,
    }
}


/**
 * 取得圖之x與y軸範圍
 *
 * 軸之某界未定(undefined、null、NaN、無限大、非數字等)時該界為0(0本身為合法之界)；全部皆為0代表軸沒有範圍(如無資料之空圖)，呼叫端可先檢視回傳值再決定是否換算座標；
 * 數字字串之界轉為數值回傳；getConvertLocByChart換算時，軸有任一界未定即視為該軸沒有範圍而拋錯(不以0代替後換算)
 *
 * @param {Object} chart 輸入Highcharts圖物件，其xAxis與yAxis須為非空陣列，否則拋錯(固定詞彙，不含輸入值)
 * @param {Object} [opt={}] 輸入設定物件，只讀其自有屬性，非一般物件時全用預設
 * @param {Number} [opt.indXAxis=0] 輸入x軸索引整數，須為0至x軸數減1之整數(字串型數字可)，超出範圍用預設，預設0
 * @param {Number} [opt.indYAxis=0] 輸入y軸索引整數，須為0至y軸數減1之整數(字串型數字可)，超出範圍用預設，預設0
 * @returns {Object} 回傳範圍物件，含xLimMin、xLimMax、yLimMin、yLimMax
 */
function getAxisLimitByChart(chart, opt = {}) {
    return readAxisLimit(chart, opt).lims
}


export { readAxisLimit }
export default getAxisLimitByChart
