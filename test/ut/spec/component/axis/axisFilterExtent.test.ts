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

import { createChart, getECModel } from '../../../core/utHelper';
import { EChartsType } from '@/src/echarts';
import CartesianAxisModel from '@/src/coord/cartesian/AxisModel';

describe('axis_filter_extent', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    function getAxisExtent(axisType: 'xAxis' | 'yAxis', index = 0): number[] {
        const axisModel = getECModel(chart).getComponent(axisType, index) as CartesianAxisModel;
        return axisModel.axis.scale.getExtent();
    }

    it('should filter yAxis extent when category xAxis max is set (#15050)', function () {
        chart.setOption({
            xAxis: { type: 'category', max: 1 },
            yAxis: {},
            series: { type: 'bar', data: [['a', 22], ['b', 52], ['c', 959]] }
        });

        expect(getAxisExtent('xAxis')).toEqual([0, 1]);
        expect(getAxisExtent('yAxis')).toEqual([0, 60]);
    });

    it('should filter yAxis extent with 1D series data and xAxis.data', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['a', 'b', 'c'], max: 1 },
            yAxis: {},
            series: { type: 'bar', data: [22, 52, 959] }
        });

        expect(getAxisExtent('xAxis')).toEqual([0, 1]);
        expect(getAxisExtent('yAxis')).toEqual([0, 60]);
    });

    it('should filter yAxis extent when category xAxis min and max are set', function () {
        chart.setOption({
            xAxis: { type: 'category', min: 1, max: 2 },
            yAxis: {},
            series: { type: 'bar', data: [['a', 959], ['b', 22], ['c', 52], ['d', -959]] }
        });

        expect(getAxisExtent('xAxis')).toEqual([1, 2]);
        expect(getAxisExtent('yAxis')).toEqual([0, 60]);
    });

    it('should support string category names for min and max', function () {
        chart.setOption({
            xAxis: { type: 'category', min: 'b', max: 'c' },
            yAxis: {},
            series: { type: 'bar', data: [['a', 959], ['b', 22], ['c', 52], ['d', -959]] }
        });

        expect(getAxisExtent('xAxis')).toEqual([1, 2]);
        expect(getAxisExtent('yAxis')).toEqual([0, 60]);
    });

    it('should support function callbacks for min and max and invoke each only once', function () {
        let minCallCount = 0;
        let maxCallCount = 0;
        const minFn = ({ min }: { min: number; max: number }) => {
            minCallCount++;
            return min + 1;
        };
        const maxFn = ({ max }: { min: number; max: number }) => {
            maxCallCount++;
            return max - 1;
        };

        chart.setOption({
            xAxis: { type: 'category', min: minFn, max: maxFn },
            yAxis: {},
            series: { type: 'bar', data: [['a', 959], ['b', 22], ['c', 52], ['d', -959]] }
        });

        expect(getAxisExtent('xAxis')).toEqual([1, 2]);
        expect(getAxisExtent('yAxis')).toEqual([0, 60]);
        expect(minCallCount).toBe(1);
        expect(maxCallCount).toBe(1);
    });

    it('should filter xAxis extent when category yAxis max is set (horizontal bar)', function () {
        chart.setOption({
            xAxis: {},
            yAxis: { type: 'category', max: 1 },
            series: { type: 'bar', data: [[22, 'a'], [52, 'b'], [959, 'c']] }
        });

        expect(getAxisExtent('yAxis')).toEqual([0, 1]);
        expect(getAxisExtent('xAxis')).toEqual([0, 60]);
    });

    it('should work with realtimeSort bar-race on initial render and after order update', function () {
        chart.setOption({
            animation: false,
            xAxis: { type: 'value' },
            yAxis: {
                type: 'category',
                data: ['a', 'b', 'c', 'd'],
                inverse: true,
                max: 1
            },
            series: [{
                type: 'bar',
                realtimeSort: true,
                data: [10, 50, 100, 200]
            }]
        });

        // After initial realtimeSort, top 2 categories are 'd' (200) and 'c' (100).
        expect(getAxisExtent('yAxis')).toEqual([0, 1]);
        expect(getAxisExtent('xAxis')).toEqual([0, 200]);

        // Show only the bottom 2 sorted ticks [2, 3] => 'b' (50) and 'a' (10).
        chart.setOption({
            yAxis: { min: 2, max: 3 }
        });
        expect(getAxisExtent('yAxis')).toEqual([2, 3]);
        expect(getAxisExtent('xAxis')).toEqual([0, 50]);

        // Reorder categories via changeAxisOrder action and update data.
        chart.setOption({
            yAxis: { min: 0, max: 1 },
            series: [{
                data: [40, 30, 10, 5]
            }]
        });
        chart.dispatchAction({
            type: 'changeAxisOrder',
            componentType: 'yAxis',
            axisId: 0,
            sortInfo: { ordinalNumbers: [0, 1, 2, 3] }
        });
        expect(getAxisExtent('xAxis')).toEqual([0, 40]);
    });

    it('should defer to dataZoom when dataZoom controls xAxis with filterMode none', function () {
        chart.setOption({
            xAxis: { type: 'category', max: 1 },
            yAxis: {},
            dataZoom: [{
                type: 'slider',
                filterMode: 'none',
                xAxisIndex: 0
            }],
            series: { type: 'bar', data: [['a', 22], ['b', 52], ['c', 959]] }
        });

        expect(getAxisExtent('xAxis')).toEqual([0, 1]);
        expect(getAxisExtent('yAxis')).toEqual([0, 1000]);
    });

    it('should defer to dataZoom when dataZoom controls yAxis with filterMode none', function () {
        chart.setOption({
            xAxis: { type: 'category', max: 1 },
            yAxis: {},
            dataZoom: [{
                type: 'slider',
                filterMode: 'none',
                yAxisIndex: 0
            }],
            series: { type: 'bar', data: [['a', 22], ['b', 52], ['c', 959]] }
        });

        expect(getAxisExtent('xAxis')).toEqual([0, 1]);
        expect(getAxisExtent('yAxis')).toEqual([0, 1000]);
    });

    it('should filter stacked series extent accurately', function () {
        chart.setOption({
            xAxis: { type: 'category', min: 1, max: 2 },
            yAxis: {},
            series: [{
                type: 'bar',
                stack: 's',
                data: [['a', 300], ['b', 12], ['c', 32], ['d', -259]]
            }, {
                type: 'bar',
                stack: 's',
                data: [['a', 659], ['b', 10], ['c', 20], ['d', -700]]
            }]
        });

        // Visible stacked sums: 'b' => 22, 'c' => 52
        expect(getAxisExtent('yAxis')).toEqual([0, 60]);
    });

    it('should union filtered extents across multiple series sharing the same axes', function () {
        chart.setOption({
            xAxis: { type: 'category', max: 1 },
            yAxis: {},
            series: [{
                type: 'bar',
                data: [['a', 20], ['b', 40], ['c', 900]]
            }, {
                type: 'line',
                data: [['a', 10], ['b', 80], ['c', 1200]]
            }]
        });

        expect(getAxisExtent('yAxis')).toEqual([0, 80]);
    });

    it('should respect explicit user min/max on target axis', function () {
        chart.setOption({
            xAxis: { type: 'category', min: 1, max: 2 },
            yAxis: { max: 500 },
            series: { type: 'bar', data: [['a', 959], ['b', 22], ['c', 52], ['d', -959]] }
        });

        expect(getAxisExtent('yAxis')).toEqual([0, 500]);

        chart.setOption({
            yAxis: { min: -10, max: 500 }
        });
        expect(getAxisExtent('yAxis')).toEqual([-10, 500]);
    });

    it('should respect scale: true, boundaryGap, inverse, and negative values', function () {
        chart.setOption({
            xAxis: { type: 'category', min: 1, boundaryGap: false, inverse: true },
            yAxis: { scale: true },
            series: { type: 'line', data: [['a', 359], ['b', 122], ['c', 152]] }
        });

        // Visible range: [122, 152] with scale: true => niced [120, 155]
        expect(getAxisExtent('yAxis')).toEqual([120, 155]);

        // boundaryGap: ['50%', '50%'] with visible [82, 152] => span 70 => [0, 187] niced to [0, 210]
        chart.setOption({
            xAxis: { type: 'category', min: 1, max: 2, boundaryGap: true, inverse: false },
            yAxis: { scale: false, boundaryGap: ['50%', '50%'] },
            series: { type: 'bar', data: [['a', 559], ['b', 82], ['c', 152], ['d', -559]] }
        });
        expect(getAxisExtent('yAxis')).toEqual([0, 210]);

        // Negative values only in visible range
        chart.setOption({
            xAxis: { type: 'category', min: 1, max: 2 },
            yAxis: { boundaryGap: [0, 0] },
            series: { type: 'bar', data: [['a', 959], ['b', -20], ['c', -45], ['d', 959]] }
        });
        expect(getAxisExtent('yAxis')).toEqual([-50, 0]);
    });

    it('should handle min > max and out-of-range min/max without NaN or Infinity crash', function () {
        // min > max reverses to [1, 2]
        chart.setOption({
            xAxis: { type: 'category', min: 2, max: 1 },
            yAxis: {},
            series: { type: 'bar', data: [['a', 959], ['b', 22], ['c', 52], ['d', -959]] }
        });
        expect(getAxisExtent('yAxis')).toEqual([0, 60]);

        // No data in range => target axis becomes blank, no crash
        chart.setOption({
            xAxis: { type: 'category', min: 5, max: 10 },
            yAxis: {},
            series: { type: 'bar', data: [['a', 22], ['b', 52], ['c', 959]] }
        });
        const yAxisModel = getECModel(chart).getComponent('yAxis', 0) as CartesianAxisModel;
        expect(yAxisModel.axis.scale.isBlank()).toBe(true);
    });

    it('should filter non-positive values properly on log target axis', function () {
        chart.setOption({
            xAxis: { type: 'category', max: 1 },
            yAxis: { type: 'log' },
            series: { type: 'bar', data: [['a', 0], ['b', 50], ['c', 10000]] }
        });

        const yExtent = getAxisExtent('yAxis');
        expect(yExtent[0]).toBeGreaterThan(0);
        expect(yExtent[1]).toBeLessThanOrEqual(100);
    });
});
