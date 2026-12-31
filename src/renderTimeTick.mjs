import padStart from 'lodash-es/padStart.js'
import ot from 'dayjs' //由wsemi之相依提供,本套件不另宣告; 用於毫秒時間戳取本機年月日時分秒(格式化), wsemi無對應函數
import getOptReader from 'wsemi/src/getOptReader.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import isbol from 'wsemi/src/isbol.mjs'
import cstr from 'wsemi/src/cstr.mjs'
import chkValue from 'wsemi/src/chkValue.mjs'
import { readProp } from './_plotArea.mjs'


//MAX_MS, Date可表示之毫秒時間戳上限(正負皆同)
let MAX_MS = 8.64e15


//isValidMs, 是否為有效之毫秒時間戳(數字型別、有限、於Date可表示之範圍內)
function isValidMs(ms) {
    return chkValue(ms, 'N3', 'v.value', { min: -MAX_MS, max: MAX_MS }).ok
}


function renderTimeTickCore(ms, c) {

    //t
    let t = ot(ms)

    //只針對模板指定標記做渲染: %Y %m %d %H %M %S %L
    c = c.replaceAll('%Y', cstr(t.year()))
    c = c.replaceAll('%m', padStart(cstr(t.month() + 1), 2, '0'))
    c = c.replaceAll('%d', padStart(cstr(t.date()), 2, '0'))
    c = c.replaceAll('%H', padStart(cstr(t.hour()), 2, '0'))
    c = c.replaceAll('%M', padStart(cstr(t.minute()), 2, '0'))
    c = c.replaceAll('%S', padStart(cstr(t.second()), 2, '0'))
    c = c.replaceAll('%L', padStart(cstr(t.millisecond()), 3, '0'))

    return c
}


/**
 * 渲染Highcharts時間軸刻度標籤文字
 *
 * v.value不是有效之毫秒時間戳(非數字型別、NaN、無限大、超出Date可表示之範圍)時回傳空字串(刻度標籤留白)，不以目前時間或0渲染
 *
 * @param {Object} v 輸入Highcharts刻度標籤物件，需含value(毫秒時間戳)與dateTimeLabelFormat(預設模板字串)，isFirst(是否為首個刻度，由Highcharts給予之布林值)須恰為true才視為首個刻度，非物件即拋錯(固定詞彙，不含輸入值)
 * @param {Object} [opt={}] 輸入設定物件，只讀其自有屬性，非一般物件時全用預設
 * @param {String} [opt.format=''] 輸入模板字串，可用標記為%Y %m %d %H %M %S %L，須為非空字串，預設''，代表使用v.dateTimeLabelFormat；兩者皆非非空字串時(且不是改渲染首個刻度)拋錯(固定詞彙)
 * @param {Boolean} [opt.useRenderTimeFirstTickToDay=false] 輸入首個刻度是否改渲染為年與日期布林值，須為布林，預設false
 * @returns {String} 回傳渲染後刻度標籤字串
 */
function renderTimeTick(v, opt = {}) {

    //v
    if (typeof v !== 'object' || v === null) {
        throw new Error('invalid v: must be an object')
    }

    //rd
    let rd = getOptReader('w-highcharts renderTimeTick', opt)

    //format
    let format = rd('format', '', isestr, 'a non-empty string', '\'\'')

    //useRenderTimeFirstTickToDay
    let useRenderTimeFirstTickToDay = rd('useRenderTimeFirstTickToDay', false, isbol, 'a boolean', 'false')

    //ms, 無效之時間戳回傳空字串(刻度標籤留白), 讀取拋錯(已撤銷之Proxy、getter拋錯)者視為無效
    let ms = readProp(v, 'value')
    if (!isValidMs(ms)) {
        return ''
    }

    //首個刻度改渲染為年與日期, isFirst須恰為true(Highcharts所給者為布林), 其他值與讀取拋錯者視為非首個
    if (useRenderTimeFirstTickToDay && readProp(v, 'isFirst') === true) {
        let fmtDay = '%Y<br/>%m/%d'
        return renderTimeTickCore(ms, fmtDay)
    }

    //c, 若未給使用預設
    let c = format
    if (!isestr(c)) {
        c = readProp(v, 'dateTimeLabelFormat')
    }
    if (!isestr(c)) {
        throw new Error('invalid v.dateTimeLabelFormat: must be a non-empty string')
    }

    return renderTimeTickCore(ms, c)
}


export default renderTimeTick
