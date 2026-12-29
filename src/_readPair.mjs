import isenum from 'wsemi/src/isenum.mjs'
import iseint from 'wsemi/src/iseint.mjs'


//內部模組(不匯出至套件進入點): 一般參數(座標、尺寸、半徑、點列、序號)之讀取與檢測, 無效即拋固定詞彙之錯誤
//訊息格式為'invalid <參數名>: must be <說明>', 參數名與說明皆為程式常數, 不含輸入值(不回顯輸入)


let hasOwn = Object.prototype.hasOwnProperty


//MSG_NUM與MSG_NONNEG, 數值分量之說明
let MSG_NUM = 'a valid number'
let MSG_NONNEG = 'a non-negative number'
let MSG_OBJ = 'an object or an array'


//fail, 拋出固定詞彙之錯誤
function fail(name, desc) {
    throw new Error(`invalid ${name}: must be ${desc}`)
}


//isArr, 是否為陣列(已撤銷之Proxy等讀取即拋錯者視為否)
function isArr(v) {
    try {
        return Array.isArray(v)
    }
    catch (err) {
        return false
    }
}


//isTyped, 是否為型別陣列(DataView不算)
function isTyped(v) {
    try {
        return ArrayBuffer.isView(v) && !(v instanceof DataView)
    }
    catch (err) {
        return false
    }
}


//isArrLike, 是否為陣列或型別陣列
function isArrLike(v) {
    return isArr(v) || isTyped(v)
}


//at, 取陣列(或型別陣列)之第k個元素(讀取拋錯者回傳undefined)
function at(a, k) {
    try {
        return a[k]
    }
    catch (err) {
        return undefined
    }
}


//lenOf, 取陣列(或型別陣列)之長度快照(讀取拋錯或非非負整數者回傳-1), 呼叫端只讀一次, 不重複讀取length(防Proxy等每次讀取回不同值)
function lenOf(a) {
    try {
        let n = a.length
        return (Number.isSafeInteger(n) && n >= 0) ? n : -1
    }
    catch (err) {
        return -1
    }
}


//toNum, 有限數字(含數字字串, 以isenum判定)轉為數值(-0轉為0), 否則回傳null
function toNum(v) {
    let ok = false
    try {
        ok = isenum(v) === true
    }
    catch (err) {
        ok = false
    }
    if (!ok) {
        return null
    }
    let n = Number(v)
    if (!Number.isFinite(n)) {
        return null
    }
    return n === 0 ? 0 : n
}


//readUnitList, 取非空且各元素皆為0~1有限數字(含數字字串)之陣列之副本(各元素轉為數值), 否則回傳null; 長度與各元素各只讀一次, 遇無效元素即停
function readUnitList(v) {
    let n = isArr(v) ? lenOf(v) : -1
    if (n <= 0) {
        return null
    }
    let out = []
    for (let k = 0; k < n; k++) {
        let x = at(v, k)
        if (isenum(x, { min: 0, max: 1 }) !== true) {
            return null
        }
        out.push(Number(x))
    }
    return out
}


//readOwn, 讀物件之一個自有屬性: 回傳{ has, v }, has為是否有此自有鍵(含值為undefined者), 讀取拋錯(已撤銷之Proxy、getter拋錯)時v為undefined
//先以hasOwnProperty確認有無自有鍵(只確認、不取值), 有才以一般屬性讀取取值一次(故Proxy之get攔截與getter皆與一般讀取相同, 不取描述符之底層值)
//無法確認有無自有鍵者(確認時拋錯)視為有該鍵而值未定, 不視為沒有該鍵(否則優先鍵之讀取失敗會被後備索引蓋過)
function readOwn(o, key) {
    let has
    try {
        has = hasOwn.call(o, key)
    }
    catch (err) {
        return { has: true, v: undefined }
    }
    if (!has) {
        return { has: false, v: undefined }
    }
    try {
        return { has: true, v: o[key] }
    }
    catch (err) {
        return { has: true, v: undefined }
    }
}


//pickOwn, 取分量: 有自有鍵kn(如x、w)即用其值(值無效不退回索引), 否則取自有索引idx; 不以||取值, 故0、-0、'0'皆為合法值
function pickOwn(o, kn, idx) {
    let r = readOwn(o, kn)
    if (r.has) {
        return r.v
    }
    return readOwn(o, String(idx)).v
}


