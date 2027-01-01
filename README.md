# w-highcharts
A package for highcharts.

![language](https://img.shields.io/badge/language-JavaScript-orange.svg) 
[![npm version](http://img.shields.io/npm/v/w-highcharts.svg?style=flat)](https://npmjs.org/package/w-highcharts) 
[![license](https://img.shields.io/npm/l/w-highcharts.svg?style=flat)](https://npmjs.org/package/w-highcharts) 
[![npm download](https://img.shields.io/npm/dt/w-highcharts.svg)](https://npmjs.org/package/w-highcharts) 
[![npm download](https://img.shields.io/npm/dm/w-highcharts.svg)](https://npmjs.org/package/w-highcharts) 
[![jsdelivr download](https://img.shields.io/jsdelivr/npm/hm/w-highcharts.svg)](https://www.jsdelivr.com/package/npm/w-highcharts)

## 定位
Highcharts圖表之預設設定、標記與圖上加註輔助函式庫

## 何時用 / 不適用
- 適用:以 Highcharts 繪圖時取得一致之預設設定(中文介面字串、時間格式、標記符號)
- 適用:在已繪出之圖表上加註文字、線、矩形、多邊形與圓(以 `getConvertLocByChart` 由資料座標換算位置)
- 適用:時間序列圖之資料群組、時間單位與刻度標籤設定(資料群組與時間範圍選擇須另載入 Highcharts 之 stock 模組,見〈須載入 stock 模組之設定〉)
- 不適用:要單一套件即可繪圖者(不含 Highcharts 本體,須由使用端載入)
- 不適用:Vue 2 之圖表元件請用 `w-highcharts-vue`
- 不適用:伺服端把 Highcharts 圖表轉為 PNG 請用 `w-hc2png`

## API 一覽
<!-- wpt:api:start -->

| 名稱 | 參數 | 說明 |
| --- | --- | --- |
| addCircleByChart | chart, p, size, [opt], [opt.edgeWidth], [opt.edgeColor], [opt.faceColor], [opt.zIndex] | 於圖上加入圓 |
| addIndicatorTextByChart | chart, ps, rectShift, rectSize, text, [opt], [opt.lineWidth], [opt.lineColor], [opt.lineStyle], [opt.circleColor], [opt.connAlign], [opt.shiftLen], [opt.circleSize], [opt.zIndex] | 於圖上加入指向線、拉遠平移線、圓點與文字(指示註記) |
| addLineByChart | chart, p1, p2, [opt], [opt.lineWidth], [opt.lineColor], [opt.lineStyle], [opt.zIndex] | 於圖上加入線段 |
| addPolygonByChart | chart, ps, [opt], [opt.edgeWidth], [opt.edgeColor], [opt.faceColor], [opt.zIndex] | 於圖上加入多邊形 |
| addPolylineByChart | chart, ps, [opt] | 於圖上加入折線(相鄰兩點各畫一線段) |
| addRectByChart | chart, rectLeftTop, rectSize, [opt], [opt.edgeWidth], [opt.edgeColor], [opt.faceColor], [opt.radius], [opt.zIndex] | 於圖上加入矩形 |
| addRectCenterTextByChart | chart, p, rectSize, text, [opt] | 於圖上以中心點定位加入矩形並於其中心加入文字 |
| addRectTextByChart | chart, rectLeftTop, rectSize, text, [opt] | 於圖上加入矩形並於其中心加入文字 |
| addTextByChart | chart, p, text, [opt], [opt.fontSize], [opt.textAlign], [opt.zIndex], [opt.style], [opt.attr] | 於圖上加入文字 |
| genSerie | displayDataMode, name, data, [i] | 依顯示模式產生Highcharts數列設定物件 |
| getAxisLimitByChart | chart, [opt], [opt.indXAxis], [opt.indYAxis] | 取得圖之x與y軸範圍 |
| getColor | i, [opt], [opt.listL], [opt.listS], [opt.opacity], [opt.hueSliceNum] | 取得第i個顏色字串 |
| getConvertLocByChart | chart, [opt], [opt.indXAxis], [opt.indYAxis], [opt.cvLim] | 取得座標換算函數(由資料座標換算為圖上像素座標)與軸範圍 |
| getDefDataGrouping |  | 取得Highcharts時間群組設定物件 |
| getDefDateFmt |  | 取得Highcharts時間單位格式物件 |
| getDefMarker |  | 產生Highcharts標記物件 |
| getDefOpt |  | 取得Highcharts繪圖設定物件 |
| getDefUnits |  | 取得Highcharts時間單位陣列 |
| getLineSetting | i, [opt] | 取得第i組線條設定(線色、線型與標記) |
| getLineStyle | i | 取得第i個線型名稱 |
| getMarker | i, [opt] | 取得第i個標記 |
| getPicCenter | xLimMin, xLimMax, yLimMin, yLimMax, [invXY] | 取得圖之中心點(兩軸範圍之中點) |
| getPointXY | p | 取得座標[x, y] |
| getSeriesLimit | ltseries | 取得數列資料之x與y範圍 |
| getSizeWH | size | 取得尺寸[w, h] |
| getStrokeDasharrayFromLineStyle | lineStyle | 由線型名稱取得虛線樣式(stroke-dasharray) |
| iniMarkers | [Highcharts] | 初始化Highcharts擴充標記 |
| renderNoDataByChart | chart, [opt] | 於圖上繪製無有效資料之提示框(置於繪圖區中心) |
| renderTimeTick | v, [opt], [opt.format], [opt.useRenderTimeFirstTickToDay] | 渲染Highcharts時間軸刻度標籤文字 |
| setFontfamily | fontFamily | 設定圖上文字(addTextByChart等)使用之字型，存於window.Highcharts |
| readAxisLimit | chart, [opt], [keys] | 取得圖之x與y軸範圍及各軸之兩界是否皆已定(內部用，不匯出至套件進入點；供getConvertLocByChart於單側軸界未定時拒絕換算) |

<!-- wpt:api:end -->

## 輸入檢測與錯誤處理
缺值或無效值不會被靜默畫在錯誤位置,依參數性質分兩類處理:
- **一般參數**(座標 `p`、尺寸 `size`、圓半徑、折線與多邊形點列、線段端點、指示線 `ps`、`getPicCenter` 之四個範圍、`getColor`、`getMarker`、`getLineStyle`、`getLineSetting` 之序號 `i` 與 `genSerie` 於 `'markers'` 模式之 `i`〔非負整數,數字字串可〕、`getSeriesLimit` 之數列陣列、`iniMarkers` 所傳入之 `Highcharts`、`chart` 與 `v` 等):無效即拋錯,不以 0 或預設值代替.座標與尺寸之分量須為有限數字(數字字串可,如 `'0'`;`0` 與 `-0` 皆合法),尺寸須不小於 0;物件形式取自有鍵(座標 `x`、`y`,尺寸 `w`、`h`),無該鍵才取索引 0、1.
- **設定值**(`opt` 內各鍵:線寬、顏色、字級、對齊、`indXAxis`、`hueSliceNum`、`format` 等):由 wsemi 之 `getOptReader` 讀取,只讀 `opt` 之自有屬性,且各鍵於一次呼叫中只讀一次,無效值(型別不符、超出範圍)改用預設值,不拋錯;`opt` 非一般物件時全用預設.`opt.debug` 為 `true` 時才輸出警告(出口可由 `opt.funLog` 指定,未給用 `console.warn`),平時不輸出任何訊息.

錯誤訊息為固定詞彙(`invalid <參數名>: must be <說明>`),只含程式常數之參數名與說明,**不回顯輸入值**.

### 軸沒有範圍(如無資料之空圖)
Highcharts 之空圖其軸 `min`、`max` 為未定.`getAxisLimitByChart` 對未定之界(`undefined`、`null`、`NaN`、無限大、非數字)回傳 0,故回傳之 `lims` 四界全為 0 即代表軸沒有範圍;此時 `getConvertLocByChart` 回傳之 `cvp` 於**換算時**拋錯(`the x axis has no range` 或 `the y axis has no range`),不回傳 `NaN` 或無限大.軸只有一側之界未定(另一側有值)時,`lims` 仍以 0 表示未定之界,但 `cvp` 同樣拋錯,不以 0 代替而換算(除非 `opt.cvLim` 回傳了有效之界);換算結果非有限數字(如範圍極小或繪圖區極大而溢位)時 `cvp` 亦拋錯(`the converted location is not finite`).
`lims` 以 0 表示未定之界,**無法與「軸界確為 0」區分**,且兩界之差可能溢位,故只檢視 `lims` 不足以保證 `cvp` 不拋錯(`lims` 四界全為 0 僅是軸沒有範圍之一種情形).呼叫端要避免拋錯,以 `try/catch` 包住換算:
```alias
let { cvp } = wh.getConvertLocByChart(chart)
let pos = null
try {
    pos = cvp([1, 3])
}
catch (err) {
    //軸沒有範圍(如無資料之空圖)或換算結果無效, 不畫
}
if (pos !== null) {
    wh.addTextByChart(chart, pos, '峰值')
}
```
`renderNoDataByChart` 不經軸範圍換算,直接畫在繪圖區中心,空圖與 `inverted: true` 之圖皆置中.

## Installation

### Using npm(ES6 module):
```alias
npm i w-highcharts
```

### In a browser(UMD module):

Add script for w-highcharts.
```alias
<script src="https://cdn.jsdelivr.net/npm/highcharts@11/highcharts.min.js"></script>
<script src="https://yuda-lyu.github.io/w-highcharts/dist/w-highcharts.umd.js"></script>
```

## 用法
瀏覽器端以 `getDefOpt` 取得設定、`genSerie` 產生序列,繪圖後再加註文字:
```alias
<script src="https://cdn.jsdelivr.net/npm/highcharts@11/highcharts.min.js"></script>
<script src="https://yuda-lyu.github.io/w-highcharts/dist/w-highcharts.umd.js"></script>
<div id="chart" style="width:600px; height:300px;"></div>
<script>
    let wh = window['w-highcharts']
    Highcharts.setOptions(wh.getDefOpt()) //預設繪圖設定, 於建立任何圖之前套用至全域
    let chart = Highcharts.chart('chart', {
        series: [wh.genSerie('line', '觀測值', [[0, 1], [1, 3], [2, 2]], 0)],
    })
    let { cvp } = wh.getConvertLocByChart(chart) //資料座標換算畫布位置
    wh.addTextByChart(chart, cvp([1, 3]), '峰值') //圖上加註文字
</script>
```

### 預設設定之套用
`getDefOpt` 之回傳值以 `Highcharts.setOptions` 套用,於建立圖之前呼叫一次即可.直接傳給 `Highcharts.chart` 時,下列設定沒有作用(以 Highcharts 11.4.8 為準):
- `global.useUTC`:時間軸以 UTC 顯示,不是本機時間.
- `lang` 之 `months`、`shortMonths`、`weekdays`、`invalidDate`、`decimalPoint`、`thousandsSep`、`resetZoom`、`resetZoomTitle` 與 `rangeSelector` 起首者:為英文或 Highcharts 之預設值.匯出功能表、`loading` 與 `noData` 之文字則兩種給法皆有作用.

數列之動畫由 `plotOptions.series.animation` 關閉.

### 須載入 stock 模組之設定
`getDefDataGrouping`、`getDefUnits` 所用之 `dataGrouping`,以及 `getDefOpt` 內之 `rangeSelector` 與 `plotOptions.series.dataGrouping`,為 Highcharts Stock 之設定:須載入 `highstock.js`,或於 `highcharts.js` 之後載入 `modules/stock.js`,才有作用;只載入 `highcharts.js` 時不拋錯,也沒有作用.

### 座標換算之位置
`cvp` 依各軸於圖上實際之位置換算,與 Highcharts 之 `axis.toPixels` 相同:軸反向、對數軸、上下或左右多個窗格、長條圖兩側留白之類別軸與日期軸皆適用.對數軸之座標給原值(如 100),不必先取對數.
- `opt.cvLim` 所給之界取代軸之界:`xLimMin`、`xLimMax` 對應到該 x 軸兩界之位置,y 軸同.對數軸之 `lims` 為取 log10 後之值(如 1 至 100 為 0 至 2),`cvLim` 亦以此單位回傳.
- 下列情形以整個繪圖區線性換算,不看軸之方向、窗格與留白:`inverted` 或 `polar` 之圖,以及 `cvp` 之 `invXY` 為 `true`.
- 設有斷軸(`breaks`)之軸與 Highcharts Stock 之 `ordinal` 軸不是線性,兩界之間之位置與 Highcharts 不同;此類軸請直接用 `axis.toPixels`.
- `cvp([])` 回傳 `[]`.

### 座標換算之時效
`getConvertLocByChart` 回傳之 `lims` 與 `cvp` 依**呼叫當下**之軸範圍與繪圖區換算,不隨圖更新.下列情形之後須重新呼叫取得,沿用舊 `cvp` 會畫在錯誤位置而不拋錯:
- 圖表縮放、改軸範圍(如 `setExtremes`)或改資料而使軸範圍改變.
- 圖表改大小.
- 呼叫時容器為隱藏(繪圖區寬高為 0),其後才顯示.

### 無有效資料之提示框
`renderNoDataByChart` 於同一圖只留一組提示框:再次呼叫時先移除前一次所加者,再依當下之繪圖區重畫,故可於 `chart.events.render` 內呼叫.資料恢復後以回傳物件之 `remove` 移除;已移除或圖已銷毀時呼叫 `remove` 不拋錯.
```alias
Highcharts.setOptions(wh.getDefOpt())
let nd = null
let opt = {
    chart: {
        events: {
            render: function() {
                let hasData = this.series.some((s) => s.points.length > 0)
                if (!hasData) {
                    nd = wh.renderNoDataByChart(this)
                }
                else if (nd !== null) {
                    nd.remove()
                }
            },
        },
    },
    series: [wh.genSerie('line', '觀測值', [])],
}
let chart = Highcharts.chart('chart', opt) //畫出提示框
chart.series[0].setData([[0, 1], [1, 3]]) //移除提示框
```

### 文字設定之優先次序
`addTextByChart`(及經其加入文字之 `addRectTextByChart`、`addRectCenterTextByChart`、`addIndicatorTextByChart`)之 `opt.style` 合併至文字之 css、`opt.attr` 合併至文字之屬性,兩者為較底層之設定,**與其他選項同時給時以 `style`、`attr` 為準**:
- `style.fontSize`、`style.fontFamily` 優先於 `fontSize` 與 `setFontfamily` 所設之字型.
- `attr['text-anchor']`、`attr.zIndex` 優先於 `textAlign`、`zIndex`;文字所在群組之層級仍為 `zIndex`.

## Breaking changes
### 晚於 1.0.99 之版本
以一般陣列、型別陣列與一般函數給定者,其回傳值與繪圖結果不變.下表只涉及改寫過 `length` 之陣列(如 `Proxy`)與非同步之 `opt.cvLim`.

| 項目 | 改前 | 改後 | 使用端該怎麼改 |
| --- | --- | --- | --- |
| `Proxy` 所報之 `length` 少於陣列實際之長度:點列、`ps`、`cvp` 之點陣列、`ltseries`、圖之軸陣列 | 只處理到所報之長度,其後之元素被略過而不拋錯 | 拋參數無效之錯(如 `invalid ps: must be an array`),不畫任何元素 | 使 `Proxy` 照實回報長度,或改給一般陣列 |
| 同上:`getSeriesLimit` 之 `data` 與其元素 | 同上 | 該數列或該元素不參與 | 同上 |
| 同上:`listL`、`listS` | 同上 | 視為無效而用預設 | 同上 |
| 同上:`cvp` 之單點(第一個元素為數字者) | 所報為 0 者回傳 `[]` | 照前兩個元素換算 | 不必改 |
| `Proxy` 所報之 `length` 為 2 之 32 次方以上 | 逐一讀取至所報之長度,或拋原生 `RangeError` | 依上列各項視為無效 | 不必改 |
| 型別陣列之物件上另設 `length` 屬性 | 以所設者為準 | 以實際之長度為準 | 不必改 |
| `getConvertLocByChart` 之 `opt.cvLim` 回傳改過 `Symbol.toStringTag` 或自設 `then` 之 Promise,且其後拒絕 | 只拋出固定詞彙之錯誤 | 拋出同一錯誤,另留下未處理之拒絕(Node 預設會結束行程);一般之 async 函數與 Promise 不受影響 | `cvLim` 須為同步函數 |

### 晚於 1.0.98 之版本
未列於下表之有效輸入,其回傳值與繪圖結果不變(`cvp` 於一般線性軸之結果與改前相差在 1e-9 像素以內,為浮點運算次序所致).

| 項目 | 改前 | 改後 | 使用端該怎麼改 |
| --- | --- | --- | --- |
| `getConvertLocByChart` 之 `cvp` 於反向軸、對數軸、多窗格、兩側有留白之軸(如長條圖之類別軸與日期軸) | 以整個繪圖區線性換算 | 對應到軸實際之位置,與 `axis.toPixels` 相同 | 自行修正過位置者移除該修正;對數軸先取 log10 再給者改給原值.`inverted`、`polar` 之圖與 `invXY` 為 `true` 者不變 |
| `opt.cvLim` 於上列之軸 | 所給之界對應到整個繪圖區之邊 | 所給之界對應到該軸兩界之位置 | 於 `cvLim` 內調整界以修正位置者移除該調整 |
| `cvp([])` | 拋 `invalid p[0]: must be a valid number` | 回傳 `[]` | 不必改 |
| `getConvertLocByChart` 之 `opt.cvLim`、`opt.debug`、`opt.funLog` 為不可列舉之自有屬性 | `cvLim` 視為未給,其警告不經 `funLog` | 皆採用 | 以一般物件給選項者不必改 |
| `addPolygonByChart` 之頂點為 3 個以上而首尾兩點不同 | 邊線不含末點至首點之一段 | 自動閉合,邊線含該段 | 自行重複首點者不必改;要開放之折線者改用 `addPolylineByChart` |
| `getSeriesLimit` 之數列設有 `relativeXValue: true` | 給定之 x 直接採用 | 換算為 `pointStart` 加 x 乘以 `pointInterval`,同 Highcharts;同時設有 `pointIntervalUnit` 者 x 不參與 | 自行加上 `pointStart` 者移除 |
| `getSeriesLimit` 之數列混用給定 x 與未給 x 之元素 | 未給 x 者以元素之索引推算 x | 以之前未給 x 之元素個數推算,同 Highcharts | 不必改;全部未給或全部給定者結果不變 |
| `getDefOpt` 之回傳值 | 含 `global.animation: false` | 不含(Highcharts 不讀取此鍵,圖形不變) | 自行讀取此鍵者改讀 `plotOptions.series.animation` |
| 警告回呼(`opt.funLog`)內就地改寫 `opt.style`、`opt.attr` 之內容(`addTextByChart`、`addRectTextByChart`、`addRectCenterTextByChart`、`addIndicatorTextByChart`) | 可能取到改寫後者 | 用進入函數時之內容 | 不必改 |

### 晚於 1.0.97 之版本
未列於下表之有效輸入,其回傳值與繪圖結果不變.

| 項目 | 改前 | 改後 | 使用端該怎麼改 |
| --- | --- | --- | --- |
| `renderNoDataByChart` 於同一圖重複呼叫 | 每次再加一組提示框(矩形與文字),前一次者留在圖上 | 同一圖只留一組:先移除前一次所加者,再依當下之繪圖區重畫 | 於 `chart.events.render` 內呼叫者不必改;為避免重複而自行記錄是否已畫者可移除該判斷 |
| `renderNoDataByChart` 之回傳值 | `undefined` | 物件 `{ remove }`,`remove()` 移除該圖目前之提示框 | 不必改;資料恢復後要移除提示框者呼叫 `remove` |
| `getConvertLocByChart` 之 `opt.cvLim` 為 async 函數(回傳 Promise)且其後拒絕 | 拋出固定詞彙之錯誤,另留下未處理之拒絕(Node 預設會結束行程) | 只拋出同一錯誤 | 不必改;`cvLim` 須為同步函數 |
| `addIndicatorTextByChart` 之 `opt.zIndex` 為不可列舉之自有屬性 | 用於線與圓點,未用於文字 | 線、圓點與文字皆用 | 以一般物件給選項者不必改 |
| 呼叫途中(如 `opt.funLog` 內)改變 `opt`、`listL`、`listS` 或標記註冊處 | `addIndicatorTextByChart` 之文字設定、`getConvertLocByChart` 之 `cvLim`、`getLineSetting` 之填滿色、`iniMarkers` 之註冊對象可能取到改變後者 | 一律用進入函數時讀得者 | 不必改 |

### 晚於 1.0.96 之版本
未列於下表之有效輸入,其回傳值與繪圖結果不變.

| 項目 | 改前 | 改後 | 使用端該怎麼改 |
| --- | --- | --- | --- |
| `iniMarkers(Highcharts)` 之註冊對象 | 不理會傳入者,一律註冊至 `window.Highcharts`;沒有 `window.Highcharts` 時拋原生 `TypeError` | 有傳入者註冊至傳入者;未給(`undefined`、`null`)才註冊至 `window.Highcharts`;無可用者拋 `invalid Highcharts: must have a valid SVGRenderer` | 傳入者即為 `window.Highcharts` 者不必改;兩者為不同物件而要註冊至全域者,改為不傳;原傳入無效物件者改傳 Highcharts 或不傳 |
| `iniMarkers` 之回傳值 | `undefined` | 標記物件(所註冊之 `SVGRenderer.prototype.symbols`) | 不必改 |
| `getMarker(i)`、`getLineStyle(i)` 之序號無效(負數、小數、非數字、未給、空字串、布林等) | 視值而異:拋原生 `TypeError`、回傳 `undefined`,或當成第 0 個 | 一律拋 `invalid i: must be a non-negative integer`,同 `getColor` | 改給非負整數(數字字串可) |
| `addIndicatorTextByChart` 之 `opt.zIndex` | 用於線與文字,未用於圓點 | 線、圓點與文字皆用 | 不必改;圓點要另定層級者改以 `addCircleByChart` 自行加入 |
| `getLineSetting(i, opt)` 之 `markerFacecolor` | 一律取預設色表之第 i 色,與線色不同色 | 取 `opt` 之 `listL`、`listS`、`hueSliceNum` 所定色表之第 i 色,與線色同色而透明度為 0.2 | 有給色表選項而要保留原填滿色者,自行以 `getColor(i, { opacity: 0.2 })` 取代;未給者結果不變 |
| 線型 `'DashDot'`、`'LongDashDot'`、`'LongDashDotDot'`(`getStrokeDasharrayFromLineStyle`、`getStrokeFromLineStyle` 與各 `add*ByChart` 之 `opt.lineStyle`) | 畫成實線 | 畫成虛線,樣式與 Highcharts 同名線型於線寬 1 時相同(不隨線寬放大;Highcharts 之虛線長度隨線寬放大,故 `addLineByChart` 以預設線寬 2 所畫者較 Highcharts 同名線型細密) | 要實線者改給 `'Solid'` |
| `renderTimeTick` 之 `v.isFirst` | 任何真值(如 `'false'`、`1`)皆視為首個刻度 | 須恰為 `true` | 由 Highcharts 呼叫者不必改(其值為布林);自行組 `v` 者改給布林 |
| `addPolylineByChart`、`addRectTextByChart`、`addRectCenterTextByChart`、`addIndicatorTextByChart`、`getConvertLocByChart`、`getLineSetting` 之 `opt` | 逐段或逐個元素重讀,呼叫途中改變者前後不一 | 每個鍵於一次呼叫中只讀一次,全部元素用同一份值;交給下層函數之鍵只含可列舉之自有屬性 | 以一般物件給選項者不必改;以 `Object.defineProperty` 給選項者加 `enumerable: true` |
| `addTextByChart` 於加入群組後拋錯(如 `text` 為無法轉為字串之物件) | 圖上留下空群組 | 移除該群組後原樣向外拋出同一錯誤 | 不必改 |

### 晚於 1.0.87 之版本
與 1.0.87 及之前版本之行為差異:有效輸入之繪圖結果不變;以下為輸入無效或邊界時之改變:
- `getPointXY`、`getSizeWH`、各 `add*ByChart` 之座標、尺寸、圓半徑、折線與多邊形點列、指示線 `ps`(1 或 2 點)無效時拋錯(原靜默以 0 代替,或以 `undefined`、`NaN` 座標繪出;另 `getPointXY` 原以 `||` 取值,x 為 0 時會誤取索引 0).數字字串現可接受(`'0'` 視為 0).
- `addPolygonByChart` 之頂點可為 `{ x, y }` 物件(原產生 `undefined` 座標).
- `addTextByChart` 之 `textAlign`:右對齊改為正確拼字 `'right'`.原版接受之是誤植之 `'rigth'`(`'right'` 反被當成無效值而改為置中),現 `'rigth'` 視為無效值(改為置中預設);不保留舊拼字之相容.`addIndicatorTextByChart` 之 `connAlign` 原本即接受 `'left'`、`'right'`,不在此變動內(其轉交文字之 `textAlign` 同上).
- `renderNoDataByChart` 之 `opt.invXY` 與 `opt.cvLim` 不再影響位置(恆為繪圖區中心);繪圖區無效(尺寸未定、寬或高為負數、中心座標溢位)時拋錯且不畫任何元素.
- `getConvertLocByChart`:`opt.cvLim` 須回傳含 `xLimMin`、`xLimMax`、`yLimMin`、`yLimMax` 四個有限數字之物件,否則拋錯;`invXY` 須為布林 `true` 才互換;`indXAxis`、`indYAxis` 超出 `0` 至軸數減 1 之範圍時改用 0(原為拋 `TypeError`);已移除 `console.log` 輸出.
- `getPicCenter` 之四個範圍值無效時拋錯(原以 0 代替);兩個極大之有限數字相加溢位時(如 `1e308` 與 `1e308`)改先各自折半再相加,中點仍為有限數字(原為 `Infinity`).
- 各 `add*ByChart` 於座標、尺寸、點列無效時先拋錯,再讀取 `opt`(原先讀 `opt`,`debug` 為 `true` 時警告回呼會先於拋錯被呼叫);點列之長度只讀一次,讀取長度或元素拋錯者歸入固定詞彙之參數錯誤;`addTextByChart` 之 `style`、`attr` 於繪製前即展開,其讀取拋錯時不留空群組.
- 各 `add*ByChart` 之 `chart` 須有可用之 `chart.renderer`(物件),否則拋錯(`invalid chart: must have a valid renderer`),先於座標與 `opt` 之檢測,且 `chart.renderer` 於一次呼叫中(含組合函數之子呼叫)只讀一次;含本來不畫任何元素之 `addPolylineByChart(chart, [])` 與單點之折線.組合座標溢位(`addRectTextByChart`、`addRectCenterTextByChart`、`addIndicatorTextByChart` 之矩形、拉遠處與文字定位)亦於讀取 `opt` 之前拋錯.
- 陣列之長度只讀一次(`getSeriesLimit` 之 `ltseries` 與 `data`、`getAxisLimitByChart` 與 `getConvertLocByChart` 之軸陣列、`cvp` 之點陣列,及 `cvp` 之索引 0 元素、各點與各座標),讀取長度或元素拋錯者(長度非「非負安全整數」者同):`ltseries`、軸陣列、`cvp` 之點陣列歸入固定詞彙之錯誤,`data` 與其元素則不參與(不拋原生錯誤);`renderTimeTick` 之 `v.value` 讀取拋錯視為無效值(回空字串),`v.isFirst` 讀取拋錯視為非首個.
- `getColor`:`i` 須為非負整數(數字字串可),無效拋錯;`hueSliceNum` 為 1 至 360 之整數,`opacity` 為 0 至 1(超出用預設,不夾);`listL`、`listS` 須為非空且全為 0 至 1 之陣列,否則整個用預設;第 i 個顏色直接算出,不建整張色表,結果與原版相同.
- `getSeriesLimit`:沒有有效值之數列不參與合併(原以 0 參與,把範圍拉向 0);某軸全部數列皆無有效值才回 0;有效值以 `isenum` 判定(有限數字或數字字串);`data` 元素為數字或數字字串者(原不計入)現以該值為 y、`pointStart + i * pointInterval` 為 x,物件或陣列元素未給 x 者 x 同樣推算,設有 `pointIntervalUnit` 者不推算 x;陣列(含型別陣列)元素依 Highcharts 之點寫法:`[y]` 單值者為 y(原誤為 x)、`[name, y]` 首值為非數字字串者為名稱(原視為無效之 x)、其餘為 `[x, y]`,x 皆以推算補上;`ltseries` 非陣列或其元素非物件時拋錯.
- `renderTimeTick`:`v.value` 不是有效毫秒時間戳(非數字型別、`NaN`、無限大、超出 `Date` 範圍)時回傳空字串(原為空年份加 `00` 補位,或未給時以目前時間渲染).
- `genSerie`:`displayDataMode` 無效時之錯誤訊息改為固定詞彙(`invalid displayDataMode: must be one of ...`),不回顯輸入值,且不再先 `console.log`.
- `setFontfamily`:`fontFamily` 須為非空字串.
- `getMarkers` 之 `scale`(Highcharts 11 已無此項)維持原狀,不在本次範圍.

## Documentation
To view documentation or get support, visit [docs](https://yuda-lyu.github.io/w-highcharts/w-highcharts.html).
