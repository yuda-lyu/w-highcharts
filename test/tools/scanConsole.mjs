//原始碼掃描工具: 找出程式碼中(註解以外)之識別字console之站點
//
//作法: 本專案無直接相依之JS解析器, 故改以「去除註解後以識別字比對」(搜\bconsole\b, 不搜呼叫式; 點號、中括號字串、解構、別名之宣告處皆含該識別字)
//已知盲點(偏向多報, 不會少報):
//  1. 字串與模板字串之內容保留不去除, 故字串內出現單字console亦計為站點(多報)
//  2. 模板字串內之${}視為字串, 其中之註解不被去除(多報)
//  3. 正規式字面值內之引號會使狀態機誤判字串之起訖: 此時其後之註解可能被當成字串而保留(多報); 但亦可能使其後同行字串內之//被當成註解而漏掉同行之後續程式碼(少報, 極端罕見; 以各檔站點數釘住並於各檔實際掃描後人工核對)
//  4. 以字串拼接組出之屬性名(如globalThis['con' + 'sole'])不被抓到
//須看語法結構才能判定者不適用本工具


//stripComments, 去除//與/* */註解(保留換行, 使行號不變), 字串與模板字串之內容保留
function stripComments(code) {
    let out = ''
    let i = 0
    let n = code.length
    let st = 'code'
    while (i < n) {
        let ch = code[i]
        let nx = code[i + 1]
        if (st === 'code') {
            if (ch === '/' && nx === '/') {
                while (i < n && code[i] !== '\n' && code[i] !== '\r') {
                    i++
                }
                continue
            }
            if (ch === '/' && nx === '*') {
                let j = code.indexOf('*/', i + 2)
                let seg = j < 0 ? code.slice(i) : code.slice(i, j + 2)
                out += seg.replace(/[^\r\n]/g, '')
                i += seg.length
                continue
            }
            if (ch === '\'') {
                st = 'sq'
            }
            else if (ch === '"') {
                st = 'dq'
            }
            else if (ch === '`') {
                st = 'tpl'
            }
            out += ch
            i++
            continue
        }
        //字串內
        if (ch === '\\') {
            out += ch + (nx === undefined ? '' : nx)
            i += 2
            continue
        }
        if ((st === 'sq' && ch === '\'') || (st === 'dq' && ch === '"') || (st === 'tpl' && ch === '`')) {
            st = 'code'
        }
        else if ((st === 'sq' || st === 'dq') && (ch === '\n' || ch === '\r')) {
            //未結束之單行字串於換行處結束, 限制誤判之範圍
            st = 'code'
        }
        out += ch
        i++
    }
    return out
}


//findConsoleSites, 回傳[{ line, text }], line由1起算, 逐行切分用/\r?\n/(CRLF之檔不使行尾帶\r)
function findConsoleSites(code) {
    let lines = stripComments(code).split(/\r?\n/)
    let sites = []
    for (let k = 0; k < lines.length; k++) {
        let m = lines[k].match(/\bconsole\b/g)
        if (m) {
            for (let j = 0; j < m.length; j++) {
                sites.push({ line: k + 1, text: lines[k].trim() })
            }
        }
    }
    return sites
}


export { stripComments, findConsoleSites }
export default findConsoleSites
