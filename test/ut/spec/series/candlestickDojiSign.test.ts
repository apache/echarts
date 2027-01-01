/*
* Licensed to the Apache Software Foundation (ASF) under one
* or more contributor license agreements.  See the NOTICE file
* distributed with this work for additional information
* regarding copyright ownership.  The ASF licenses this file
* to you under the Apache License, Version 2.0 (the
* "License"); you may not use this file except in compliance
* with the License.  You may obtain a copy of the License at
*
*   http://www.apache.org/licenses/LICENSE-2.0
*
* Unless required by applicable law or agreed to in writing,
* software distributed under the License is distributed on an
* "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
* KIND, either express or implied.  See the License for the
* specific language governing permissions and limitations
* under the License.
*/

import { createChart } from '../../core/utHelper';
import { EChartsType } from '../../../../src/echarts';

describe('candlestick_doji_sign', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart({width: 400, height: 300});
    });
    afterEach(function () {
        chart.dispose();
    });

    it('should keep descending doji sign negative when zoomed to become the leftmost item', function () {
        const upColor = '#ef232a';
        const downColor = '#14b143';
        chart.setOption({
            animation: false,
            xAxis: {type: 'category', data: ['d1', 'd2', 'd3']},
            yAxis: {type: 'value'},
            dataZoom: [{
                type: 'inside',
                filterMode: 'filter',
                startValue: 0,
                endValue: 2
            }],
            series: [{
                type: 'candlestick',
                itemStyle: {
                    color: upColor,
                    color0: downColor,
                    borderColor: upColor,
                    borderColor0: downColor
                },
                data: [[50, 50, 50, 50], [40, 40, 40, 40], [30, 30, 30, 30]]
            }]
        });

        let data = (chart as any).getModel().getSeriesByIndex(0).getData();
        expect(data.getRawIndex(1)).toBe(1);
        expect(data.getItemLayout(1).sign).toBe(-1);
        expect(data.getItemVisual(1, 'style').fill).toBe(downColor);
        expect(data.getItemVisual(1, 'style').stroke).toBe(downColor);

        chart.dispatchAction({
            type: 'dataZoom',
            startValue: 1,
            endValue: 2
        });

        data = (chart as any).getModel().getSeriesByIndex(0).getData();
        expect(data.getRawIndex(0)).toBe(1);
        expect(data.getItemLayout(0).sign).toBe(-1);
        expect(data.getItemVisual(0, 'style').fill).toBe(downColor);
        expect(data.getItemVisual(0, 'style').stroke).toBe(downColor);
    });

    it('should keep ascending doji sign positive when zoomed and keep rawIndex 0 positive', function () {
        chart.setOption({
            animation: false,
            xAxis: {type: 'category', data: ['d1', 'd2', 'd3']},
            yAxis: {type: 'value'},
            dataZoom: [{
                type: 'inside',
                filterMode: 'filter',
                startValue: 0,
                endValue: 2
            }],
            series: [{
                type: 'candlestick',
                data: [[30, 30, 30, 30], [40, 40, 40, 40], [50, 50, 50, 50]]
            }]
        });

        let data = (chart as any).getModel().getSeriesByIndex(0).getData();
        expect(data.getRawIndex(0)).toBe(0);
        expect(data.getItemLayout(0).sign).toBe(1);
        expect(data.getRawIndex(1)).toBe(1);
        expect(data.getItemLayout(1).sign).toBe(1);

        chart.dispatchAction({
            type: 'dataZoom',
            startValue: 1,
            endValue: 2
        });

        data = (chart as any).getModel().getSeriesByIndex(0).getData();
        expect(data.getRawIndex(0)).toBe(1);
        expect(data.getItemLayout(0).sign).toBe(1);
    });

    it('should keep sign 0 when borderColorDoji is set under dataZoom', function () {
        chart.setOption({
            animation: false,
            xAxis: {type: 'category', data: ['d1', 'd2', 'd3']},
            yAxis: {type: 'value'},
            dataZoom: [{
                type: 'inside',
                filterMode: 'filter',
                startValue: 0,
                endValue: 2
            }],
            series: [{
                type: 'candlestick',
                itemStyle: {
                    borderColorDoji: '#000'
                },
                data: [[50, 50, 50, 50], [40, 40, 40, 40], [30, 30, 30, 30]]
            }]
        });

        let data = (chart as any).getModel().getSeriesByIndex(0).getData();
        expect(data.getItemLayout(1).sign).toBe(0);

        chart.dispatchAction({
            type: 'dataZoom',
            startValue: 1,
            endValue: 2
        });

        data = (chart as any).getModel().getSeriesByIndex(0).getData();
        expect(data.getRawIndex(0)).toBe(1);
        expect(data.getItemLayout(0).sign).toBe(0);
    });

    it('should keep large mode largePoints sign consistent for filtered descending doji', function () {
        chart.setOption({
            animation: false,
            xAxis: {type: 'category', data: ['d1', 'd2', 'd3']},
            yAxis: {type: 'value'},
            dataZoom: [{
                type: 'inside',
                filterMode: 'filter',
                startValue: 1,
                endValue: 2
            }],
            series: [{
                type: 'candlestick',
                large: true,
                largeThreshold: 1,
                data: [[50, 50, 50, 50], [40, 40, 40, 40], [30, 30, 30, 30]]
            }]
        });

        const seriesModel = (chart as any).getModel().getSeriesByIndex(0);
        const data = seriesModel.getData();
        expect(seriesModel.pipelineContext.large).toBe(true);
        expect(data.getRawIndex(0)).toBe(1);
        const largePoints = data.getLayout('largePoints');
        expect(largePoints[0]).toBe(-1);
    });

});
