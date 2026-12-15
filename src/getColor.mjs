import getOptReader from 'wsemi/src/getOptReader.mjs'
import oc from 'wsemi/src/color.mjs'
import iseint from 'wsemi/src/iseint.mjs'
import isenum from 'wsemi/src/isenum.mjs'
import { isArr, lenOf, at } from './_readPair.mjs'


//toUnit, 0~1之有限數字(含數字字串)轉為數值, 否則回傳null
function toUnit(v) {
    return isenum(v, { min: 0, max: 1 }) === true ? Number(v) : null
}


/**
 * 取得第i個顏色字串
 *
 * 色表依listL(最外層)、listS、色相(最內層)之次序展開，第i個顏色為色表之第(i除以表長之餘數)個，直接算出，不建整張色表
 *
 * @param {Number|String} i 輸入顏色序號，須為非負整數(字串型數字可)，超過色表長度者循環，無效即拋錯(固定詞彙，不含輸入值)
 * @param {Object} [opt={}] 輸入設定物件，只讀其自有屬性，非一般物件時全用預設
 * @param {Array} [opt.listL=[0.35, 0.7]] 輸入亮度陣列，須為非空陣列且各元素為0至1之有限數字(字串型數字可)，否則整個用預設，預設[0.35, 0.7]
 * @param {Array} [opt.listS=[0.9, 0.5, 0.2]] 輸入飽和度陣列，須為非空陣列且各元素為0至1之有限數字(字串型數字可)，否則整個用預設，預設[0.9, 0.5, 0.2]
 * @param {Number} [opt.opacity=1] 輸入透明度數字，須為0至1之數字，超出範圍用預設(不夾)，預設1
 * @param {Number} [opt.hueSliceNum=5] 輸入色相切分數整數，須為1至360之整數，超出範圍用預設，預設5
 * @returns {String} 回傳rgba顏色字串
 */
function getColor(i, opt = {}) {

    //i
    if (iseint(i, { min: 0 }) !== true) {
        throw new Error('invalid i: must be a non-negative integer')
    }
    let k = Number(typeof i === 'string' ? i.trim() : i)
    if (k === 0) {
        k = 0 //-0
    }

    //rd
    let rd = getOptReader('w-highcharts getColor', opt)

    //snap, 檢測當下之副本(檢測後陣列被改寫、元素為存取器或經Proxy者, 其後只用副本)
    let snap = {}
    let chkList = (key) => {
        return (v) => {
            //長度只讀一次(防長度每次讀取回不同值之Proxy), 元素各讀一次
            let len = isArr(v) ? lenOf(v) : -1
            if (len <= 0) {
                return false
            }
            let a = []
            for (let j = 0; j < len; j++) {
                let n = toUnit(at(v, j))
                if (n === null) {
                    return false
                }
                a.push(n)
            }
            snap[key] = a
            return true
        }
    }

    //listL
    let listL = [0.35, 0.7]
    if (rd('listL', null, chkList('listL'), 'a non-empty array of numbers from 0 to 1', '[0.35, 0.7]') !== null) {
        listL = snap.listL
    }

    //listS
    let listS = [0.9, 0.5, 0.2]
    if (rd('listS', null, chkList('listS'), 'a non-empty array of numbers from 0 to 1', '[0.9, 0.5, 0.2]') !== null) {
        listS = snap.listS
    }

    //opacity
    let opacity = rd.num('opacity', 1, { min: 0, max: 1 }, 'a number from 0 to 1')

    //hueSliceNum
    let hueSliceNum = rd.int('hueSliceNum', 5, { min: 1, max: 360 }, 'an integer from 1 to 360')

    //n, 色表長度(listL x listS x 色相), j為第i個顏色於色表之位置
    let n = listL.length * listS.length * hueSliceNum
    let j = k % n

    //色表依listL、listS、色相之次序展開(色相為最內層)
    let ih = j % hueSliceNum
    let is = Math.floor(j / hueSliceNum) % listS.length
    let il = Math.floor(j / (hueSliceNum * listS.length))

    return oc.toRgbaString({
        h: (360 * ih / hueSliceNum),
        s: listS[is],
        l: listL[il],
        a: opacity,
    })
}


export default getColor
