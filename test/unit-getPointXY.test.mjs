import assert from 'assert'
import getPointXY from '../src/getPointXY.mjs'
import getSizeWH from '../src/getSizeWH.mjs'


//spec(裁示1): 座標與尺寸為一般參數, 各分量須為有限數字(字串型數字可); 尺寸另須>=0; 無效即拋固定詞彙之錯誤並指出是哪個分量, 不回顯輸入值
//取值規則: 有自有鍵x(w)即用之, 否則取索引0; 不以||取值, 故0、-0、'0'、[0,0]皆為合法值
let SECRET = 'SECRET-12345'


//throwsMsg, 斷言拋出之錯誤訊息逐字等於msg, 且不含任何輸入值
let throwsMsg = (f, msg) => {
    assert.throws(f, (err) => {
        assert.ok(err instanceof Error, '須為Error')
        assert.strictEqual(err.message, msg)
        assert.ok(!err.message.includes(SECRET), '訊息不得回顯輸入值')
        return true
    })
}


describe('unit-getPointXY', function() {

    it('0、-0、\'0\'、[0,0]皆為合法座標, 不被當成缺值(-0正規化為+0)', function() {
        assert.deepStrictEqual(getPointXY({ x: 0, y: 5 }), [0, 5])
        assert.deepStrictEqual(getPointXY([0, 5]), [0, 5])
        assert.deepStrictEqual(getPointXY({ x: 0, y: 0 }), [0, 0])
        assert.deepStrictEqual(getPointXY([0, 0]), [0, 0])
        assert.deepStrictEqual(getPointXY({ x: '0', y: '0' }), [0, 0])
        assert.deepStrictEqual(getPointXY(['0', '0']), [0, 0])
        let r = getPointXY({ x: -0, y: -0 })
        assert.ok(Object.is(r[0], 0) && Object.is(r[1], 0), '-0正規化為+0')
        r = getPointXY([-0, '-0'])
        assert.ok(Object.is(r[0], 0) && Object.is(r[1], 0), '-0正規化為+0')
    })

    it('有自有鍵x(y)即用之, 否則取索引0(1): {x:0, 0:7}取0而非7', function() {
        assert.deepStrictEqual(getPointXY({ x: 0, 0: 7, y: 5 }), [0, 5])
        assert.deepStrictEqual(getPointXY({ x: 3, 0: 7, y: 0, 1: 8 }), [3, 0])
        assert.deepStrictEqual(getPointXY({ 0: 7, 1: 8 }), [7, 8])
        assert.deepStrictEqual(getPointXY({ x: 3, 1: 9 }), [3, 9])
        assert.deepStrictEqual(getPointXY({ 0: 7, y: 4 }), [7, 4])
    })

    it('負數、小數、字串型數字(去頭尾空白、科學記號)取轉換後之數值', function() {
        assert.deepStrictEqual(getPointXY({ x: -5, y: -6.5 }), [-5, -6.5])
        assert.deepStrictEqual(getPointXY([' 5 ', '1e3']), [5, 1000])
        assert.deepStrictEqual(getPointXY({ x: '.5', y: '-2' }), [0.5, -2])
        assert.deepStrictEqual(getPointXY([1.5e300, -1.5e300]), [1.5e300, -1.5e300])
        //實數種類(座標、尺寸)只須為有限數字, 不限安全整數(規格K6只管整數種類): 2**53、2**60與其數字字串皆合法
        assert.deepStrictEqual(getPointXY([2 ** 53, 2 ** 60]), [9007199254740992, 2 ** 60])
        assert.deepStrictEqual(getPointXY(['9007199254740993', '1e300']), [9007199254740992, 1e300])
        assert.deepStrictEqual(getSizeWH([2 ** 53, '1e300']), [9007199254740992, 1e300])
    })

    it('回傳為number型別(字串型數字轉為數值)', function() {
        let r = getPointXY(['3', '4'])
        assert.strictEqual(typeof r[0], 'number')
        assert.strictEqual(typeof r[1], 'number')
    })

    it('p非物件或陣列(未給、null、數字、字串、布林)即拋錯, 不把字串之字元當座標', function() {
        for (let p of [undefined, null, 5, '12', true, () => 1]) {
            throwsMsg(() => getPointXY(p), 'invalid p: must be an object or an array')
        }
    })

    it('x無效即拋錯並指出x(缺值、null、標記字串、NaN、無限大、十六進位、溢位、布林、空字串)', function() {
        for (let x of [undefined, null, '-', 'NP', '', ' ', 'abc', NaN, Infinity, -Infinity, 'Infinity', '0x10', '0b11', '1e400', true, false, {}, [], SECRET]) {
            throwsMsg(() => getPointXY({ x, y: 1 }), 'invalid p.x: must be a valid number')
            throwsMsg(() => getPointXY([x, 1]), 'invalid p.x: must be a valid number')
        }
    })

    it('y無效即拋錯並指出y', function() {
        for (let y of [undefined, null, '-', '', NaN, Infinity, '0x10', true, SECRET]) {
            throwsMsg(() => getPointXY({ x: 1, y }), 'invalid p.y: must be a valid number')
            throwsMsg(() => getPointXY([1, y]), 'invalid p.y: must be a valid number')
        }
    })

    it('有自有鍵x而值無效者不退回索引0(鍵存在即用之); 缺鍵與缺索引皆為缺值', function() {
        throwsMsg(() => getPointXY({ x: null, 0: 7, y: 5 }), 'invalid p.x: must be a valid number')
        throwsMsg(() => getPointXY({ x: undefined, 0: 7, y: 5 }), 'invalid p.x: must be a valid number')
        throwsMsg(() => getPointXY({}), 'invalid p.x: must be a valid number')
        throwsMsg(() => getPointXY([]), 'invalid p.x: must be a valid number')
        throwsMsg(() => getPointXY([1]), 'invalid p.y: must be a valid number')
        throwsMsg(() => getPointXY({ y: 1 }), 'invalid p.x: must be a valid number')
    })

    it('x與y皆無效時先指出x', function() {
        throwsMsg(() => getPointXY({ x: 'a', y: 'b' }), 'invalid p.x: must be a valid number')
    })

    it('不讀繼承鍵之x(自有鍵才算); 讀取拋錯(已撤銷之Proxy、getter拋錯)視為缺值而拋固定詞彙', function() {
        let proto = { x: 9 }
        throwsMsg(() => getPointXY(Object.create(proto)), 'invalid p.x: must be a valid number')
        let { proxy, revoke } = Proxy.revocable({}, {})
        revoke()
        throwsMsg(() => getPointXY(proxy), 'invalid p.x: must be a valid number')
        let g = {
            get x() {
                throw new Error(SECRET)
            },
            y: 1
        }
        throwsMsg(() => getPointXY(g), 'invalid p.x: must be a valid number')
    })

    it('有效之getter(自有存取子屬性)讀一次即用其值; 索引亦同', function() {
        let nx = 0
        let ny = 0
        let g = {
            get x() {
                nx++
                return 5
            },
            get y() {
                ny++
                return '6'
            },
        }
        assert.deepStrictEqual(getPointXY(g), [5, 6])
        assert.strictEqual(nx, 1, 'x之getter只讀一次')
        assert.strictEqual(ny, 1, 'y之getter只讀一次')
        let a = {
            get 0() {
                return 7
            },
            get 1() {
                return 8
            },
        }
        assert.deepStrictEqual(getPointXY(a), [7, 8])
    })

    it('getter拋錯或只有setter者視為該鍵存在而值無效, 不退回索引0(同值無效者不退回索引)', function() {
        let g = {
            get x() {
                throw new Error(SECRET)
            },
            0: 7,
            y: 1,
        }
        throwsMsg(() => getPointXY(g), 'invalid p.x: must be a valid number')
        let s = { 0: 7, y: 1 }
        // eslint-disable-next-line accessor-pairs
        Object.defineProperty(s, 'x', { set() {}, enumerable: true }) //只有setter之存取子屬性
        throwsMsg(() => getPointXY(s), 'invalid p.x: must be a valid number')
    })

    it('取自有鍵之描述符拋錯(Proxy之getOwnPropertyDescriptor)者無法確認有無該鍵, 視為有該鍵而值無效, 不退回索引(座標與尺寸)', function() {
        //trap只對指定鍵拋錯, 目標另有合法之後備索引與另一分量: 若誤當成沒有該鍵即退回索引而得到合法結果
        let boomOn = (target, key) => new Proxy(target, {
            getOwnPropertyDescriptor(t, k) {
                if (k === key) {
                    throw new Error(SECRET)
                }
                return Reflect.getOwnPropertyDescriptor(t, k)
            },
        })
        throwsMsg(() => getPointXY(boomOn({ x: 90, 0: 5, y: 70 }, 'x')), 'invalid p.x: must be a valid number')
        throwsMsg(() => getPointXY(boomOn({ x: 90, y: 70, 1: 6 }, 'y')), 'invalid p.y: must be a valid number')
        throwsMsg(() => getSizeWH(boomOn({ w: 90, 0: 5, h: 70 }, 'w')), 'invalid size.w: must be a non-negative number')
        throwsMsg(() => getSizeWH(boomOn({ w: 90, h: 70, 1: 6 }, 'h')), 'invalid size.h: must be a non-negative number')
        //無該優先鍵時後備索引亦無法確認者(索引之描述符拋錯)同樣為無效
        throwsMsg(() => getPointXY(boomOn([5, 6], '0')), 'invalid p.x: must be a valid number')
        throwsMsg(() => getPointXY(boomOn([5, 6], '1')), 'invalid p.y: must be a valid number')
        //對照: 取描述符不拋錯之同形Proxy照常取值
        assert.deepStrictEqual(getPointXY(boomOn({ x: 90, 0: 5, y: 70 }, 'nokey')), [90, 70])
        assert.deepStrictEqual(getSizeWH(boomOn([5, 6], 'nokey')), [5, 6])
    })

    it('自有鍵存在時以一般屬性讀取取值一次: Proxy之get攔截所提供之值優先於底層值(與一般讀取同), 座標與尺寸', function() {
        let viaGet = (target, map) => new Proxy(target, {
            get(t, k, r) {
                return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : Reflect.get(t, k, r)
            },
        })
        assert.deepStrictEqual(getPointXY(viaGet({ x: 3, y: 4 }, { x: 45 })), [45, 4])
        assert.deepStrictEqual(getPointXY(viaGet({ x: 3, y: 4 }, { y: '7' })), [3, 7])
        assert.deepStrictEqual(getSizeWH(viaGet({ w: 3, h: 4 }, { w: 45 })), [45, 4])
        assert.deepStrictEqual(getSizeWH(viaGet({ w: 3, h: 4 }, { h: '8' })), [3, 8])
        //自有索引同
        assert.deepStrictEqual(getPointXY(viaGet([1, 2], { 0: 9 })), [9, 2])
        assert.deepStrictEqual(getSizeWH(viaGet([1, 2], { 1: 9 })), [1, 9])
        //get攔截回無效值者: 該鍵為自有鍵, 不退回索引
        throwsMsg(() => getPointXY(viaGet({ x: 3, 0: 5, y: 4 }, { x: 'abc' })), 'invalid p.x: must be a valid number')
        //讀取次數: 各分量之值只讀一次
        let n = 0
        let counted = new Proxy({ x: 3, y: 4 }, {
            get(t, k, r) {
                if (k === 'x') {
                    n++
                }
                return Reflect.get(t, k, r)
            },
        })
        assert.deepStrictEqual(getPointXY(counted), [3, 4])
        assert.strictEqual(n, 1, 'x只讀一次')
    })

    it('V24: BigInt、Symbol、包裝物件、含底線或內部空白之字串皆為無效座標(固定詞彙, 不拋原生錯誤)', function() {
        for (let v of [10n, Symbol('s'), Object(5), Object(1n), Object('5'), '1_000', '5 5', '1,000', '１２']) {
            throwsMsg(() => getPointXY({ x: v, y: 1 }), 'invalid p.x: must be a valid number')
            throwsMsg(() => getPointXY([1, v]), 'invalid p.y: must be a valid number')
        }
    })

})


