import toLower from 'lodash-es/toLower.js'
import get from 'lodash-es/get.js'


/**
 * 由線型名稱取得虛線樣式(stroke-dasharray)
 *
 * 線型名稱同Highcharts之dashStyle，虛線樣式與Highcharts於線寬1時所畫者相同(不隨線寬放大)
 *
 * @param {String} lineStyle 輸入線型名稱，不分大小寫，可為'Solid'、'ShortDash'、'ShortDot'、'ShortDashDot'、'ShortDashDotDot'、'Dot'、'Dash'、'LongDash'、'DashDot'、'LongDashDot'、'LongDashDotDot'
 * @returns {String} 回傳虛線樣式字串，'Solid'與不認得之名稱回傳空字串(實線)
 */
function getStrokeDasharrayFromLineStyle(lineStyle) {
    lineStyle = toLower(lineStyle)
    let kp = {
        'shortdashdotdot': '3,1,1,1,1,1',
        'shortdashdot': '3,1,1,1',
        'shortdot': '1,1',
        'shortdash': '3,1',
        'longdash': '8,3',
        'dot': '1,3',
        'dash': '4,3',
        'dashdot': '4,3,1,3',
        'longdashdot': '8,3,1,3',
        'longdashdotdot': '8,3,1,3,1,3',
    }
    let sd = get(kp, lineStyle, '')
    return sd
}


export default getStrokeDasharrayFromLineStyle
