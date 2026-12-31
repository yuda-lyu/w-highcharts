# 規則帳本

以規則為單位記載程式碼須長成什麼樣;現況見 `sgud/state/state.md`.

總則(2026-12-15 起,R5～R12):缺值或無效值不得被靜默畫在錯誤位置;一般參數無效即拋錯,設定值經 wsemi `getOptReader` 讀取,無效取預設.

## 分冊

2026-12-29 依類型拆出,條號不變.

| 檔 | 內容 | 條號 |
|---|---|---|
| `rulebook_input.md` | 輸入檢測與選項讀取 | R5、R6、R7、R12、R14 |
| `rulebook_chart.md` | 圖上座標換算與加註 | R4、R8、R17、R18、R19 |
| `rulebook_data.md` | 相依、日期、數列範圍、顏色、線型、標記、守門與預設設定 | R1、R2、R3、R9、R10、R11、R13、R15、R16、R20 |

## 刻意不做 / 已知不修

- `getMarkers` 之 `scale`:Highcharts 11 已無此項,維持原狀(僅提及).
- **`add*ByChart` 重複呼叫會累加元素,且沒有移除途徑**:語意為「加入」,呼叫端可對同一圖加入多個同類加註,無從判斷哪一次要取代前一次;只有提示框(R18)是「同一圖至多一個」之狀態顯示.
- **`addTextByChart` 之 `style`、`attr` 優先於 `fontSize`、`textAlign`、`zIndex`**:兩者為較明確之底層設定,同時給時以之為準,不警告;README〈文字設定之優先次序〉與 JSDoc 已載明.
- `getDef*` 之內容、繪圖預設值(顏色、線寬、字型、標記):不改.
- `setFontfamily` 於 `window.Highcharts` 不存在時之 `TypeError`:舊有行為,未動.
- `cvp(…, invXY)` 於 `inverted` 圖之 x 方向與 Highcharts 之 `toPixels` 相反:維持舊有換算(以整個繪圖區,R8);長條圖(`bar`)兩側之留白亦不計.
- `cvp` 於斷軸(`breaks`)與 Highcharts Stock 之 `ordinal` 軸:兩界之間不是線性,只取兩界之像素內插,位置與 Highcharts 不同;README 已載明改用 `axis.toPixels`.
- `getStrokeDasharrayFromLineStyle` 之 lodash `get` 遇繼承鍵(`'constructor'`、`'__proto__'`)回傳函數或物件而非空字串(實測):舊有行為,非線型名稱,未動.
- `src/WHighcharts.mjs` 檔尾無換行(eslint `eol-last`):舊有,未動.
- README 〈API 一覽〉(`wpt:api` 標記區)由建置工具依 JSDoc 自動產生,不手改:本輪補寫之 JSDoc 尚未反映於該表,待發布流程重產(外審 neon 第 F11 條之第 2 點).
- **組合繪圖函數(`addRectTextByChart`、`addRectCenterTextByChart`、`addIndicatorTextByChart`)於 `opt.style`／`opt.attr` 之使用端存取器拋錯時,已畫出之矩形、線、圓不回收**(外審 neon 第 F6 條,2026-12-15 決定不修):①`style`、`attr` 為 `opt`(設定值)之整包穿透屬性袋,不是一般參數,V17「先檢測、後副作用」之範圍為一般參數;②拋出者是使用端自己存取器之錯誤,原樣向外拋,不是靜默畫錯位置,與本任務目標(缺值或無效值不得靜默畫在錯誤位置)無關;③修法須把 `addTextByChart` 拆成「備妥選項快照」與「繪製」兩段並讓三個組合函數先備妥再畫,動到四個函數與其 `opt` 警告次序(含 `FWD` 之共用鍵警告),風險大於收益;④`addTextByChart` 單獨呼叫時已先展開 `style`、`attr` 再建群組(不留空群組),有測試釘住.若日後要改:以內部具名匯出(不增公開函數)提供備妥函數,組合函數於第一個繪製動作前呼叫,並補三個組合函數之「存取器拋錯時渲染器零呼叫」案.
- **組合繪圖函數於 `text` 無法轉為字串而拋錯時,已畫出之矩形、線、圓不回收**(晚於 1.0.96 起 `addTextByChart` 自己之群組會移除):理由同上條之②③;`text` 之型別由 Highcharts 處理,本套件不檢測.
- **`chart.renderer` 缺少所需方法(如無 `text`)之假圖,組合函數已加入矩形與群組才拋原生 `TypeError`**(外審 sol 第三輪 R3-4,2026-12-15 決定不修,與上條併列待裁示):`chkRenderer` 只驗 renderer 為非空物件;①真 Highcharts 之 renderer 必有該組方法,缺方法者為假物件或壞物件,屬宿主物件完整性、不是輸入參數;②拋出者為原生 `TypeError`,不是靜默畫錯位置;③若要預檢方法,須依各函數(含組合函數全部子步驟)列出所需方法並於入口檢查,且方法讀取亦須只讀一次,否則同類之穩定性問題移到方法層.若日後要改:`chkRenderer(chart, 方法名陣列)` 於入口以 `typeof ren[m] === 'function'` 檢查,組合函數傳入各子步驟方法之聯集.

## 改動範圍 → 測試檔

| 改動範圍 | 須跑之測試 |
|---|---|
| `src/_readPair.mjs`、`src/getPointXY.mjs`、`src/getSizeWH.mjs`、`src/add*ByChart.mjs` | `test/unit-getPointXY.test.mjs`、`test/unit-addByChart.test.mjs`、`test/unit-optOnce.test.mjs`;`_readPair.mjs` 之 `readIndex` 另加 `test/unit-getMarker.test.mjs`,`readUnitList` 另加 `test/unit-getColor.test.mjs`、`test/unit-getLineSetting.test.mjs` |
| `src/renderTimeTick.mjs` | `test/unit-renderTimeTick.test.mjs`、`test/unit-deps.test.mjs` |
| `src/getSeriesLimit.mjs` | `test/unit-getSeriesLimit.test.mjs`、`test/unit-optWarn.test.mjs` |
| `src/getConvertLocByChart.mjs`、`src/getAxisLimitByChart.mjs`、`src/_plotArea.mjs` | `test/unit-getConvertLocByChart.test.mjs`、`test/unit-renderNoDataByChart.test.mjs`、`test/unit-addByChart.test.mjs`(`chkRenderer`)、`test/unit-optWarn.test.mjs`、`test/unit-optOnce.test.mjs` |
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
