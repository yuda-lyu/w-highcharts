# 現況

更新:2026-12-15.版本 1.0.87(本輪未改版號、未發布;變更待複審後發布).

## 功能

- 對外匯出 36 個函數(`src/WHighcharts.mjs`):預設繪圖設定(`getDef*`)、圖上標註(`add*ByChart`、`renderNoDataByChart`)、點標記與線型(`getMarker*`、`iniMarkers`、`getLine*`、`getStroke*`)、座標與範圍換算、時間軸刻度渲染(`renderTimeTick`)等.內部模組 `src/_readPair.mjs`、`src/_plotArea.mjs` 不匯出.
- 建置:`toolg/gDistRollup.mjs` → `dist/w-highcharts.umd.js`(內嵌 dayjs 與用到之 wsemi、lodash-es 函數);最近一次重建為 2026-12-04(wsemi 1.9.97).**本輪改動之 `src/` 尚未反映於 `dist/` 與 `docs/`**(由發布流程產製,本輪不改).

## 缺值與無效值處理(2026-12-15,第 1206 項;帳本 R3～R12)

| 項目 | 現況 | 規則 | 測試 |
|---|---|---|---|
| 座標、尺寸讀取(`getPointXY`、`getSizeWH`) | 無效即拋固定詞彙之錯;自有鍵優先、索引後備、不以邏輯或取值 | R5、R6 | `unit-getPointXY` |
| 全部 `add*ByChart`(9 個) | `chart` 須有可用之 `renderer`(`chkRenderer`,9 個皆最先檢測;函式附帶屬性、已撤銷之 Proxy、讀取拋錯者皆無效)、座標、尺寸、半徑、點列、`ps` 無效拋錯且不畫,且先於任何選項讀取(V17;無效時不觸發選項警告);組合後溢位(`rectLeftTop`＋`rectSize`、`ps`＋`rectShift`＋`rectSize`)亦先於選項;點列與 `ps` 之長度、元素經 `lenOf`/`at` 各讀一次;`chart.renderer` 於一次呼叫中只讀一次(基本函數用 `chkRenderer` 回傳值,組合函數以 `{ renderer }` 交給子函數);選項經 `getOptReader`(只讀自有鍵) | R5～R7 | `unit-addByChart`(含接線案、Proxy 案、chart 無效案、`chart.renderer` 只讀一次案、繼承鍵案)、`unit-optWarn`(`EARLY` 表含對照列、`FWD`) |
| `getPicCenter` | 四個範圍無效拋錯,不以 0 代替;中點以 `mid` 計(和溢位時不拋錯) | R5 | `unit-getPicCenter` |
| `getSeriesLimit` | 無有效值之數列不參與;數字與數字字串之純量元素(同 `isenum`)推算 x(乘積溢位改折半後相加);`isenum` 判定;陣列(含型別陣列)元素依 Highcharts 點寫法(`[y]`、`[name,y]`、`[x,y]`) | R9 | `unit-getSeriesLimit` |
| `getColor` | `i` 非負整數;直接算出第 `i` 色;`opt` 經 `getOptReader` | R10 | `unit-getColor` |
| `getAxisLimitByChart`、`getConvertLocByChart` | `indXAxis`/`indYAxis` 用 `rd.int`;`cvLim` 回傳值須含四個有限數字;軸之兩界須皆已定(單側界未定亦視為無範圍)、換算結果須有限,否則 `cvp` 拋錯;已移除 `console.log`;`readAxisLimit` 為內部具名匯出;軸陣列與 `cvp` 點陣列之長度只讀一次(`lenOf`),`cvp` 之索引 0 元素、各點與各座標亦各只讀一次;`cvLim`、`indXAxis`、`indYAxis` 只讀自有鍵 | R4、R8 | `unit-getConvertLocByChart` |
| `renderNoDataByChart` | 恆畫於繪圖區中心;`invXY`、`cvLim` 無作用;繪圖區無效拋錯且不畫 | R8 | `unit-renderNoDataByChart`;真 Highcharts 11.4.8 headless 實測 |
| `renderTimeTick` | `v.value` 無效回 `''`(`value`、`isFirst`、`dateTimeLabelFormat` 讀取拋錯者視為無效或未給,經 `readProp`);`v` 非物件先於選項讀取拋錯;`opt` 經 `getOptReader` | R3 | `unit-renderTimeTick`(含 5 個時區子行程案) |
| `genSerie`、`setFontfamily` | 無效 `displayDataMode`、`fontFamily` 拋固定詞彙之錯;已移除 `console.log` | R5、R11 | `unit-genSerie`、`unit-setFontfamily` |
| `console` 守門 | `src/` 內無 `console` 站點 | R11 | `unit-srcScan`(掃描器 `test/tools/scanConsole.mjs` 含自測) |

