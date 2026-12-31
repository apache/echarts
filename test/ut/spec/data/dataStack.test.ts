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

import { createChart, getECModel } from '../../core/utHelper';
import { EChartsType } from '../../../../src/echarts';

describe('processor/dataStack', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    function getStackResult(seriesIndex: number, dataIndex: number): number {
        const data = getECModel(chart).getSeriesByIndex(seriesIndex).getData();
        const stackResultDim = data.getCalculationInfo('stackResultDimension');
        return data.get(stackResultDim, dataIndex) as number;
    }

    function getStackedOver(seriesIndex: number, dataIndex: number): number {
        const data = getECModel(chart).getSeriesByIndex(seriesIndex).getData();
        const stackedOverDim = data.getCalculationInfo('stackedOverDimension');
        return data.get(stackedOverDim, dataIndex) as number;
    }

    // Regression test for #21685: with `stackStrategy: 'all'`, a null/'-' value
    // in a lower series used to corrupt the stacked sum (NaN), making the upper
    // series' bar disappear. The null should be excluded from the stack instead.
    it('excludes null values from the stack when stackStrategy is "all" (#21685)', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [
                {
                    type: 'bar',
                    stack: 'total',
                    data: [10, null, 30]
                },
                {
                    type: 'bar',
                    stack: 'total',
                    stackStrategy: 'all',
                    data: [5, 5, 5]
                }
            ]
        });

        // Index 0 and 2: the lower series has valid values, so they stack normally.
        expect(getStackResult(1, 0)).toBe(15);
        expect(getStackResult(1, 2)).toBe(35);

        // Index 1: the lower series is null. It must be excluded from the stack,
        // so the upper series keeps its own value instead of becoming NaN.
        expect(getStackResult(1, 1)).toBe(5);
    });

    it('stacks 0 on negative side for negative-only series under samesign (#15572)', function () {
        for (const inverse of [true, false]) {
            chart.setOption({
                animation: false,
                xAxis: { type: 'category', data: ['a', 'b', 'c'] },
                yAxis: { inverse },
                legend: {},
                series: [{
                    type: 'bar',
                    stack: 'all',
                    data: [10, 20, 30],
                    label: { show: true, fontSize: 30 },
                    name: 'positive'
                }, {
                    type: 'bar',
                    stack: 'all',
                    label: { show: true, fontSize: 30 },
                    data: [-10, 0, -15],
                    name: 'negative'
                }]
            }, true);

            // Negative series index 1 (value 0) must NOT stack on positive's 20.
            expect(getStackResult(1, 0)).toBe(-10);
            expect(getStackResult(1, 1)).toBe(0);
            expect(isNaN(getStackedOver(1, 1))).toBe(true);
            expect(getStackResult(1, 2)).toBe(-15);

            const ecModel = getECModel(chart);
            const posData = ecModel.getSeriesByIndex(0).getData();
            const negData = ecModel.getSeriesByIndex(1).getData();
            const posLayout = posData.getItemLayout(1);
            const negLayout = negData.getItemLayout(1);

            // Zero-value negative bar starts at the zero baseline (same y as positive bar base),
            // NOT at the tip of the positive bar (posLayout.y + posLayout.height).
            expect(negLayout.y).toBeCloseTo(posLayout.y, 5);
            expect(negLayout.height).toBe(0);

            // Label center of negative 0 bar is at zero baseline, distinct from positive 20 bar center.
            const posEl = posData.getItemGraphicEl(1);
            const negEl = negData.getItemGraphicEl(1);
            expect(posEl.textConfig.position).toBe('inside');
            expect(negEl.textConfig.position).toBe('inside');
            const posCenterY = posLayout.y + posLayout.height / 2;
            const negCenterY = negLayout.y + negLayout.height / 2;
            expect(negCenterY).not.toBeCloseTo(posCenterY, 1);
            expect(negCenterY).not.toBeCloseTo(posLayout.y + posLayout.height, 1);
        }
    });

    it('stacks 0 of a second negative-only series onto the negative stack (#15572)', function () {
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['a', 'b', 'c'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'bar',
                stack: 'all',
                data: [-10, -5, -15]
            }, {
                type: 'bar',
                stack: 'all',
                data: [10, 20, 30]
            }, {
                type: 'bar',
                stack: 'all',
                data: [-2, 0, -3]
            }]
        });

        // Series 2 (negative-only) at index 1 has value 0: should stack on series 0's -5,
        // skipping series 1's positive 20.
        expect(getStackResult(2, 0)).toBe(-12);
        expect(getStackResult(2, 1)).toBe(-5);
        expect(getStackedOver(2, 1)).toBe(-5);
        expect(getStackResult(2, 2)).toBe(-18);
    });

    it('keeps 0 on positive stack for positive-only series under samesign', function () {
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['a', 'b', 'c'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'bar',
                stack: 'all',
                data: [10, 20, 30]
            }, {
                type: 'bar',
                stack: 'all',
                data: [-10, -25, -30]
            }, {
                type: 'bar',
                stack: 'all',
                data: [5, 0, 15]
            }]
        });

        // Series 2 (positive-only) at index 1 has value 0: should stack on series 0's 20,
        // skipping series 1's negative -25.
        expect(getStackResult(2, 0)).toBe(15);
        expect(getStackResult(2, 1)).toBe(20);
        expect(getStackedOver(2, 1)).toBe(20);
        expect(getStackResult(2, 2)).toBe(45);
    });

    it('does not stack 0 of positive-only series onto negative series when no positive base exists', function () {
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['a', 'b', 'c'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'bar',
                stack: 'all',
                data: [-10, -20, -30]
            }, {
                type: 'bar',
                stack: 'all',
                data: [10, 0, 15]
            }]
        });

        expect(getStackResult(1, 1)).toBe(0);
        expect(isNaN(getStackedOver(1, 1))).toBe(true);
    });

    it('treats all-zero and mixed-sign series 0 as positive stack under samesign', function () {
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['a', 'b', 'c'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'bar',
                stack: 'all',
                data: [10, 20, 30]
            }, {
                type: 'bar',
                stack: 'all',
                data: [-10, -20, -30]
            }, {
                type: 'bar',
                stack: 'all',
                data: [0, 0, 0]
            }, {
                type: 'bar',
                stack: 'all',
                data: [10, 0, -10]
            }]
        });

        // All-zero series defaults to positive stack.
        expect(getStackResult(2, 1)).toBe(20);
        expect(getStackedOver(2, 1)).toBe(20);

        // Mixed-sign series defaults 0 to positive stack.
        expect(getStackResult(3, 1)).toBe(20);
        expect(getStackedOver(3, 1)).toBe(20);
    });

    it('preserves explicit stackStrategy "all", "positive", and "negative" semantics', function () {
        // stackStrategy: 'all' stacks 0 onto positive even in a negative-only series
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['a', 'b', 'c'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'bar',
                stack: 's',
                data: [10, 20, 30]
            }, {
                type: 'bar',
                stack: 's',
                stackStrategy: 'all',
                data: [-10, 0, -15]
            }]
        }, true);
        expect(getStackResult(1, 1)).toBe(20);
        expect(getStackedOver(1, 1)).toBe(20);

        // stackStrategy: 'positive' stacks onto positive values only
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['a', 'b', 'c'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'bar',
                stack: 's',
                data: [10, 20, 30]
            }, {
                type: 'bar',
                stack: 's',
                stackStrategy: 'positive',
                data: [-10, 0, -15]
            }]
        }, true);
        expect(getStackResult(1, 1)).toBe(20);
        expect(getStackedOver(1, 1)).toBe(20);

        // stackStrategy: 'negative' stacks onto negative values only
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['a', 'b', 'c'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'bar',
                stack: 's',
                data: [-10, -20, -30]
            }, {
                type: 'bar',
                stack: 's',
                stackStrategy: 'negative',
                data: [10, 0, 15]
            }]
        }, true);
        expect(getStackResult(1, 1)).toBe(-20);
        expect(getStackedOver(1, 1)).toBe(-20);
    });

    it('works for horizontal stacked bars and stacked line series (#15572)', function () {
        // Horizontal stacked bars
        chart.setOption({
            animation: false,
            xAxis: { type: 'value' },
            yAxis: { type: 'category', data: ['a', 'b', 'c'] },
            series: [{
                type: 'bar',
                stack: 'all',
                data: [10, 20, 30]
            }, {
                type: 'bar',
                stack: 'all',
                data: [-10, 0, -15]
            }]
        }, true);

        expect(getStackResult(1, 1)).toBe(0);
        expect(isNaN(getStackedOver(1, 1))).toBe(true);
        const ecModel = getECModel(chart);
        const posLayout = ecModel.getSeriesByIndex(0).getData().getItemLayout(1);
        const negLayout = ecModel.getSeriesByIndex(1).getData().getItemLayout(1);
        expect(negLayout.x).toBeCloseTo(posLayout.x, 5);
        expect(negLayout.width).toBe(0);

        // Stacked line series
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['a', 'b', 'c'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'line',
                stack: 'all',
                data: [10, 20, 30]
            }, {
                type: 'line',
                stack: 'all',
                data: [-10, 0, -15]
            }]
        }, true);

        expect(getStackResult(1, 1)).toBe(0);
        expect(isNaN(getStackedOver(1, 1))).toBe(true);
    });

});
