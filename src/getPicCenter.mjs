import { toNum } from './_readPair.mjs'


//mid, 兩個有限數字之中點(相加溢位時改先各自折半再相加)
function mid(a, b) {
    let m = (a + b) / 2
    if (!Number.isFinite(m)) {
        m = a / 2 + b / 2
    }
    return m
}


/**
 * 取得圖之中心點(兩軸範圍之中點)
 *
 * 四個範圍值為一般參數，無效即拋錯(固定詞彙，訊息指出是哪個參數，不含輸入值)，不再以0代替
 *
 * @param {Number|String} xLimMin 輸入x軸範圍下界，須為有限數字(字串型數字可)
 * @param {Number|String} xLimMax 輸入x軸範圍上界，須為有限數字(字串型數字可)
 * @param {Number|String} yLimMin 輸入y軸範圍下界，須為有限數字(字串型數字可)
 * @param {Number|String} yLimMax 輸入y軸範圍上界，須為有限數字(字串型數字可)
 * @param {Boolean} [invXY=false] 輸入是否互換x與y布林值，須為布林true才互換，預設false
 * @returns {Array} 回傳[xmean, ymean]，invXY為true時回傳[ymean, xmean]
 */
function getPicCenter(xLimMin, xLimMax, yLimMin, yLimMax, invXY = false) {

    //check
    let vs = {}
    let args = { xLimMin, xLimMax, yLimMin, yLimMax }
    for (let k of ['xLimMin', 'xLimMax', 'yLimMin', 'yLimMax']) {
        let n = toNum(args[k])
        if (n === null) {
            throw new Error(`invalid ${k}: must be a valid number`)
        }
        vs[k] = n
    }

    //xmean,ymean, 兩個有限數字相加溢位(如1e308與1e308)時改先各自折半再相加, 使中點仍為有限數字
    let xmean = mid(vs.xLimMin, vs.xLimMax)
    let ymean = mid(vs.yLimMin, vs.yLimMax)

    //p
    let p = [xmean, ymean]
    if (invXY === true) {
        p = [ymean, xmean]
    }

    return p
}


export default getPicCenter
