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
import { EChartsType } from '../../../../../src/echarts';
import * as graphic from '../../../../../src/util/graphic';
import SliderZoomView from '../../../../../src/component/dataZoom/SliderZoomView';
import SliderZoomModel from '../../../../../src/component/dataZoom/SliderZoomModel';

function getShadowPoints(chart: EChartsType) {
    const ecModel = getECModel(chart);
    const dzModel = ecModel.getComponent('dataZoom', 0) as SliderZoomModel;
    const dzView = (chart as any).getViewOfComponentModel(dzModel) as SliderZoomView;
    const segGroup = (dzView as any)._displayables.dataShadowSegs[0] as graphic.Group;
    const polygon = segGroup.childAt(0) as graphic.Polygon;
    const polyline = segGroup.childAt(1) as graphic.Polyline;
    const size: number[] = (dzView as any)._size;
    return {
        size,
        polygonPts: polygon.shape.points,
        polylinePts: polyline.shape.points
    };
}

describe('dataZoom/slider data shadow', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({ width: 800, height: 400 });
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should plot non-uniform value axis Float64Array data proportionally (#15688)', function () {
        const POINT_COUNT = 1000;
        const data = new Float64Array((POINT_COUNT + 1) * 2);
        let off = 0;
        for (let j = 0; j < POINT_COUNT; j++) {
            data[off++] = j;
            data[off++] = 1000;
        }
        data[off++] = 10000;
        data[off++] = 0;

        chart.setOption({
            xAxis: { type: 'value' },
            yAxis: { type: 'value' },
            dataZoom: [{
                type: 'slider',
                xAxisIndex: [0],
                left: 100,
                width: 400
            }],
            series: [{
                type: 'line',
                smooth: false,
                data,
                animation: false,
                showSymbol: false,
                dimensions: ['x', 'y']
            }]
        });

        const { size, polylinePts, polygonPts } = getShadowPoints(chart);
        const firstPt = polylinePts[0];
        const secondLastPt = polylinePts[polylinePts.length - 2];
        const lastPt = polylinePts[polylinePts.length - 1];

        expect(size[0]).toBeCloseTo(400, 1);
        expect(firstPt[0]).toBeCloseTo(0, 1);
        // x=999 out of [0, 10000] should be at 9.99% of 400 = 39.96
        expect(secondLastPt[0]).toBeCloseTo(999 / 10000 * 400, 1);
        // x=10000 should be plotted at the right edge (400) with y=0
        expect(lastPt[0]).toBeCloseTo(400, 1);
        expect(lastPt[1]).toBeLessThan(secondLastPt[1]);
        expect(polygonPts[polygonPts.length - 1]).toEqual(lastPt);
    });

    it('should plot non-uniform value axis 2D array data proportionally (#15688)', function () {
        const data: number[][] = [];
        for (let j = 0; j < 1000; j++) {
            data.push([j, 1000]);
        }
        data.push([10000, 0]);

        chart.setOption({
            xAxis: { type: 'value' },
            yAxis: { type: 'value' },
            dataZoom: [{
                type: 'slider',
                xAxisIndex: [0],
                left: 100,
                width: 400
            }],
            series: [{
                type: 'line',
                smooth: false,
                data,
                animation: false,
                showSymbol: false,
                dimensions: ['x', 'y']
            }]
        });

        const { polylinePts } = getShadowPoints(chart);
        expect(polylinePts[0][0]).toBeCloseTo(0, 1);
        expect(polylinePts[polylinePts.length - 2][0]).toBeCloseTo(999 / 10000 * 400, 1);
        expect(polylinePts[polylinePts.length - 1][0]).toBeCloseTo(400, 1);
    });

    it('should include the last point on non-uniform time axis when count skips stride (#15688)', function () {
        const base = 1600000000000;
        const data: number[][] = [];
        for (let j = 0; j < 1000; j++) {
            data.push([base + j * 1000, 1000]);
        }
        data.push([base + 10000 * 1000, 0]);

        chart.setOption({
            xAxis: { type: 'time' },
            yAxis: { type: 'value' },
            dataZoom: [{
                type: 'slider',
                xAxisIndex: [0],
                left: 100,
                width: 400
            }],
            series: [{
                type: 'line',
                smooth: false,
                data,
                animation: false,
                showSymbol: false
            }]
        });

        const { polylinePts } = getShadowPoints(chart);
        expect(polylinePts[0][0]).toBeCloseTo(0, 1);
        expect(polylinePts[polylinePts.length - 2][0]).toBeCloseTo(999 / 10000 * 400, 1);
        expect(polylinePts[polylinePts.length - 1][0]).toBeCloseTo(400, 1);
    });

    it('should plot non-uniform value axis with slider width 600 (stride=2)', function () {
        const POINT_COUNT = 1000;
        const data = new Float64Array((POINT_COUNT + 1) * 2);
        let off = 0;
        for (let j = 0; j < POINT_COUNT; j++) {
            data[off++] = j;
            data[off++] = 500 + 400 * Math.sin(j);
        }
        data[off++] = 10000;
        data[off++] = 0;

        chart.setOption({
            xAxis: { type: 'value' },
            yAxis: { type: 'value' },
            dataZoom: [{
                type: 'slider',
                xAxisIndex: [0],
                left: 100,
                width: 600
            }],
            series: [{
                type: 'line',
                smooth: false,
                data,
                animation: false,
                showSymbol: false,
                dimensions: ['x', 'y']
            }]
        });

        const { size, polylinePts } = getShadowPoints(chart);
        expect(polylinePts[0][0]).toBeCloseTo(0, 1);
        expect(polylinePts[polylinePts.length - 2][0]).toBeCloseTo(998 / 10000 * size[0], 1);
        expect(polylinePts[polylinePts.length - 1][0]).toBeCloseTo(size[0], 1);
    });

    it('should plot vertical value axis slider proportionally', function () {
        const data: number[][] = [];
        for (let j = 0; j < 1000; j++) {
            data.push([1000, j]);
        }
        data.push([0, 10000]);

        chart.setOption({
            xAxis: { type: 'value' },
            yAxis: { type: 'value' },
            dataZoom: [{
                type: 'slider',
                yAxisIndex: [0],
                orient: 'vertical',
                top: 50,
                height: 300
            }],
            series: [{
                type: 'line',
                data,
                animation: false
            }]
        });

        const { size, polylinePts } = getShadowPoints(chart);
        expect(size[0]).toBeCloseTo(300, 1);
        expect(polylinePts[0][0]).toBeCloseTo(0, 1);
        expect(polylinePts[polylinePts.length - 2][0]).toBeCloseTo(999 / 10000 * 300, 1);
        expect(polylinePts[polylinePts.length - 1][0]).toBeCloseTo(300, 1);
    });

    it('should plot inverse value axis slider proportionally', function () {
        const data: number[][] = [[0, 100], [100, 50], [1000, 0]];
        chart.setOption({
            xAxis: { type: 'value', inverse: true },
            yAxis: { type: 'value' },
            dataZoom: [{
                type: 'slider',
                xAxisIndex: [0],
                left: 100,
                width: 400
            }],
            series: [{
                type: 'line',
                data,
                animation: false
            }]
        });

        const { polylinePts } = getShadowPoints(chart);
        expect(polylinePts.map(pt => pt[0])).toEqual([0, 40, 400]);
    });

    it('should plot log axis slider proportionally in log space', function () {
        const data: number[][] = [[1, 10], [10, 20], [100, 30]];
        chart.setOption({
            xAxis: { type: 'log' },
            yAxis: { type: 'value' },
            dataZoom: [{
                type: 'slider',
                xAxisIndex: [0],
                left: 100,
                width: 400
            }],
            series: [{
                type: 'line',
                data,
                animation: false
            }]
        });

        const { polylinePts } = getShadowPoints(chart);
        expect(polylinePts[0][0]).toBeCloseTo(0, 1);
        expect(polylinePts[1][0]).toBeCloseTo(200, 1);
        expect(polylinePts[2][0]).toBeCloseTo(400, 1);
    });

    it('should keep category axis slider evenly spaced', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['a', 'b', 'c', 'd'] },
            yAxis: { type: 'value' },
            dataZoom: [{
                type: 'slider',
                xAxisIndex: [0],
                left: 100,
                width: 300
            }],
            series: [{
                type: 'line',
                data: [10, 20, 30, 40],
                animation: false
            }]
        });

        const { polylinePts } = getShadowPoints(chart);
        expect(polylinePts.map(pt => pt[0])).toEqual([0, 100, 200, 300]);
    });

    it('should handle null and NaN gaps on non-uniform value axis without NaN coords', function () {
        const data: (number | null)[][] = [
            [0, 10],
            [100, null],
            [null, 20],
            [500, 30],
            [1000, NaN],
            [10000, 40]
        ];
        chart.setOption({
            xAxis: { type: 'value' },
            yAxis: { type: 'value' },
            dataZoom: [{
                type: 'slider',
                xAxisIndex: [0],
                left: 100,
                width: 400
            }],
            series: [{
                type: 'line',
                data,
                animation: false
            }]
        });

        const { polylinePts, polygonPts } = getShadowPoints(chart);
        for (const pt of polylinePts) {
            expect(isFinite(pt[0])).toBe(true);
            expect(isFinite(pt[1])).toBe(true);
        }
        for (const pt of polygonPts) {
            expect(isFinite(pt[0])).toBe(true);
            expect(isFinite(pt[1])).toBe(true);
        }
        expect(polylinePts[0][0]).toBeCloseTo(0, 1);
        expect(polylinePts[polylinePts.length - 1][0]).toBeCloseTo(400, 1);
    });

    it('should handle zero-span value axis data without NaN coords', function () {
        chart.setOption({
            xAxis: { type: 'value' },
            yAxis: { type: 'value' },
            dataZoom: [{
                type: 'slider',
                xAxisIndex: [0],
                left: 100,
                width: 400
            }],
            series: [{
                type: 'scatter',
                data: [[5, 10], [5, 20]],
                animation: false
            }]
        });

        const { polylinePts } = getShadowPoints(chart);
        expect(polylinePts.length).toBe(2);
        for (const pt of polylinePts) {
            expect(isFinite(pt[0])).toBe(true);
            expect(isFinite(pt[1])).toBe(true);
        }
    });

    it('should plot non-uniform bar and scatter series proportionally', function () {
        for (const seriesType of ['bar', 'scatter'] as const) {
            chart.setOption({
                xAxis: { type: 'value' },
                yAxis: { type: 'value' },
                dataZoom: [{
                    type: 'slider',
                    xAxisIndex: [0],
                    left: 100,
                    width: 400
                }],
                series: [{
                    type: seriesType,
                    data: [[0, 10], [100, 20], [1000, 0]],
                    animation: false
                }]
            }, true);

            const { polylinePts } = getShadowPoints(chart);
            expect(polylinePts[0][0]).toBeCloseTo(0, 1);
            expect(polylinePts[1][0]).toBeCloseTo(40, 1);
            expect(polylinePts[2][0]).toBeCloseTo(400, 1);
        }
    });
});
