# 規則帳本:相依、日期、數列範圍、顏色、線型、標記與守門

本檔為 `rulebook.md` 之分冊(2026-12-29 拆出);總則、刻意不做與改動範圍對照表見該檔.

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

## R9 `getSeriesLimit` 之範圍合併語意

- 沒有有效值之數列不參與合併(不以 0 參與);x 與 y 各自合併;某軸全部數列皆無有效值才回 0;極值用 wsemi `arrMin`/`arrMax`;`-0` 正規化為 0.
- 有效值以 `isenum` 判定(有限數字或數字字串).
- 數列陣列與各 `data` 之長度只讀一次、各元素只讀一次(R5「陣列長度只讀一次」):`ltseries` 先快照再逐一處理;`data` 長度無效或讀取拋錯之數列不參與,元素讀取拋錯者不參與(其 x 亦不推算,仍計為未給 x 之元素).
- 元素:數字或數字字串(同 `isenum`,與 `{y}`、`[y]` 之 y 同一判定,外審 R3-10)者 y 為該值、x 為 `pointStart + n × pointInterval`,`n` 為該元素之前未給 x 之元素個數(晚於 1.0.98,同 Highcharts;先前用元素之索引.無效而不參與之元素亦計,給了 x 而無效者不計;`pointStart`、`pointInterval` 無效或未給取 0 與 1;乘積溢位而和可表示者,如 `-1e308 + 2 × 1e308`,改以各折半後相加,最終 x 本身溢位者不參與);物件元素未給 x(`undefined`、`null`)者 x 同樣推算,給了而無效者 x 不參與;缺值元素(`null`、`undefined`)x 仍依序推算;非數字之字串與布林元素不參與;數列設有非空字串之 `pointIntervalUnit` 者不推算 x.
- **陣列(含 typed array)元素依 Highcharts 點選項語意**:長度 ≤ 1 為 `[y]`(x 推算);第 0 項為非數字字串者為 `[name, y]`(y 取第 1 項,x 推算);其餘為 `[x, y]`(第 0 項為 x、第 1 項為 y,長度逾 2 者多餘項忽略);空陣列為缺值元素(x 仍推算).物件與陣列元素之 y 無效(含 `null`)則 y 不參與.
- **`relativeXValue` 為真者**(真值皆是,同 Highcharts;晚於 1.0.98):給定之 x 為相對值,x 為 `pointStart + (n + x) × pointInterval`,`n` 同上;未給 x 者不變.同時設有 `pointIntervalUnit` 者須依曆法換算,x 不參與.期望值以真 Highcharts 11.4.8 之 `series.xData` 為準.
- 不支援 `keys`(陣列元素一律依上列寫法);`visible: false` 之數列照計.兩者於 JSDoc 載明.
- 已知取捨:`{ x: null, y: null }` 元素亦推算 x(與缺值元素一致,已於說明與測試載明).
- 測試:`test/unit-getSeriesLimit.test.mjs`.

## R10 `getColor` 之直接計算

- `i` 依 R14.
- 色表依 `listL`(最外層)、`listS`、色相(最內層)展開,第 `i` 個為色表第 `i mod 表長` 個,**直接算出,不建整張色表**(`hueSliceNum` 至 360 時亦為 O(1)).
- `listL`、`listS` 須為非空陣列且各元素為 0..1 之有限數字(數字字串可),否則**整個**用預設;以 `rd.arr` 讀取,回傳檢測當下之副本(長度與各元素各只讀一次),其後只用副本.`opacity` 為 0..1 數字,超出用預設(不夾);`hueSliceNum` 為 1..360 整數.
- 有效輸入之輸出與舊版逐字相同(以對拍測試與舊碼獨立預言機核對).
- 測試:`test/unit-getColor.test.mjs`.

## R11 `src/` 不得有 `console` 站點

- 套件函數不自行輸出訊息;警告只經 `getOptReader` 之 `opt.debug` 機制.
- 盤點:`test/unit-srcScan.test.mjs` 以 `test/tools/scanConsole.mjs`(去註解後比對識別字 `console`)掃 `src/` 全部 `.mjs`,站點數須為 0;掃描器含盲點寫法之自測.站點全集:無(`src/iniMarkers.mjs` 之作法說明為註解,不計).
- 已移除之站點:`genSerie`(`console.log`)、`getConvertLocByChart`(`console.log('p', p)` 與數行註解掉之 `console.log`).

## R13 `iniMarkers` 之註冊對象與回傳值(晚於 1.0.96)

- 有傳入 `Highcharts` 者註冊至傳入者;未給(`undefined`、`null`)才取 `window.Highcharts`(`getHighchart`).給了而無效者拋錯,不改用全域.
- 註冊處 `SVGRenderer.prototype.symbols` 須為物件,於任何註冊之前檢測,無效拋 `invalid Highcharts: must have a valid SVGRenderer`(R5).
- 回傳該註冊處(標記物件),含 Highcharts 既有之標記.
- **檢測、註冊與回傳用同一次讀得之物件**(晚於 1.0.97):`SVGRenderer`、`prototype`、`symbols` 三層各只讀一次;`Grep "prototype\\.symbols" src/iniMarkers.mjs` 只可命中 JSDoc 2 列.
- `getMarkers` 所列標記中非 Highcharts 內建者(`circle`、`square`、`diamond`、`triangle`、`triangle-down` 以外)皆須由本函數註冊;標記路徑不得改變.
- 取全域 Highcharts 之站點全集(`Grep "getHighchart\\(" src/`):`iniMarkers`(未給時)、`getFontfamily`、`setFontfamily`(後兩者無 `Highcharts` 參數,字型即存於全域).
- 測試:`test/unit-iniMarkers.test.mjs`.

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
- 虛線樣式不隨線寬放大(Highcharts 會放大),故線寬不為 1 時與 Highcharts 不同;README 與 JSDoc 提及兩者相同處須註明「於線寬 1 時」.
- 測試:`test/unit-getStroke.test.mjs`.驗證:以真 Highcharts 11.4.8 逐種設定 `dashstyle` 屬性(線寬 1)比對.

## R16 `getLineSetting` 之顏色

- 線色與標記邊線色為 `getColor(i, opt)`;標記填滿色取自**同一色表設定**之第 `i` 色,只有透明度固定為 0.2(`opt.opacity` 不影響填滿色).線型固定 `'Solid'`,標記為 `getMarker(i)`.
- `listL`、`listS` 於進入時以 `readUnitList` 各取一份副本,線色與填滿色共用(晚於 1.0.97);`rd.rest()` 只固定陣列之參照,不固定其內容.無效之陣列以空陣列代之,由 `getColor` 警告並取預設.站點全集(`Grep "readUnitList\\(" src/`,另 1 處為其定義):`getLineSetting`(`getColor` 以 `rd.arr` 取副本,R10;此處須不警告,故不用 `rd.arr`).
- 測試:`test/unit-getLineSetting.test.mjs`.

## R20 預設設定之套用(`getDefOpt`)

- 範例與文件一律以 `Highcharts.setOptions(getDefOpt())` 套用,不直接傳給 `Highcharts.chart`:後者不讀 `global`,`lang` 中之月份、星期、數字格式、重設縮放與範圍選擇之文字亦只取自全域設定(Highcharts 11.4.8 實測).
- `global.useUTC` 由 `setOptions` 讀取(併入 `time`),為有作用之鍵,不改名;`global.animation` 兩種給法皆不讀,已自預設移除(晚於 1.0.98),不再加入.
- `dataGrouping`、`rangeSelector` 須載入 stock 模組才有作用,README 須註明.
