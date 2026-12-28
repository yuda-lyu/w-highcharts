import { readIndex } from './_readPair.mjs'
import getMarkers from './getMarkers.mjs'


/**
 * 取得第i個標記
 *
 * @param {Number|String} i 輸入標記序號，須為非負整數(字串型數字可)，超過標記清單(getMarkers)長度者循環，無效即拋錯(固定詞彙，不含輸入值；同getColor)
 * @param {Object} [opt={}] 輸入設定物件，傳給getMarkers，預設{}
 * @returns {Object} 回傳標記物件，含symbol(標記名稱)與size(標記尺寸)
 */
function getMarker(i, opt = {}) {

    //k, 序號
    let k = readIndex(i, 'i')

    //ms
    let ms = getMarkers(opt)

    //j
    let j = k % ms.length

    return {
        symbol: ms[j][0],
        size: ms[j][1],
    }
}


export default getMarker
