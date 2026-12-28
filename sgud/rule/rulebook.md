# 規則帳本

以規則為單位記載程式碼須長成什麼樣;現況見 `sgud/state/state.md`.

總則(2026-12-15 起,R5～R12):缺值或無效值不得被靜默畫在錯誤位置;一般參數無效即拋錯,設定值經 wsemi `getOptReader` 讀取,無效取預設.

## R1 dayjs 由 wsemi 提供,本套件不宣告

- `package.json` 之各類相依皆不宣告 `dayjs` 及其外掛;由 `wsemi` 之 `dependencies` 提供,以統一版本(使用者 2026-12-03 裁示,第 846 項).
- `src/` 直接 `import … from 'dayjs'` 只限 wsemi 無對應函數者(格式化、時區轉換等).
- 盤點:Grep `from 'dayjs'` 於 `src/`.站點全集:`src/renderTimeTick.mjs`(毫秒時間戳取本機年月日時分秒,wsemi 無對應函數)——已套.
- 安裝配置:`dist/`(`main`)內嵌 dayjs,不受安裝方式影響;`src/` 深層匯入之 `import … from 'dayjs'` 依 npm 之相依提升(與 `lodash-es` 同),不提升相依之安裝方式不在支援範圍.
- 測試:`test/unit-deps.test.mjs`(未宣告;自 `src/` 解析與自 wsemi 解析為同一份).

## R2 日期運算用 wsemi 之日期函數,不自寫曆法運算

- 加減日月年、月末日、區間列舉、日期字串之判定,一律用 wsemi(`addDay`、`addMonth`、`addYear`、`getMonthLastDay`、`getTimeBetween`、`isday`、`ismonth`、`istime` 等).
- 盤點:Grep `new Date|Date\.UTC|\.(add|subtract|diff|startOf|endOf)\(` 於 `src/`.站點全集:無(本套件目前沒有日期運算).

## R3 時間軸刻度渲染(`renderTimeTick`)——已結案(2026-12-15)

- `v.value` 為毫秒時間戳;模板標記 `%Y %m %d %H %M %S %L` 全部替換,`%m %d %H %M %S` 補 2 位、`%L` 補 3 位、`%Y` 不補位.
- 模板取 `opt.format`(非空字串),否則 `v.dateTimeLabelFormat`;`opt.useRenderTimeFirstTickToDay` 為 `true` 且 `v.isFirst` 恰為 `true` 時固定 `%Y<br/>%m/%d`.`v.isFirst` 由 Highcharts 產生而恆為布林(真 Highcharts 11.4.8 實測),故不收真值(晚於 1.0.96).
- 取**本機時間**,與 `getDefOpt` 之 `global.useUTC: false` 一致:同一時間戳於不同時區渲染為該時區之牆鐘時間.
- **邊界(2026-12-15 裁示並實作,原待裁示)**:`v.value` 須為有效毫秒時間戳(數字型別、有限、絕對值不逾 `8.64e15`),否則回傳 `''`(刻度標籤留白),不以目前時間或 0 渲染;`v` 非物件、模板無可用字串時拋固定詞彙之錯.`opt` 經 `getOptReader` 讀(R7).
- 測試:`test/unit-renderTimeTick.test.mjs`(多時區案以子行程 `test/tools/renderTimeTickTzRunner.mjs` 執行,並斷言時區確已生效).

## R4 座標換算之 `opt.cvLim`(`getConvertLocByChart`)——已結案(2026-12-15)

- `opt.cvLim` 為函數時,以圖之軸範圍呼叫之並採其回傳值;非函數者略過(沿用圖之軸範圍).
- **回傳值須為物件且含四個有限數字**(`xLimMin`、`xLimMax`、`yLimMin`、`yLimMax`;數字字串可),否則拋固定詞彙之錯.`cvLim` 自身拋出之錯原樣向外拋.async、async generator、generator 函數之回傳(Promise 或迭代器)不是此形物件而被擋下(固定詞彙);已撤銷之函數 Proxy 被呼叫時拋 `TypeError`(不再靜默略過;原待裁示之兩者皆已定案並有測試釘住).
- 站點:`src/getConvertLocByChart.mjs`;`add*ByChart` 之經此換算者隨之.`renderNoDataByChart` 不再經此換算(R8).
- 測試:`test/unit-getConvertLocByChart.test.mjs`.

## R5 一般參數無效即拋錯,訊息為固定詞彙,不回顯輸入

