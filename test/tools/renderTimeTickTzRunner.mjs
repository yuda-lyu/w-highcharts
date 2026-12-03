//子行程執行器: 於指定時區(由父行程以env.TZ給定)呼叫renderTimeTick, 供多時區測試使用
//輸入: argv[2]為JSON{ format, mss:[毫秒時間戳] }; 輸出: stdout一行JSON{ offsets, results }
//offsets為各時刻之getTimezoneOffset(), 供父行程斷言時區確已生效
import renderTimeTick from '../../src/renderTimeTick.mjs'


let { format, mss } = JSON.parse(process.argv[2])

let offsets = mss.map((ms) => new Date(ms).getTimezoneOffset())
let results = mss.map((ms) => renderTimeTick({ value: ms }, { format }))

process.stdout.write(JSON.stringify({ offsets, results }))
