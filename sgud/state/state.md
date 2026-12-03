# 現況

更新:2026-12-04.版本 1.0.76(本輪未改版號、未發布).

## 功能

- 對外匯出 36 個函數(`src/WHighcharts.mjs`):預設繪圖設定(`getDef*`)、圖上標註(`add*ByChart`、`renderNoDataByChart`)、點標記與線型(`getMarker*`、`iniMarkers`、`getLine*`、`getStroke*`)、座標與範圍換算、時間軸刻度渲染(`renderTimeTick`)等.
- 建置:`toolg/gDistRollup.mjs` → `dist/w-highcharts.umd.js`(內嵌 dayjs 與用到之 wsemi、lodash-es 函數);2026-12-04 以 wsemi 1.9.97 重建.`docs/` 由發布流程產製,本輪未重產.

## 日期處理(第 846 項;帳本 R1～R3)

- `dayjs` 不在 `package.json` 宣告,由 wsemi 之相依提供(R1).
- 唯一直接使用者 `src/renderTimeTick.mjs`:格式化(取本機時間各欄),wsemi 無對應函數,續用 dayjs(R1、R3).
- 本套件沒有日期運算,無改用 wsemi 日期函數之站點(R2).

## 相依

- `dependencies`:`wsemi ^1.9.97`;`lodash-es`、`dayjs` 由 wsemi 帶入.Highcharts 由使用端以 `window.Highcharts` 提供.

## 測試

- `test/unit-renderTimeTick.test.mjs`(含 5 個時區之子行程案)、`test/unit-getConvertLocByChart.test.mjs`、`test/unit-deps.test.mjs`、`test/all.test.mjs`(佔位).
- 無 e2e、無標準圖.
- 最近一次驗證:2026-12-04,`npm test` 19 passing;另以 6 個主機時區各跑全套皆 19 passing;打包檔於乾淨目錄安裝後匯出 36 個、`dayjs` 解析於該目錄.

## 已知缺口

- 除上列三檔所涵蓋者外,函數沒有自動化測試.
- `renderTimeTick` 之 `value` 為 `null`、非日期字串、`NaN` 時渲染為空年份與 `00`,未給時渲染為目前時間(帳本 R3;是否改變待裁示).
- `cvLim` 給 async generator 函數或已撤銷之函數 Proxy 之行為隨 wsemi `isfun` 改版而變(帳本 R4;待裁示).
