# 現況

更新:2027-01-01.`package.json` 為 1.0.99;本檔所載含晚於 1.0.99 之改動(al2068,見末段).

## 功能

- 對外匯出 36 個函數(`src/WHighcharts.mjs`):預設繪圖設定(`getDef*`)、圖上標註(`add*ByChart`、`renderNoDataByChart`)、點標記與線型(`getMarker*`、`iniMarkers`、`getLine*`、`getStroke*`)、座標與範圍換算、時間軸刻度渲染(`renderTimeTick`)等.內部模組 `src/_readPair.mjs`、`src/_plotArea.mjs` 不匯出.
- 建置:`toolg/gDistRollup.mjs` → `dist/w-highcharts.umd.js`(內嵌 dayjs 與用到之 wsemi、lodash-es 函數);`dist/`、`docs/` 與 README〈API 一覽〉由發布流程產製,晚於 1.0.99 之 `src/` 改動待下次發布才反映.

## 缺值與無效值處理(帳本 R3～R18)

| 項目 | 現況 | 規則 | 測試 |
|---|---|---|---|
| 座標、尺寸讀取(`getPointXY`、`getSizeWH`) | 無效即拋固定詞彙之錯;自有鍵優先、索引後備、不以邏輯或取值 | R5、R6 | `unit-getPointXY` |
| 全部 `add*ByChart`(9 個) | `chart` 須有可用之 `renderer`(`chkRenderer`,9 個皆最先檢測;函式附帶屬性、已撤銷之 Proxy、讀取拋錯者皆無效)、座標、尺寸、半徑、點列、`ps` 無效拋錯且不畫,且先於任何選項讀取(V17;無效時不觸發選項警告);組合後溢位(`rectLeftTop`＋`rectSize`、`ps`＋`rectShift`＋`rectSize`)亦先於選項;點列與 `ps` 之長度經 wsemi `arrLength`、元素經 `at` 各讀一次(長度少報或無效者拋錯);`chart.renderer` 於一次呼叫中只讀一次(基本函數用 `chkRenderer` 回傳值,組合函數以 `{ renderer }` 交給子函數);選項經 `getOptReader`(只讀自有鍵),組合函數各鍵只讀一次(以 `restText`、`rd.rest()` 轉交,先於會警告之讀取取得;`style`、`attr` 之內容一併取副本);`zIndex` 用於全部元素(含指示註記之圓點;不可列舉之自有 `zIndex` 亦同);`addTextByChart` 之 `style`、`attr` 優先於其他選項;`addTextByChart` 於取得群組後拋錯時移除該群組;`addPolygonByChart` 之頂點 3 個以上而首尾不同者閉合 | R5～R7、R17、R19 | `unit-addByChart`(含接線案、Proxy 案、chart 無效案、`chart.renderer` 只讀一次案、繼承鍵案、層級案、群組清理案)、`unit-optWarn`(`EARLY` 表含對照列、`FWD`)、`unit-optOnce` |
| `getPicCenter` | 四個範圍無效拋錯,不以 0 代替;中點以 `mid` 計(和溢位時不拋錯) | R5 | `unit-getPicCenter` |
| `getSeriesLimit` | 無有效值之數列不參與;數字與數字字串之純量元素(同 `isenum`)推算 x(乘積溢位改折半後相加);`isenum` 判定;陣列(含型別陣列)元素依 Highcharts 點寫法(`[y]`、`[name,y]`、`[x,y]`);`relativeXValue` 之 x 換算同 Highcharts | R9 | `unit-getSeriesLimit` |
| `getColor` | `i` 依 R14;直接算出第 `i` 色;`opt` 經 `getOptReader` | R10、R14 | `unit-getColor` |
| `getMarker`、`getLineStyle` | 序號 `i` 無效即拋錯,判定與訊息同 `getColor`(共用 `readIndex`);有效者依清單循環 | R14 | `unit-getMarker` |
| `getLineSetting` | 線色、邊線色、填滿色取自同一色表設定,填滿色透明度固定 0.2;`opt` 各鍵與 `listL`、`listS` 之各元素只讀一次 | R14、R16 | `unit-getLineSetting`、`unit-optOnce` |
| `getStrokeDasharrayFromLineStyle`、`getStrokeFromLineStyle` | Highcharts 之 11 種線型皆有對應,樣式與 Highcharts 於線寬 1 時相同 | R15 | `unit-getStroke`;真 Highcharts 11.4.8 於 jsdom 實測 |
| `iniMarkers` | 註冊至傳入之 `Highcharts`,未給取 `window.Highcharts`;無可用者拋固定詞彙之錯;回傳標記物件;標記物件只讀一次 | R13 | `unit-iniMarkers` |
| `getAxisLimitByChart`、`getConvertLocByChart` | `indXAxis`/`indYAxis` 用 `rd.int`;`cvLim` 回傳值須含四個有限數字;軸之兩界須皆已定(單側界未定亦視為無範圍)、換算結果須有限,否則 `cvp` 拋錯;已移除 `console.log`;`readAxisLimit` 為內部具名匯出;軸陣列與 `cvp` 點陣列之長度只讀一次(`arrLength`),`cvp` 之索引 0 元素、各點與各座標亦各只讀一次;`cvLim`、`indXAxis`、`indYAxis` 只讀自有鍵且各只讀一次,`cvLim` 先於會警告之讀取取得;`cvLim` 回傳 Promise 者拋錯且不留未處理之拒絕(`pm2resolve`;自設 `Symbol.toStringTag` 或 `then` 之 Promise 除外,R4);`lims`、`cvp` 為呼叫當下之值;`cvp` 於反向軸、對數軸、多窗格、有留白之軸與 `axis.toPixels` 相同,`inverted`、`polar` 與 `invXY` 為 `true` 者以整個繪圖區換算;`cvp([])` 回 `[]` | R4、R7、R8 | `unit-getConvertLocByChart`、`unit-optOnce` |
| `renderNoDataByChart` | 恆畫於繪圖區中心;`invXY`、`cvLim` 無作用;繪圖區無效拋錯且不畫;同一圖只留一組提示框,回傳 `{ remove }`;每個元素只銷毀一次 | R8、R18 | `unit-renderNoDataByChart`;真 Highcharts 11.4.8 headless 實測(2026-12-29:落點、重繪與改大小、移除、銷毀) |
| `renderTimeTick` | `v.value` 無效回 `''`(`value`、`isFirst`、`dateTimeLabelFormat` 讀取拋錯者視為無效或未給,經 `readProp`);`v.isFirst` 須恰為 `true` 才視為首個刻度;`v` 非物件先於選項讀取拋錯;`opt` 經 `getOptReader` | R3 | `unit-renderTimeTick`(含 5 個時區子行程案) |
| `genSerie`、`setFontfamily` | 無效 `displayDataMode`、`fontFamily` 拋固定詞彙之錯;已移除 `console.log` | R5、R11 | `unit-genSerie`、`unit-setFontfamily` |
| `console` 守門 | `src/` 內無 `console` 站點 | R11 | `unit-srcScan`(掃描器 `test/tools/scanConsole.mjs` 含自測) |

