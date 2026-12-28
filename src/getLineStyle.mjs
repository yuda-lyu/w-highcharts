import { readIndex } from './_readPair.mjs'


/**
 * 取得第i個線型名稱
 *
 * @param {Number|String} i 輸入線型序號，須為非負整數(字串型數字可)，超過線型清單長度者循環，無效即拋錯(固定詞彙，不含輸入值；同getColor)
 * @returns {String} 回傳線型名稱(同Highcharts之dashStyle)，可為'Solid'、'LongDash'、'Dash'、'ShortDash'、'ShortDot'、'Dot'、'DashDot'
 */
function getLineStyle(i) {

    //k, 序號
    let k = readIndex(i, 'i')

    //ds
    let ds = [
        'Solid',
        'LongDash',
        'Dash',
        'ShortDash',
        'ShortDot',
        'Dot',
        'DashDot',
    ]

    //j
    let j = k % ds.length

    return ds[j]
}


export default getLineStyle
