import { readPoint } from './_readPair.mjs'


/**
 * 取得座標[x, y]
 *
 * 座標為一般參數，無效即拋錯(固定詞彙，訊息指出是哪個分量，不含輸入值)，不再以0代替缺值
 *
 * @param {Object|Array} p 輸入座標，為{ x, y }物件或[x, y]陣列，有自有鍵x(y)即用之，否則取索引0(1)；各分量須為有限數字(字串型數字可)，0、-0、'0'皆為合法值
 * @returns {Array} 回傳[x, y]數值陣列(-0正規化為0)
 */
function getPointXY(p) {
    return readPoint(p, 'p')
}


export default getPointXY
