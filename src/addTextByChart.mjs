import getOptReader from 'wsemi/src/getOptReader.mjs'
import iseobj from 'wsemi/src/iseobj.mjs'
import { readPoint, copyOwn } from './_readPair.mjs'
import { chkRenderer } from './_plotArea.mjs'
import getFontfamily from './getFontfamily.mjs'


/**
 * 於圖上加入文字
 *
 * 座標為一般參數，無效即拋錯(固定詞彙，不含輸入值)，且拋錯時不畫出任何元素
 *
 * @param {Object} chart 輸入Highcharts圖物件
 * @param {Object|Array} p 輸入文字定位座標，為{ x, y }物件或[x, y]陣列，單位為像素
 * @param {String} text 輸入文字(可含HTML標籤)
 * @param {Object} [opt={}] 輸入設定物件，只讀其自有屬性，非一般物件時全用預設
 * @param {Number} [opt.fontSize=11] 輸入字體大小(pt)數字，須為不小於6之數字，超出範圍用預設(不夾至6)，預設11
 * @param {String} [opt.textAlign='center'] 輸入文字對齊字串，可選'left'、'center'、'right'，其餘用預設，預設'center'(文字中點在點p上)
 * @param {Number} [opt.zIndex=undefined] 輸入層級數字，須為數字，預設undefined
 * @param {Object} [opt.style={}] 輸入合併至文字css之物件，須為非空物件，與fontSize或setFontfamily所設字型同時給時以本物件為準(如style.fontSize)，預設{}
 * @param {Object} [opt.attr={}] 輸入合併至文字attr之物件，須為非空物件，與textAlign或zIndex同時給時以本物件為準(如attr['text-anchor'])，惟文字所在群組之層級仍為zIndex，預設{}
 */
function addTextByChart(chart, p, text, opt = {}) {

    //chart與其renderer(只讀一次), 一般參數先於選項讀取檢測(無效即拋錯, 不留副作用, 如不觸發選項之警告回呼)
    let ren = chkRenderer(chart)

    //x, y
    let [x, y] = readPoint(p, 'p')

    //rd
    let rd = getOptReader('w-highcharts addTextByChart', opt)

    //kp, style與attr之副本, 先於會警告之讀取取得(其後之警告回呼就地改寫二者者不影響)
    let kp = { style: copyOwn(rd.read('style')), attr: copyOwn(rd.read('attr')) }
    let readObj = (key) => {
        return rd(key, null, () => iseobj(kp[key]) === true, 'a non-empty object', '{}') === null ? {} : kp[key]
    }

    //fontSize
    let fontSize = rd.num('fontSize', 11, { min: 6 }, 'a number of at least 6') //最小6pt

    //textAlign, 預設center, 文字中點在點p上
    let textAlign = rd.enum('textAlign', 'center', ['left', 'center', 'right'], 'one of \'left\', \'center\', \'right\'')
    let kpTextAligh = {
        'left': 'start',
        'center': 'middle',
        'right': 'end',
    }
    textAlign = kpTextAligh[textAlign]

    //zIndex
    let zIndex = rd.num('zIndex', undefined, {}, 'a number')

    //style
    let style = readObj('style')

    //attr
    let attr = readObj('attr')

    //cssObj與attrObj, 先於任何繪製建立(展開style與attr時才讀其getter, 讀取拋錯不留已加入圖之元素)
    let cssObj = {
        color: '#000',
        fontFamily: getFontfamily(),
        fontSize: `${fontSize}pt`,
        ...style,
    }
    let attrObj = { //attr不能用kebab-case會無法識別
        'name': 'hcextra',
        'text-anchor': textAlign,
        'alignment-baseline': 'central', //http://bl.ocks.org/eweitnauer/7325338
        zIndex, //attr不能用z-index
        ...attr,
    }

    //g, 取得後之任何步驟拋錯皆由本函數移除該群組(renderNoDataByChart依此不再重複移除)
    let g = ren.g()
    try {
        g.add()
        g.attr({
            'transform': `translate(${x},${y})`,
            zIndex, //attr不能用z-index
        })

        //text
        ren.text(text, 0, 0)
            .css(cssObj)
            .attr(attrObj)
            .add(g)
    }
    catch (err) {
        //如text為無法轉為字串之物件, 移除該群組再原樣向外拋, 不留空群組
        g.destroy()
        throw err
    }

}


export default addTextByChart
