import getOptReader from 'wsemi/src/getOptReader.mjs'
import isfun from 'wsemi/src/isfun.mjs'
import { isArrLike, at, lenOf, toNum, readNum } from './_readPair.mjs'
import { readProp, readPlotArea, chkPlotArea } from './_plotArea.mjs'
import { readAxisLimit } from './getAxisLimitByChart.mjs'


//MSG_CVLIM, cvLim之回傳值無效時之訊息
let MSG_CVLIM = 'invalid opt.cvLim: must be a function returning an object of valid numbers xLimMin, xLimMax, yLimMin and yLimMax'


//chkLims, 檢測cvLim之回傳值須為含四個有限數字(字串型數字可)之物件, 回傳轉為數值之四個範圍, 無效即拋固定詞彙之錯誤(不含輸入值)
function chkLims(r) {
    if (typeof r !== 'object' || r === null) {
        throw new Error(MSG_CVLIM)
    }
    let out = {}
    for (let k of ['xLimMin', 'xLimMax', 'yLimMin', 'yLimMax']) {
        let n = toNum(readProp(r, k))
        if (n === null) {
            throw new Error(MSG_CVLIM)
        }
        out[k] = n
    }
    return out
}


//markHandled, 值為原生Promise者掛上無作用之拒絕處理, 使其拒絕(當下或其後)不成為未處理之拒絕(Node預設會使行程結束); 其他值於then檢查對象時即拋錯而略過, 不呼叫其自有之then
function markHandled(v) {
    try {
        Promise.prototype.then.call(v, undefined, () => {})
    }
    catch (err) {}
}


//chkRange, 檢測軸之兩界須皆已定(ok)且範圍為有限不為0, 否則拋錯(軸沒有範圍, 如無資料之空圖或單側軸界未定; 不得以0代替未定之界、或換算為NaN或無限大而畫到錯誤位置)
function chkRange(min, max, ok, axisName) {
    let r = max - min
    if (!ok || !Number.isFinite(r) || r === 0) {
        throw new Error(`the ${axisName} axis has no range`)
    }
}


//isLogAxis, 是否為對數軸(axis.logarithmic為物件, 較舊之Highcharts為axis.isLog); 對數軸之min、max為取log10後之值
function isLogAxis(axis) {
    let o = readProp(axis, 'logarithmic')
    return (typeof o === 'object' && o !== null) || readProp(axis, 'isLog') === true
}


//readEnds, 取軸於呼叫當下之繪圖範圍{ a, b, log }, a與b為下界與上界之像素, log為是否對數軸; 軸沒有toPixels者回傳null(以整個繪圖區換算)
function readEnds(axis, min, max, ok) {
    let f = readProp(axis, 'toPixels')
    if (!isfun(f)) {
        return null
    }
    let log = isLogAxis(axis)

    //兩界已定且不同: 取兩界之像素(含反向、窗格與長條圖兩側留白); 讀取拋錯者為NaN, 於換算時拋錯
    if (ok && min !== max) {
        let px = (v) => {
            try {
                return f.call(axis, log ? 10 ** v : v)
            }
            catch (err) {
                return NaN
            }
        }
        return { a: px(min), b: px(max), log }
    }

    //界未定或兩界相同(由cvLim給界時才會換算): 取軸之位置與長度
    let pos = readProp(axis, 'pos')
    let end = pos + readProp(axis, 'len')
    let flip = (readProp(axis, 'horiz') !== true) !== (readProp(axis, 'reversed') === true)
    return flip ? { a: end, b: pos, log } : { a: pos, b: end, log }
}


/**
 * 取得座標換算函數(由資料座標換算為圖上像素座標)與軸範圍
 *
 * 換算取各軸於呼叫當下兩界之像素(axis.toPixels)再內插，故反向軸、對數軸、多窗格與長條圖兩側留白皆對應到軸實際之位置；下列情形改以整個繪圖區線性換算：inverted或polar之圖、invXY為true、軸沒有toPixels；
 * 斷軸(breaks)與Highstock之ordinal軸不是線性，兩界之間之位置與Highcharts不同；
 * 回傳之lims為(經cvLim轉換後之)軸範圍；軸沒有範圍(範圍為0或非有限數字，或有任一界未定，如無資料之空圖)時，換算(cvp)會拋錯而不回傳NaN或無限大，呼叫端可先檢視lims再決定是否換算；
 * 未定之界於lims中為0，換算時不以0代替(除非cvLim回傳了有效之界)；換算結果非有限數字(如範圍極小或繪圖區極大而溢位)時亦拋錯；
 * 取得lims與cvp之函數本身不因軸沒有範圍或繪圖區無效而拋錯，換算時才檢測；
 * lims與cvp皆依呼叫當下之軸範圍與繪圖區，不隨圖更新：圖表縮放、改軸範圍、改大小之後，或呼叫時容器為隱藏(繪圖區寬高為0)而其後才顯示者，須重新呼叫本函數取得，沿用舊者會算出更新前之位置而不拋錯
 *
 * @param {Object} chart 輸入Highcharts圖物件，其xAxis與yAxis須為非空陣列，否則拋錯(固定詞彙，不含輸入值)
 * @param {Object} [opt={}] 輸入設定物件，只讀其自有屬性，非一般物件時全用預設
 * @param {Number} [opt.indXAxis=0] 輸入x軸索引整數，同getAxisLimitByChart
 * @param {Number} [opt.indYAxis=0] 輸入y軸索引整數，同getAxisLimitByChart
 * @param {Function} [opt.cvLim=null] 輸入轉換軸範圍函數，格式為(lims)=>({ xLimMin, xLimMax, yLimMin, yLimMax })，須回傳含四個有限數字(字串型數字可)之物件，否則拋錯(固定詞彙；含async函數等回傳Promise者，該Promise之拒絕不另外拋出)，函數自身拋出之錯誤原樣向外拋，非函數者略過，預設null；所給之界取代軸之界，即xLimMin、xLimMax對應到該軸兩界之像素(yLim同)；對數軸之lims與所給之界皆為取log10後之值，cvp之p仍給原值
 * @returns {Object} 回傳物件，含lims(軸範圍物件)與cvp(座標換算函數)；cvp(p, invXY)之p為[x, y]點或點陣列，空陣列代表沒有任何點而回傳[]，invXY須為布林true才互換x與y，換算結果為[像素x, 像素y]或其陣列；p之座標須為有限數字(字串型數字可)，無效即拋錯(固定詞彙，不含輸入值)
 */
