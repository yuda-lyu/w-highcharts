import assert from 'assert'
import path from 'path'
import { spawnSync } from 'child_process'
import { mock } from 'node:test'
import renderTimeTick from '../src/renderTimeTick.mjs'


//ms, 以本機時間之年月日時分秒毫秒建立毫秒時間戳(年份0~99不得被對映為19xx, 故用setFullYear)
let ms = (y, m, d, h = 0, mi = 0, s = 0, l = 0) => {
    let t = new Date(2000, 0, 1)
    t.setFullYear(y, m - 1, d)
    t.setHours(h, mi, s, l)
    return t.getTime()
}


//spec(renderTimeTick之JSDoc): value為毫秒時間戳, 可用標記為%Y %m %d %H %M %S %L
let FMT = '%Y-%m-%d %H:%M:%S.%L'
let render = (value, format = FMT) => renderTimeTick({ value }, { format })


describe('unit-renderTimeTick', function() {

    it('各標記取本機時間之年月日時分秒毫秒, 月日時分秒補2位、毫秒補3位', function() {
        assert.strictEqual(render(ms(2019, 1, 2, 3, 4, 5, 7)), '2019-01-02 03:04:05.007')
        assert.strictEqual(render(ms(2019, 11, 12, 13, 14, 15, 160)), '2019-11-12 13:14:15.160')
        assert.strictEqual(render(ms(2019, 1, 2, 0, 0, 0, 0)), '2019-01-02 00:00:00.000')
    })

    it('同一標記出現多次者全部替換, 非標記文字原樣保留', function() {
        let value = ms(2019, 3, 4, 5, 6, 7, 8)
        assert.strictEqual(render(value, '%Y%Y|%m%m|%d%d|%H%H|%M%M|%S%S|%L%L'), '20192019|0303|0404|0505|0606|0707|008008')
        assert.strictEqual(render(value, '%y<br/>%m/%d x%'), '%y<br/>03/04 x%')
    })

    it('閏年: 2/28之次一毫秒於閏年為2/29, 於非閏年(含1900、2100)為3/1', function() {
        //閏年
        for (let y of [2020, 2000, 2400]) {
            assert.strictEqual(render(ms(y, 2, 28, 23, 59, 59, 999)), `${y}-02-28 23:59:59.999`)
            assert.strictEqual(render(ms(y, 2, 28, 23, 59, 59, 999) + 1), `${y}-02-29 00:00:00.000`)
        }
        //非閏年
        for (let y of [2019, 1900, 2100]) {
            assert.strictEqual(render(ms(y, 2, 28, 23, 59, 59, 999) + 1), `${y}-03-01 00:00:00.000`)
        }
    })

    it('跨月與跨年: 前一毫秒與次一毫秒分屬兩個月或兩年', function() {
        assert.strictEqual(render(ms(2019, 4, 30, 23, 59, 59, 999)), '2019-04-30 23:59:59.999')
        assert.strictEqual(render(ms(2019, 4, 30, 23, 59, 59, 999) + 1), '2019-05-01 00:00:00.000')
        assert.strictEqual(render(ms(2019, 12, 31, 23, 59, 59, 999)), '2019-12-31 23:59:59.999')
        assert.strictEqual(render(ms(2019, 12, 31, 23, 59, 59, 999) + 1), '2020-01-01 00:00:00.000')
    })

    it('年份0050不被對映為1950(年份不補零)', function() {
        assert.strictEqual(render(ms(50, 3, 4, 5, 6, 7, 8)), '50-03-04 05:06:07.008')
        assert.strictEqual(render(ms(99, 12, 31)), '99-12-31 00:00:00.000')
    })

    it('opt.format為非空字串者採用, 未給或無效者改用v.dateTimeLabelFormat', function() {
        let v = { value: ms(2019, 3, 4, 5, 6), dateTimeLabelFormat: '%m/%d %H:%M' }
        assert.strictEqual(renderTimeTick(v), '03/04 05:06')
        assert.strictEqual(renderTimeTick(v, {}), '03/04 05:06')
        assert.strictEqual(renderTimeTick(v, { format: '' }), '03/04 05:06')
        assert.strictEqual(renderTimeTick(v, { format: 123 }), '03/04 05:06')
        assert.strictEqual(renderTimeTick(v, { format: '%Y' }), '2019')
    })

    it('useRenderTimeFirstTickToDay且v.isFirst時渲染為年與日期, 其餘照格式', function() {
        let value = ms(2019, 3, 4, 5, 6)
        let opt = { format: '%H:%M', useRenderTimeFirstTickToDay: true }
        assert.strictEqual(renderTimeTick({ value, isFirst: true }, opt), '2019<br/>03/04')
        assert.strictEqual(renderTimeTick({ value, isFirst: false }, opt), '05:06')
        assert.strictEqual(renderTimeTick({ value }, opt), '05:06')
        //預設false, 非布林值視為false
        assert.strictEqual(renderTimeTick({ value, isFirst: true }, { format: '%H:%M' }), '05:06')
        assert.strictEqual(renderTimeTick({ value, isFirst: true }, { format: '%H:%M', useRenderTimeFirstTickToDay: 'true' }), '05:06')
    })

    it('value無法解析(null、非日期字串、NaN)時不拋錯, 年份為空字串、其餘各欄為0補位(現行行為, 保持)', function() {
        for (let value of [null, 'abc', NaN]) {
            assert.strictEqual(render(value, '%Y|%m|%d|%H|%M|%S|%L'), '|00|00|00|00|00|000')
        }
    })

    it('value未給(undefined)時以目前時間渲染(現行行為, 保持)', function() {
        mock.timers.enable({ apis: ['Date'], now: ms(2021, 7, 8, 9, 10, 11, 12) })
        try {
            assert.strictEqual(render(undefined), '2021-07-08 09:10:11.012')
        }
        finally {
            mock.timers.reset()
        }
    })

    //spec: 時間軸採本機時間(getDefOpt之global.useUTC=false), 故同一毫秒時間戳於不同時區渲染為該時區之牆鐘時間
    describe('多時區(子行程以env.TZ指定)', function() {

        let runner = path.resolve('test', 'tools', 'renderTimeTickTzRunner.mjs')

        let mss = [
            Date.UTC(2019, 11, 31, 23, 30, 45, 7), //跨年
            Date.UTC(2020, 1, 28, 16, 0, 0, 0), //閏日
            Date.UTC(2020, 2, 8, 6, 59, 59, 999), //America/New_York夏令起跳前1毫秒
            Date.UTC(2020, 2, 8, 7, 0, 0, 0), //America/New_York夏令起跳
            Date.UTC(2011, 11, 30, 9, 59, 59, 999), //Pacific/Apia整日跳過之前1毫秒
            Date.UTC(2011, 11, 30, 10, 0, 0, 0), //Pacific/Apia整日跳過之後
            Date.UTC(2020, 10, 1, 5, 59, 59, 999), //America/New_York夏令回撥前1毫秒
            Date.UTC(2020, 10, 1, 6, 0, 0, 0), //America/New_York夏令回撥(牆鐘時間回到01:00)
            0, //epoch, 時間戳0為有效值
            -1, //epoch前1毫秒, 負值為有效值
        ]

        //zone => [各時刻之getTimezoneOffset(), 各時刻之期望牆鐘時間]
        let cases = {
            'UTC': [
                [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                [
                    '2019-12-31 23:30:45.007',
                    '2020-02-28 16:00:00.000',
                    '2020-03-08 06:59:59.999',
                    '2020-03-08 07:00:00.000',
                    '2011-12-30 09:59:59.999',
                    '2011-12-30 10:00:00.000',
                    '2020-11-01 05:59:59.999',
                    '2020-11-01 06:00:00.000',
                    '1970-01-01 00:00:00.000',
                    '1969-12-31 23:59:59.999',
                ],
            ],
            'Asia/Taipei': [
                [-480, -480, -480, -480, -480, -480, -480, -480, -480, -480],
                [
                    '2020-01-01 07:30:45.007',
                    '2020-02-29 00:00:00.000',
                    '2020-03-08 14:59:59.999',
                    '2020-03-08 15:00:00.000',
                    '2011-12-30 17:59:59.999',
                    '2011-12-30 18:00:00.000',
                    '2020-11-01 13:59:59.999',
                    '2020-11-01 14:00:00.000',
                    '1970-01-01 08:00:00.000',
                    '1970-01-01 07:59:59.999',
                ],
            ],
            'America/New_York': [
                [300, 300, 300, 240, 300, 300, 240, 300, 300, 300],
                [
                    '2019-12-31 18:30:45.007',
                    '2020-02-28 11:00:00.000',
                    '2020-03-08 01:59:59.999',
                    '2020-03-08 03:00:00.000',
                    '2011-12-30 04:59:59.999',
                    '2011-12-30 05:00:00.000',
                    '2020-11-01 01:59:59.999',
                    '2020-11-01 01:00:00.000',
                    '1969-12-31 19:00:00.000',
                    '1969-12-31 18:59:59.999',
                ],
            ],
            'Asia/Kolkata': [
                [-330, -330, -330, -330, -330, -330, -330, -330, -330, -330],
                [
                    '2020-01-01 05:00:45.007',
                    '2020-02-28 21:30:00.000',
                    '2020-03-08 12:29:59.999',
                    '2020-03-08 12:30:00.000',
                    '2011-12-30 15:29:59.999',
                    '2011-12-30 15:30:00.000',
                    '2020-11-01 11:29:59.999',
                    '2020-11-01 11:30:00.000',
                    '1970-01-01 05:30:00.000',
                    '1970-01-01 05:29:59.999',
                ],
            ],
            'Pacific/Apia': [
                [-840, -840, -840, -840, 600, -840, -840, -840, 660, 660],
                [
                    '2020-01-01 13:30:45.007',
                    '2020-02-29 06:00:00.000',
                    '2020-03-08 20:59:59.999',
                    '2020-03-08 21:00:00.000',
                    '2011-12-29 23:59:59.999',
                    '2011-12-31 00:00:00.000',
                    '2020-11-01 19:59:59.999',
                    '2020-11-01 20:00:00.000',
                    '1969-12-31 13:00:00.000',
                    '1969-12-31 12:59:59.999',
                ],
            ],
        }

        for (let [zone, [offsets, expected]] of Object.entries(cases)) {
            it(zone, function() {
                let r = spawnSync(process.execPath, [runner, JSON.stringify({ format: FMT, mss })], {
                    env: { ...process.env, TZ: zone },
                    encoding: 'utf8',
                    windowsHide: true,
                    timeout: 60000,
                })
                assert.strictEqual(r.status, 0, r.stderr)
                let got = JSON.parse(r.stdout)
                //時區確已生效
                assert.deepStrictEqual(got.offsets, offsets)
                assert.deepStrictEqual(got.results, expected)
            })
        }

    })

})
