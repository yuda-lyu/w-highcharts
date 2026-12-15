import { readSize } from './_readPair.mjs'


/**
 * 取得尺寸[w, h]
 *
 * 尺寸為一般參數，無效即拋錯(固定詞彙，訊息指出是哪個分量，不含輸入值)，不再以0代替缺值
 *
 * @param {Object|Array} size 輸入尺寸，為{ w, h }物件或[w, h]陣列，有自有鍵w(h)即用之，否則取索引0(1)；各分量須為不小於0之有限數字(字串型數字可)，0、-0、'0'皆為合法值
 * @returns {Array} 回傳[w, h]數值陣列(-0正規化為0)
 */
function getSizeWH(size) {
    return readSize(size, 'size')
}


export default getSizeWH
