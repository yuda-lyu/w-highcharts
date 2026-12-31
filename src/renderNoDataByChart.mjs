import { readPlotArea, chkPlotArea, chkRenderer } from './_plotArea.mjs'
import addRectCenterTextByChart from './addRectCenterTextByChart.mjs'


//kpEls, 各圖目前之提示框元素(矩形與文字群組), 鍵為圖物件(圖被回收時隨之釋放)
let kpEls = new WeakMap()


//removeNoData, 移除圖目前之提示框, 沒有者不動作; 元素之移除拋錯(如圖已銷毀)者略過, 其餘元素照移除
function removeNoData(chart) {
    let els = kpEls.get(chart) || []
    kpEls.delete(chart)
    for (let el of els) {
        try {
            el.destroy()
        }
        catch (err) {}
    }
}


/**
 * 於圖上繪製無有效資料之提示框(置於繪圖區中心)
 *
 * 位置取繪圖區中心(plotLeft+plotWidth/2, plotTop+plotHeight/2)，不經軸範圍換算，故空圖(軸無範圍)與inverted圖皆畫在繪圖區中心；
 * 繪圖區無效(非有限數字)即拋錯(固定詞彙，不含輸入值)，且拋錯時不畫出任何元素；
 * 同一圖只留一組提示框：再次呼叫(如於chart.events.render內)時先移除前一次所加者再依當下之繪圖區重畫；資料恢復後以回傳物件之remove移除
 *
 * @param {Object} chart 輸入Highcharts圖物件
 * @param {Object} [opt={}] 輸入設定物件，保留供相容，目前無任何選項有作用(原invXY與cvLim已不影響位置)
 * @returns {Object} 回傳物件，含remove(移除函數)；remove()移除該圖目前之提示框(含其後再次呼叫所畫者)，已移除或圖已銷毀者不拋錯
 */
// eslint-disable-next-line no-unused-vars
function renderNoDataByChart(chart, opt = {}) {

    //rectSize
    let rectSize = { w: 100, h: 40 }

    //area, 繪圖區
    let area = readPlotArea(chart)
    chkPlotArea(area)

    //p, 繪圖區中心(各自有限之左上角與寬高相加可能溢位, 溢位者視為無效之繪圖區)
    let p = [area.rl + area.rw / 2, area.rt + area.rh / 2]
    if (!Number.isFinite(p[0]) || !Number.isFinite(p[1])) {
        throw new Error('invalid chart: must have a valid plot area')
    }

    //ren, 只讀一次; 圖之檢測皆通過後才移除前一次所加之提示框
    let ren = chkRenderer(chart)
    removeNoData(chart)

    //els, 本次加入圖之元素(文字在群組內, 隨群組移除), 於建立當下即列入, 使繪製途中拋錯者亦可於下次呼叫時移除
    let els = []
    kpEls.set(chart, els)
    let keep = (el) => {
        els.push(el)
        return el
    }
    let g = null
    let c = {
        renderer: {
            rect: (...args) => keep(ren.rect(...args)),
            g: (...args) => {
                g = keep(ren.g(...args))
                return g
            },
            text: (...args) => ren.text(...args),
        },
    }

    //addRectCenterTextByChart, 取得文字群組後才拋錯者, 該群組已由addTextByChart移除, 自紀錄剔除使其只銷毀一次
    try {
        addRectCenterTextByChart(c, p, rectSize, `<tspan x="0" dy="-0.1rem">無有效資料</tspan><tspan x="0" dy="1.0rem" style="font-size:10pt;">No data</tspan>`, { edgeColor: '#f26', faceColor: '#fff', zIndex: 10 })
    }
    catch (err) {
        if (g !== null) {
            els.splice(els.indexOf(g), 1)
        }
        throw err
    }

    return {
        remove: () => {
            removeNoData(chart)
        },
    }
}


export default renderNoDataByChart
