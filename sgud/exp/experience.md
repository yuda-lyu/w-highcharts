# 經驗

## 2026-12-04 第 846 項(日期處理改用 wsemi、不宣告 dayjs)

- wsemi 沒有「以毫秒時間戳為輸入、取本機年月日時分秒」之函數:日期之計算與判定函數收時間字串(`isDate` 另收 Date 物件),`now*` 類只取現在時間;名稱帶 `timems` 者指含毫秒之時間字串,不是毫秒時間戳.
- `renderTimeTick` 對 `null`、非日期字串、`NaN` 之 `value`:dayjs 之各欄為 `NaN`,而 wsemi `cstr(NaN)` 回 `''`,故輸出是空年份與 `00`,不是 `NaN` 字樣.寫期望值前先實跑.
- 升 wsemi 時只比對相依之函數閉包即可找出行為差異:本輪 55 檔只有 `isfun` 改程式,而使用端回呼(`cvLim`)以它判定,極端輸入(async generator 函數、已撤銷之函數 Proxy)行為因而改變.
- `dist` 之 sourcemap 不含原始碼內容.要證明重建後行為不變:兩版產物以 terser(不壓縮、不改名、`beautify`)重排版後 `git diff --no-index`,逐段判讀;本輪只有一段差異(`getConvertLocByChart` 內聯之 wsemi `isfun`).
- 套件內之暫存夾做「乾淨目錄安裝」時,Node 會向上解析到本套件之 `node_modules`,缺相依也照樣成功;須以 `module.registerHooks` 掛解析守門,並以一個故意向外解析之負對照確認守門有效.
- 多時區測試以子行程之 `env.TZ` 指定並斷言 `getTimezoneOffset()`.`Pacific/Apia` 之 2011-12-30 整日跳過,適合驗「取本機時間」之語意.

## 2026-12-15 缺值與無效值不得靜默畫在錯誤位置(第 1206 項)

規則見帳本 R3～R12,現況見 `state.md`.以下為可再用之經驗.

### 舊版行為之盤查(動工前先實跑,不憑讀碼)

- 舊 `getPointXY` 以 `get(p,'x') || get(p,'0')` 取值:`x: 0` 被當成缺值而退回索引 0,且無效值一律改為 0 靜默畫出.改後以「有自有鍵即用其值、否則取自有索引」並禁用 `||`,測試必含 `0`、`-0`、`'0'`、`[0,0]`.
- 舊 `addTextByChart` 之右對齊只接受誤植拼字 `'rigth'`,正確拼字 `'right'` 反被當無效值而回到置中.改正拼字時須明載此事,以免被誤判為功能退化.
- 舊 `getSeriesLimit` 讓「無有效值之數列」以 0 參與合併(範圍被拉向 0),且 `data` 為數字元素時不計入(`get(數字,'0')` 為 `undefined`).
- 舊 `getPicCenter` 以 `isNumber` 判定,數字字串被換成 0.
- 舊 `getConvertLocByChart` 於 `indXAxis` 超出軸數時拋 `TypeError`;改為 `getOptReader` 之 `rd.int` 後超出範圍用預設 0(靜默),報告須列為行為差異.

### wsemi `getOptReader` 之實際行為

- 對「輸入之鍵」永不拋錯(無效取預設);非一般物件之 `opt` 全用預設;只讀自有屬性.
- 警告只在 `opt.debug === true` 時輸出(出口 `opt.funLog`,未給用 `console.warn`),平時靜默——故 `src/` 可以做到零 `console` 站點.
- `rd.int`/`rd.num` 收數字字串;`min`/`max` 為閉區間;`rd(key, def, check, desc, defDesc)` 之 `check` 非函數於呼叫當下拋錯(程式誤用).
- 需要「整個陣列合格才採用、否則整個用預設」(如 `getColor` 之 `listL`、`listS`)時,於 `check` 內建副本並收進外部變數,其後只用副本:避免檢測後陣列被改寫、元素為存取器或 Proxy.

### Highcharts 空圖之軸範圍(以真 Highcharts 11.4.8 於 headless 瀏覽器實測)

