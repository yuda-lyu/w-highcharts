# 規則帳本:圖上座標換算與加註

本檔為 `rulebook.md` 之分冊(2026-12-29 拆出);總則、刻意不做與改動範圍對照表見該檔.

## R4 座標換算之 `opt.cvLim`(`getConvertLocByChart`)——已結案(2026-12-15)

- `opt.cvLim` 為函數時,以圖之軸範圍呼叫之並採其回傳值;非函數者略過(沿用圖之軸範圍).
- **回傳值須為物件且含四個有限數字**(`xLimMin`、`xLimMax`、`yLimMin`、`yLimMax`;數字字串可),否則拋固定詞彙之錯.`cvLim` 自身拋出之錯原樣向外拋.async、async generator、generator 函數之回傳(Promise 或迭代器)不是此形物件而被擋下(固定詞彙);已撤銷之函數 Proxy 被呼叫時拋 `TypeError`(不再靜默略過;原待裁示之兩者皆已定案並有測試釘住).
- **`cvLim` 回傳 Promise 者**:拋固定詞彙之錯,且其後之拒絕不得成為未處理之拒絕(Node 預設會結束行程)(晚於 1.0.97).以 wsemi 之 `pm2resolve(() => r)()` 接住其拒絕而不等待,不自寫(晚於 1.0.99;原自寫之 `markHandled` 已移除);一般之 thenable 不呼叫其 `then`.已知限制(其拒絕仍為未處理):①Promise 之 `Symbol.species`(或 `constructor`)不是建構子者,`then` 於掛上處理前即拋錯;這種 Promise 以 `await` 使用亦同樣失敗,沒有方法可替它掛上處理.②改過 `Symbol.toStringTag` 或自設 `then` 之 Promise(晚於 1.0.99):`pm2resolve` 以標籤認定 Promise 並呼叫其 `then`.一般之 async 函數不會產生此二類,`cvLim` 本即須為同步函數,不修.盤點:`Grep "pm2resolve\(" src` 命中 1 處,`Grep "\.then\b" src`、`Grep "\.catch\(" src` 皆為 0(`unit-srcScan` 釘住).
- **同步呼叫使用端函數之站點全集**:`src/` 直接呼叫者只有 `cvLim` 一處(`Grep "cvLim\\(" src/*.mjs` 之程式碼行);`opt.funLog` 由 wsemi 之 `getOptReader` 呼叫並處理其拒絕.新增此類回呼者須同樣處理.
- 站點:`src/getConvertLocByChart.mjs`;`add*ByChart` 之經此換算者隨之.`renderNoDataByChart` 不再經此換算(R8).
- 測試:`test/unit-getConvertLocByChart.test.mjs`.

## R8 空圖與軸沒有範圍

- Highcharts 之空圖(無資料)其軸 `min`、`max` 為 `undefined`;`getAxisLimitByChart` 對未定(`undefined`、`null`、`NaN`、`±Infinity`、BigInt、Symbol 等非有限數字)之界回傳 0(行為不變),有限數字字串之界轉為數字回傳;四界全 0 即軸沒有範圍.內部讀取函數 `readAxisLimit`(`src/getAxisLimitByChart.mjs` 具名匯出,不自進入點匯出)另回報各軸兩界是否皆已定(`xOk`、`yOk`).
- `getConvertLocByChart` 取得 `lims` 與 `cvp` 之函數本身不因軸沒有範圍或繪圖區無效而拋錯;**`cvp` 換算時**依序檢測繪圖區、x 範圍、y 範圍(**兩界皆須已定**,範圍須有限且不為 0;單側界未定亦視為沒有範圍,不以 0 代替後換算),無效拋 `the x axis has no range` / `the y axis has no range` / `invalid chart: must have a valid plot area`;換算結果之 x 或 y 非有限(座標溢位、對數軸上不大於 0 之值、`toPixels` 拋錯或回非有限數字)拋 `the converted location is not finite`;不回傳 `NaN` 或無限大.`opt.cvLim` 回傳值已檢為四個有限數字,視為兩軸之界皆已定.README 須載明:`lims` 以 0 表示未定之界而無法與「界確為 0」區分、且範圍相減可能溢位,故單看 `lims` 不足以預判 `cvp` 是否拋錯,呼叫端以 `try/catch` 包住換算(範例已更正).
- **換算對應到軸實際之位置**(晚於 1.0.98):於呼叫當下取各軸兩界之 `axis.toPixels` 像素(`readEnds`),`cvp` 於其間內插,故反向軸、對數軸、多窗格、長條圖兩側留白皆與 `toPixels` 相同(誤差 0.01 像素以內).
  - 對數軸(`axis.logarithmic` 為物件,或較舊之 `axis.isLog` 為 `true`)之 `min`、`max` 為取 log10 後之值,`lims` 照回該值;`cvp` 之座標給原值,換算前先取 log10.
  - `opt.cvLim` 所給之界取代軸之界,對應到該軸兩界之像素;原樣回傳者之結果與未給者相同.軸之界未定或兩界相同而由 `cvLim` 給界者,取軸之 `pos`、`len`(依 `horiz`、`reversed` 定方向).
  - 改以整個繪圖區線性換算之情形:`inverted` 或 `polar` 之圖、`invXY` 為 `true`、軸沒有 `toPixels`(各軸各自判定,且不看該軸之對數與方向).
  - 兩軸之像素先於 `cvLim` 之呼叫取得.
  - 空陣列代表沒有任何點,`cvp([])` 回傳 `[]`,先於繪圖區與範圍之檢測.
