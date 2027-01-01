import assert from 'assert'
import fs from 'fs'
import path from 'path'
import { stripComments, findConsoleSites } from './tools/scanConsole.mjs'


//spec(裁示9、10): src內不得有console輸出(含註解以外之任何console識別字), 允許之站點以各檔數釘住(目前為無)
//spec(§11): 掃描器附盲點自測案, 並先對已知正例驗證, 再採信空結果


//ALLOWED, 允許之console站點(檔 => 站點數); 無
let ALLOWED = {}


describe('unit-srcScan: console站點(守門測試)', function() {

    describe('掃描器自測(盲點寫法)', function() {

        let n = (code) => findConsoleSites(code).length

        it('抓得到: 直接呼叫、括號存取、解構、別名、模板字串內之表達式、區塊註解之後之程式碼', function() {
            assert.strictEqual(n('console.log(1)'), 1)
            assert.strictEqual(n('console.log(\'displayDataMode\', displayDataMode)'), 1)
            assert.strictEqual(n('console[\'log\'](1)'), 1)
            assert.strictEqual(n('const { log } = console'), 1)
            assert.strictEqual(n('const c = console; c.log(1)'), 1)
            assert.strictEqual(n('globalThis.console.warn(1)'), 1)
            assert.strictEqual(n('let s = `$' + '{console.log(1)}`'), 1) //模板字串內之表達式(拆開寫以免觸發no-template-curly-in-string)
            assert.strictEqual(n('/* c */ console.log(1)'), 1)
            assert.strictEqual(n('let a = 1 /* c */ + console.x'), 1)
            assert.strictEqual(n('console.log(1); console.log(2)'), 2)
        })

        it('字串內之//不被當成註解: 其後之程式碼仍被掃描', function() {
            assert.strictEqual(n('let a = \'http://x\'; console.log(a)'), 1)
            assert.strictEqual(n('let a = "http://x"; console.log(a)'), 1)
            assert.strictEqual(n('let a = `http://x`; console.log(a)'), 1)
            assert.strictEqual(n('let a = \'it\\\'s //\'; console.log(a)'), 1)
        })

        it('不抓: 行首與行尾註解、區塊註解(含跨行)內之console', function() {
            assert.strictEqual(n('// console.log(1)'), 0)
            assert.strictEqual(n('    // console.log(1)'), 0)
            assert.strictEqual(n('let a = 1 // console.log(1)'), 0)
            assert.strictEqual(n('let a = \'http://x\' // console.log(1)'), 0)
            assert.strictEqual(n('/* console.log(1) */'), 0)
            assert.strictEqual(n('/* a\n console.log(1)\n b */ let a = 1'), 0)
            assert.strictEqual(n('/** console.log(1) */\nfunction f() {}'), 0)
        })

        it('已知多報(偏向多報而非少報): 字串內之單字console仍計為站點', function() {
            assert.strictEqual(n('let s = \'console\''), 1)
            assert.strictEqual(n('let s = "no console here"'), 1)
        })

        it('非識別字之相近文字不計: myconsole、console1、consoleX', function() {
            assert.strictEqual(n('let myconsole = 1; let console1 = 2; let consoleX = 3'), 0)
        })

        it('CRLF之檔: 行尾註解與下一行之程式碼分別處理, 行號不變', function() {
            let code = 'let a = 1 // c\r\nconsole.log(2)\r\n// console.log(3)\r\nlet b = 2\r\n'
            let sites = findConsoleSites(code)
            assert.deepStrictEqual(sites, [{ line: 2, text: 'console.log(2)' }])
            assert.strictEqual(n('/* a\r\n console.log(1)\r\n b */\r\nconsole.log(2)\r\n'), 1)
            assert.deepStrictEqual(findConsoleSites('/* a\r\n b */\r\nconsole.log(2)\r\n'), [{ line: 3, text: 'console.log(2)' }])
        })

        it('stripComments保留換行(行號對應原檔)', function() {
            let code = 'a\n/* x\ny */\nb // c\nd'
            assert.strictEqual(stripComments(code).split(/\r?\n/).length, code.split(/\r?\n/).length)
        })

    })

    describe('src之掃描', function() {

        let dir = path.resolve('src')
        let files = fs.readdirSync(dir).filter((f) => f.endsWith('.mjs')).sort()

        it('掃描範圍正確: 取得src之全部.mjs檔(非空且含已知之檔)', function() {
            assert.ok(files.length >= 35, `掃描檔數明顯偏少: ${files.length}`)
            for (let f of ['genSerie.mjs', 'getConvertLocByChart.mjs', 'setFontfamily.mjs', 'renderNoDataByChart.mjs', 'WHighcharts.mjs']) {
                assert.ok(files.includes(f), `缺少${f}`)
            }
        })

        it('src內無console站點(允許之站點以各檔數釘住, 目前為無)', function() {
            let got = {}
            let detail = []
            for (let f of files) {
                let sites = findConsoleSites(fs.readFileSync(path.join(dir, f), 'utf8'))
                if (sites.length > 0) {
                    got[f] = sites.length
                    for (let s of sites) {
                        detail.push(`${f}:${s.line}: ${s.text}`)
                    }
                }
            }
            assert.deepStrictEqual(got, ALLOWED, `出現未允許之console站點:\n${detail.join('\n')}`)
        })

        //spec(帳本R4、R5): 陣列之長度一律以wsemi arrLength讀取, cvLim回傳之Promise以wsemi pm2resolve接住, 皆不自寫
        it('陣列長度之讀取與Promise拒絕之處理用wsemi, 不自寫: 各檔之站點數釘住', function() {
            let count = (re) => {
                let got = {}
                for (let f of files) {
                    let n = (stripComments(fs.readFileSync(path.join(dir, f), 'utf8')).match(re) || []).length
                    if (n > 0) {
                        got[f] = n
                    }
                }
                return got
            }
            assert.deepStrictEqual(count(/\barrLength\(/g), {
                '_readPair.mjs': 2,
                'addIndicatorTextByChart.mjs': 1,
                'getAxisLimitByChart.mjs': 1,
                'getConvertLocByChart.mjs': 1,
                'getSeriesLimit.mjs': 3,
            })
            assert.deepStrictEqual(count(/\bpm2resolve\(/g), { 'getConvertLocByChart.mjs': 1 })
            assert.deepStrictEqual(count(/\b(lenOf|markHandled)\b/g), {})
            assert.deepStrictEqual(count(/\.then\b|\.catch\(/g), {})
        })

    })

})