- **一般參數**:座標、尺寸、圓半徑、點列、線段端點、指示線 `ps`、`getPicCenter` 之四個範圍、序號 `i`(R14)、`getSeriesLimit` 之 `ltseries` 與其元素、`iniMarkers` 之 `Highcharts`(R13)、`chart`、`renderTimeTick` 之 `v`、`genSerie` 之 `displayDataMode`、`setFontfamily` 之 `fontFamily`.無效即拋錯,不以 0 或預設代替.
- 訊息格式 `invalid <參數名>: must be <說明>`(或同形之固定句),參數名與說明皆為程式常數,**不含輸入值**.
- 內部讀取模組 `src/_readPair.mjs`(`readPoint`、`readSize`、`readNonNeg`、`readIndex`、`readPoints`、`chkFinite`、`lenOf`、`at`)與 `src/_plotArea.mjs`(`readProp`、`readPlotArea`、`chkPlotArea`、`chkRenderer`)為 `_` 前綴之內部模組,**不自 `src/WHighcharts.mjs` 匯出**,不新增對外函數.
- **`chart` 須有可用之 `chart.renderer`**(`chkRenderer`,`src/_plotArea.mjs`):9 個 `add*ByChart` 皆於函數最前呼叫(先於座標、點列、`opt`),無效(非物件、無 `renderer`、`renderer` 非物件、讀取拋錯)拋 `invalid chart: must have a valid renderer`;含本來不畫任何元素者(`addPolylineByChart(chart, [])`、單點折線).站點全集:`Grep "chkRenderer\\(" src/` 須為 9 個 `add*ByChart`,且**`chart.renderer` 於一次對外呼叫中只讀一次**:基本繪圖函數(`addCircleByChart`、`addLineByChart`、`addPolygonByChart`、`addRectByChart`、`addTextByChart`)以 `chkRenderer` 之回傳值作為渲染器,不再重讀 `chart.renderer`;組合函數(`addPolylineByChart`、`addRectTextByChart`、`addRectCenterTextByChart`、`addIndicatorTextByChart`)以 `{ renderer: chkRenderer(chart) }` 為圖物件交給子函數,子函數之入口檢測讀到的是同一個值(Grep `^[^/]*chart\\.renderer` 於 `src/add*ByChart.mjs` 須為 0 命中,即程式碼行不含 `chart.renderer`,僅註解可提及;由 `test/unit-addByChart.test.mjs` 之「chart.renderer只讀一次」案逐函數釘住).不穩定之 `chart.renderer`(第 1 次回物件、其後拋錯或回 `null`)因此仍畫出完整元素,不會畫一半.
- 盤點(站點全集;皆已套):
  - `Grep "throw new Error\\(" src/`:`_readPair.mjs`(`fail`、`chkFinite`)、`_plotArea.mjs`、`addIndicatorTextByChart.mjs`(`ps` 須為 1 或 2 點)、`genSerie.mjs`、`getAxisLimitByChart.mjs`、`getConvertLocByChart.mjs`、`getPicCenter.mjs`、`getSeriesLimit.mjs`、`iniMarkers.mjs`、`renderNoDataByChart.mjs`、`renderTimeTick.mjs`、`setFontfamily.mjs`.
  - `Grep "readPoint\\(|readSize\\(|readNonNeg\\(|readPoints\\(|chkFinite\\(" src/`:`getPointXY`、`getSizeWH`、`addCircleByChart`、`addIndicatorTextByChart`、`addLineByChart`、`addPolygonByChart`、`addPolylineByChart`、`addRectByChart`、`addRectCenterTextByChart`、`addRectTextByChart`、`addTextByChart`.
  - 輸入有效但運算後溢位為無限大者(如座標加尺寸)由 `chkFinite` 擋下,不畫.
  - `getPicCenter` 之中點以 `mid(a, b)`(`(a+b)/2`,和溢位為無限大時改 `a/2 + b/2`)計,兩個有限範圍不因相加溢位而拋錯.
