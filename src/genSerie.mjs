import getLineSetting from './getLineSetting.mjs'


/**
 * 依顯示模式產生Highcharts數列設定物件
 *
 * displayDataMode無效即拋錯(固定詞彙，列出有效值，不含輸入值)
 *
 * @param {String} displayDataMode 輸入顯示模式字串，可選'line'(藍色折線)、'line(grey)'(灰色折線)、'marker'(散點)、'markers'(依序號i取不同顏色與標記之散點)、'dot point'(小圓點)、'small point'(更小圓點)、'marker point'(空心標記點)
 * @param {String} name 輸入數列名稱
 * @param {Array} data 輸入數列資料
 * @param {Number|String} [i] 輸入序號，僅'markers'模式使用且於該模式必給，須為非負整數(字串型數字可，同getColor)，未給或無效即拋錯(固定詞彙，不含輸入值)；其他模式不使用
 * @returns {Object} 回傳Highcharts數列設定物件
 */
function genSerie(displayDataMode, name, data, i) {

    //s
    let s
    if (displayDataMode === 'line' || displayDataMode === 'line(grey)') {
        let color = 'rgba(100, 140, 220, 1)'
        if (displayDataMode === 'line(grey)') {
            color = '#999'
        }
        s = {
            type: 'line',
            name,
            data,
            lineWidth: 1,
            color,
            marker: {
                enabled: false,
            },
        }
    }
    else if (displayDataMode === 'marker') {
        s = {
            type: 'scatter',
            name,
            data,
            lineWidth: 0,
            color: 'transparent',
            dashStyle: null,
            marker: {
                enabled: true,
                symbol: 'circle',
                radius: 4,
                lineWidth: 0,
                fillColor: 'rgba(100,170,255,1)',
                lineColor: 'rgba(20,100,200,1)',
            },
        }
    }
    else if (displayDataMode === 'markers') {
        let ls = getLineSetting(i)
        s = {
            type: 'scatter',
            name,
            data,
            lineWidth: 0,
            color: 'transparent',
            dashStyle: null,
            marker: {
                enabled: true,
                symbol: ls.marker,
                radius: ls.markerSize,
                lineWidth: 1,
                fillColor: ls.markerFacecolor,
                lineColor: ls.markerEdgecolor,
            },
        }
    }
    else if (displayDataMode === 'dot point') {
        s = {
            type: 'scatter',
            name,
            data,
            lineWidth: 0,
            color: 'transparent',
            dashStyle: null,
            marker: {
                enabled: true,
                symbol: 'circle',
                radius: 2,
                lineWidth: 0,
                fillColor: 'rgba(255, 34, 102, 1)', //#f26
                lineColor: 'transparent',
            },
        }
    }
    else if (displayDataMode === 'small point') {
        s = {
            type: 'scatter',
            name,
            data,
            lineWidth: 0,
            color: 'transparent',
            dashStyle: null,
            marker: {
                enabled: true,
                symbol: 'circle',
                radius: 1,
                lineWidth: 0,
                fillColor: 'rgba(100, 140, 220, 1)',
                lineColor: 'transparent',
            },
        }
    }
    else if (displayDataMode === 'marker point') {
        s = {
            type: 'scatter',
            name,
            data,
            lineWidth: 0,
            color: 'transparent',
            dashStyle: null,
            marker: {
                enabled: true,
                symbol: 'circle',
                radius: 4,
                lineWidth: 1,
                fillColor: 'transparent',
                lineColor: '#f26',
            },
        }
    }
    else {
        throw new Error('invalid displayDataMode: must be one of line, line(grey), marker, markers, dot point, small point, marker point')
    }

    return s
}


export default genSerie