- **`lims` 與 `cvp` 為呼叫當下之值**(晚於 1.0.97 載明,程式未改):圖縮放、改軸範圍、改大小之後,或呼叫時容器為隱藏(繪圖區寬高為 0)而其後才顯示者,由使用端重新呼叫取得.不改為每次換算時重讀圖:`opt.cvLim` 之結果與 `lims` 亦為當下之值,只重讀其一會使兩者不一致.README〈座標換算之時效〉與 JSDoc 須載明.
- `renderNoDataByChart`:位置取繪圖區中心(`plotLeft + plotWidth/2`、`plotTop + plotHeight/2`),不經軸範圍換算,故空圖與 `inverted: true` 之空圖皆置中;`opt.invXY`、`opt.cvLim` 無作用;繪圖區無效(尺寸未定、**寬或高為負數**——真 Highcharts 之 `plotWidth`、`plotHeight` 以 `Math.max(0, …)` 夾至 0,故負數只來自假圖或壞圖;`0` 與 `-0` 合法;中心座標溢位)拋錯且不畫任何元素;有範圍之圖其結果與舊版換算相同.
- 驗證:以真 Highcharts 11.4.8 於 headless 瀏覽器實測(空圖、`inverted: true` 空圖、無數列、日期時間軸空圖、有資料圖),記錄實際軸 `min`/`max` 與方框落點;每次改動 `renderNoDataByChart`、`getConvertLocByChart`、`getAxisLimitByChart` 後重做(建置與驗證之作法見經驗檔).
- 測試:`test/unit-renderNoDataByChart.test.mjs`、`test/unit-getConvertLocByChart.test.mjs`(假圖夾具 `test/tools/fakeChart.mjs`).

## R17 組合圖形之層級

- 含 `opt.zIndex` 之函數,其所畫之**每一個**元素(線、圓點、矩形、群組與文字)皆帶同一 `zIndex`;未給者全部不帶值.組合函數呼叫下層時自組設定物件者須帶 `zIndex`.
- 組合函數自己讀 `zIndex` 又把 `rd.rest()` 交給下層者(只有 `addIndicatorTextByChart`),須把讀得之 `zIndex` 明確放入轉交之物件:`rd.rest()` 不含不可列舉之自有鍵,不放入則線與圓點有值而文字沒有(晚於 1.0.97).放入之條件為 `rd.status('zIndex') === 'given'`,放入原值而非轉換後之值(下層仍各自檢測與警告,R7 之 `FWD` 表);讀取拋錯者維持快照內之拋錯.
- 自組設定物件交給下層之站點全集(`Grep "\\{ (lineWidth|edgeWidth|edgeColor)[,:]" src/`,3 處):`addIndicatorTextByChart` 之線設定(指向線與拉遠平移線共用)與圓點設定,皆已帶;`renderNoDataByChart` 之提示框沒有 `zIndex` 選項,不適用.
- 測試:`test/unit-addByChart.test.mjs` 之「zIndex用於…全部元素」案.

## R18 無有效資料之提示框單一且可移除(`renderNoDataByChart`,晚於 1.0.97)

- 同一圖同時只有一組提示框:再次呼叫時先移除前一次所加之元素,再依當下之繪圖區重畫;各圖互不影響.
- 次序:繪圖區、中心、渲染器之檢測皆通過後才移除前一次者(檢測拋錯時既有之提示框不動).
- 元素於建立當下即記錄,故繪製途中拋錯所留下者亦由下次呼叫移除.
- **每個元素只銷毀一次**(晚於 1.0.98):`addTextByChart` 於取得群組後拋錯時自行銷毀該群組(含加入圖時拋錯),本函數即自紀錄剔除之.真 Highcharts 重複銷毀不拋錯,故以替身計次釘住.
- 回傳 `{ remove }`:移除**該圖目前之**提示框(含其後再次呼叫所畫者).重複呼叫、圖已銷毀、元素之移除拋錯,皆不向外拋錯,其餘元素照移除.
- 圖已銷毀後再**畫**者仍依 R8 拋 `invalid chart: must have a valid plot area`.
- 紀錄以圖物件為鍵存於 `WeakMap`,不在圖物件上加屬性.
- `opt` 維持無作用(R7),故移除途徑不做成選項.
- 測試:`test/unit-renderNoDataByChart.test.mjs` 之「重複呼叫與移除」.驗證:以真 Highcharts 於 `chart.events.render` 內呼叫,重繪並改大小後,提示框之矩形與文字各為 1 個且置於現行繪圖區之中心(作法見 R8 之驗證;只看個數不足,改大小前所畫者會偏離現行中心).

## R19 多邊形閉合(`addPolygonByChart`,晚於 1.0.98)

- 頂點 3 個以上而首尾兩點不同(x 或 y 任一不同,以轉為數值後比較)者,路徑末尾加 `Z`,邊線含末點至首點之一段.
- 首尾相同者、不足 3 點者、空陣列,依所給之點畫出,不加 `Z`.
- 站點全集:`src/` 自組路徑者只有此一處(`Grep "\\.path\\(" src/add*ByChart.mjs` 另有 `addLineByChart`,為單一線段,不適用).
- 測試:`test/unit-addByChart.test.mjs`.