- **先檢測、後讀選項(V17,全部檢測先於任何副作用)**:`add*ByChart` 先檢測全部一般參數(`chart`、座標、尺寸、半徑、點列、`ps`,及只依一般參數即可得之組合座標:`addRectTextByChart`、`addRectCenterTextByChart` 之中點,`addIndicatorTextByChart` 之拉遠處 `nx`、`ny` 與 `ny - h/2`),再建立 `getOptReader`、讀 `opt`、碰渲染器;無效即拋錯,故不觸發選項之警告回呼、不留渲染器呼叫.依選項而定之座標(`shiftLen`、`circleSize` 之後者)於讀選項後、畫出任何元素之前檢測.點列與 `ps` 之長度、元素以 `lenOf`、`at`(`src/_readPair.mjs`)各讀一次(長度讀取拋錯、非安全整數、讀取不穩定之 Proxy、元素讀取拋錯皆視為無效);`addTextByChart` 於建立群組(`renderer.g()`)之前即把 `style`、`attr` 讀成快照,其 getter 拋錯時不留任何元素;群組加入圖之後才拋錯者(如 `text` 為無法轉為字串之物件,由 Highcharts 拋出)以 `g.destroy()` 移除該群組再原樣向外拋,不留空群組(晚於 1.0.96).先加入圖再設定內容之站點只有此一處(盤點:`Grep "\\.g\\(" src/add*ByChart.mjs`),其餘元素皆於設定屬性之後才 `add`.
- 判準:新增含一般參數之函數時,無效輸入須有測試釘住「拋錯、訊息為固定詞彙、訊息不含輸入值、不畫任何元素(渲染器零呼叫)」;`opt` 帶 `debug: true` 時一般參數無效亦不得觸發任何選項警告(`test/tools/optWarnTable.mjs` 之 `EARLY` 表逐列釘住,`test/unit-optWarn.test.mjs` 斷言;`EARLY` 須涵蓋含一般參數且讀取選項之每個函數——14 個:9 個 `add*ByChart`、`getColor`、`getLineSetting`、`renderTimeTick`、`getAxisLimitByChart`、`getConvertLocByChart`——及 `chart` 與組合溢位列,涵蓋由該測試斷言;每列另有鑑別力對照:同一組無效選項餵給同函數之有效呼叫時須至少警告一次,runner 之 `ctl` 欄、同測試斷言;**每個函數之全部選項皆須有無效值樣本**(`ALLBAD` 表:函數 → 選項鍵 → 無效值;`ctl` 警告數須 ≥ 該函數 `ALLBAD` 之鍵數),使「只提前讀取其中一個選項」亦現形,外審 R3-8).
- **自有鍵無法確認者視為有該鍵而值無效**(`src/_readPair.mjs` 之 `readOwn`):座標、尺寸取優先鍵(`x`/`y`、`w`/`h`)之自有鍵確認拋錯(如 Proxy 之 `getOwnPropertyDescriptor` trap)或取值拋錯(getter、已撤銷之 Proxy)時,不得當成「沒有該鍵」而退回後備索引,須走該分量之固定詞彙錯誤;取值以 `o[key]` 一般屬性讀取一次(以 `hasOwnProperty` 只確認有無、不取描述符之 `value`),使 Proxy 之 `get` 攔截所供之值與一般讀取相同(外審 R3-9);盤點:Grep `has: false` 於 `readOwn`,僅允許「`hasOwnProperty` 確認無此鍵」一處,其餘分支皆回 `{ has: true, v: undefined }`.
- **陣列長度只讀一次**(`lenOf`、`at`):`getSeriesLimit` 之 `ltseries`(快照後再迭代,不經迭代器)與各 `data`,`getAxisLimitByChart`/`getConvertLocByChart` 之軸陣列(軸數供 `indXAxis`、`indYAxis` 範圍與非空檢測共用同一值),`cvp` 之點陣列(另:`cvp` 之索引 0 元素只讀一次,分類單點或點陣列與其後之檢測、換算共用該次讀取;各點與各點之兩個座標亦各只讀一次);長度讀取拋錯或非安全整數:`ltseries`、軸陣列、`cvp` 之點陣列歸入固定詞彙之錯誤,`data`、`data` 之元素與點之長度則該項不參與(不拋原生錯誤).`renderTimeTick` 之 `v.value`、`v.isFirst`、`v.dateTimeLabelFormat` 經 `readProp` 讀取,讀取拋錯視為無效(`value`:回 `''`;`isFirst`:非首個;`dateTimeLabelFormat`:無有效字串之固定詞彙錯誤).
- 測試:`test/unit-getPointXY.test.mjs`、`test/unit-addByChart.test.mjs`、`test/unit-getPicCenter.test.mjs`、`test/unit-getSeriesLimit.test.mjs`、`test/unit-genSerie.test.mjs`、`test/unit-setFontfamily.test.mjs`、`test/unit-getColor.test.mjs`、`test/unit-getConvertLocByChart.test.mjs`、`test/unit-renderNoDataByChart.test.mjs`.

## R6 座標與尺寸分量之讀取

- 分量須為有限數字(`isenum`:數字或數字字串,`'0x10'`、`Infinity` 不收);尺寸分量另須不小於 0;`-0` 正規化為 0.
- 物件或陣列形式:**有自有鍵**(座標 `x`、`y`,尺寸 `w`、`h`)即用其值(值無效不退回索引),否則取自有索引 `0`、`1`.只讀自有屬性(繼承鍵不算),讀取拋錯(已撤銷之 Proxy、getter 拋錯)者視為無效.
- **不用 `||` 取值**(舊版 `get(p,'x') || get(p,'0')` 使 `x: 0` 退回索引).測試須含 `0`、`-0`、`'0'`、`[0,0]`.
- 站點:`src/_readPair.mjs` 之 `pickOwn`、`readPair`(`getPointXY`、`getSizeWH` 與 `add*ByChart` 皆經此).
- 測試:`test/unit-getPointXY.test.mjs`、`test/unit-addByChart.test.mjs`.

## R7 `opt` 一律經 wsemi `getOptReader` 讀取

