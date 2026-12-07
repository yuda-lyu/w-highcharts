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
- 適用:時間序列圖之資料群組、時間單位與刻度標籤設定
- 不適用:要單一套件即可繪圖者(不含 Highcharts 本體,須由使用端載入)
- 不適用:Vue 2 之圖表元件請用 `w-highcharts-vue`
- 不適用:伺服端把 Highcharts 圖表轉為 PNG 請用 `w-hc2png`

## API 一覽
<!-- wpt:api:start -->

| 名稱 | 參數 | 說明 |
| --- | --- | --- |
| getDefDataGrouping |  | 取得Highcharts時間群組設定物件 |
| getDefDateFmt |  | 取得Highcharts時間單位格式物件 |
| getDefMarker |  | 產生Highcharts標記物件 |
| getDefOpt |  | 取得Highcharts繪圖設定物件 |
| getDefUnits |  | 取得Highcharts時間單位陣列 |
| iniMarkers | Highcharts | 初始化Highcharts擴充標記 |
| renderTimeTick | v, [opt], [opt.format], [opt.useRenderTimeFirstTickToDay] | 渲染Highcharts時間軸刻度標籤文字 |

<!-- wpt:api:end -->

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
    let opt = wh.getDefOpt() //預設繪圖設定
    opt.series = [wh.genSerie('line', '觀測值', [[0, 1], [1, 3], [2, 2]], 0)]
    let chart = Highcharts.chart('chart', opt)
    let { cvp } = wh.getConvertLocByChart(chart) //資料座標換算畫布位置
    wh.addTextByChart(chart, cvp([1, 3]), '峰值') //圖上加註文字
</script>
```

## Documentation
To view documentation or get support, visit [docs](https://yuda-lyu.github.io/w-highcharts/w-highcharts.html).