- 無資料(含 `inverted: true`、無數列、日期時間軸)之空圖,軸 `min`、`max` 為 `undefined`;`getAxisLimitByChart` 將之取為 0,換算時範圍為 0 → 依帳本 R8 拋 `no range`,不回傳 `NaN` 或無限大.
- 舊版 `renderNoDataByChart` 先換算軸範圍再畫框,空圖(含 `inverted`、無數列、日期時間軸空圖)之框中心落在 `[0,0]`(框左上角 `(-50,-20)`,超出繪圖區);改取繪圖區中心後皆在繪圖區中央(如 555×375 之繪圖區中心 `[312.5,197.5]`),有範圍之圖(含 `inverted`、單點、日期時間軸)與舊結果逐位相同.
- 驗證作法:以 rollup 將新舊 `src` 各打成 iife 包,注入同一頁,於 Highcharts 載入後建圖並讀 `chart.renderer` 產生之元素位置與截圖;瀏覽器一律經 `w-playwright` 起 headless shell,離線載入(本機 `node_modules` 內之 `highcharts.js`).

### 新舊輸出對拍(differential)之陷阱

- 兩版各自求值之隨機參數若寫在 `args` 之 lambda 內,新舊拿到不同輸入而全判為差異;須先於 lambda 外抽出再傳入.
- 對拍須能表達「刻意之差異」:另備獨立於兩版之預言機(oracle)集合與舊版專用之輸入(`oldArgs`),並容許「字串型數字被轉為數字」一類已知差異;否則只能把全部差異當缺陷或全部當預期.
- 採信「0 處不同」前,以三種變異驗工具本身:多記一筆渲染器呼叫、少記一筆、改一個數字;另以變異過之 `src` 複本驗整個 harness(本輪皆判為不同).
- 以渲染器呼叫紀錄(整個呼叫序列之參數)為比對單位,不只比回傳值.

### 工具與流程

- Edit 工具會剪去 `old_string`/`new_string` 尾端空白,錨點含尾端空白時行內空白被吃掉(如 `let bads = [` 變 `let bads =[`);改完以 eslint 之間距規則與 `git diff` 核對.`git diff --word-diff` 對整檔改寫之 `src` 不可讀,此項檢查之限制須於報告載明,改靠 eslint 與訊息逐字釘住之測試.
- 本專案 `.eslintrc.js` 亦涵蓋 `test/`:新寫之測試首次 lint 有 100 餘項錯誤(括號風格、引號、稀疏陣列、模板字串內之花括號等);先 `eslint --fix` 再手修 `--fix` 不能修者,修完重跑全套.
- 假圖夾具 `test/tools/fakeChart.mjs` 紀錄渲染器之每次呼叫,供「有效輸入時送給渲染器之呼叫逐位相同」與「無效輸入時渲染器零呼叫」兩類斷言.
- `console` 守門以「去註解後比對識別字 `console`」實作(`test/tools/scanConsole.mjs`),並對盲點寫法(括號存取、解構、別名、模板字串、區塊註解後之程式碼、CRLF)有自測;已知偏向多報、不少報.
- 逐字釘住固定詞彙之錯誤訊息,可同時擋住「訊息回顯輸入值」與「改訊息」;含輸入值之測試用特徵字串(如 `SECRET`)斷言訊息不含它.

### 變異檢查(mutcheck)之教訓