- 一律 `getOptReader('w-highcharts <函數名>', opt)`;只讀 `opt` 之自有屬性,`opt` 非一般物件時全用預設;無效取預設、不拋錯;警告僅 `opt.debug === true` 時輸出(平時不輸出).不再用 `lodash get(opt, …)`.
- **選項表**(站點全集;皆已套;`rd.num` 之 `min` 含 0):

| 函數 | 選項:型別、範圍、預設 |
|---|---|
| `addCircleByChart` | `edgeWidth` num ≥0 預設 1;`edgeColor` 非空字串 `'#000'`;`faceColor` 非空字串 `'transparent'`;`zIndex` num 預設 `undefined` |
| `addLineByChart` | `lineWidth` num ≥0 預設 2;`lineColor` 非空字串 `'#000'`;`lineStyle` 非空字串 `'Solid'`;`zIndex` |
| `addPolygonByChart` | `edgeWidth` num ≥0 預設 2;`edgeColor`;`faceColor`;`zIndex`(預設同 circle) |
| `addRectByChart` | `edgeWidth` num ≥0 預設 1;`edgeColor`;`faceColor`;`radius` num ≥0 預設 0;`zIndex` |
| `addTextByChart` | `fontSize` num ≥6 預設 11;`textAlign` enum `left`/`center`/`right` 預設 `center`;`zIndex`;`style`、`attr` 非空物件預設 `{}` |
| `addIndicatorTextByChart` | `lineWidth` num ≥0 預設 1;`lineColor` `'#aaa'`;`lineStyle` `'Solid'`;`circleColor` `'#999'`;`connAlign` enum `left`/`right` 預設 `left`;`shiftLen` num ≥0 預設 20;`circleSize` num ≥0 預設 4;`zIndex` |
| `getAxisLimitByChart` | `indXAxis`、`indYAxis` 整數 0..軸數−1 預設 0 |
| `getConvertLocByChart` | `cvLim` 函數預設 `null`;另經 `getAxisLimitByChart` 讀 `indXAxis`、`indYAxis` |
| `getColor` | `listL` 預設 `[0.35, 0.7]`、`listS` 預設 `[0.9, 0.5, 0.2]`(R10);`opacity` num 0..1 預設 1;`hueSliceNum` 整數 1..360 預設 5 |
| `renderTimeTick` | `format` 非空字串預設 `''`;`useRenderTimeFirstTickToDay` 布林預設 `false` |

- `cvp(p, invXY)` 與 `getPicCenter(…, invXY)` 之 `invXY` 為位置參數(非 `opt` 鍵),須布林 `true` 才互換;`renderNoDataByChart` 之 `opt`(保留供相容,無作用)不在上表.`addPolylineByChart`(轉給 `addLineByChart`)、`addRectTextByChart` 與 `addRectCenterTextByChart`(轉給 `addRectByChart` 與 `addTextByChart`)、`getLineSetting`(轉給 `getColor` 與 `getMarker`)沒有自己之選項,只轉交.
- **各鍵於一次對外呼叫中只讀一次(V11),含 `debug` 與 `funLog`**(晚於 1.0.96):要把 `opt` 交給下層函數者,先以自己之 `getOptReader` 取一份 `rd.rest()`(各鍵已讀得之值)再轉交,不把 `opt` 原物件交給兩處以上.`rd.rest()` 只含可列舉之自有鍵,故不可列舉之自有鍵不轉交;讀取拋錯之鍵於快照內仍為拋錯(下層視為無效而取預設);`opt` 非一般物件者得 `{}`.站點全集(6 個函數、7 列程式,皆已套;`Grep "\\.rest\\(" src/`,另 1 列為 `getAxisLimitByChart.mjs` 之 JSDoc):`addIndicatorTextByChart`(交給文字)、`addPolylineByChart`、`addRectTextByChart`、`addRectCenterTextByChart`、`getConvertLocByChart`(取自 `readAxisLimit` 回傳之 `rd`)、`getLineSetting`(線色一份、填滿色一份).測試:`test/unit-optOnce.test.mjs`(逐函數計各鍵之讀取次數、每次讀取回不同值、警告回呼途中改寫 `opt`、讀取拋錯).
- 右對齊之值為 `'right'`;舊誤植 `'rigth'` 不保留相容(`'right'` 於舊版反為無效值而回到置中,此為一併修正).
- 盤點:`Grep "getOptReader\\(" src/`(14 檔各 1 處:addCircle、addIndicatorText、addLine、addPolygon、addPolyline、addRect、addRectCenterText、addRectText、addText、getAxisLimit、getColor、getConvertLoc、getLineSetting、renderTimeTick);`Grep "get\\(opt" src/` 須只剩 `getMarkers.mjs` 之 `scale`(下列刻意不套者).
- 不在本規則範圍(刻意不套):`getDef*` 之內容(預設繪圖設定,不改);`getMarkers` 之 `scale`(Highcharts 11 已無此項,維持原狀,僅提及).
- 判準:上表每一列(函數、鍵、種類說明、預設)皆由 `test/tools/optWarnTable.mjs` 之 `TBL` 逐列釘住,`test/unit-optWarn.test.mjs` 斷言 `opt.debug === true` 時之警告全文、`debug` 非 `true`(未給、`false`、`'true'`、`1`)與有效選項時不警告、警告不含輸入值.新增或改動選項須同步增列該表.警告為「同一 tag 同一鍵每行程一次」,故測試以全新子行程(`test/tools/optWarnRunner.mjs`)執行,且**每一列呼叫前以 `getOptReader.resetWarned()` 重設去重表**,使各列彼此獨立、不依選項表之列次序(`OPTWARN_REVERSE=1` 以相反次序走訪各表之結果須與表序者相同,由測試斷言).同一份設定再轉給他函數者(`addIndicatorTextByChart` 轉給 `addTextByChart`)於各自標籤下各警告一則,由 `optWarnTable.mjs` 之 `FWD` 表釘住(`addIndicatorTextByChart.zIndex` 為 2 則);此為各函數各自讀取自己之選項之預期,不為去重而改變.另有三階段:非負數鍵給負值(含預設即為 0 之 `radius`)須警告而非靜默夾至 0、原型鏈上之無效值(繼承鍵)不得被讀取而警告、`opt` 為陣列、字串、數字、布林、`null`、`undefined`、`Map`、類別實例時各函數不拋錯.
- 接線:`addPolylineByChart`、`addRectTextByChart`、`addRectCenterTextByChart`、`addIndicatorTextByChart` 轉傳 `opt` 之站點由 `unit-addByChart` 之接線案(以真實底層函數,非替身)釘住.

