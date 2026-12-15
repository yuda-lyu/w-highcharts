import assert from 'assert'
import oc from 'wsemi/src/color.mjs'
import getOptReader from 'wsemi/src/getOptReader.mjs'
import getColor from '../src/getColor.mjs'


//spec(裁示6): i須為非負整數(字串型可), 無效即拋錯; hueSliceNum以rd.int(1~360, 超出用預設5);
//opacity以rd.num(0~1, 超出用預設1, 不夾); listL、listS須為非空陣列且各元素為0~1之有限數字, 否則整個用預設;
//直接算出第i色, 不再每次建整張色表; 對有效輸入輸出與現版逐值相同(含i超過色表長度而循環者)
let SECRET = 'SECRET-12345'
let EXOTIC = [10n, Symbol('s'), Object(5), Object(1n), Object('5'), '1_000', '5 5'] //V24: BigInt、Symbol、包裝物件、含底線或內部空白之字串, 皆非有效數字


//ref, 獨立之對照實作(現版之演算法: 建整張色表, 色表依listL、listS、色相之次序展開, 取第i % 表長)
let ref = (i, o = {}) => {
    let { listL = [0.35, 0.7], listS = [0.9, 0.5, 0.2], opacity = 1, hueSliceNum = 5 } = o
    let t = []
    for (let rl of listL) {
        for (let rs of listS) {
            for (let k = 0; k < hueSliceNum; k++) {
                t.push(oc.toRgbaString({ h: (360 * k / hueSliceNum), s: rs, l: rl, a: opacity }))
            }
        }
    }
    return t[i % t.length]
}


