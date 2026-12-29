import getOptReader from 'wsemi/src/getOptReader.mjs'
import { readIndex, isArr, readUnitList } from './_readPair.mjs'
import getColor from './getColor.mjs'
import getMarker from './getMarker.mjs'


/**
 * 取得第i組線條設定(線色、線型與標記)
 *
 * 線色、標記邊線色與標記填滿色取自同一色表之第i色，只有填滿色之透明度固定為0.2
 *
 * @param {Number|String} i 輸入序號，須為非負整數(字串型數字可)，無效即拋錯(固定詞彙，不含輸入值；同getColor)
 * @param {Object} [opt={}] 輸入設定物件，同getColor(listL、listS、hueSliceNum、opacity)，各鍵與listL、listS之各元素只讀一次；其中opacity只用於線色與標記邊線色
 * @returns {Object} 回傳線條設定物件，含lineColor、lineStyle、marker、markerEdgecolor、markerFacecolor、markerSize
 */
function getLineSetting(i, opt = {}) {

    //i, 先於選項讀取檢測
    i = readIndex(i, 'i')

    //optEdge, optFace, 各鍵只讀一次, 線色與填滿色共用同一份讀得之值, 填滿色之透明度固定0.2
    let rd = getOptReader('w-highcharts getLineSetting', opt)
    let optEdge = rd.rest()
    let optFace = rd.rest(['opacity'])
    optFace.opacity = 0.2

    //listL, listS, 陣列之內容亦只讀一次, 取副本供線色與填滿色共用(陣列於呼叫途中被改寫者兩色仍取自同一色表); 無效之陣列以空陣列代之(仍由getColor警告並取預設), 非陣列者照帶
    for (let key of ['listL', 'listS']) {
        if (key in optEdge && isArr(rd.read(key))) {
            let list = readUnitList(rd.read(key)) || []
            optEdge[key] = list
            optFace[key] = list
        }
    }

    let cb = getColor(i, optEdge)
    let cl = getColor(i, optFace)
    let mb = getMarker(i, optEdge)
    let lineStyle = 'Solid' //getLineStyle(i);
    let lineColor = cb
    let marker = mb.symbol
    let markerSize = mb.size
    let markerEdgecolor = cb
    let markerFacecolor = cl
    return {
        lineColor,
        lineStyle,
        marker,
        markerEdgecolor,
        markerFacecolor,
        markerSize,
    }
}


export default getLineSetting