## R8 空圖與軸沒有範圍

- Highcharts 之空圖(無資料)其軸 `min`、`max` 為 `undefined`;`getAxisLimitByChart` 對未定(`undefined`、`null`、`NaN`、`±Infinity`、BigInt、Symbol 等非有限數字)之界回傳 0(行為不變),有限數字字串之界轉為數字回傳;四界全 0 即軸沒有範圍.內部讀取函數 `readAxisLimit`(`src/getAxisLimitByChart.mjs` 具名匯出,不自進入點匯出)另回報各軸兩界是否皆已定(`xOk`、`yOk`).
- `getConvertLocByChart` 取得 `lims` 與 `cvp` 之函數本身不因軸沒有範圍或繪圖區無效而拋錯;**`cvp` 換算時**依序檢測繪圖區、x 範圍、y 範圍(**兩界皆須已定**,範圍須有限且不為 0;單側界未定亦視為沒有範圍,不以 0 代替後換算),無效拋 `the x axis has no range` / `the y axis has no range` / `invalid chart: must have a valid plot area`;換算結果之 x 或 y 非有限(座標溢位)拋 `the converted location is not finite`;不回傳 `NaN` 或無限大.`opt.cvLim` 回傳值已檢為四個有限數字,視為兩軸之界皆已定.README 須載明:`lims` 以 0 表示未定之界而無法與「界確為 0」區分、且範圍相減可能溢位,故單看 `lims` 不足以預判 `cvp` 是否拋錯,呼叫端以 `try/catch` 包住換算(範例已更正).
- `renderNoDataByChart`:位置取繪圖區中心(`plotLeft + plotWidth/2`、`plotTop + plotHeight/2`),不經軸範圍換算,故空圖與 `inverted: true` 之空圖皆置中;`opt.invXY`、`opt.cvLim` 無作用;繪圖區無效(尺寸未定、**寬或高為負數**——真 Highcharts 之 `plotWidth`、`plotHeight` 以 `Math.max(0, …)` 夾至 0,故負數只來自假圖或壞圖;`0` 與 `-0` 合法;中心座標溢位)拋錯且不畫任何元素;有範圍之圖其結果與舊版換算相同.
- 驗證:以真 Highcharts 11.4.8 於 headless 瀏覽器實測(空圖、`inverted: true` 空圖、無數列、日期時間軸空圖、有資料圖),記錄實際軸 `min`/`max` 與方框落點;每次改動 `renderNoDataByChart`、`getConvertLocByChart`、`getAxisLimitByChart` 後重做(建置與驗證之作法見經驗檔).
- 測試:`test/unit-renderNoDataByChart.test.mjs`、`test/unit-getConvertLocByChart.test.mjs`(假圖夾具 `test/tools/fakeChart.mjs`).

## R9 `getSeriesLimit` 之範圍合併語意

