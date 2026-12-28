//記錄用圖物件替身(取代真實Highcharts圖物件): renderer之g、text、rect、circle、path皆只記錄呼叫(new/attr/css/add/destroy), 不繪圖
//用法: let c = fakeChart(); addRectByChart(c, [1, 2], [3, 4]); c.rec 為呼叫記錄; enc(c.rec) 供與期望值比對


//enc, 轉為可比對之純資料(undefined以字串標記保留, 使「鍵存在而值為undefined」與「無此鍵」可分辨; 函數以標記表示)
function enc(v) {
    return JSON.parse(JSON.stringify(v, (k, x) => {
        if (x === undefined) {
            return '__undefined__'
        }
        if (typeof x === 'function') {
            return '__function__'
        }
        if (typeof x === 'number' && !Number.isFinite(x)) {
            return `__${String(x)}__`
        }
        return x
    }))
}


//fakeChart, cfg可覆寫xAxis、yAxis與繪圖區(plotLeft、plotTop、plotWidth、plotHeight)
function fakeChart(cfg = {}) {
    let rec = []
    let el = (kind, args) => {
        rec.push({ kind, op: 'new', args })
        let o = {
            attr: (a) => {
                rec.push({ kind, op: 'attr', args: [a] })
                return o
            },
            css: (a) => {
                rec.push({ kind, op: 'css', args: [a] })
                return o
            },
            add: (...a) => {
                rec.push({ kind, op: 'add', args: [a.length] })
                return o
            },
            destroy: () => {
                rec.push({ kind, op: 'destroy', args: [] })
            },
        }
        return o
    }
    let renderer = {}
    for (let k of ['g', 'text', 'rect', 'circle', 'path']) {
        renderer[k] = (...a) => el(k, a)
    }
    return {
        rec,
        renderer,
        xAxis: [{ min: 0, max: 10 }],
        yAxis: [{ min: 0, max: 10 }],
        plotLeft: 50,
        plotTop: 20,
        plotWidth: 400,
        plotHeight: 300,
        ...cfg,
    }
}


//attrOf, 取記錄中某元素種類之第n個attr之參數(n由0起)
function attrOf(chart, kind, n = 0) {
    let rs = chart.rec.filter((r) => r.kind === kind && r.op === 'attr')
    return rs[n].args[0]
}


//newOf, 取記錄中某元素種類之第n個建立之參數(n由0起)
function newOf(chart, kind, n = 0) {
    let rs = chart.rec.filter((r) => r.kind === kind && r.op === 'new')
    return rs[n].args
}


export { fakeChart, enc, attrOf, newOf }
export default fakeChart