function getConvertLocByChart(chart, opt = {}) {

    //size, 繪圖區(換算時才檢測)
    let area = readPlotArea(chart)

    //readAxisLimit, xOk與yOk為該軸之兩界是否皆已定(單側軸界未定時lims以0表示, 但不得以0代替而換算)
    let { lims, xOk, yOk, ax, ay, optNext } = readAxisLimit(chart, opt, ['cvLim', 'debug', 'funLog'])

    //ex, ey, 兩軸於呼叫當下之繪圖範圍, 先於cvLim取得; inverted與polar之圖以整個繪圖區換算
    let ex = null
    let ey = null
    if (readProp(chart, 'inverted') !== true && readProp(chart, 'polar') !== true) {
        ex = readEnds(ax, lims.xLimMin, lims.xLimMax, xOk)
        ey = readEnds(ay, lims.yLimMin, lims.yLimMax, yOk)
    }

    //rd, 以readAxisLimit已讀得之值建立(opt之各鍵只讀一次, 含debug與funLog)
    let rd = getOptReader('w-highcharts getConvertLocByChart', optNext)

    //cvLim, 其回傳值經檢測為四個有限數字, 以之取代軸範圍(含未定之界)
    let cvLim = rd('cvLim', null, isfun, 'a function', 'null')
    if (cvLim !== null) {
        let r = cvLim(lims)
        markHandled(r)
        lims = chkLims(r)
        xOk = true
        yOk = true
    }

    //spread
    let { xLimMin, xLimMax, yLimMin, yLimMax } = lims

    //cvPoint, 檢測一個點之兩個座標(vx與vy為已讀得之值, 不再重讀輸入; name為錯誤訊息中之參數名)
    let cvPoint = (vx, vy, name) => [readNum(vx, `${name}[0]`), readNum(vy, `${name}[1]`)]

    //ratio, 值於兩界間之比率, 對數軸先取log10(不大於0者得非有限數字, 於換算結果檢測時拋錯)
    let ratio = (v, min, max, e) => ((e !== null && e.log ? Math.log10(v) : v) - min) / (max - min)

    //cv
    let cv = (p, invXY) => {

        //cx, cy, 互換時以整個繪圖區換算
        let cx = invXY ? null : ex
        let cy = invXY ? null : ey

        //xr,yr
        let xr = ratio(p[0], xLimMin, xLimMax, cx)
        let yr = ratio(p[1], yLimMin, yLimMax, cy)
        if (invXY) {
            let t = xr
            xr = yr
            yr = t
        }

        //xn,yn
        let xn = cx === null ? xr * (area.rw) + area.rl : cx.a + xr * (cx.b - cx.a)
        let yn = cy === null ? (1 - yr) * (area.rh) + area.rt : cy.a + yr * (cy.b - cy.a)

        //結果須為有限數字(範圍極小或繪圖區極大時比率與相加可能溢位為無限大, 不得回傳而畫到錯誤位置)
        if (!Number.isFinite(xn) || !Number.isFinite(yn)) {
            throw new Error('the converted location is not finite')
        }

        return [xn, yn]
    }

    //cvp
    let cvp = (p, invXY = false) => {

        //invXY, 須為布林true才互換
        invXY = invXY === true

        //np, 點數只讀一次(不因讀取回不同值而前後不一致); 空陣列代表沒有任何點, 不需換算
        let np = isArrLike(p) ? lenOf(p) : -1
        if (np === 0) {
            return []
        }

        //繪圖區與軸範圍
        chkPlotArea(area)
        chkRange(xLimMin, xLimMax, xOk, 'x')
        chkRange(yLimMin, yLimMax, yOk, 'y')

        //p
        if (!isArrLike(p)) {
            throw new Error('invalid p: must be an array')
        }

        //單點或點陣列(第一個元素為陣列者視為點陣列); 第一個元素只讀一次, 分類與其後之檢測、換算共用同一個值(讀取拋錯者視為無效值)
        let first = at(p, 0)
        if (!isArrLike(first)) {
            return cv(cvPoint(first, at(p, 1), 'p'), invXY)
        }

        //先全部檢測過再換算, 各點與其座標各只讀一次
        if (np < 0) {
            throw new Error('invalid p: must be an array')
        }
        let pts = []
        for (let k = 0; k < np; k++) {
            let q = k === 0 ? first : at(p, k)
            if (!isArrLike(q)) {
                throw new Error(`invalid p[${k}]: must be an array`)
            }
            pts.push(cvPoint(at(q, 0), at(q, 1), `p[${k}]`))
        }
        return pts.map((q) => cv(q, invXY))
    }

    return {
        lims,
        cvp,
    }
}


export default getConvertLocByChart