- 沒有有效值之數列不參與合併(不以 0 參與);x 與 y 各自合併;某軸全部數列皆無有效值才回 0;極值用 wsemi `arrMin`/`arrMax`;`-0` 正規化為 0.
- 有效值以 `isenum` 判定(有限數字或數字字串).
- 數列陣列與各 `data` 之長度只讀一次、各元素只讀一次(R5「陣列長度只讀一次」):`ltseries` 先快照再逐一處理;`data` 長度無效或讀取拋錯之數列不參與,元素讀取拋錯者不參與(其 x 亦不推算,索引照計).
- 元素:數字或數字字串(同 `isenum`,與 `{y}`、`[y]` 之 y 同一判定,外審 R3-10)者 y 為該值、x 為 `pointStart + i × pointInterval`(`pointStart`、`pointInterval` 無效或未給取 0 與 1;乘積溢位而和可表示者,如 `-1e308 + 2 × 1e308`,改以各折半後相加,最終 x 本身溢位者不參與);物件元素未給 x(`undefined`、`null`)者 x 同樣推算,給了而無效者 x 不參與;缺值元素(`null`、`undefined`)x 仍依序推算;非數字之字串與布林元素不參與;數列設有非空字串之 `pointIntervalUnit` 者不推算 x.
- **陣列(含 typed array)元素依 Highcharts 點選項語意**:長度 ≤ 1 為 `[y]`(x 推算);第 0 項為非數字字串者為 `[name, y]`(y 取第 1 項,x 推算);其餘為 `[x, y]`(第 0 項為 x、第 1 項為 y,長度逾 2 者多餘項忽略);空陣列為缺值元素(x 仍推算).物件與陣列元素之 y 無效(含 `null`)則 y 不參與.
- 已知取捨:`{ x: null, y: null }` 元素亦推算 x(與缺值元素一致,已於說明與測試載明).
- 測試:`test/unit-getSeriesLimit.test.mjs`.

## R10 `getColor` 之直接計算

- `i` 依 R14.
- 色表依 `listL`(最外層)、`listS`、色相(最內層)展開,第 `i` 個為色表第 `i mod 表長` 個,**直接算出,不建整張色表**(`hueSliceNum` 至 360 時亦為 O(1)).
- `listL`、`listS` 須為非空陣列且各元素為 0..1 之有限數字(數字字串可),否則**整個**用預設;檢測當下取副本,其後只用副本.`opacity` 為 0..1 數字,超出用預設(不夾);`hueSliceNum` 為 1..360 整數.
- 有效輸入之輸出與舊版逐字相同(以對拍測試與舊碼獨立預言機核對).
- 測試:`test/unit-getColor.test.mjs`.

## R11 `src/` 不得有 `console` 站點

- 套件函數不自行輸出訊息;警告只經 `getOptReader` 之 `opt.debug` 機制.
- 盤點:`test/unit-srcScan.test.mjs` 以 `test/tools/scanConsole.mjs`(去註解後比對識別字 `console`)掃 `src/` 全部 `.mjs`,站點數須為 0;掃描器含盲點寫法之自測.站點全集:無(`src/iniMarkers.mjs` 之作法說明為註解,不計).
- 已移除之站點:`genSerie`(`console.log`)、`getConvertLocByChart`(`console.log('p', p)` 與數行註解掉之 `console.log`).

## R12 版本之內部一致:同一鍵單一解讀

- 同一選項鍵在各函數之型別與範圍解讀一致(如 `zIndex`、`edgeWidth`、`edgeColor`、`faceColor` 於 circle/polygon/rect;`lineWidth`、`lineColor`、`lineStyle` 於 line/indicator),預設值依上表(各函數可不同,如 `edgeWidth` 於 polygon 為 2、circle 與 rect 為 1,屬繪圖預設,不改);改其一之型別或範圍須逐處同改(Grep 鍵名,上表為全集).

## R13 `iniMarkers` 之註冊對象與回傳值(晚於 1.0.96)

- 有傳入 `Highcharts` 者註冊至傳入者;未給(`undefined`、`null`)才取 `window.Highcharts`(`getHighchart`).給了而無效者拋錯,不改用全域.
- 註冊處 `SVGRenderer.prototype.symbols` 須為物件,於任何註冊之前檢測,無效拋 `invalid Highcharts: must have a valid SVGRenderer`(R5).
- 回傳該註冊處(標記物件),含 Highcharts 既有之標記.
- `getMarkers` 所列標記中非 Highcharts 內建者(`circle`、`square`、`diamond`、`triangle`、`triangle-down` 以外)皆須由本函數註冊;標記路徑不得改變.
- 取全域 Highcharts 之站點全集(`Grep "getHighchart\\(" src/`):`iniMarkers`(未給時)、`getFontfamily`、`setFontfamily`(後兩者無 `Highcharts` 參數,字型即存於全域).
- 測試:`test/unit-iniMarkers.test.mjs`.

## R14 序號 `i` 之讀取

