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

import { createChart, removeChart } from '../../../core/utHelper';
import { EChartsType } from '../../../../../src/echarts';
import { CallbackDataParams } from '../../../../../src/util/types';

describe('tooltip_axis_showTip', function () {

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({ width: 500, height: 400 });
    });

    afterEach(function () {
        if (chart) {
            removeChart(chart);
            chart = null;
        }
    });

    it('should show axis tooltip via fallback visible series when target series is unselected by legend (#20902)', function () {
        const formatter = jest.fn(function (params: CallbackDataParams | CallbackDataParams[]) {
            return Array.isArray(params) ? params.map(p => p.seriesName).join(',') : params.seriesName;
        });

        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis',
                formatter: formatter
            },
            legend: {
                data: ['Email', 'Union Ads']
            },
            xAxis: {
                type: 'category',
                data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
            },
            yAxis: {},
            series: [
                {
                    name: 'Email',
                    type: 'line',
                    data: [1120, 1332, 1401, 2344, 90, 4430, 2210]
                },
                {
                    name: 'Union Ads',
                    type: 'line',
                    data: [220, 182, 191, 234, 290, 330, 310]
                }
            ]
        });

        chart.dispatchAction({
            type: 'legendUnSelect',
            name: 'Email'
        });

        formatter.mockClear();

        chart.dispatchAction({
            type: 'showTip',
            seriesIndex: 0,
            dataIndex: 5
        });

        expect(formatter).toHaveBeenCalledTimes(1);
        const params = formatter.mock.calls[0][0] as CallbackDataParams[];
        expect(Array.isArray(params)).toBe(true);
        expect(params.length).toBe(1);
        expect(params[0].seriesName).toBe('Union Ads');
        expect(params[0].dataIndex).toBe(5);
    });

    it('should show axis tooltip when target series is initially hidden via legend.selected', function () {
        const formatter = jest.fn(function (params: CallbackDataParams | CallbackDataParams[]) {
            return Array.isArray(params) ? params.map(p => p.seriesName).join(',') : params.seriesName;
        });

        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis',
                formatter: formatter
            },
            legend: {
                data: ['Email', 'Union Ads'],
                selected: {
                    Email: false
                }
            },
            xAxis: {
                type: 'category',
                data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
            },
            yAxis: {},
            series: [
                {
                    name: 'Email',
                    type: 'line',
                    data: [1120, 1332, 1401, 2344, 90, 4430, 2210]
                },
                {
                    name: 'Union Ads',
                    type: 'line',
                    data: [220, 182, 191, 234, 290, 330, 310]
                }
            ]
        });

        chart.dispatchAction({
            type: 'showTip',
            seriesIndex: 0,
            dataIndex: 5
        });

        expect(formatter).toHaveBeenCalledTimes(1);
        const params = formatter.mock.calls[0][0] as CallbackDataParams[];
        expect(Array.isArray(params)).toBe(true);
        expect(params.length).toBe(1);
        expect(params[0].seriesName).toBe('Union Ads');
        expect(params[0].dataIndex).toBe(5);
    });

    it('should show axis tooltip when seriesIndex is omitted and trigger is axis', function () {
        const formatter = jest.fn(function (params: CallbackDataParams | CallbackDataParams[]) {
            return Array.isArray(params) ? params.map(p => p.seriesName).join(',') : params.seriesName;
        });

        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis',
                formatter: formatter
            },
            xAxis: {
                type: 'category',
                data: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
            },
            yAxis: {},
            series: [
                {
                    name: 'Email',
                    type: 'line',
                    data: [1120, 1332, 1401, 2344, 90, 4430, 2210]
                },
                {
                    name: 'Union Ads',
                    type: 'line',
                    data: [220, 182, 191, 234, 290, 330, 310]
                }
            ]
        });

        chart.dispatchAction({
            type: 'showTip',
            dataIndex: 5
        });

        expect(formatter).toHaveBeenCalledTimes(1);
        const params = formatter.mock.calls[0][0] as CallbackDataParams[];
        expect(Array.isArray(params)).toBe(true);
        expect(params.map(p => p.seriesName)).toEqual(['Email', 'Union Ads']);
        expect(params[0].dataIndex).toBe(5);
    });

    it('should stay within the same grid on multi-grid charts and not jump to another grid', function () {
        const formatter = jest.fn(function (params: CallbackDataParams | CallbackDataParams[]) {
            return Array.isArray(params) ? params.map(p => p.seriesName).join(',') : params.seriesName;
        });

        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis',
                formatter: formatter
            },
            legend: {
                data: ['Grid0-A', 'Grid0-B', 'Grid1-C']
            },
            grid: [
                { top: 20, height: 150 },
                { top: 220, height: 150 }
            ],
            xAxis: [
                { type: 'category', gridIndex: 0, data: ['Mon', 'Tue', 'Wed'] },
                { type: 'category', gridIndex: 1, data: ['Mon', 'Tue', 'Wed'] }
            ],
            yAxis: [
                { gridIndex: 0 },
                { gridIndex: 1 }
            ],
            series: [
                {
                    name: 'Grid0-A',
                    type: 'line',
                    xAxisIndex: 0,
                    yAxisIndex: 0,
                    data: [1000, 4000, 2000]
                },
                {
                    name: 'Grid0-B',
                    type: 'line',
                    xAxisIndex: 0,
                    yAxisIndex: 0,
                    data: [10, 20, 30]
                },
                {
                    name: 'Grid1-C',
                    type: 'line',
                    xAxisIndex: 1,
                    yAxisIndex: 1,
                    data: [50, 60, 70]
                }
            ]
        });

        chart.dispatchAction({
            type: 'legendUnSelect',
            name: 'Grid0-A'
        });

        formatter.mockClear();

        chart.dispatchAction({
            type: 'showTip',
            seriesIndex: 0,
            dataIndex: 1
        });

        expect(formatter).toHaveBeenCalledTimes(1);
        const params = formatter.mock.calls[0][0] as CallbackDataParams[];
        expect(Array.isArray(params)).toBe(true);
        expect(params.map(p => p.seriesName)).toEqual(['Grid0-B']);
        expect(params[0].dataIndex).toBe(1);

        // Hide the remaining series on Grid 0; should NOT jump to Grid 1.
        chart.dispatchAction({
            type: 'legendUnSelect',
            name: 'Grid0-B'
        });

        formatter.mockClear();

        chart.dispatchAction({
            type: 'showTip',
            seriesIndex: 0,
            dataIndex: 1
        });

        expect(formatter).not.toHaveBeenCalled();
    });

    it('should stay within the same grid when target series is initially hidden via legend.selected', function () {
        const formatter = jest.fn(function (params: CallbackDataParams | CallbackDataParams[]) {
            return Array.isArray(params) ? params.map(p => p.seriesName).join(',') : params.seriesName;
        });

        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis',
                formatter: formatter
            },
            legend: {
                data: ['Grid0-A', 'Grid0-B', 'Grid1-C'],
                selected: {
                    'Grid0-A': false,
                    'Grid0-B': false
                }
            },
            grid: [
                { top: 20, height: 150 },
                { top: 220, height: 150 }
            ],
            xAxis: [
                { type: 'category', gridIndex: 0, data: ['Mon', 'Tue', 'Wed'] },
                { type: 'category', gridIndex: 1, data: ['Mon', 'Tue', 'Wed'] }
            ],
            yAxis: [
                { gridIndex: 0 },
                { gridIndex: 1 }
            ],
            series: [
                {
                    name: 'Grid0-A',
                    type: 'line',
                    xAxisIndex: 0,
                    yAxisIndex: 0,
                    data: [1000, 4000, 2000]
                },
                {
                    name: 'Grid0-B',
                    type: 'line',
                    xAxisIndex: 0,
                    yAxisIndex: 0,
                    data: [10, 20, 30]
                },
                {
                    name: 'Grid1-C',
                    type: 'line',
                    xAxisIndex: 1,
                    yAxisIndex: 1,
                    data: [50, 60, 70]
                }
            ]
        });

        // All series on Grid 0 are initially hidden; should NOT jump to Grid 1.
        chart.dispatchAction({
            type: 'showTip',
            seriesIndex: 0,
            dataIndex: 1
        });

        expect(formatter).not.toHaveBeenCalled();
    });

});
