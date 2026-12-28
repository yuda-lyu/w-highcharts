import assert from 'assert/strict'
import getStrokeDasharrayFromLineStyle from '../src/getStrokeDasharrayFromLineStyle.mjs'
import getStrokeFromLineStyle from '../src/getStrokeFromLineStyle.mjs'
import getLineStyle from '../src/getLineStyle.mjs'
import addLineByChart from '../src/addLineByChart.mjs'
import { fakeChart, attrOf } from './tools/fakeChart.mjs'


//spec(帳本R15): 線型名稱同Highcharts之dashStyle共11種, 虛線樣式與Highcharts於線寬1時所畫者相同
//下列期望值取自Highcharts 11.4.8實際畫出之stroke-dasharray(非取自本套件之輸出)
let DASH = {
    'Solid': '',
    'ShortDash': '3,1',
    'ShortDot': '1,1',
    'ShortDashDot': '3,1,1,1',
    'ShortDashDotDot': '3,1,1,1,1,1',
    'Dot': '1,3',
    'Dash': '4,3',
    'LongDash': '8,3',
    'DashDot': '4,3,1,3',
    'LongDashDot': '8,3,1,3',
    'LongDashDotDot': '8,3,1,3,1,3',
}


describe('unit-getStroke: 線型轉為虛線樣式', function() {

    for (let [name, sd] of Object.entries(DASH)) {
        it(`${name}: 虛線樣式為${sd === '' ? '空字串(實線)' : sd}, 不分大小寫`, function() {
            for (let v of [name, name.toLowerCase(), name.toUpperCase()]) {
                assert.equal(getStrokeDasharrayFromLineStyle(v), sd, v)
                assert.deepEqual(getStrokeFromLineStyle(v), sd === '' ? {} : { 'stroke-dasharray': sd }, v)
            }
        })
    }

    it('getLineStyle所回之每一種線型, 除Solid外皆有虛線樣式且各不相同(不靜默畫成實線)', function() {
        let seen = new Set()
        for (let i = 0; i < 7; i++) {
            let name = getLineStyle(i)
            let sd = getStrokeDasharrayFromLineStyle(name)
            assert.equal(sd === '', name === 'Solid', name)
            seen.add(sd)
        }
        assert.equal(seen.size, 7)
    })

    it('addLineByChart: lineStyle為DashDot者畫出點劃線', function() {
        let c = fakeChart()
        addLineByChart(c, [0, 0], [10, 0], { lineStyle: 'DashDot' })
        assert.equal(attrOf(c, 'path')['stroke-dasharray'], '4,3,1,3')
    })

    it('不認得之名稱、未給、非字串者為空字串(實線)', function() {
        for (let v of ['abc', '', undefined, null, 5, {}, []]) {
            assert.equal(getStrokeDasharrayFromLineStyle(v), '', String(v))
            assert.deepEqual(getStrokeFromLineStyle(v), {}, String(v))
        }
    })

})
