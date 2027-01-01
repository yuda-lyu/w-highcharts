# 規則帳本:輸入檢測與選項讀取

本檔為 `rulebook.md` 之分冊(2026-12-29 拆出);總則、刻意不做與改動範圍對照表見該檔.

## R5 一般參數無效即拋錯,訊息為固定詞彙,不回顯輸入

- **一般參數**:座標、尺寸、圓半徑、點列、線段端點、指示線 `ps`、`getPicCenter` 之四個範圍、序號 `i`(R14)、`getSeriesLimit` 之 `ltseries` 與其元素、`iniMarkers` 之 `Highcharts`(R13)、`chart`、`renderTimeTick` 之 `v`、`genSerie` 之 `displayDataMode`、`setFontfamily` 之 `fontFamily`.無效即拋錯,不以 0 或預設代替.
- 訊息格式 `invalid <參數名>: must be <說明>`(或同形之固定句),參數名與說明皆為程式常數,**不含輸入值**.
- 內部讀取模組 `src/_readPair.mjs`(`readPoint`、`readSize`、`readNonNeg`、`readIndex`、`readPoints`、`readNum`、`chkFinite`、`at`、`readUnitList`、`copyOwn`、`restText`)與 `src/_plotArea.mjs`(`readProp`、`readPlotArea`、`chkPlotArea`、`chkRenderer`)為 `_` 前綴之內部模組,**不自 `src/WHighcharts.mjs` 匯出**,不新增對外函數.
- **`chart` 須有可用之 `chart.renderer`**(`chkRenderer`,`src/_plotArea.mjs`):9 個 `add*ByChart` 皆於函數最前呼叫(先於座標、點列、`opt`),無效(非物件、無 `renderer`、`renderer` 非物件、讀取拋錯)拋 `invalid chart: must have a valid renderer`;含本來不畫任何元素者(`addPolylineByChart(chart, [])`、單點折線).站點全集:`Grep "chkRenderer\\(" src/` 須為 9 個 `add*ByChart` 與 `renderNoDataByChart`(於繪圖區檢測之後呼叫,R18),另 1 處為其定義;且**`chart.renderer` 於一次對外呼叫中只讀一次**:基本繪圖函數(`addCircleByChart`、`addLineByChart`、`addPolygonByChart`、`addRectByChart`、`addTextByChart`)以 `chkRenderer` 之回傳值作為渲染器,不再重讀 `chart.renderer`;組合函數(`addPolylineByChart`、`addRectTextByChart`、`addRectCenterTextByChart`、`addIndicatorTextByChart`)以 `{ renderer: chkRenderer(chart) }` 為圖物件交給子函數,子函數之入口檢測讀到的是同一個值(Grep `^[^/]*chart\\.renderer` 於 `src/add*ByChart.mjs` 須為 0 命中,即程式碼行不含 `chart.renderer`,僅註解可提及;由 `test/unit-addByChart.test.mjs` 之「chart.renderer只讀一次」案逐函數釘住).不穩定之 `chart.renderer`(第 1 次回物件、其後拋錯或回 `null`)因此仍畫出完整元素,不會畫一半.
- **數字之判定與訊息一律經 wsemi `chkValue`**(晚於 1.0.98):`readNum`(無效拋其訊息)與 `toNum`(無效回 `null`)為僅有之兩個入口,皆把 `-0` 轉為 0;`renderTimeTick` 之時間戳用種類 `N3`.盤點:`Grep "chkValue\\(" src/` 須為 3 處(`_readPair.mjs` 2、`renderTimeTick.mjs` 1).
- 盤點(站點全集;皆已套):
  - `Grep "throw new Error\\(" src/`:`_readPair.mjs`(`fail`、`chkFinite`)、`_plotArea.mjs`、`addIndicatorTextByChart.mjs`(`ps` 須為 1 或 2 點)、`genSerie.mjs`、`getAxisLimitByChart.mjs`、`getConvertLocByChart.mjs`、`getPicCenter.mjs`、`getSeriesLimit.mjs`、`iniMarkers.mjs`、`renderNoDataByChart.mjs`、`renderTimeTick.mjs`、`setFontfamily.mjs`.
  - `Grep "readPoint\\(|readSize\\(|readNonNeg\\(|readPoints\\(|chkFinite\\(" src/`:`getPointXY`、`getSizeWH`、`addCircleByChart`、`addIndicatorTextByChart`、`addLineByChart`、`addPolygonByChart`、`addPolylineByChart`、`addRectByChart`、`addRectCenterTextByChart`、`addRectTextByChart`、`addTextByChart`.
  - 輸入有效但運算後溢位為無限大者(如座標加尺寸)由 `chkFinite` 擋下,不畫.
  - `getPicCenter` 之中點以 `mid(a, b)`(`(a+b)/2`,和溢位為無限大時改 `a/2 + b/2`)計,兩個有限範圍不因相加溢位而拋錯.