- 以序號取值之函數一律經 `src/_readPair.mjs` 之 `readIndex(i, 'i')`:非負整數(`iseint`,數字字串可),`-0` 轉為 0,否則拋 `invalid i: must be a non-negative integer`;先於選項讀取.取得後對清單長度取餘數(循環).
- 站點全集(4 處,皆已套;`Grep "readIndex\\(" src/`,另 1 處為其定義):`getColor`、`getMarker`、`getLineStyle`、`getLineSetting`.`genSerie` 之 `i` 只於 `'markers'` 模式使用並交給 `getLineSetting` 檢測,其他模式不讀不檢.
- 測試:`test/unit-getMarker.test.mjs`(四個函數同一組有效與無效輸入)、`test/unit-getColor.test.mjs`、`test/unit-genSerie.test.mjs`.

## R15 線型與虛線樣式

- 線型名稱同 Highcharts 之 `dashStyle`,不分大小寫;11 種皆須有對應,虛線樣式與 Highcharts 於線寬 1 時所畫者相同:

| 線型 | 虛線樣式 | 線型 | 虛線樣式 |
|---|---|---|---|
| `Solid` | `''` | `LongDash` | `8,3` |
| `ShortDash` | `3,1` | `DashDot` | `4,3,1,3` |
| `ShortDot` | `1,1` | `LongDashDot` | `8,3,1,3` |
| `ShortDashDot` | `3,1,1,1` | `LongDashDotDot` | `8,3,1,3,1,3` |
| `ShortDashDotDot` | `3,1,1,1,1,1` | `Dot` | `1,3` |
| `Dash` | `4,3` | | |

- `getLineStyle` 清單內之每一種皆須於 `getStrokeDasharrayFromLineStyle` 有對應(`Solid` 除外).
- 未知之名稱畫成實線.
- 測試:`test/unit-getStroke.test.mjs`.驗證:以真 Highcharts 11.4.8 逐種設定 `dashstyle` 屬性(線寬 1)比對.

## R16 `getLineSetting` 之顏色

- 線色與標記邊線色為 `getColor(i, opt)`;標記填滿色取自**同一色表設定**之第 `i` 色,只有透明度固定為 0.2(`opt.opacity` 不影響填滿色).線型固定 `'Solid'`,標記為 `getMarker(i)`.
- 測試:`test/unit-getLineSetting.test.mjs`.

## R17 組合圖形之層級

- 含 `opt.zIndex` 之函數,其所畫之**每一個**元素(線、圓點、矩形、群組與文字)皆帶同一 `zIndex`;未給者全部不帶值.組合函數呼叫下層時自組設定物件者須帶 `zIndex`.
- 自組設定物件交給下層之站點全集(`Grep "\\{ (lineWidth|edgeWidth|edgeColor)[,:]" src/`,3 處):`addIndicatorTextByChart` 之線設定(指向線與拉遠平移線共用)與圓點設定,皆已帶;`renderNoDataByChart` 之提示框沒有 `zIndex` 選項,不適用.
- 測試:`test/unit-addByChart.test.mjs` 之「zIndex用於…全部元素」案.

## 刻意不做 / 已知不修

