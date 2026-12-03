# 規則帳本

以規則為單位記載程式碼須長成什麼樣;現況見 `sgud/state/state.md`.

## R1 dayjs 由 wsemi 提供,本套件不宣告

- `package.json` 之各類相依皆不宣告 `dayjs` 及其外掛;由 `wsemi` 之 `dependencies` 提供,以統一版本(使用者 2026-12-03 裁示,第 846 項).
- `src/` 直接 `import … from 'dayjs'` 只限 wsemi 無對應函數者(格式化、時區轉換等).
- 盤點:Grep `from 'dayjs'` 於 `src/`.站點全集:`src/renderTimeTick.mjs`(毫秒時間戳取本機年月日時分秒,wsemi 無對應函數)——已套.
- 安裝配置:`dist/`(`main`)內嵌 dayjs,不受安裝方式影響;`src/` 深層匯入之 `import … from 'dayjs'` 依 npm 之相依提升(與 `lodash-es` 同),不提升相依之安裝方式不在支援範圍.
- 測試:`test/unit-deps.test.mjs`(未宣告;自 `src/` 解析與自 wsemi 解析為同一份).

## R2 日期運算用 wsemi 之日期函數,不自寫曆法運算

- 加減日月年、月末日、區間列舉、日期字串之判定,一律用 wsemi(`addDay`、`addMonth`、`addYear`、`getMonthLastDay`、`getTimeBetween`、`isday`、`ismonth`、`istime` 等).
- 盤點:Grep `new Date|Date\.UTC|\.(add|subtract|diff|startOf|endOf)\(` 於 `src/`.站點全集:無(本套件目前沒有日期運算).

## R3 時間軸刻度渲染(`renderTimeTick`)

- `v.value` 為毫秒時間戳;模板標記 `%Y %m %d %H %M %S %L` 全部替換,`%m %d %H %M %S` 補 2 位、`%L` 補 3 位、`%Y` 不補位.
- 模板取 `opt.format`(非空字串),否則 `v.dateTimeLabelFormat`;`opt.useRenderTimeFirstTickToDay` 為 `true` 且 `v.isFirst` 時固定 `%Y<br/>%m/%d`.
- 取**本機時間**,與 `getDefOpt` 之 `global.useUTC: false` 一致:同一時間戳於不同時區渲染為該時區之牆鐘時間.
- 現行之邊界行為(改動前須另經裁示):`value` 為 `null`、非日期字串、`NaN` 時年份為空字串、其餘各欄為 0 補位;`value` 未給(`undefined`)時以目前時間渲染.
- 測試:`test/unit-renderTimeTick.test.mjs`(多時區案以子行程 `test/tools/renderTimeTickTzRunner.mjs` 執行,並斷言時區確已生效).

## R4 座標換算之 `opt.cvLim`(`getConvertLocByChart`)

- `opt.cvLim` 為函數(wsemi `isfun`)時,以圖之軸範圍呼叫之並採其回傳值;未給或非函數時沿用圖之軸範圍.
- wsemi 1.9.97 起 `isfun` 為 `typeof v === 'function'`:async generator 函數與已撤銷之函數 Proxy 由「略過」變為「呼叫」(前者換算結果為 `NaN`,後者拋 `TypeError`).兩者非預期用法,是否恢復略過待裁示;測試未釘住此二者.
- 站點:`src/getConvertLocByChart.mjs`;`renderNoDataByChart` 與各 `add*ByChart` 之經此換算者隨之.
- 測試:`test/unit-getConvertLocByChart.test.mjs`.

## 改動範圍 → 測試檔

| 改動範圍 | 須跑之測試 |
|---|---|
| `src/renderTimeTick.mjs` | `test/unit-renderTimeTick.test.mjs`、`test/unit-deps.test.mjs` |
| `src/getConvertLocByChart.mjs`、`src/getAxisLimitByChart.mjs` | `test/unit-getConvertLocByChart.test.mjs` |
| `package.json` 之相依 | `test/unit-deps.test.mjs`;另 `npm pack` 於乾淨目錄安裝驗匯出 |
| 其他 `src/` 檔 | 目前無專屬測試(`test/all.test.mjs` 為佔位) |
| e2e | 本套件無 e2e 測試檔、無標準圖 |

全套指令:`npm test`.
