# 經驗

## 2026-12-04 第 846 項(日期處理改用 wsemi、不宣告 dayjs)

- wsemi 沒有「以毫秒時間戳為輸入、取本機年月日時分秒」之函數:日期之計算與判定函數收時間字串(`isDate` 另收 Date 物件),`now*` 類只取現在時間;名稱帶 `timems` 者指含毫秒之時間字串,不是毫秒時間戳.
- `renderTimeTick` 對 `null`、非日期字串、`NaN` 之 `value`:dayjs 之各欄為 `NaN`,而 wsemi `cstr(NaN)` 回 `''`,故輸出是空年份與 `00`,不是 `NaN` 字樣.寫期望值前先實跑.
- 升 wsemi 時只比對相依之函數閉包即可找出行為差異:本輪 55 檔只有 `isfun` 改程式,而使用端回呼(`cvLim`)以它判定,極端輸入(async generator 函數、已撤銷之函數 Proxy)行為因而改變.
- `dist` 之 sourcemap 不含原始碼內容.要證明重建後行為不變:兩版產物以 terser(不壓縮、不改名、`beautify`)重排版後 `git diff --no-index`,逐段判讀;本輪只有一段差異(`getConvertLocByChart` 內聯之 wsemi `isfun`).
- 套件內之暫存夾做「乾淨目錄安裝」時,Node 會向上解析到本套件之 `node_modules`,缺相依也照樣成功;須以 `module.registerHooks` 掛解析守門,並以一個故意向外解析之負對照確認守門有效.
- 多時區測試以子行程之 `env.TZ` 指定並斷言 `getTimezoneOffset()`.`Pacific/Apia` 之 2011-12-30 整日跳過,適合驗「取本機時間」之語意.