- 以 `getOptReader` 讀選項時,`rd(key, def, check, desc, defDesc)` 之 `desc`/`defDesc` 只出現在 `opt.debug===true` 之警告文字,且同一 tag+key 於同一行程只警告一次;一般測試檢不到改動這兩個參數之變異.須以「新行程逐列執行」之警告表(`test/tools/optWarnTable.mjs` 與 `optWarnRunner.mjs`,由 `test/unit-optWarn.test.mjs` 驅動)逐字釘住每個選項之警告文字.
- `cstr(NaN)===''`:以格式 `'%Y'` 驗 `renderTimeTick` 之非有限值邊界,NaN 與 `''` 無從區分,邊界測試被削弱;改用 `'x%Yx'` 之模板,使有效時間與無效時間之輸出可辨.
- 「函式附帶屬性」之 chart/axis(如 `Object.assign(function(){}, {…})`)、getter 拋錯之元素、已撤銷之 Proxy、BigInt、Symbol、`Object(5)` 包裝物件,各是獨立之變異存活來源,皆須有專屬案例;靠一般「無效值」清單測不到。
- `mutcheck --rerun` 僅重測先前存活者,沿用上次之測試範圍與對應(以 file|line|col|op|mut 為鍵);補測試後以 `--ids` 指名重跑,不須整批重來.存活者之處置二擇一:補案(寫明測試名),或判等價(寫明理由並附可重跑之證據;等價判定以「原碼與變異碼對異常輸入矩陣逐項比對輸出」之電池腳本為證,含正對照)。
- 全量變異期間 `src/` 與 `test/` 被獨占;文件類(`sgud/`,README)可同時更新,但不得動測試與原始碼.要同時修改原始碼者,改對「快照複本」(複製 `.git`、`src`、`test`、`package.json` 等於 `tmp/` 下之獨立夾,相依由上層 `node_modules` 解析)跑全量變異,真實倉庫後續改動之行再以 `--at` 縮範圍補跑.

### 外部審查(第 1 輪)之教訓

- **一般參數須先於選項讀取**:`getOptReader` 於 `opt.debug===true` 時會呼叫警告回呼(副作用);一般參數無效時須在讀取任何選項之前拋錯,否則無效輸入仍觸發警告.以 `test/tools/optWarnTable.mjs` 之 `EARLY` 表逐函數釘住.
- **長度與元素各讀一次**:`ps`、點列之 `length` 先檢查再使用時,不穩定之 Proxy 可於兩次讀取間改值;以 `lenOf`(讀一次、須為非負安全整數)與 `at`(單次元素讀取,拋錯視為無效)取代,並以「長度讀取拋錯、長度前後不一致、元素讀取拋錯」之 Proxy 案釘住.
- **Highcharts 點選項之陣列語意**:`[y]`、`[name, y]`、`[x, y]` 三種並存;初版 `getSeriesLimit` 把任何雙元素陣列當 `[x, y]`,名稱字串被當成無效 x 而漏推算 x;以第 0 項是否為「非數字字串」區分.
- **中點溢位**:`(a+b)/2` 於兩個大有限數(如 `Number.MAX_VALUE`)相加溢位為無限大而拋錯;改 `a/2 + b/2` 為後備.
- **單側軸界**:只有 `min` 或只有 `max` 有效時,舊寫法以 0 補未定之界而算出錯位座標;`readAxisLimit` 另報兩軸之界是否皆已定,單側未定一律視為無範圍.
- **外審提示詞**:轉述跨套件規格之條文須逐字,不改寫(見回饋檔);審查輸出夾於下一輪派工前須封存,不得刪除重建.

### 外部審查(第 2 輪,neon)之教訓

