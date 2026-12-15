//選項警告之子行程執行器(供unit-optWarn.test.mjs以process.execPath起動): 於全新行程內依序執行下列各階段, 於stdout輸出一行JSON
//為何用子行程: getOptReader之警告「同一tag、同一key每個行程只警告一次」, 於mocha worker內會受先前之測試與檔案影響; 全新行程使結果不依測試次序
//每一列(每次呼叫)前皆以getOptReader.resetWarned()重設去重表, 使各列彼此獨立, 結果不依選項表之列次序(改列序不改結果)
//階段: ④一般參數無效須拋錯而不警告; ①debug非true(未給、false、'true'、1)不警告; ②有效選項(debug為true)不警告; ③各鍵無效值(debug為true)各警告; ⑤非負數鍵之負值(debug為true)警告;
//      ⑥繼承鍵(無效值只在原型鏈, debug為true)視為未給, 不警告; ⑦opt為非一般物件(陣列、字串、數字、類別實例、null、undefined)不拋錯且不警告
import getOptReader from 'wsemi/src/getOptReader.mjs'
import { CALLS, GOODS, TBL, EARLY } from './optWarnTable.mjs'


//reset, 重設getOptReader之警告去重表
let reset = () => getOptReader.resetWarned()


//ord, 環境變數OPTWARN_REVERSE為'1'時以相反次序走訪各表(供測試驗證結果不依列次序)
let ord = (a) => (process.env.OPTWARN_REVERSE === '1' ? [...a].reverse() : a)


//collect, 以funLog收集警告
let collect = (fn, opt) => {
    reset()
    let msgs = []
    CALLS[fn]({ ...opt, funLog: (msg) => msgs.push(msg) })
    return msgs
}


//NN, 非負數鍵之種類描述(與選項表一致)
let NN = 'a non-negative number'


let out = { early: [], silent: [], good: [], warn: [], neg: [], inh: [], plain: [] }

//④一般參數無效: 須拋錯且不觸發選項之警告回呼(選項雖亦無效, 因一般參數之檢測先於選項之讀取)
for (let [fn, name, call, bad] of ord(EARLY)) {
    reset()
    let msgs = []
    let threw = false
    let message = ''
    try {
        call({ ...bad, debug: true, funLog: (msg) => msgs.push(msg) })
    }
    catch (err) {
        threw = true
        message = err.message
    }
    //對照: 同一組無效選項餵給同函數之有效呼叫(debug為true)須會警告(證明該列之無效選項確實讀得到且會觸發警告, 否則「不警告」不具鑑別力)
    reset()
    let ctlMsgs = []
    let ctlThrew = false
    try {
        CALLS[fn]({ ...bad, debug: true, funLog: (msg) => ctlMsgs.push(msg) })
    }
    catch (err) {
        ctlThrew = true
    }
    out.early.push({ fn, name, threw, message, msgs, ctl: { n: ctlMsgs.length, threw: ctlThrew } })
}

//①debug非true
for (let [fn, key, bad] of ord(TBL)) {
    for (let debug of [undefined, false, 'true', 1]) {
        out.silent.push({ fn, key, debug: String(debug), msgs: collect(fn, { [key]: bad, debug }) })
    }
}

//②有效選項
for (let [fn, opt] of ord(Object.entries(GOODS))) {
    out.good.push({ fn, msgs: collect(fn, { ...opt, debug: true }) })
}

//③無效值
for (let [fn, key, bad] of ord(TBL)) {
    out.warn.push({ fn, key, msgs: collect(fn, { [key]: bad, debug: true }) })
}

//⑤非負數鍵之負值(含預設即為0之鍵, 如radius: 以夾至0代替警告者, 無效值之非數字字串不會發現)
for (let [fn, key, , desc] of ord(TBL)) {
    if (desc === NN) {
        out.neg.push({ fn, key, msgs: collect(fn, { [key]: -1, debug: true }) })
    }
}

//⑥繼承鍵: 無效值只在原型鏈(自有鍵僅debug與funLog), 讀了即會警告; 視為未給則不警告
for (let [fn, key, bad] of ord(TBL)) {
    reset()
    let msgs = []
    let o = Object.create({ [key]: bad })
    o.debug = true
    o.funLog = (msg) => msgs.push(msg)
    CALLS[fn](o)
    out.inh.push({ fn, key, msgs })
}

//⑦opt為非一般物件: 全用預設, 不拋錯(此類opt無從開啟debug, 故不會警告)
let Klass = class {}
let nonplain = [[], 'abc', 5, true, null, undefined, new Klass(), new Map()]
for (let fn of Object.keys(CALLS)) {
    for (let o of nonplain) {
        reset()
        let threw = false
        try {
            CALLS[fn](o)
        }
        catch (err) {
            threw = true
        }
        out.plain.push({ fn, o: o === null ? 'null' : o === undefined ? 'undefined' : o.constructor.name, threw })
    }
}

process.stdout.write(JSON.stringify(out))