//readPair, 讀[分量1, 分量2]: 非物件(含null)或陣列即拋錯, 分量依序檢測(先分量1)
function readPair(p, name, keys, nonNeg) {
    if (typeof p !== 'object' || p === null) {
        fail(name, MSG_OBJ)
    }
    let out = []
    for (let i = 0; i < 2; i++) {
        let n = toNum(pickOwn(p, keys[i], i))
        if (n === null || (nonNeg && n < 0)) {
            fail(`${name}.${keys[i]}`, nonNeg ? MSG_NONNEG : MSG_NUM)
        }
        out.push(n)
    }
    return out
}


/**
 * 讀取座標[x, y](內部用)
 *
 * @param {Object|Array} p 輸入座標，為{ x, y }物件或[x, y]陣列，有自有鍵x(y)即用之，否則取索引0(1)；各分量須為有限數字(字串型數字可)
 * @param {String} name 輸入參數名(程式常數)，用於錯誤訊息
 * @returns {Array} 回傳[x, y]數值陣列
 */
function readPoint(p, name) {
    return readPair(p, name, ['x', 'y'], false)
}


/**
 * 讀取尺寸[w, h](內部用)
 *
 * @param {Object|Array} size 輸入尺寸，為{ w, h }物件或[w, h]陣列，有自有鍵w(h)即用之，否則取索引0(1)；各分量須為不小於0之有限數字(字串型數字可)
 * @param {String} name 輸入參數名(程式常數)，用於錯誤訊息
 * @returns {Array} 回傳[w, h]數值陣列
 */
function readSize(size, name) {
    return readPair(size, name, ['w', 'h'], true)
}


/**
 * 讀取非負純量(內部用，如圓之半徑)
 *
 * @param {Number|String} v 輸入值，須為不小於0之有限數字(字串型數字可)
 * @param {String} name 輸入參數名(程式常數)，用於錯誤訊息
 * @returns {Number} 回傳數值
 */
function readNonNeg(v, name) {
    let n = toNum(v)
    if (n === null || n < 0) {
        fail(name, MSG_NONNEG)
    }
    return n
}


/**
 * 讀取序號(內部用，getColor、getMarker、getLineStyle與getLineSetting共用)
 *
 * @param {Number|String} v 輸入值，須為非負整數(字串型數字可)
 * @param {String} name 輸入參數名(程式常數)，用於錯誤訊息
 * @returns {Number} 回傳數值(-0轉為0)
 */
function readIndex(v, name) {
    if (iseint(v, { min: 0 }) !== true) {
        fail(name, 'a non-negative integer')
    }
    let n = Number(v)
    return n === 0 ? 0 : n
}


/**
 * 讀取點列[[x, y], ...](內部用)
 *
 * @param {Array} ps 輸入點列，須為陣列，各點同readPoint
 * @param {String} name 輸入參數名(程式常數)，用於錯誤訊息，各點之參數名為`${name}[索引]`
 * @returns {Array} 回傳數值座標陣列
 */
function readPoints(ps, name) {
    if (!isArr(ps)) {
        fail(name, 'an array')
    }
    let n = lenOf(ps)
    if (n < 0) {
        fail(name, 'an array')
    }
    let out = []
    for (let i = 0; i < n; i++) {
        out.push(readPoint(at(ps, i), `${name}[${i}]`))
    }
    return out
}


/**
 * 檢測由輸入組合出之座標皆為有限數字(內部用)，避免各自有效之輸入相加後溢位為無限大
 *
 * @param {String} name 輸入參數名組合(程式常數)，用於錯誤訊息
 * @param {Array} vs 輸入組合出之數值陣列
 */
function chkFinite(name, vs) {
    for (let v of vs) {
        if (!Number.isFinite(v)) {
            throw new Error(`invalid ${name}: must produce finite coordinates`)
        }
    }
}


export { readPoint, readSize, readNonNeg, readIndex, readPoints, chkFinite, isArr, isTyped, isArrLike, at, lenOf, toNum, readUnitList }