- **`chart` 亦為一般參數**:9 個 `add*ByChart` 之函式本體第一步皆為 `chkRenderer(chart)`(先於座標與選項);`chart` 須為物件(函式附帶 `renderer` 屬性者不收)且 `renderer` 為物件,讀取拋錯(getter、已撤銷之 Proxy)視為無效.`chkRenderer` 回傳檢測當下讀得之 `renderer`,呼叫端要用者取此值、不再重讀(`addTextByChart`),避免兩次讀取不一致.組合後溢位(`rectLeftTop`＋`rectSize`、`ps`＋`rectShift`＋`rectSize`)亦屬只依一般參數之檢測,須先於選項;複合函式(`addRectCenterTextByChart`、`addIndicatorTextByChart`)自身先檢測,不靠其所呼叫之子函式代檢(子函式代檢時,多個一般參數同時無效之錯誤優先序會變).
- **長度與元素各讀一次要一路做到底**:`getSeriesLimit` 之 `ltseries`、各 `data`、各點,`getAxisLimitByChart` 之軸陣列(索引範圍與非空檢測用同一個長度),`getConvertLocByChart` 之 `cvp` 點陣列,皆以 `lenOf`/`at` 讀;`lenOf` 另擋非負安全整數以外之長度(Proxy 回 `-1`、`1.5`、`NaN`、`Infinity`、`2**53`、字串),只測「讀取拋錯」與「前後不一致」漏掉這一類.
- **選項警告表之列須彼此獨立**:`getOptReader` 之警告以 tag＋key 於行程內去重,表列次序一變結果就變;runner 於每次呼叫前 `getOptReader.resetWarned()`,並以環境變數 `OPTWARN_REVERSE=1` 反序走訪、子行程比對各階段輸出排序後相同(只把期望值反轉之「次序無關」測試不具鑑別力,已棄用).複合函式轉傳 `opt` 時共用鍵於自身與子函式各警告一次(如 `addIndicatorTextByChart.zIndex`),列於 `FWD` 並以案釘住,不是缺陷.
- **「不警告」類斷言須附對照**:`EARLY` 表之 `renderTimeTick` 列初版以 `format: SECRET`(合法之非空字串)當「亦無效之選項」,將 `v` 之檢測改為晚於選項讀取之變異仍存活;runner 為每列補「同一組選項餵給同函數之有效呼叫須至少警告一次」之對照,測試斷言之,日後任何列之選項實為有效值即現形.
- **先紅後綠之快速法**:以「現行測試＋舊版 `src`」建鏡像根(不含 `node_modules`、不建目錄連結,裸名匯入向上解析至本庫),全套 3 秒內即得紅案清單,以 `tmp` 內之整理腳本彙總;比整輪全套重跑省時,可逐輪(HEAD、審查修正前、各輪審查修正前)各建一個.
- **變異期間之重跑與 `quiet-run --lock`**:全量變異持有同名鎖(`--name` 相同)時,同名之 `--lock` 重跑會排在其後;期間之聚焦重跑改用另一個 `--name` 且不加 `--lock`(只跑單檔、不與變異共用之目錄),最終三次全套才加 `--lock` 並等變異結束.
- **README 之〈Breaking changes〉置於〈用法〉之後**(跨套件 README 格式規格之章節順序;主控之 `readme-lint` 之 R5 只認 `##` 層級標題,巢狀於他節之 `###` 不被認為是該節,過了檢查亦不代表合規):行為差異清單寫成頂層 `## Breaking changes`,不收進〈輸入檢測與錯誤處理〉之子節.
- **自寫變異表須含錨點恰出現一次之檢查,並含「預期仍綠」之對照案**(如對調選項表列序:結果不得改變);本輪 34 項中 4 項存活皆為測試缺口(`chart` 為函式附帶屬性者、`addRectCenterTextByChart` 之錯誤優先序、點長度非安全整數、`renderTimeTick` 列之選項無效性),補案後重跑全殺,列序對調如預期仍綠.

### 外部審查(第 3 輪,sol)之教訓

