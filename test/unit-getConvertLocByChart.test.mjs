import assert from 'assert'
import getConvertLocByChart from '../src/getConvertLocByChart.mjs'


//繪圖區100x100、兩軸範圍[1,2]之圖物件替身
let chart = { plotLeft: 0, plotTop: 0, plotWidth: 100, plotHeight: 100, xAxis: [{ min: 1, max: 2 }], yAxis: [{ min: 1, max: 2 }] }


//opt.cvLim為使用端轉換座標範圍之函數; 非函數者略過, 沿用圖之軸範圍
describe('unit-getConvertLocByChart', function() {

    it('cvLim為函數時以圖之軸範圍呼叫之, 並以其回傳之範圍換算座標', function() {
        let got = null
        let cvLim = (lims) => {
            got = lims
            return { xLimMin: 0, xLimMax: 10, yLimMin: 0, yLimMax: 10 }
        }
        let r = getConvertLocByChart(chart, { cvLim })
        assert.deepStrictEqual(got, { xLimMin: 1, xLimMax: 2, yLimMin: 1, yLimMax: 2 })
        assert.deepStrictEqual(r.cvp([5, 5]), [50, 50])
    })

    it('cvLim未給或非函數時沿用圖之軸範圍', function() {
        for (let cvLim of [undefined, null, 'abc', { a: 1 }, 123]) {
            let r = getConvertLocByChart(chart, { cvLim })
            assert.deepStrictEqual(r.lims, { xLimMin: 1, xLimMax: 2, yLimMin: 1, yLimMax: 2 })
            assert.deepStrictEqual(r.cvp([1.5, 1.5]), [50, 50])
        }
    })

})
