//子行程執行器: 以各種回傳Promise之cvLim呼叫getConvertLocByChart, 收集行程內未處理之拒絕, 供unit-getConvertLocByChart使用
//以子行程執行: 測試框架自身對未處理之拒絕另有處置, 於同一行程內收集不可靠
//輸出: stdout一行JSON{ results:[[案名, 同步拋出之訊息或null, 其lims]], seen:[未處理之拒絕之訊息], thenCalls }
import vm from 'vm'
import getConvertLocByChart from '../../src/getConvertLocByChart.mjs'


let seen = []
process.on('unhandledRejection', (err) => {
    seen.push(err.message)
})

let chart = { plotLeft: 0, plotTop: 0, plotWidth: 100, plotHeight: 100, xAxis: [{ min: 0, max: 10 }], yAxis: [{ min: 0, max: 10 }] }
let good = { xLimMin: 1, xLimMax: 2, yLimMin: 3, yLimMax: 4 }
let later = (msg, ms) => new Promise((resolve, reject) => {
    setTimeout(() => reject(new Error(msg)), ms)
})
class SubPromise extends Promise {}
let thenCalls = 0

let cases = {
    //回傳時已拒絕
    'async': async () => {
        throw new Error('async')
    },
    //回傳時尚未定, 其後才拒絕
    'later': () => later('later', 10),
    //子類別與他執行環境之Promise
    'sub': () => SubPromise.reject(new Error('sub')),
    'realm': () => vm.runInNewContext('Promise.reject(new Error("realm"))'),
    //履行者仍非有效之範圍
    'resolved': async () => good,
    //帶有四個有效欄位之Promise: 範圍有效而採用, 其後之拒絕亦不得留下
    'withLims': () => Object.assign(later('withLims', 10), good),
    //一般之thenable(非Promise): 不呼叫其then
    'thenable': () => ({
        then: () => {
            thenCalls++
        },
    }),
}

let results = []
for (let name of Object.keys(cases)) {
    let msg = null
    let lims = null
    try {
        lims = getConvertLocByChart(chart, { cvLim: cases[name] }).lims
    }
    catch (err) {
        msg = err.message
    }
    results.push([name, msg, lims])
}

//對照: 確未處理之拒絕須被收集到
Promise.reject(new Error('control'))

setTimeout(() => {
    process.stdout.write(JSON.stringify({ results, seen, thenCalls }))
}, 100)