- **「讀一次」要以站點全集盤點,不是逐輪補**:三輪外審每輪都在同一類(V11)找到不同站點——陣列長度與元素、軸陣列與 `cvp` 點陣列、`cvp` 之索引 0 元素、`chart.renderer`、自有鍵之描述符.盤點法:對每個公開函數 Grep 同一外部物件之屬性重複讀取(如 `^[^/]*chart\.renderer`,註解行排除),命中者取一次後沿用或傳給子函數(組合函數以 `{ renderer }` 交給子呼叫,基本函數用 `chkRenderer` 之回傳值).
- **無法確認不等於不存在**:`readOwn` 取描述符拋錯(Proxy trap)原回 `has:false`,使優先鍵(`x`、`w`)之讀取失敗被後備索引蓋過而通過檢測;改為視為有該鍵而值無效,走固定詞彙錯誤.測試對「優先鍵之描述符拋錯而後備索引合法」之 Proxy 案,並附「描述符不拋錯之同形 Proxy 照常取值」對照.
- **推算值之中間乘積溢位**:`pointStart + i × pointInterval` 於 `-1e308 + 2 × 1e308` 之乘積先溢位,使可表示之 `1e308` 被排除;乘積非有限時改折半後再相加(與 `getPicCenter` 之 `mid()` 同法),最終值本身溢位者仍排除.
- **`lenOf(v)` → `v.length` 之變異存活**:長度為字串 `'1'` 之 Proxy 使變異逐元素讀入而得非預設結果;補「長度為字串、小數、負數、`NaN`、無限大、`2**53`」案與有效長度對照.
- **README 敘述須以舊版原碼核對**:把 `connAlign: 'right'` 寫成本次拼字改正,但舊版 `addIndicatorTextByChart` 之 `connAlign` 原本即接受 `'right'`(僅 `addTextByChart` 之 `textAlign` 誤植 `'rigth'`);寫行為改變清單前以 `git show HEAD:<檔>` 逐項對照.
- **拒絕之一條**:`renderer` 缺方法之假圖(`ren.text` 不是函式)致組合函數半畫,屬宿主物件完整性,與 `style/attr` 存取器拋錯同型,列待裁示、不修(見帳本〈刻意不做 / 已知不修〉).
- **逐選項之「提前讀取」測不到,除非每個選項都有無效樣本**(R3-8):`EARLY` 表每函數只列一個無效選項時,把「另一個選項」之讀取移到一般參數檢測之前,全套仍綠;`ALLBAD` 表(函數 → 全部選項鍵 → 無效值)讓警告數須 ≥ 該函數之選項鍵數,縮表或漏列即紅.
- **自有鍵取值用一般屬性讀取,不取描述符之 `value`**(R3-9):`getOwnPropertyDescriptor(o,k).value` 繞過 Proxy 之 `get` 攔截,檢測所見之值與使用端一般讀取 `p.x` 不同;`hasOwnProperty` 只確認有無鍵,取值走 `o[key]` 一次;確認或取值拋錯皆視為「有該鍵而值無效」.測試以 `get` 攔截回與底層不同之值斷言.
- **同一值於不同位置須同一判定**(R3-10):`getSeriesLimit` 之 `data` 元素,`{y:'5'}`、`['5']` 用 `isenum`(數字字串可)而純量 `'5'` 另用 `typeof === 'number'`,同一資料不同寫法結果不同;統一為 `isenum`(K1).改此類判定前,先 Grep 同一概念之全部判定處(元素三種位置),不只修被指出者;原釘住舊行為之案(`['5','6']`)隨規則改寫,並於回報註明改變.

### 變異檢查(補案後)之教訓

- **存活變異之「等價」須附讀碼理由,電池 0 差異只證電池所含之輸入**:`getPicCenter` 之 `!Number.isFinite(m)` 與 `getSeriesLimit` 之 `!Number.isFinite(dx)`(恆走折半後備)原以 6120 案電池 0 差異判等價,複核發現折半對次正規數下溢(`Number.MIN_VALUE / 2` 為 0)而不等價;補 `Number.MIN_VALUE` 之案即被殺.電池之輸入須含 `Number.MIN_VALUE`、`±0`、`MAX_VALUE`、`2**53` 上下等數值邊界.
- **哨兵值之變異多為等價**:`lenOf`、`getAxes`、`getColor` 之非陣列哨兵 `: -1` 改 `-2`、`-0`,其後皆以 `<= 0` 或 `< 0` 判定而同值;`isenum` 對 Symbol、已撤銷之 Proxy、BigInt、`valueOf`/`toString` 拋錯之物件與 `'1e999'` 皆回 `false` 而不拋錯,故 `toNumOr`、`toNum` 內之 `catch` 與非有限分支不可達.
- **快照批存活而現行測試殺死者(`addIndicatorTextByChart` 之 `circleSize` 預設 `4→5`)原因未查明**:不推測;快照複本與主庫之測試檔版本不同為可能因素之一,但未驗證.存活者之處置一律以「現行測試＋該變異置於鏡像根」重驗,不憑快照上之存活清單.
- **補案之紅綠驗證用鏡像根逐變異跑**:表列 `[編號, 檔, 原片段, 變異片段, 測試檔]`,每筆輸出「通過/失敗案數 => 被殺/存活」;補案前之同一表輸出為修前紅(存活),補案後為被殺,兩份日誌並存才算紅綠.

