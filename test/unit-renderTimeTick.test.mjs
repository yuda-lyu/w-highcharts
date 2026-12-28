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

    it('v.isFirst須恰為布林true才視為首個刻度(Highcharts所給者為布林); 其他值(含真值)照格式渲染', function() {
        let value = ms(2019, 3, 4, 5, 6)
        let opt = { useRenderTimeFirstTickToDay: true }
        for (let isFirst of ['true', 'false', 1, 0, {}, [], Object(true), null, undefined, '']) {
            assert.strictEqual(renderTimeTick({ value, isFirst, dateTimeLabelFormat: '%H:%M' }, opt), '05:06', `${typeof isFirst} ${String(isFirst)}`)
        }
        assert.strictEqual(renderTimeTick({ value, isFirst: true, dateTimeLabelFormat: '%H:%M' }, opt), '2019<br/>03/04')
    })

    //spec(裁示8): v.value不是有效之毫秒時間戳時回空字串(刻度標籤留白), 不拋錯、不以目前時間或00渲染
    it('v.value不是有效之毫秒時間戳(null、undefined、NaN、無限大、超出Date範圍、非數字)時回空字串', function() {
        let bads = [null, undefined, NaN, Infinity, -Infinity, 8.64e15 + 2, -8.64e15 - 2, 1e300, -1e300, 'abc', '', '1700000000000', '2021-07-08', true, false, {}, [], [1], new Date(0), 10n, Symbol('x')]
        for (let value of bads) {
            assert.strictEqual(render(value, '%Y|%m|%d|%H|%M|%S|%L'), '', String(typeof value))
            assert.strictEqual(render(value), '')
            //未給opt.format而用v.dateTimeLabelFormat、首個刻度改渲染為年與日期時亦同
            assert.strictEqual(renderTimeTick({ value, dateTimeLabelFormat: '%H:%M' }), '')
            assert.strictEqual(renderTimeTick({ value, isFirst: true }, { useRenderTimeFirstTickToDay: true }), '')
        }
    })

    it('value未給(undefined)時不以目前時間渲染(回空字串)', function() {
        mock.timers.enable({ apis: ['Date'], now: ms(2021, 7, 8, 9, 10, 11, 12) })
        try {
            assert.strictEqual(render(undefined), '')
            assert.strictEqual(renderTimeTick({}, { format: FMT }), '')
        }
        finally {
            mock.timers.reset()
        }
    })

    it('有效毫秒時間戳之邊界: 0、-0、負值與Date可表示範圍之兩端皆照常渲染', function() {
        assert.strictEqual(render(0, '%Y-%m-%d'), render(-0, '%Y-%m-%d'))
        assert.notStrictEqual(render(0), '')
        assert.notStrictEqual(render(-1), '')
        assert.strictEqual(render(8.64e15, '%Y'), '275760')
        assert.strictEqual(render(-8.64e15, '%Y'), '-271821')
        assert.strictEqual(render(8.64e15 + 1, '%Y'), '', 'Date可表示之上限為8.64e15')
        //模板含固定文字(超出範圍時dayjs之各欄為NaN, 僅以%Y無法與空字串區分)
        assert.strictEqual(render(8.64e15, 'x%Yx'), 'x275760x')
        assert.strictEqual(render(-8.64e15, 'x%Yx'), 'x-271821x')
        assert.strictEqual(render(8.64e15 + 1, 'x%Yx'), '', '正向越界1毫秒')
        assert.strictEqual(render(-8.64e15 - 1, 'x%Yx'), '', '負向越界1毫秒')
    })

    it('v非物件(未給、null、數字、字串)時拋固定詞彙之錯誤', function() {
        for (let v of [undefined, null, 5, 'abc', true]) {
            assert.throws(() => renderTimeTick(v), (err) => err.message === 'invalid v: must be an object')
        }
    })

    it('有效value而opt.format與v.dateTimeLabelFormat皆無有效字串時拋固定詞彙之錯誤(首個刻度改渲染者不需模板)', function() {
        let value = ms(2019, 3, 4, 5, 6)
        for (let f of [undefined, null, '', 5, {}]) {
            assert.throws(() => renderTimeTick({ value, dateTimeLabelFormat: f }), (err) => err.message === 'invalid v.dateTimeLabelFormat: must be a non-empty string')
        }
        assert.strictEqual(renderTimeTick({ value, isFirst: true }, { useRenderTimeFirstTickToDay: true }), '2019<br/>03/04')
        assert.strictEqual(renderTimeTick({ value }, { format: '%Y' }), '2019')
    })

    it('opt只讀自有屬性: 繼承之format與useRenderTimeFirstTickToDay視為未給; opt為非一般物件時用預設', function() {
        let value = ms(2019, 3, 4, 5, 6)
        let v = { value, isFirst: true, dateTimeLabelFormat: '%H:%M' }
        assert.strictEqual(renderTimeTick(v, Object.create({ format: '%Y', useRenderTimeFirstTickToDay: true })), '05:06')
        for (let opt of [undefined, null, [], 'abc', 5]) {
            assert.strictEqual(renderTimeTick(v, opt), '05:06', String(opt))
        }
    })

    it('v之屬性讀取拋錯(getter拋錯、已撤銷之Proxy)者: value視為無效而回空字串, isFirst視為非首個, dateTimeLabelFormat視為無有效字串(固定詞彙之錯誤); 不拋原生錯誤', function() {
        let value = ms(2019, 3, 4, 5, 6)
        let boom = () => {
            throw new Error('SECRET-12345')
        }
        //mkV, 建立v: key之getter讀取即拋錯, 其餘屬性依rest
        let mkV = (key, rest = {}) => {
            let o = { ...rest }
            Object.defineProperty(o, key, {
                get() {
                    return boom()
                },
                enumerable: true,
            })
            return o
        }
        //value讀取拋錯: 回空字串(刻度標籤留白)
        assert.strictEqual(renderTimeTick(mkV('value', { dateTimeLabelFormat: '%Y' })), '')
        assert.strictEqual(renderTimeTick(mkV('value'), { format: '%Y', useRenderTimeFirstTickToDay: true }), '')
        //已撤銷之Proxy: typeof為object, 屬性讀取皆拋錯, 同樣回空字串
        let rv = Proxy.revocable({}, {})
        rv.revoke()
        assert.strictEqual(renderTimeTick(rv.proxy, { format: '%Y' }), '')
        assert.strictEqual(renderTimeTick(rv.proxy), '')
        //isFirst讀取拋錯: 視為非首個, 依格式渲染(不拋錯)
        assert.strictEqual(renderTimeTick(mkV('isFirst', { value, dateTimeLabelFormat: '%H:%M' }), { useRenderTimeFirstTickToDay: true }), '05:06')
        //dateTimeLabelFormat讀取拋錯且opt.format未給: 固定詞彙之錯誤(不是原生錯誤、不含拋出之訊息)
        assert.throws(() => renderTimeTick(mkV('dateTimeLabelFormat', { value })), (err) => err.message === 'invalid v.dateTimeLabelFormat: must be a non-empty string')
        //對照: opt.format有效時不讀dateTimeLabelFormat
        assert.strictEqual(renderTimeTick(mkV('dateTimeLabelFormat', { value }), { format: '%Y' }), '2019')
    })

    it('不輸出console(含無效value)', function() {
        let logs = []
        let ori = {}
        for (let k of ['log', 'warn', 'error', 'info', 'debug']) {
            ori[k] = console[k]
            console[k] = (...a) => logs.push([k, ...a])
        }
        try {
            render('SECRET-12345')
            render(NaN)
        }
        finally {
            for (let k of Object.keys(ori)) {
                console[k] = ori[k]
            }
        }
        assert.deepStrictEqual(logs, [])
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
