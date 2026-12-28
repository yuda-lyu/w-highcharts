import assert from 'assert'
import { spawnSync } from 'child_process'
import { fileURLToPath } from 'url'
import { SECRET, CALLS, GOODS, TBL, EARLY, FWD, ALLBAD } from './tools/optWarnTable.mjs'


//spec(帳本R7): opt一律經getOptReader讀取, 無效值取預設; opt.debug恰為true時才經opt.funLog輸出警告, 警告為固定詞彙(含函數名、鍵名、種類描述與所採預設, 不含輸入值)
//本檔逐鍵斷言警告全文, 即釘住選項表(鍵、種類描述、預設值)與診斷標籤(函數名)
//以子行程執行(執行器test/tools/optWarnRunner.mjs): 警告同一tag與key每個行程只出一次, 全新行程使結果不受mocha worker內先前之測試影響
let runner = fileURLToPath(new URL('./tools/optWarnRunner.mjs', import.meta.url))


describe('unit-optWarn: opt無效值取預設, debug時以固定詞彙警告(釘住選項表)', function() {

    let out = null

    before(function() {
        let r = spawnSync(process.execPath, [runner], { encoding: 'utf8', windowsHide: true, timeout: 60000 })
        assert.strictEqual(r.status, 0, `子行程失敗: ${r.stderr}`)
        out = JSON.parse(r.stdout)
    })

    it('選項表非空且各列為[函數, 鍵, 無效值, 描述, 預設]', function() {
        assert.ok(TBL.length >= 38)
        for (let row of TBL) {
            assert.strictEqual(row.length, 5)
        }
        assert.strictEqual(out.warn.length, TBL.length)
    })

    //expectedMsgs, 該列預期之警告: 本函數一則; 同一opt再轉給其他函數者(FWD)另於其診斷標籤下警告一則(各函數各自讀取自己之選項)
    let expectedMsgs = (fn, key, desc, def) => [fn, ...(FWD[`${fn}.${key}`] || [])].map((f) => `[w-highcharts ${f}] invalid opt.${key}: must be ${desc}, using default ${def}`)

    for (let [fn, key, , desc, def] of TBL) {
        it(`${fn}.${key}: 無效值取預設並警告「must be ${desc}, using default ${def}」(本函數一則, 轉給他函數者另計)`, function() {
            let r = out.warn.find((v) => v.fn === fn && v.key === key)
            assert.deepStrictEqual(r.msgs, expectedMsgs(fn, key, desc, def))
        })
    }

    it('每一列警告彼此獨立, 不依選項表之列次序: 以相反次序走訪各表之結果與表序者逐列相同', function() {
        let r = spawnSync(process.execPath, [runner], { encoding: 'utf8', windowsHide: true, timeout: 60000, env: { ...process.env, OPTWARN_REVERSE: '1' } })
        assert.strictEqual(r.status, 0, `子行程失敗: ${r.stderr}`)
        let rev = JSON.parse(r.stdout)
        //各階段之結果依(函數,鍵或參數名)排序後比對(走訪次序相反, 輸出陣列次序亦相反)
        let norm = (a) => JSON.stringify([...a].sort((p, q) => (JSON.stringify(p) < JSON.stringify(q) ? -1 : 1)))
        for (let stage of ['early', 'silent', 'good', 'warn', 'neg', 'inh', 'plain']) {
            assert.strictEqual(rev[stage].length, out[stage].length, stage)
            assert.strictEqual(norm(rev[stage]), norm(out[stage]), `${stage}: 結果依選項表之列次序`)
        }
        //被轉給之函數(addTextByChart.zIndex)獨立呼叫時, 亦於自己之標籤下警告一則(不因先前已於轉給時警告而缺); 轉給者(addIndicatorTextByChart.zIndex)為兩則
        let t = out.warn.find((v) => v.fn === 'addTextByChart' && v.key === 'zIndex')
        assert.strictEqual(t.msgs.length, 1)
        let f = out.warn.find((v) => v.fn === 'addIndicatorTextByChart' && v.key === 'zIndex')
        assert.strictEqual(f.msgs.length, 2)
    })

    it('一般參數無效時拋錯先於選項之讀取: 即使選項亦無效且debug為true, 警告回呼一次都不被呼叫(無副作用)', function() {
        assert.strictEqual(out.early.length, EARLY.length)
        for (let r of out.early) {
            assert.strictEqual(r.threw, true, `${r.fn} ${r.name}`)
            assert.ok(r.message.startsWith(`invalid ${r.name}`), `${r.fn} ${r.name}: ${r.message}`)
            assert.ok(!r.message.includes(SECRET), `${r.fn} ${r.name}`)
            assert.deepStrictEqual(r.msgs, [], `${r.fn} ${r.name}`)
            //對照(鑑別力): 同一組無效選項餵給同函數之有效呼叫時確會警告(列內之選項若實為有效值, 「不警告」不證明任何事)
            assert.strictEqual(r.ctl.threw, false, `${r.fn} ${r.name}: 對照呼叫不應拋錯`)
            assert.ok(r.ctl.n >= 1, `${r.fn} ${r.name}: 該列之無效選項於有效呼叫時須至少警告1次`)
            //全部選項皆帶無效值: 有效呼叫時每個選項至少警告1次(任何一個選項被提前讀取於一般參數檢測之前, 於此列皆會現形, 不只線寬類之單一選項)
            assert.ok(r.ctl.n >= Object.keys(ALLBAD[r.fn]).length, `${r.fn} ${r.name}: 有效呼叫之警告數 ${r.ctl.n} 須不少於該函數之選項數 ${Object.keys(ALLBAD[r.fn]).length}`)
        }
    })

    it('一般參數無效之涵蓋: 每個含一般參數之函數至少一列(含chart、組合溢位、getColor、renderTimeTick、軸陣列)', function() {
        let fns = new Set(EARLY.map((r) => r[0]))
        for (let fn of ['addCircleByChart', 'addLineByChart', 'addPolygonByChart', 'addPolylineByChart', 'addRectByChart', 'addTextByChart', 'addRectTextByChart', 'addRectCenterTextByChart', 'addIndicatorTextByChart', 'getColor', 'getLineSetting', 'renderTimeTick', 'getAxisLimitByChart', 'getConvertLocByChart']) {
            assert.ok(fns.has(fn), `EARLY缺${fn}`)
        }
        //chart無效(含不畫任何元素之addPolylineByChart(null, []))
        for (let fn of ['addCircleByChart', 'addLineByChart', 'addPolygonByChart', 'addPolylineByChart', 'addRectByChart', 'addTextByChart', 'addRectTextByChart', 'addRectCenterTextByChart', 'addIndicatorTextByChart']) {
            let r = out.early.find((v) => v.fn === fn && v.name === 'chart')
            assert.ok(r !== undefined, `EARLY缺${fn}之chart列`)
            assert.strictEqual(r.message, 'invalid chart: must have a valid renderer', fn)
        }
        //組合溢位
        for (let [fn, name] of [['addRectTextByChart', 'rectLeftTop and rectSize'], ['addRectCenterTextByChart', 'p and rectSize'], ['addIndicatorTextByChart', 'ps, rectShift and rectSize']]) {
            let r = out.early.find((v) => v.fn === fn && v.name === name)
            assert.ok(r !== undefined, `EARLY缺${fn}之${name}列`)
            assert.strictEqual(r.message, `invalid ${name}: must produce finite coordinates`, fn)
        }
    })

    it('非負數之選項(含預設即為0者, 如radius)給負值亦取預設並警告(不夾至0而靜默)', function() {
        let rows = TBL.filter((r) => r[3] === 'a non-negative number')
        assert.ok(rows.length >= 8, `非負數鍵數量: ${rows.length}`)
        assert.strictEqual(out.neg.length, rows.length)
        for (let [fn, key, , desc, def] of rows) {
            let r = out.neg.find((v) => v.fn === fn && v.key === key)
            assert.deepStrictEqual(r.msgs, expectedMsgs(fn, key, desc, def), `${fn}.${key}`)
        }
        assert.ok(out.neg.some((v) => v.fn === 'addRectByChart' && v.key === 'radius'), 'radius在內')
    })

    it('繼承鍵視為未給: 無效值只在原型鏈(debug為true)時不讀取, 不警告(全部選項表之鍵)', function() {
        assert.strictEqual(out.inh.length, TBL.length)
        for (let r of out.inh) {
            assert.deepStrictEqual(r.msgs, [], `${r.fn}.${r.key}`)
        }
    })

    it('opt為陣列、字串、數字、布林、null、undefined、Map或類別實例時全用預設而不拋錯(各函數)', function() {
        assert.strictEqual(out.plain.length, Object.keys(CALLS).length * 8)
        for (let r of out.plain) {
            assert.strictEqual(r.threw, false, `${r.fn} opt=${r.o}`)
        }
    })

    it('警告不回顯輸入值(各鍵之無效值皆含特徵字串)', function() {
        for (let r of out.warn) {
            for (let m of r.msgs) {
                assert.ok(!m.includes(SECRET), `${r.fn}.${r.key}`)
            }
        }
    })

    it('opt.debug未給、false、\'true\'、1時不警告(靜默改用預設)', function() {
        assert.strictEqual(out.silent.length, TBL.length * 4)
        for (let r of out.silent) {
            assert.deepStrictEqual(r.msgs, [], `${r.fn}.${r.key} debug=${r.debug}`)
        }
    })

    it('有效選項即使debug為true亦不警告', function() {
        assert.strictEqual(out.good.length, Object.keys(GOODS).length)
        for (let r of out.good) {
            assert.deepStrictEqual(r.msgs, [], r.fn)
        }
    })

})