describe('unit-getSizeWH', function() {

    it('0、-0、\'0\'、[0,0]皆為合法尺寸, 不被當成缺值', function() {
        assert.deepStrictEqual(getSizeWH({ w: 0, h: 5 }), [0, 5])
        assert.deepStrictEqual(getSizeWH([0, 5]), [0, 5])
        assert.deepStrictEqual(getSizeWH({ w: 0, h: 0 }), [0, 0])
        assert.deepStrictEqual(getSizeWH([0, 0]), [0, 0])
        assert.deepStrictEqual(getSizeWH(['0', '0']), [0, 0])
        let r = getSizeWH({ w: -0, h: '-0' })
        assert.ok(Object.is(r[0], 0) && Object.is(r[1], 0), '-0正規化為+0')
    })

    it('有自有鍵w(h)即用之, 否則取索引0(1)', function() {
        assert.deepStrictEqual(getSizeWH({ w: 0, 0: 7, h: 5 }), [0, 5])
        assert.deepStrictEqual(getSizeWH({ 0: 7, 1: 8 }), [7, 8])
        assert.deepStrictEqual(getSizeWH({ w: 3, 1: 9 }), [3, 9])
        assert.deepStrictEqual(getSizeWH([' 5 ', '1e2']), [5, 100])
    })

    it('負數即拋錯並指出是w或h', function() {
        throwsMsg(() => getSizeWH([-3, 5]), 'invalid size.w: must be a non-negative number')
        throwsMsg(() => getSizeWH({ w: 3, h: -0.001 }), 'invalid size.h: must be a non-negative number')
        throwsMsg(() => getSizeWH({ w: '-1', h: 1 }), 'invalid size.w: must be a non-negative number')
    })

    it('缺值與無效值即拋錯並指出分量', function() {
        for (let v of [undefined, null, '-', '', NaN, Infinity, '0x10', true, SECRET]) {
            throwsMsg(() => getSizeWH({ w: v, h: 1 }), 'invalid size.w: must be a non-negative number')
            throwsMsg(() => getSizeWH([1, v]), 'invalid size.h: must be a non-negative number')
        }
        throwsMsg(() => getSizeWH({}), 'invalid size.w: must be a non-negative number')
        throwsMsg(() => getSizeWH([5]), 'invalid size.h: must be a non-negative number')
    })

    it('size非物件或陣列即拋錯', function() {
        for (let s of [undefined, null, 5, '12', true]) {
            throwsMsg(() => getSizeWH(s), 'invalid size: must be an object or an array')
        }
    })

    it('V24: BigInt、Symbol、包裝物件、含底線或內部空白之字串皆為無效尺寸(固定詞彙, 不拋原生錯誤)', function() {
        for (let v of [10n, Symbol('s'), Object(5), Object(1n), Object('5'), '1_000', '5 5', '1,000']) {
            throwsMsg(() => getSizeWH({ w: v, h: 1 }), 'invalid size.w: must be a non-negative number')
            throwsMsg(() => getSizeWH([1, v]), 'invalid size.h: must be a non-negative number')
        }
    })

})