## 2026-12-28 外審發現之修正(hc1738)

規則見帳本 R7、R13～R17.以下為可再用之經驗.

- **外審附之重現程式要先實跑**:「`addTextByChart` 拋錯而留下空群組」所附之輸入(Symbol)實際可轉為字串、不拋錯,照跑看不到問題;改以 `toString` 拋錯之物件與無原型物件於真 Highcharts 才成立.結論對而輸入錯者,仍算成立,但測試須用自己驗過之輸入.
- **Highcharts 不需瀏覽器即可量渲染器行為**:於 jsdom 內載入 UMD 版(先把 jsdom 之 `window`、`document`、`CustomEvent`、`Event` 掛到全域),可取得 `dashstyle` 換算後之 `stroke-dasharray`、元素於 SVG 內之先後(即 `zIndex` 之結果)與刻度回呼收到之 `isFirst` 型別.尺寸與文字寬度不可信,不用於量位置.
- **一處漏抄常有同伴**:外審只指出 `DashDot`,以真 Highcharts 逐一比對 11 種線型後,`LongDashDot` 與 `LongDashDotDot` 同樣漏了.對照表類之缺陷以來源之全集逐項比,不只補被指出者.
- **`opt` 交給兩個以上下層函數時用 `rd.rest()`**:它回傳各鍵已讀得之值,`debug` 與 `funLog` 照帶;讀取拋錯之鍵在快照內仍會拋錯,故對快照之該鍵賦值會得 `TypeError`(嚴格模式),要改寫某鍵者先以 `rd.rest([鍵])` 去掉再賦值.不可列舉之自有鍵不在快照內.
- **替身之記錄太粗會漏掉接線**:假圖之 `add` 只記引數個數,「文字加入哪一個群組」被改壞仍全綠,由機械變異發現;此類斷言須比對元素之同一性.
- **等價證據之哨兵不要用 `console`**:本套件有 `src/` 內不得有 `console` 之守門測試,哨兵會先被它殺掉而看不出結果;改以「把字串換成特徵字樣,於測試輸出計其次數」.

## 2026-12-29 外審發現之修正(hc1845)

規則見帳本 R4、R7、R13、R16～R18.以下為可再用之經驗.

- **警告回呼之案要先確認回呼有被呼叫**:`getOptReader` 之警告同一標籤同一鍵每行程只出一次,同一測試檔內前一案已警告過者,後一案之 `funLog` 不會被呼叫,「回呼途中改寫 `opt`」就沒有發生而照樣全綠(原有案之第二個函數即如此).寫法:案前 `getOptReader.resetWarned()`,並斷言回呼次數大於 0.
- **「各鍵只讀一次」不等於「進入時取得」**:`rd.rest()` 之後呼叫仍各鍵只讀一次,但其前之無效選項已觸發警告,使用端可於回呼內增刪鍵.快照須緊接讀取器之建立.
- **固定參照不等於固定內容**:選項之值為陣列時,`rd.rest()` 給兩個下層者是同一個陣列;兩次使用之間內容可變.要一致就在進入時複製.
- **`rd.rest()` 之結果不可展開**:讀取拋錯之鍵在其內為會拋錯之存取器,`{ ...rd.rest() }` 直接拋錯;要加鍵就對回傳之新物件賦值,且先以 `rd.status(鍵) === 'given'` 確認(對拋錯之鍵賦值亦拋錯).
- **Highcharts 之 `events.render` 每次重繪都觸發**:其內呼叫只加不減之繪圖函數即逐次累加.重現時用真圖改大小或 `redraw`,不必等使用端回報.
- **jsdom 量 Highcharts 之補充**:jsdom 沒有 `getBBox`,繪圖區會是 `NaN`,須先補固定尺寸之替身;`setExtremes` 之範圍小於軸之 `minRange`(由資料間距推得)時被放寬,資料點太少會看似沒有生效.
- **元素與圖銷毀後之 `destroy`**:真 Highcharts 11.4.8 之元素重複 `destroy`、圖銷毀後再 `destroy` 皆不拋錯;圖銷毀後圖物件之自有鍵全部刪除,故再畫會得「繪圖區無效」之錯.
- **README 範例要自檔案取出實跑**:手寫之範例用了 `opt.chart.events = …`,而 `getDefOpt()` 沒有 `chart` 鍵,照抄即拋錯;由自 README 取出程式碼執行之腳本發現.
- **對拍腳本先確認匯入到東西**:以 `import().default` 取只有具名匯出之進入點得 `undefined`,新舊兩邊拋同一個錯而「0 處不同」.匯入後先斷言有預期之函數,並印出每組之拋錯案數(有效輸入應為 0).

