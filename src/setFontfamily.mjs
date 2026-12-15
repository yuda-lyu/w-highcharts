import isestr from 'wsemi/src/isestr.mjs'
import getHighchart from './getHighchart.mjs'


let key = '__fontFamily__'


/**
 * 設定圖上文字(addTextByChart等)使用之字型，存於window.Highcharts
 *
 * @param {String} fontFamily 輸入字型字串，須為非空字串，否則拋錯(固定詞彙，不含輸入值)
 */
function setFontfamily(fontFamily) {

    //check
    if (!isestr(fontFamily)) {
        throw new Error('invalid fontFamily: must be a non-empty string')
    }

    //getHighchart
    let hc = getHighchart()

    //save
    hc[key] = fontFamily

}


export default setFontfamily
