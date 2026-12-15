//內部模組(不匯出至套件進入點): 圖之繪圖區(plotLeft、plotTop、plotWidth、plotHeight)之讀取與檢測


//readProp, 讀物件之屬性(讀取拋錯者回傳undefined)
function readProp(o, key) {
    try {
        return o[key]
    }
    catch (err) {
        return undefined
    }
}


//readPlotArea, 讀圖之繪圖區原值(不檢測, 永不拋錯; 圖非物件時各值為undefined)
function readPlotArea(chart) {
    let ok = (typeof chart === 'object' && chart !== null)
    return {
        rl: ok ? readProp(chart, 'plotLeft') : undefined,
        rt: ok ? readProp(chart, 'plotTop') : undefined,
        rw: ok ? readProp(chart, 'plotWidth') : undefined,
        rh: ok ? readProp(chart, 'plotHeight') : undefined,
    }
}


//chkPlotArea, 檢測繪圖區須為有限數字(數字型別, 字串不收)且寬高不為負(0可), 無效即拋固定詞彙之錯誤(不含輸入值)
function chkPlotArea(a) {
    for (let v of [a.rl, a.rt, a.rw, a.rh]) {
        if (typeof v !== 'number' || !Number.isFinite(v)) {
            throw new Error('invalid chart: must have a valid plot area')
        }
    }
    if (a.rw < 0 || a.rh < 0) {
        throw new Error('invalid chart: must have a valid plot area')
    }
}


//chkRenderer, 檢測圖須為物件且其renderer為物件(add*ByChart用, 先於任何選項讀取與繪製), 無效即拋固定詞彙之錯誤(不含輸入值); 回傳檢測當下讀得之renderer(呼叫端要用者取此值, 不再重讀)
function chkRenderer(chart) {
    let ren = (typeof chart === 'object' && chart !== null) ? readProp(chart, 'renderer') : undefined
    if (typeof ren !== 'object' || ren === null) {
        throw new Error('invalid chart: must have a valid renderer')
    }
    return ren
}


export { readProp, readPlotArea, chkPlotArea, chkRenderer }