- `getMarkers` 之 `scale`:Highcharts 11 已無此項,維持原狀(僅提及).
- `getDef*` 之內容、繪圖預設值(顏色、線寬、字型、標記):不改.
- `setFontfamily` 於 `window.Highcharts` 不存在時之 `TypeError`:舊有行為,未動.
- `cvp(…, invXY)` 於 `inverted` 圖之 x 方向與 Highcharts 之 `toPixels` 相反:新舊相同,不在本輪範圍.
- `getStrokeDasharrayFromLineStyle` 之 lodash `get` 遇繼承鍵(`'constructor'`、`'__proto__'`)回傳函數或物件而非空字串(實測):舊有行為,非線型名稱,未動.
- `src/WHighcharts.mjs` 檔尾無換行(eslint `eol-last`):舊有,未動.
- README 〈API 一覽〉(`wpt:api` 標記區)由建置工具依 JSDoc 自動產生,不手改:本輪補寫之 JSDoc 尚未反映於該表,待發布流程重產(外審 neon 第 F11 條之第 2 點).
- **組合繪圖函數(`addRectTextByChart`、`addRectCenterTextByChart`、`addIndicatorTextByChart`)於 `opt.style`／`opt.attr` 之使用端存取器拋錯時,已畫出之矩形、線、圓不回收**(外審 neon 第 F6 條,2026-12-15 決定不修):①`style`、`attr` 為 `opt`(設定值)之整包穿透屬性袋,不是一般參數,V17「先檢測、後副作用」之範圍為一般參數;②拋出者是使用端自己存取器之錯誤,原樣向外拋,不是靜默畫錯位置,與本任務目標(缺值或無效值不得靜默畫在錯誤位置)無關;③修法須把 `addTextByChart` 拆成「備妥選項快照」與「繪製」兩段並讓三個組合函數先備妥再畫,動到四個函數與其 `opt` 警告次序(含 `FWD` 之共用鍵警告),風險大於收益;④`addTextByChart` 單獨呼叫時已先展開 `style`、`attr` 再建群組(不留空群組),有測試釘住.若日後要改:以內部具名匯出(不增公開函數)提供備妥函數,組合函數於第一個繪製動作前呼叫,並補三個組合函數之「存取器拋錯時渲染器零呼叫」案.
- **組合繪圖函數於 `text` 無法轉為字串而拋錯時,已畫出之矩形、線、圓不回收**(晚於 1.0.96 起 `addTextByChart` 自己之群組會移除):理由同上條之②③;`text` 之型別由 Highcharts 處理,本套件不檢測.
- **`chart.renderer` 缺少所需方法(如無 `text`)之假圖,組合函數已加入矩形與群組才拋原生 `TypeError`**(外審 sol 第三輪 R3-4,2026-12-15 決定不修,與上條併列待裁示):`chkRenderer` 只驗 renderer 為非空物件;①真 Highcharts 之 renderer 必有該組方法,缺方法者為假物件或壞物件,屬宿主物件完整性、不是輸入參數;②拋出者為原生 `TypeError`,不是靜默畫錯位置;③若要預檢方法,須依各函數(含組合函數全部子步驟)列出所需方法並於入口檢查,且方法讀取亦須只讀一次,否則同類之穩定性問題移到方法層.若日後要改:`chkRenderer(chart, 方法名陣列)` 於入口以 `typeof ren[m] === 'function'` 檢查,組合函數傳入各子步驟方法之聯集.

## 改動範圍 → 測試檔

| 改動範圍 | 須跑之測試 |
|---|---|
| `src/_readPair.mjs`、`src/getPointXY.mjs`、`src/getSizeWH.mjs`、`src/add*ByChart.mjs` | `test/unit-getPointXY.test.mjs`、`test/unit-addByChart.test.mjs`、`test/unit-optOnce.test.mjs`;`_readPair.mjs` 之 `readIndex` 另加 `test/unit-getMarker.test.mjs` |
| `src/renderTimeTick.mjs` | `test/unit-renderTimeTick.test.mjs`、`test/unit-deps.test.mjs` |
| `src/getSeriesLimit.mjs` | `test/unit-getSeriesLimit.test.mjs`、`test/unit-optWarn.test.mjs` |
| `src/getConvertLocByChart.mjs`、`src/getAxisLimitByChart.mjs`、`src/_plotArea.mjs` | `test/unit-getConvertLocByChart.test.mjs`、`test/unit-renderNoDataByChart.test.mjs`、`test/unit-addByChart.test.mjs`(`chkRenderer`)、`test/unit-optWarn.test.mjs` |
| `src/renderNoDataByChart.mjs` | `test/unit-renderNoDataByChart.test.mjs`;並重做真瀏覽器驗證(R8) |
| `src/getPicCenter.mjs` | `test/unit-getPicCenter.test.mjs` |
| `src/getSeriesLimit.mjs` | `test/unit-getSeriesLimit.test.mjs` |
| `src/getColor.mjs`、`src/getLineSetting.mjs`、`src/getMarker.mjs`、`src/getMarkers.mjs`、`src/getLineStyle.mjs` | `test/unit-getColor.test.mjs`、`test/unit-getLineSetting.test.mjs`、`test/unit-getMarker.test.mjs`、`test/unit-genSerie.test.mjs` |
| `src/getStroke*.mjs` | `test/unit-getStroke.test.mjs`、`test/unit-addByChart.test.mjs` |
| `src/iniMarkers.mjs`、`src/getMarkers.mjs`、`src/getHighchart.mjs` | `test/unit-iniMarkers.test.mjs`、`test/unit-setFontfamily.test.mjs` |
| `src/genSerie.mjs`、`src/setFontfamily.mjs` | `test/unit-genSerie.test.mjs`、`test/unit-setFontfamily.test.mjs` |
| 任一含 `opt` 之 `src/` 檔(選項表) | `test/unit-optWarn.test.mjs`(並同步 `test/tools/optWarnTable.mjs`)、`test/unit-optOnce.test.mjs` |
| 任一 `src/` 檔(console 守門) | `test/unit-srcScan.test.mjs` |
| `package.json` 之相依 | `test/unit-deps.test.mjs`;另 `npm pack` 於乾淨目錄安裝驗匯出 |
| 其他 `src/` 檔(`getDef*`、`findMarker`、`getFontfamily` 等) | 目前無專屬測試(`test/all.test.mjs` 為佔位) |
| e2e | 本套件無 e2e 測試檔、無標準圖 |

全套指令:`npm test`.