## 2026-12-31 fe1940(座標換算對應軸之位置、選項內容取副本)

- **對數軸之 `axis.min`、`axis.max` 是取 log10 後之值**(1 至 100 為 0 至 2),而 `axis.toPixels` 收原值:取兩界像素時須先還原為 `10 ** min`.`lims` 與 `cvLim` 沿用軸之單位,才能使「`cvLim` 原樣回傳」與「未給」結果相同;此等式是檢查 `cvLim` 語意最省事之斷言.
- **類別軸與日期軸之長條圖,`toPixels(min)` 不在軸之邊上**(兩側有半根長條之留白),故不能以 `pos`、`len` 代替 `toPixels`;只有軸界未定或兩界相同時才退而取之.
- **`Highcharts.setOptions` 仍讀 `global`**(併入 `time`),`Highcharts.chart` 不讀;外部文件常寫 `global.useUTC` 已失效,以原始碼與兩種給法各實測一次為準.`lang` 則逐鍵不同:匯出功能表、`loading`、`noData` 取自該圖之設定,其餘取自全域.
- **`relativeXValue` 與未給 x 之元素混用時,Highcharts 以遞增量而非索引推算**:期望值取自 `series.xData`,不自公式推想.
- **讀取拋錯之案,加上 `debug: true` 核對警告仍分不出有無快照**(各子函數自行讀取時警告相同),須另計讀取次數.
- `rd.rest()` 只含可列舉之鍵;下一步只需固定幾個鍵者用 `rd.pick(鍵名)`,不列舉 `opt`,不可列舉之自有鍵亦取得.
- 新測試之「先見紅」:把舊 `src/` 與新 `test/` 放在同一暫存夾下即可,`../src` 自然解析到舊版,不必改測試或掛解析掛鉤.

## 2027-01-01 al2068(長度讀取與標記已處理改用 wsemi)

- **改用前先查實際資料之型別**:原 `lenOf` 收類陣列,`arrLength` 只收真陣列與型別陣列.以真 Highcharts 11.4.8、11.4.9(jsdom)查圖之軸陣列與數列之 `data`、`xData`、`yData` 等,皆為真陣列,故沒有須為類陣列保留判定之站點.此結論只對所查之版本與數列種類成立,升版後以同法再查.
- **失敗值 `-1` 改 `null` 之流向**:`null < 2` 為真而 `null < 0` 為假,`for (i < null)` 一次都不執行.各站點改為明確判 `null`,不沿用大小比較.
- **`cvp` 之單點判定不依長度**:第一個元素為數字者即單點,只用前兩個元素;若先判長度是否有效,少報長度之代理會由[照常換算]變為拋錯,多出一類不必要之改變.
- **`pm2resolve` 與直接以原生 `then` 掛處理者不完全相同**:它以標籤判定是否為 Promise 並呼叫物件自己之 `then`,故自設 `Symbol.toStringTag` 者、自設 `then` 而不轉交者,拒絕會成為未處理.21 種回傳值新舊比對只有此 2 種不同,一般 `async` 函數與 Promise 皆同.測未處理之拒絕須起子行程,同一行程內由測試框架攔走.