行為改變清單見 `README.md`〈Breaking changes〉(依 README 格式規格置於〈用法〉之後);輸入檢測之分類與軸無範圍之處理見〈輸入檢測與錯誤處理〉.

## 日期處理(第 846 項;帳本 R1、R2)

- `dayjs` 不在 `package.json` 宣告,由 wsemi 之相依提供(R1).
- 唯一直接使用者 `src/renderTimeTick.mjs`:格式化(取本機時間各欄),wsemi 無對應函數,續用 dayjs.
- 本套件沒有日期運算,無改用 wsemi 日期函數之站點(R2).

## 相依

- `dependencies`:`wsemi ^1.9.113`;`lodash-es`、`dayjs` 由 wsemi 帶入.Highcharts 由使用端以 `window.Highcharts` 提供.
- 本輪新增使用之 wsemi 函數:`getOptReader`(`rd`、`rd.int`、`rd.num`、`rd.enum`)、`isenum`、`iseint`、`arrMax`、`arrMin`、`isestr`、`isbol`、`iseobj`;皆以安裝版 1.9.113 驗證.

## 測試

- `test/unit-addByChart`、`unit-genSerie`、`unit-getColor`、`unit-getConvertLocByChart`、`unit-getPicCenter`、`unit-getPointXY`、`unit-getSeriesLimit`、`unit-optWarn`(選項警告全文與一般參數無效時不觸發警告,以全新子行程執行)、`unit-renderNoDataByChart`、`unit-renderTimeTick`(含 5 個時區之子行程案)、`unit-setFontfamily`、`unit-srcScan`、`unit-deps`、`all`(佔位).共用工具:`test/tools/fakeChart.mjs`(記錄渲染器呼叫之假圖)、`test/tools/scanConsole.mjs`、`test/tools/optWarnTable.mjs`(選項表 `TBL`、一般參數優先表 `EARLY`、各函數全選項無效樣本 `ALLBAD`)、`test/tools/optWarnRunner.mjs`(子行程 runner).
- 無 e2e、無標準圖.
- 最近一次驗證:2026-12-15,`npm test` 連跑 3 次皆 285 passing;eslint(`npx eslint --ext .mjs src test`)僅報舊有之 `src/WHighcharts.mjs` `eol-last`;變異檢查(快照全量 1148/1200 被殺、有限範圍 292/304 被殺,存活者逐筆補案或等價判定,補案已逐一對鏡像根紅綠驗證)見經驗檔.

## 已知缺口

- 除上列所涵蓋者外,`getDef*`、`getMarker*`、`getLine*`、`getStroke*`、`findMarker`、`getFontfamily`、`getHighchart` 等沒有自動化測試.
- 輸入無效時之行為已改為拋錯(Breaking);下游套件升級後由主控跟跑其測試.
- `getMarkers` 之 `scale`(Highcharts 11 已無此項)維持原狀.
- 組合繪圖函數於 `opt.style`／`opt.attr` 之使用端存取器拋錯、或 `chart.renderer` 缺少所需方法(假圖)而拋原生 `TypeError` 時,已畫出之元素不回收(帳本〈刻意不做 / 已知不修〉,待使用者裁示是否改);README〈API 一覽〉表待發布流程依 JSDoc 重產.
- `setFontfamily` 於 `window.Highcharts` 不存在時之 `TypeError`、`getStrokeDasharrayFromLineStyle` 對繼承鍵之行為、`cvp(…, invXY)` 於 `inverted` 圖與 Highcharts `toPixels` 之 x 方向相反:皆為舊有,本輪不動(見帳本〈刻意不做/已知不修〉).
- `src/WHighcharts.mjs` 檔尾無換行(eslint `eol-last`,舊有).