行為改變清單見 `README.md`〈Breaking changes〉(依 README 格式規格置於〈用法〉之後);輸入檢測之分類與軸無範圍之處理見〈輸入檢測與錯誤處理〉.

## 日期處理(第 846 項;帳本 R1、R2)

- `dayjs` 不在 `package.json` 宣告,由 wsemi 之相依提供(R1).
- 唯一直接使用者 `src/renderTimeTick.mjs`:格式化(取本機時間各欄),wsemi 無對應函數,續用 dayjs.
- 本套件沒有日期運算,無改用 wsemi 日期函數之站點(R2).

## 相依

- `dependencies`:`wsemi ^1.9.137`(用到 `arrLength`、`pm2resolve`、`getOptReader` 之 `rd.rest`、`rd.pick`、`rd.arr` 與 `chkValue`);`lodash-es`、`dayjs` 由 wsemi 帶入.Highcharts 由使用端以 `window.Highcharts` 提供.
- 使用之 wsemi 函數:`getOptReader`(`rd`、`rd.int`、`rd.num`、`rd.enum`、`rd.arr`、`rd.rest`、`rd.pick`)、`chkValue`、`arrLength`、`pm2resolve`、`isenum`、`isfun`、`arrMax`、`arrMin`、`isestr`、`isbol`、`iseobj` 等;皆以安裝版 1.9.137 驗證.

## 測試