describe('unit-getColor', function() {

    it('預設色表: 前40個與其循環(i超過表長30者)與對照實作逐值相同', function() {
        for (let i = 0; i < 40; i++) {
            assert.strictEqual(getColor(i), ref(i), `i=${i}`)
        }
        assert.strictEqual(getColor(0), 'rgba(170, 9, 9, 1)')
        assert.strictEqual(getColor(30), getColor(0))
        assert.strictEqual(getColor(31), getColor(1))
        assert.strictEqual(getColor(1e15), ref(1e15))
        assert.strictEqual(getColor(Number.MAX_SAFE_INTEGER), ref(Number.MAX_SAFE_INTEGER))
    })

    it('各選項組合與對照實作逐值相同(含循環): hueSliceNum、listL、listS、opacity', function() {
        let combos = [
            { hueSliceNum: 1 },
            { hueSliceNum: 2 },
            { hueSliceNum: 7 },
            { hueSliceNum: 360 },
            { listL: [0.5] },
            { listS: [1] },
            { listL: [0, 1], listS: [0, 0.25, 1] },
            { listL: [0.1, 0.2, 0.3, 0.4], listS: [0.9, 0.1], hueSliceNum: 3 },
            { opacity: 0 },
            { opacity: 0.2 },
            { opacity: 0.5, hueSliceNum: 6, listL: [0.3, 0.6, 0.9], listS: [0.4, 0.8] },
            { hueSliceNum: 12, listL: Array.from({ length: 13 }, (_, k) => k / 12), listS: Array.from({ length: 11 }, (_, k) => k / 10) },
        ]
        for (let o of combos) {
            let n = (o.hueSliceNum || 5) * (o.listL ? o.listL.length : 2) * (o.listS ? o.listS.length : 3)
            for (let i of [0, 1, 2, 3, 4, 5, 6, 7, 11, 29, 30, 31, n - 1, n, n + 1, 2 * n + 3, 12345]) {
                assert.strictEqual(getColor(i, o), ref(i, o), `${JSON.stringify(o)} i=${i}`)
            }
        }
    })

    it('不建整張色表: 色表有數十億項之選項亦能直接算出第i色', function() {
        let listL = Array.from({ length: 2000 }, (_, k) => k / 1999)
        let listS = Array.from({ length: 2000 }, (_, k) => k / 1999)
        let t0 = Date.now()
        let c = getColor(123456789, { listL, listS, hueSliceNum: 360 })
        assert.ok(Date.now() - t0 < 5000, '須為O(1)')
        //第i色之分解: 色相最內層、其次S、最外層L
        let n = 123456789 % (2000 * 2000 * 360)
        let h = n % 360
        let s = Math.floor(n / 360) % 2000
        let l = Math.floor(n / (360 * 2000))
        assert.strictEqual(c, oc.toRgbaString({ h: 360 * h / 360, s: listS[s], l: listL[l], a: 1 }))
    })

    it('i為非負整數字串(去頭尾空白、科學記號)取轉換後之數值; -0視為0', function() {
        assert.strictEqual(getColor('2'), getColor(2))
        assert.strictEqual(getColor(' 3 '), getColor(3))
        assert.strictEqual(getColor('1e1'), getColor(10))
        assert.strictEqual(getColor('0'), getColor(0))
        assert.strictEqual(getColor(-0), getColor(0))
    })

    it('i無效(負數、小數、NaN、無限大、未給、null、非數字字串、十六進位、布林、陣列、超出安全整數)即拋固定詞彙之錯誤', function() {
        for (let i of [-1, -0.5, 1.5, NaN, Infinity, -Infinity, undefined, null, 'abc', '', '-1', '1.5', '0x10', true, false, [], {}, [1], 2 ** 53, '1e400', SECRET, ...EXOTIC]) {
            assert.throws(() => getColor(i), (err) => {
                assert.strictEqual(err.message, 'invalid i: must be a non-negative integer')
                assert.ok(!err.message.includes(SECRET))
                return true
            }, String(i))
        }
    })

    it('hueSliceNum: 1~360之整數(字串型可)採用; 其餘(Infinity、0、361、小數、負數、非數字)用預設5, 不夾', function() {
        for (let v of [Infinity, -Infinity, NaN, 0, -1, 361, 1000, 1.5, '1.5', 'abc', '', '0x10', true, null, undefined, [], {}, ...EXOTIC]) {
            assert.strictEqual(getColor(3, { hueSliceNum: v }), getColor(3), String(v))
        }
        for (let [v, n] of [[1, 1], [360, 360], ['12', 12], [' 7 ', 7], [2, 2]]) {
            assert.strictEqual(getColor(3, { hueSliceNum: v }), ref(3, { hueSliceNum: n }), String(v))
        }
        assert.strictEqual(typeof getColor(0, { hueSliceNum: Infinity }), 'string', 'Infinity不再得undefined')
    })

    it('opacity: 0~1(含端點、字串型數字)採用; 超出(負數、大於1)、無效用預設1, 不夾', function() {
        for (let v of [-0.5, -0.0001, 1.0001, 2, Infinity, NaN, 'abc', '', '0x10', '1.5', true, null, undefined, [], {}, ...EXOTIC]) {
            assert.strictEqual(getColor(4, { opacity: v }), getColor(4), String(v))
        }
        for (let [v, a] of [[0, 0], [1, 1], [0.5, 0.5], ['0.25', 0.25], [-0, 0], [' 0.75 ', 0.75]]) {
            assert.strictEqual(getColor(4, { opacity: v }), ref(4, { opacity: a }), String(v))
        }
        assert.ok(getColor(4, { opacity: 0 }).endsWith(', 0)'))
    })

    it('listL與listS: 須為非空陣列且各元素為0~1之有限數字(字串型數字可); 否則整個用預設', function() {
        let holey = [0.5, 0, 0.7] //含空洞(稀疏)之陣列, 以delete製造(不用稀疏陣列字面量)
        delete holey[1]
        let bads = [[], ['x'], [NaN], [Infinity], [0.5, 2], [0.5, -0.1], [0.5, null], [0.5, undefined], [true], [{}], 'abc', 5, null, undefined, {}, { length: 1, 0: 0.5 }, holey, [0.5, '0x10'], [0.5, ''], ...EXOTIC.map((e) => [0.5, e])]
        for (let v of bads) {
            assert.strictEqual(getColor(5, { listL: v }), getColor(5), `listL=bads[${bads.indexOf(v)}]`) //含Symbol之陣列不能轉字串, 訊息以索引代之
            assert.strictEqual(getColor(5, { listS: v }), getColor(5), `listS=bads[${bads.indexOf(v)}]`)
        }
        assert.strictEqual(getColor(2, { listL: ['0.5', ' 0.25 '] }), ref(2, { listL: [0.5, 0.25] }))
        assert.strictEqual(getColor(2, { listS: ['0.5'] }), ref(2, { listS: [0.5] }))
        assert.strictEqual(getColor(2, { listL: [0, 1], listS: [0, 1] }), ref(2, { listL: [0, 1], listS: [0, 1] }))
    })

    it('listL之元素於檢測後被改寫不影響結果(取檢測當下之副本)', function() {
        let n = 0
        let listL = [0.3, 0.6]
        let l2 = new Proxy(listL, {
            get(t, k, r) {
                //第2次起讀索引0之元素回無效值
                if (k === '0') {
                    n++
                    return n === 1 ? 0.3 : 99
                }
                return Reflect.get(t, k, r)
            },
        })
        let c = getColor(1, { listL: l2 })
        assert.strictEqual(c, ref(1, { listL: [0.3, 0.6] }))
    })

    it('listL與listS之長度只讀一次: 長度每次讀取回不同值(首次1其後0)之Proxy不使getColor拋錯, 長度讀取拋錯者視為無效而用預設', function() {
        for (let key of ['listL', 'listS']) {
            let reads = 0
            let flaky = new Proxy([0.5], {
                get(t, k, r) {
                    if (k === 'length') {
                        reads++
                        return reads === 1 ? 1 : 0
                    }
                    return Reflect.get(t, k, r)
                },
            })
            assert.strictEqual(getColor(3, { [key]: flaky }), ref(3, { [key]: [0.5] }), key)
            assert.strictEqual(reads, 1, `${key}: length只讀一次`)
            let boom = new Proxy([0.5], {
                get(t, k, r) {
                    if (k === 'length') {
                        throw new Error(SECRET)
                    }
                    return Reflect.get(t, k, r)
                },
            })
            assert.strictEqual(getColor(3, { [key]: boom }), getColor(3), key)
        }
    })

    it('listL與listS之長度須為非負安全整數: 長度讀得字串、小數、負數、NaN、無限大、超出安全整數者整個用預設, debug時警告一次(不以字串長度逐元素讀入)', function() {
        for (let key of ['listL', 'listS']) {
            for (let badLen of ['1', 1.5, -1, NaN, Infinity, 2 ** 53]) {
                let p = new Proxy([0.75], {
                    get(t, k, r) {
                        return k === 'length' ? badLen : Reflect.get(t, k, r)
                    },
                })
                assert.strictEqual(getColor(3, { [key]: p }), getColor(3), `${key} length=${String(badLen)}`)
                //對照: 同一Proxy若長度為有效之1, 則取其元素0.75(證明上列結果來自長度檢測而非元素)
                let ok = new Proxy([0.75], {
                    get(t, k, r) {
                        return k === 'length' ? 1 : Reflect.get(t, k, r)
                    },
                })
                assert.strictEqual(getColor(3, { [key]: ok }), ref(3, { [key]: [0.75] }), `${key} 對照`)
                assert.notStrictEqual(getColor(3, { [key]: ok }), getColor(3), `${key} 對照須與預設不同`)
            }
            //警告: debug時整個用預設而警告該選項一次
            getOptReader.resetWarned()
            let msgs = []
            let p = new Proxy([0.75], {
                get(t, k, r) {
                    return k === 'length' ? '1' : Reflect.get(t, k, r)
                },
            })
            assert.strictEqual(getColor(3, { [key]: p, debug: true, funLog: (m) => msgs.push(m) }), getColor(3))
            assert.strictEqual(msgs.length, 1, `${key}: 警告一次`)
            assert.ok(msgs[0].includes(key), `${key}: 警告指出選項名`)
        }
    })

    it('只讀自有屬性: 繼承鍵視為未給; opt為非一般物件時全部用預設', function() {
        assert.strictEqual(getColor(1, Object.create({ hueSliceNum: 3, opacity: 0.5 })), getColor(1))
        for (let opt of [undefined, null, [], 'abc', 5]) {
            assert.strictEqual(getColor(1, opt), getColor(1), String(opt))
        }
    })

    it('不輸出console(含無效輸入)', function() {
        let logs = []
        let ori = {}
        for (let k of ['log', 'warn', 'error', 'info', 'debug']) {
            ori[k] = console[k]
            console[k] = (...a) => logs.push([k, ...a])
        }
        try {
            getColor(1, { hueSliceNum: SECRET, opacity: SECRET, listL: SECRET, listS: [SECRET] })
            assert.throws(() => getColor(SECRET))
        }
        finally {
            for (let k of Object.keys(ori)) {
                console[k] = ori[k]
            }
        }
        assert.deepStrictEqual(logs, [])
    })

})