- **先檢測、後讀選項(V17,全部檢測先於任何副作用)**:`add*ByChart` 先檢測全部一般參數(`chart`、座標、尺寸、半徑、點列、`ps`,及只依一般參數即可得之組合座標:`addRectTextByChart`、`addRectCenterTextByChart` 之中點,`addIndicatorTextByChart` 之拉遠處 `nx`、`ny` 與 `ny - h/2`),再建立 `getOptReader`、讀 `opt`、碰渲染器;無效即拋錯,故不觸發選項之警告回呼、不留渲染器呼叫.依選項而定之座標(`shiftLen`、`circleSize` 之後者)於讀選項後、畫出任何元素之前檢測.點列與 `ps` 之長度以 wsemi `arrLength`、元素以 `at`(`src/_readPair.mjs`)各讀一次(取不得可用之長度、元素讀取拋錯皆視為無效);`addTextByChart` 於建立群組(`renderer.g()`)之前即把 `style`、`attr` 讀成快照,其 getter 拋錯時不留任何元素;群組加入圖之後才拋錯者(如 `text` 為無法轉為字串之物件,由 Highcharts 拋出)以 `g.destroy()` 移除該群組再原樣向外拋,不留空群組(晚於 1.0.96).先加入圖再設定內容之站點只有此一處(盤點:`Grep "\\.g\\(" src/add*ByChart.mjs`),其餘元素皆於設定屬性之後才 `add`.
- 判準:新增含一般參數之函數時,無效輸入須有測試釘住「拋錯、訊息為固定詞彙、訊息不含輸入值、不畫任何元素(渲染器零呼叫)」;`opt` 帶 `debug: true` 時一般參數無效亦不得觸發任何選項警告(`test/tools/optWarnTable.mjs` 之 `EARLY` 表逐列釘住,`test/unit-optWarn.test.mjs` 斷言;`EARLY` 須涵蓋含一般參數且讀取選項之每個函數——14 個:9 個 `add*ByChart`、`getColor`、`getLineSetting`、`renderTimeTick`、`getAxisLimitByChart`、`getConvertLocByChart`——及 `chart` 與組合溢位列,涵蓋由該測試斷言;每列另有鑑別力對照:同一組無效選項餵給同函數之有效呼叫時須至少警告一次,runner 之 `ctl` 欄、同測試斷言;**每個函數之全部選項皆須有無效值樣本**(`ALLBAD` 表:函數 → 選項鍵 → 無效值;`ctl` 警告數須 ≥ 該函數 `ALLBAD` 之鍵數),使「只提前讀取其中一個選項」亦現形,外審 R3-8).
- **自有鍵無法確認者視為有該鍵而值無效**(`src/_readPair.mjs` 之 `readOwn`):座標、尺寸取優先鍵(`x`/`y`、`w`/`h`)之自有鍵確認拋錯(如 Proxy 之 `getOwnPropertyDescriptor` trap)或取值拋錯(getter、已撤銷之 Proxy)時,不得當成「沒有該鍵」而退回後備索引,須走該分量之固定詞彙錯誤;取值以 `o[key]` 一般屬性讀取一次(以 `hasOwnProperty` 只確認有無、不取描述符之 `value`),使 Proxy 之 `get` 攔截所供之值與一般讀取相同(外審 R3-9);盤點:Grep `has: false` 於 `readOwn`,僅允許「`hasOwnProperty` 確認無此鍵」一處,其餘分支皆回 `{ has: true, v: undefined }`.
- **陣列長度以 wsemi `arrLength` 讀取,不自寫**(晚於 1.0.99;原自寫之 `lenOf` 已移除):可用之長度為 0 至 2^32-1 之整數且不少於陣列實際之長度(少報者其後之元素會被靜默略過);型別陣列取實際之長度,不看其上另設之 `length`;其餘(讀取拋錯、少報、字串、`{ length }`、`DataView`)為 `null`.失敗值為 `null`,各站點以 `=== null` 判定,不得以大小比較(`null >= 0` 為真、`null < 0` 為假).
  - 站點全集(`Grep "arrLength\(" src`,8 處):`_readPair` 2(`readUnitList`、`readPoints`)、`addIndicatorTextByChart` 1(`ps`)、`getAxisLimitByChart` 1(軸陣列)、`getConvertLocByChart` 1(`cvp`)、`getSeriesLimit` 3(`ltseries`、`data`、`data` 之陣列元素).各檔之數由 `unit-srcScan` 釘住.
  - 只收陣列而不收型別陣列之站點(`readUnitList`、`readPoints`、`ps`、軸陣列、`ltseries`)先以 `isArr` 判定;`arrLength` 收型別陣列.
  - Highcharts 所給之 `chart.series`、`xAxis`、`yAxis`、`series.data`、`series.points`、`userOptions.series`、`series.options.data` 為真陣列或型別陣列,沒有類陣列(以 11.4.8、11.4.9 於 jsdom 實測),故沒有須保留類陣列判定之站點.
  - `cvp` 之單點(索引 0 為數字者)只取前兩個元素而不依長度,故長度為 `null` 者照算;只於點陣列拋錯.
