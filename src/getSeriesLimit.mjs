import arrMax from 'wsemi/src/arrMax.mjs'
import arrMin from 'wsemi/src/arrMin.mjs'
import isenum from 'wsemi/src/isenum.mjs'
import isestr from 'wsemi/src/isestr.mjs'
import { isArr, isTyped, lenOf, at } from './_readPair.mjs'


//safe, 執行f, 讀取拋錯(已撤銷之Proxy、getter拋錯)者回傳def
function safe(f, def) {
    try {
        return f()
    }
    catch (err) {
        return def
    }
}


//toNumOr, 有效數字(isenum, 含數字字串)轉為數值, 否則回傳def
function toNumOr(v, def) {
    return safe(() => (isenum(v) === true ? Number(v) : def), def)
}


//limOf, 候選值陣列之極值: 無有效數字(含空陣列)時回傳null(arrMax與arrMin於此情形會拋錯), -0正規化為0
function limOf(vs) {
    if (vs.length === 0) {
        return null
    }
    try {
        let a = arrMin(vs)
        let b = arrMax(vs)
        return { min: a === 0 ? 0 : a, max: b === 0 ? 0 : b }
    }
    catch (err) {
        return null
    }
}


/**
 * 取得數列資料之x與y範圍
 *
 * 沒有有效值之數列不參與合併(不以0參與)，x與y各自合併；某軸全部數列皆無有效值才回0。有效值以isenum判定(有限數字或數字字串，不收無限大與'0x10')。
 * data元素為數字或數字字串者，y為該值、x為pointStart+n*pointInterval，n為該元素之前未給x之元素個數(同Highcharts，不參與者亦計；pointStart與pointInterval無效或未給時取Highcharts預設0與1)；
 * 物件或陣列元素未給x(undefined或null)者x同樣推算，給了x而無效者x不參與；缺值元素(null、undefined、非有限數字)之x亦依序推算；非數字之字串與布林元素不參與；
 * 陣列(含型別陣列)元素依Highcharts之點寫法：[y]單值者為y(x推算)，[name, y]首值為非數字字串者為名稱(x推算)，其餘為[x, y]；
 * 數列之relativeXValue為真者，給定之x為相對值，換算同Highcharts：pointStart+(n+x)*pointInterval，未給x者不變；
 * 數列設有pointIntervalUnit者不推算x(其給定之有效x仍參與，惟relativeXValue為真者之x須依曆法換算，不參與)；
 * 不支援數列之keys(陣列元素一律依上述點寫法讀取)；visible為false之數列照計，要排除者由使用端先濾除
 *
 * @param {Array} ltseries 輸入數列陣列，各數列為含data(陣列或型別陣列)之物件，data之元素可為數字、數字字串、[y]、[x, y]、[name, y]陣列或{ x, y }物件
 * @returns {Object} 回傳範圍物件，含xLimMin、xLimMax、yLimMin、yLimMax
 */
function getSeriesLimit(ltseries) {

    //check
    if (!isArr(ltseries)) {
        throw new Error('invalid ltseries: must be an array')
    }
    let ns = lenOf(ltseries)
    if (ns < 0) {
        throw new Error('invalid ltseries: must be an array')
    }

    //list, 數列快照(長度與各元素皆只讀一次, 不因讀取回不同值而前後不一致, 亦不經迭代器)
    let list = []
    for (let k = 0; k < ns; k++) {
        let s = at(ltseries, k)
        if (typeof s !== 'object' || s === null || isArr(s)) {
            throw new Error(`invalid ltseries[${k}]: must be an object`)
        }
        list.push(s)
    }

    //xs, ys, 候選值(arrMin與arrMax只取其中之有效數字)
    let xs = []
    let ys = []

    //各數列
    for (let serie of list) {

        //data
        let data = safe(() => serie.data, undefined)
        if (!isArr(data) && !isTyped(data)) {
            continue
        }

        //pointStart, pointInterval, 無效或未給時依Highcharts預設0與1
        let pointStart = toNumOr(safe(() => serie.pointStart, undefined), 0)
        let pointInterval = toNumOr(safe(() => serie.pointInterval, undefined), 1)

        //設有pointIntervalUnit者x不推算
        let useDerivedX = !isestr(safe(() => serie.pointIntervalUnit, undefined))

        //relative, 給定之x是否為相對值(真值皆是, 同Highcharts); nx, 之前未給x之元素個數(無效而不參與者亦計, 同Highcharts)
        let relative = !!safe(() => serie.relativeXValue, false)
        let nx = 0

        //各元素, 長度只讀一次, 長度無效或元素讀取拋錯者不參與
        let n = lenOf(data)
        for (let i = 0; i < n; i++) {
            let v
            try {
                v = data[i]
            }
            catch (err) {
                nx++
                continue
            }

            //xv, yv, 給了者為非undefined且非null
            let xv
            let yv
            if (typeof v === 'number' || (typeof v === 'string' && toNumOr(v, null) !== null)) {
                //數字元素(含有效之數字字串, 與{y}、[y]之y同以isenum判定): y為該值, x走推算
                yv = v
            }
            else if (v === null || v === undefined) {
                //缺值元素: 無y, x仍依序推算
            }
            else if (typeof v === 'object') {
                let ok = safe(() => {
                    if (isArr(v) || isTyped(v)) {
                        //陣列(含型別陣列)元素依Highcharts之點寫法: [y]為單值(x推算), [name, y]首值為非數字字串者為名稱(x推算), 其餘[x, y]
                        let m = lenOf(v)
                        if (m < 0) {
                            return false
                        }
                        let v0 = m > 0 ? v[0] : undefined
                        if (m <= 1) {
                            yv = v0
                        }
                        else if (typeof v0 === 'string' && toNumOr(v0, null) === null) {
                            yv = v[1]
                        }
                        else {
                            xv = v0
                            yv = v[1]
                        }
                    }
                    else {
                        xv = v.x
                        yv = v.y
                    }
                    return true
                }, false)
                if (!ok) {
                    nx++
                    continue
                }
            }
            else {
                //字串、布林等不參與
                nx++
                continue
            }

            //x, k為推算x用之間隔個數, null者不推算(給定之x直接採用)
            let given = xv !== undefined && xv !== null
            let k = null
            if (!given) {
                k = nx
                nx++
            }
            else if (relative) {
                k = toNumOr(xv, NaN) + nx
            }
            if (k === null) {
                xs.push(xv)
            }
            else if (useDerivedX) {
                //推算x, 乘積溢位而和可表示者(如-1e308+2*1e308)改以折半後再相加, 最終x本身溢位者仍為非有限而不參與
                let dx = pointStart + k * pointInterval
                if (!Number.isFinite(dx)) {
                    dx = (pointStart / 2 + k * (pointInterval / 2)) * 2
                }
                xs.push(dx)
            }

            //y
            if (yv !== undefined && yv !== null) {
                ys.push(yv)
            }
        }

    }

    //limOf
    let xl = limOf(xs)
    let yl = limOf(ys)

    return {
        xLimMin: xl === null ? 0 : xl.min,
        xLimMax: xl === null ? 0 : xl.max,
        yLimMin: yl === null ? 0 : yl.min,
        yLimMax: yl === null ? 0 : yl.max,
    }
}


export default getSeriesLimit