- `test/unit-addByChart`、`unit-genSerie`、`unit-getColor`、`unit-getConvertLocByChart`、`unit-getLineSetting`、`unit-getMarker`(四個以序號取值之函數)、`unit-getPicCenter`、`unit-getPointXY`、`unit-getSeriesLimit`、`unit-getStroke`、`unit-iniMarkers`、`unit-optOnce`(各鍵只讀一次)、`unit-optWarn`(選項警告全文與一般參數無效時不觸發警告,以全新子行程執行)、`unit-renderNoDataByChart`、`unit-renderTimeTick`(含 5 個時區之子行程案)、`unit-setFontfamily`、`unit-srcScan`、`unit-deps`、`all`(佔位).共用工具:`test/tools/fakeChart.mjs`(記錄渲染器呼叫之假圖)、`test/tools/scanConsole.mjs`、`test/tools/optWarnTable.mjs`(選項表 `TBL`、一般參數優先表 `EARLY`、各函數全選項無效樣本 `ALLBAD`)、`test/tools/optWarnRunner.mjs`(子行程 runner)、`test/tools/cvLimRejectRunner.mjs`(`cvLim` 回傳 Promise 之子行程 runner).
- 無 e2e、無標準圖.
- 最近一次驗證:2027-01-02(wsemi 1.9.137),`npm test` 389 passing、0 failing;eslint 於本輪改動之檔 0 問題(全庫僅舊有之 `src/WHighcharts.mjs` `eol-last`);改動行之機械變異 51 項中 49 項被殺、2 項等價;受影響測試對改前 `src/` 有 9 紅.

## 已知缺口

- `getDef*`、`findMarker` 沒有自動化測試;`getMarkers`、`getFontfamily`、`getHighchart` 只由其他函數之測試間接涵蓋.
- 輸入無效時之行為已改為拋錯(Breaking);下游套件升級後由主控跟跑其測試.
- `getMarkers` 之 `scale`(Highcharts 11 已無此項)維持原狀.
- 組合繪圖函數於 `opt.style`／`opt.attr` 之使用端存取器拋錯、`text` 無法轉為字串而拋錯、或 `chart.renderer` 缺少所需方法(假圖)而拋原生 `TypeError` 時,已畫出之元素不回收(帳本〈刻意不做 / 已知不修〉,待使用者裁示是否改);README〈API 一覽〉表待發布流程依 JSDoc 重產.
- `setFontfamily` 於 `window.Highcharts` 不存在時之 `TypeError`、`getStrokeDasharrayFromLineStyle` 對繼承鍵之行為、`cvp(…, invXY)` 於 `inverted` 圖與 Highcharts `toPixels` 之 x 方向相反:皆為舊有,本輪不動(見帳本〈刻意不做/已知不修〉).
- `src/WHighcharts.mjs` 檔尾無換行(eslint `eol-last`,舊有);`src/findMarker.mjs`、`src/getFontfamily.mjs`、`src/getMarkers.mjs` 之工作樹換行為混合(舊有,版控內為 LF).

## fe1940(2026-12-31):外審與每日盤查發現之修正

- 改程式:`style`、`attr` 內容取副本與不可列舉之 `cvLim`、`debug`、`funLog`(R7)、`cvp` 依軸實際之位置換算與 `cvp([])`(R8)、`relativeXValue`(R9)、多邊形閉合(R19)、提示框元素只銷毀一次(R18)、數字檢測改用 `chkValue` 與 `rd.arr`(R5、R10).
- 只補文件:特製 Promise 之已知限制(R4)、`setOptions` 之用法與 stock 模組(R20).
- 真 Highcharts 11.4.8 於無頭瀏覽器比對:線、散布、雙 y 軸、x 反向、y 反向、對數、長條圖之類別與日期軸、上下兩窗格,`cvp` 與 `axis.toPixels` 之差皆小於 1e-11 像素;`inverted` 維持舊有換算.
- 行為差異見 README〈Breaking changies〉之「晚於 1.0.98 之版本」.待下次發布之流程反映:`dist/`、`docs/`、README〈API 一覽〉.

## al2068(2027-01-01):長度讀取與標記已處理改用 wsemi

- 刪自寫之 `lenOf`、`markHandled`,改用 wsemi `arrLength`、`pm2resolve`;失敗值由 `-1` 改為 `null`,各站點以 `null` 判定(帳本 R4、R5),站點數由 `unit-srcScan` 釘住.
- 行為差異(見 README〈Breaking changes〉):代理物件少報長度、所報長度為 2^32 以上、讀屬性描述即拋錯者視為無效;型別陣列以實際長度計;`cvLim` 回傳自設標籤或 `then` 不轉交之 Promise 而其後拒絕者,成為未處理之拒絕.
- 真 Highcharts 11.4.8、11.4.9 之軸陣列與數列資料皆為真陣列,改前改後結果相同.