- **陣列長度只讀一次**(`arrLength`、`at`):`getSeriesLimit` 之 `ltseries`(快照後再迭代,不經迭代器)與各 `data`,`getAxisLimitByChart`/`getConvertLocByChart` 之軸陣列(軸數供 `indXAxis`、`indYAxis` 範圍與非空檢測共用同一值),`cvp` 之點陣列(另:`cvp` 之索引 0 元素只讀一次,分類單點或點陣列與其後之檢測、換算共用該次讀取;各點與各點之兩個座標亦各只讀一次);取不得可用之長度者:`ltseries`、軸陣列、`cvp` 之點陣列歸入固定詞彙之錯誤,`data`、`data` 之元素與點之長度則該項不參與(不拋原生錯誤).`renderTimeTick` 之 `v.value`、`v.isFirst`、`v.dateTimeLabelFormat` 經 `readProp` 讀取,讀取拋錯視為無效(`value`:回 `''`;`isFirst`:非首個;`dateTimeLabelFormat`:無有效字串之固定詞彙錯誤).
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
- **各鍵於一次對外呼叫中只讀一次(V11),含 `debug` 與 `funLog`**(晚於 1.0.96):要把 `opt` 交給下層函數者,先以自己之 `getOptReader` 取一份 `rd.rest()`(各鍵已讀得之值)再轉交,不把 `opt` 原物件交給兩處以上.`rd.rest()` 只含可列舉之自有鍵,故不可列舉之自有鍵不轉交;讀取拋錯之鍵於快照內仍為拋錯(下層視為無效而取預設);`opt` 非一般物件者得 `{}`.**`rd.rest()` 須先於該讀取器之其餘讀取**(晚於 1.0.97):無效選項之警告會呼叫使用端之 `opt.funLog`,其內可增刪、改寫 `opt`,其後才取者所得與進入時不同.站點全集(6 個函數,皆已套;`Grep "\\.rest\\(|restText\\(|\\.pick\\(" src/`):`addIndicatorTextByChart`(交給文字;`zIndex` 另明確放入,R17)、`addPolylineByChart`、`addRectTextByChart`、`addRectCenterTextByChart`(三者一建立讀取器即取)、`getAxisLimitByChart.mjs` 之 `readAxisLimit`(供 `getConvertLocByChart`;以第 3 引數 `keys` 指定鍵名,於軸陣列檢測之後、讀軸索引之前取得;`getAxisLimitByChart` 不給,故不讀自己以外之鍵)、`getLineSetting`(線色一份、填滿色一份;陣列之內容另見 R16).`rd.rest()` 不可用展開改寫:讀取拋錯之鍵展開即拋錯.**`style`、`attr` 之內容一併取副本**(晚於 1.0.98):交給含文字之下層者以 `restText(rd)` 取代 `rd.rest()`,二者為非空物件時取其自有可列舉鍵(含 Symbol 鍵)之淺層副本(`copyOwn`,各鍵只讀一次;讀取拋錯之鍵於副本內仍拋同一錯誤);`addTextByChart` 自身亦於其餘讀取之前取副本.站點全集:`Grep "restText\\(" src/` 之 `addRectTextByChart`、`addRectCenterTextByChart`、`addIndicatorTextByChart`(另 1 處為其定義),`Grep "copyOwn\\(" src/` 之 `addTextByChart`.`readAxisLimit` 則以 `rd.pick` 取 `cvLim`、`debug`、`funLog` 三鍵(不列舉 `opt`,故不可列舉之自有鍵亦採用).測試:`test/unit-optOnce.test.mjs`(逐函數計各鍵之讀取次數、每次讀取回不同值、警告回呼途中改寫 `opt`、讀取拋錯).
- 右對齊之值為 `'right'`;舊誤植 `'rigth'` 不保留相容(`'right'` 於舊版反為無效值而回到置中,此為一併修正).
- 盤點:`Grep "getOptReader\\(" src/`(14 檔各 1 處:addCircle、addIndicatorText、addLine、addPolygon、addPolyline、addRect、addRectCenterText、addRectText、addText、getAxisLimit、getColor、getConvertLoc、getLineSetting、renderTimeTick);`Grep "get\\(opt" src/` 須只剩 `getMarkers.mjs` 之 `scale`(下列刻意不套者).
- 不在本規則範圍(刻意不套):`getDef*` 之內容(預設繪圖設定,不改);`getMarkers` 之 `scale`(Highcharts 11 已無此項,維持原狀,僅提及).
- 判準:上表每一列(函數、鍵、種類說明、預設)皆由 `test/tools/optWarnTable.mjs` 之 `TBL` 逐列釘住,`test/unit-optWarn.test.mjs` 斷言 `opt.debug === true` 時之警告全文、`debug` 非 `true`(未給、`false`、`'true'`、`1`)與有效選項時不警告、警告不含輸入值.新增或改動選項須同步增列該表.警告為「同一 tag 同一鍵每行程一次」,故測試以全新子行程(`test/tools/optWarnRunner.mjs`)執行,且**每一列呼叫前以 `getOptReader.resetWarned()` 重設去重表**,使各列彼此獨立、不依選項表之列次序(`OPTWARN_REVERSE=1` 以相反次序走訪各表之結果須與表序者相同,由測試斷言).同一份設定再轉給他函數者(`addIndicatorTextByChart` 轉給 `addTextByChart`)於各自標籤下各警告一則,由 `optWarnTable.mjs` 之 `FWD` 表釘住(`addIndicatorTextByChart.zIndex` 為 2 則);此為各函數各自讀取自己之選項之預期,不為去重而改變.另有三階段:非負數鍵給負值(含預設即為 0 之 `radius`)須警告而非靜默夾至 0、原型鏈上之無效值(繼承鍵)不得被讀取而警告、`opt` 為陣列、字串、數字、布林、`null`、`undefined`、`Map`、類別實例時各函數不拋錯.
- 接線:`addPolylineByChart`、`addRectTextByChart`、`addRectCenterTextByChart`、`addIndicatorTextByChart` 轉傳 `opt` 之站點由 `unit-addByChart` 之接線案(以真實底層函數,非替身)釘住.

## R12 版本之內部一致:同一鍵單一解讀

- 同一選項鍵在各函數之型別與範圍解讀一致(如 `zIndex`、`edgeWidth`、`edgeColor`、`faceColor` 於 circle/polygon/rect;`lineWidth`、`lineColor`、`lineStyle` 於 line/indicator),預設值依上表(各函數可不同,如 `edgeWidth` 於 polygon 為 2、circle 與 rect 為 1,屬繪圖預設,不改);改其一之型別或範圍須逐處同改(Grep 鍵名,上表為全集).

## R14 序號 `i` 之讀取

- 以序號取值之函數一律經 `src/_readPair.mjs` 之 `readIndex(i, 'i')`:非負整數(`iseint`,數字字串可),`-0` 轉為 0,否則拋 `invalid i: must be a non-negative integer`;先於選項讀取.取得後對清單長度取餘數(循環).
- 站點全集(4 處,皆已套;`Grep "readIndex\\(" src/`,另 1 處為其定義):`getColor`、`getMarker`、`getLineStyle`、`getLineSetting`.`genSerie` 之 `i` 只於 `'markers'` 模式使用並交給 `getLineSetting` 檢測,其他模式不讀不檢.
- 測試:`test/unit-getMarker.test.mjs`(四個函數同一組有效與無效輸入)、`test/unit-getColor.test.mjs`、`test/unit-genSerie.test.mjs`.
