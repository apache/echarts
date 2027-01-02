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
import type LineSeriesModel from '../../../../../src/chart/line/LineSeries';
import type Polar from '../../../../../src/coord/polar/Polar';
import type PolarModel from '../../../../../src/coord/polar/PolarModel';

function getPolar(chart: EChartsType): Polar {
    const ecModel = getECModel(chart);
    return (ecModel.getComponent('polar', 0) as PolarModel).coordinateSystem as Polar;
}

function getSeriesView(chart: EChartsType, seriesIndex: number): any {
    const seriesModel = getECModel(chart).getSeriesByIndex(seriesIndex);
    return (chart as any).getViewOfSeriesModel(seriesModel);
}

describe('dataZoom/polar radiusAxis negative radius', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({ width: 400, height: 400 });
    });

    afterEach(function () {
        chart.dispose();
    });

    it('repro #14261: all values below startValue are hidden instead of flipping across origin', function () {
        chart.setOption({
            animation: false,
            angleAxis: { type: 'category', data: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'] },
            dataZoom: { type: 'inside', filterMode: 'none', radiusAxisIndex: 0, startValue: 8, endValue: 15 },
            radiusAxis: { min: 0, max: 15 },
            polar: {},
            series: [
                {
                    type: 'line',
                    data: [2, 2, 2, 2, 2, 2, 2],
                    coordinateSystem: 'polar',
                    name: 'A',
                    itemStyle: { color: 'blue' }
                },
                {
                    type: 'line',
                    data: [4, 4, 4, 4, 4, 4, 4],
                    coordinateSystem: 'polar',
                    name: 'B',
                    itemStyle: { color: 'red' }
                },
                {
                    type: 'line',
                    data: [6, 6, 6, 6, 6, 6, 6],
                    coordinateSystem: 'polar',
                    name: 'C',
                    itemStyle: { color: 'green' }
                }
            ],
            legend: { show: true, data: ['A', 'B', 'C'] }
        });

        const ecModel = getECModel(chart);
        for (let s = 0; s < 3; s++) {
            const seriesModel = ecModel.getSeriesByIndex(s) as LineSeriesModel;
            const points = seriesModel.getData().getLayout('points') as Float32Array;
            for (let i = 0; i < points.length; i++) {
                expect(isNaN(points[i])).toBe(true);
            }
            const view = getSeriesView(chart, s);
            expect(view._symbolDraw.group.children().length).toBe(0);
            const polyPoints = view._polyline.shape.points;
            for (let i = 0; i < polyPoints.length; i++) {
                expect(isNaN(polyPoints[i])).toBe(true);
            }
        }
    });

    it('mixed polar line hides out-of-range symbols and connects adjacent crossings at origin', function () {
        chart.setOption({
            animation: false,
            angleAxis: { type: 'category', data: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6'] },
            dataZoom: { type: 'inside', filterMode: 'none', radiusAxisIndex: 0, startValue: 8, endValue: 15 },
            radiusAxis: { min: 0, max: 15 },
            polar: {},
            series: [
                { type: 'line', data: [2, 10, 12, 4, 14, 6], coordinateSystem: 'polar' }
            ]
        });

        const polar = getPolar(chart);
        const seriesModel = getECModel(chart).getSeriesByIndex(0) as LineSeriesModel;
        const rawPoints = seriesModel.getData().getLayout('points') as Float32Array;
        const view = getSeriesView(chart, 0);
        const polyPoints = view._polyline.shape.points as ArrayLike<number>;

        // Only 3 symbols (values 10, 12, 14) should be rendered
        expect(view._symbolDraw.group.children().length).toBe(3);

        // Raw layout points for negative-radius values are NaN
        for (const idx of [0, 3, 5]) {
            expect(isNaN(rawPoints[idx * 2])).toBe(true);
            expect(isNaN(rawPoints[idx * 2 + 1])).toBe(true);
            // Adjacent to valid points, polyline uses origin (cx, cy) instead of flipping
            expect(polyPoints[idx * 2]).toBeCloseTo(polar.cx, 3);
            expect(polyPoints[idx * 2 + 1]).toBeCloseTo(polar.cy, 3);
        }

        // In-range points remain at expected radii
        const area = polar.getArea();
        const radiusAxis = polar.getRadiusAxis();
        for (const [idx, val] of [[1, 10], [2, 12], [4, 14]] as const) {
            const dx = polyPoints[idx * 2] - polar.cx;
            const dy = polyPoints[idx * 2 + 1] - polar.cy;
            const r = Math.sqrt(dx * dx + dy * dy);
            expect(r).toBeCloseTo(radiusAxis.dataToRadius(val), 3);
            expect(area.contain(polyPoints[idx * 2], polyPoints[idx * 2 + 1])).toBe(true);
        }
    });

    it('consecutive negative-radius points only pull boundary neighbors to origin', function () {
        chart.setOption({
            animation: false,
            angleAxis: { type: 'category', data: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7'] },
            dataZoom: { type: 'inside', filterMode: 'none', radiusAxisIndex: 0, startValue: 8, endValue: 15 },
            radiusAxis: { min: 0, max: 15 },
            polar: {},
            series: [
                { type: 'line', data: [2, 4, 10, 12, 6, 2, 4], coordinateSystem: 'polar' }
            ]
        });

        const polar = getPolar(chart);
        const view = getSeriesView(chart, 0);
        const polyPoints = view._polyline.shape.points as ArrayLike<number>;

        expect(view._symbolDraw.group.children().length).toBe(2);

        // Non-adjacent out-of-range points stay NaN
        for (const idx of [0, 5, 6]) {
            expect(isNaN(polyPoints[idx * 2])).toBe(true);
            expect(isNaN(polyPoints[idx * 2 + 1])).toBe(true);
        }
        // Boundary out-of-range points connect at origin
        for (const idx of [1, 4]) {
            expect(polyPoints[idx * 2]).toBeCloseTo(polar.cx, 3);
            expect(polyPoints[idx * 2 + 1]).toBeCloseTo(polar.cy, 3);
        }
    });

    it('preserves NaN for null data and filterMode empty', function () {
        chart.setOption({
            animation: false,
            angleAxis: { type: 'category', data: ['S1', 'S2', 'S3', 'S4'] },
            dataZoom: { type: 'inside', filterMode: 'none', radiusAxisIndex: 0, startValue: 8, endValue: 15 },
            radiusAxis: { min: 0, max: 15 },
            polar: {},
            series: [
                { type: 'line', data: [null, 10, 12, null], coordinateSystem: 'polar' }
            ]
        });
        let polyPoints = getSeriesView(chart, 0)._polyline.shape.points as ArrayLike<number>;
        expect(isNaN(polyPoints[0])).toBe(true);
        expect(isNaN(polyPoints[6])).toBe(true);

        chart.setOption({
            dataZoom: { type: 'inside', filterMode: 'empty', radiusAxisIndex: 0, startValue: 8, endValue: 15 },
            series: [
                { type: 'line', data: [2, 10, 12, 4], coordinateSystem: 'polar' }
            ]
        });
        polyPoints = getSeriesView(chart, 0)._polyline.shape.points as ArrayLike<number>;
        expect(isNaN(polyPoints[0])).toBe(true);
        expect(isNaN(polyPoints[6])).toBe(true);
    });

    it('supports filterMode filter and weakFilter without errors or flipping', function () {
        for (const filterMode of ['filter', 'weakFilter'] as const) {
            chart.setOption({
                animation: false,
                angleAxis: { type: 'category', data: ['S1', 'S2', 'S3', 'S4', 'S5'] },
                dataZoom: { type: 'inside', filterMode, radiusAxisIndex: 0, startValue: 8, endValue: 15 },
                radiusAxis: { min: 0, max: 15 },
                polar: {},
                series: [
                    { type: 'line', data: [2, 4, 6, 10, 12], coordinateSystem: 'polar' }
                ]
            }, true);

            const view = getSeriesView(chart, 0);
            expect(view._symbolDraw.group.children().length).toBeLessThanOrEqual(2);
            const rawPoints = getECModel(chart).getSeriesByIndex(0).getData().getLayout('points') as Float32Array;
            const polar = getPolar(chart);
            for (let i = 0; i < rawPoints.length; i += 2) {
                if (!isNaN(rawPoints[i])) {
                    const dx = rawPoints[i] - polar.cx;
                    const dy = rawPoints[i + 1] - polar.cy;
                    expect(Math.sqrt(dx * dx + dy * dy)).toBeGreaterThanOrEqual(0);
                }
            }
        }
    });

    it('hides negative-radius points in polar scatter and effectScatter', function () {
        chart.setOption({
            animation: false,
            angleAxis: { type: 'category', data: ['S1', 'S2', 'S3', 'S4', 'S5'] },
            dataZoom: { type: 'inside', filterMode: 'none', radiusAxisIndex: 0, startValue: 8, endValue: 15 },
            radiusAxis: { min: 0, max: 15 },
            polar: {},
            series: [
                { type: 'scatter', data: [2, 4, 6, 10, 12], coordinateSystem: 'polar' },
                { type: 'effectScatter', data: [2, 4, 6, 10, 12], coordinateSystem: 'polar' }
            ]
        });

        for (let s = 0; s < 2; s++) {
            const view = getSeriesView(chart, s);
            expect(view._symbolDraw.group.children().length).toBe(2);
        }
    });

    it('clips polar bar below startValue without flipping', function () {
        chart.setOption({
            animation: false,
            angleAxis: { type: 'category', data: ['S1', 'S2', 'S3', 'S4'] },
            dataZoom: { type: 'inside', filterMode: 'none', radiusAxisIndex: 0, startValue: 8, endValue: 15 },
            radiusAxis: { min: 0, max: 15 },
            polar: {},
            series: [
                { type: 'bar', data: [2, 4, 10, 12], coordinateSystem: 'polar' }
            ]
        });

        const data = getECModel(chart).getSeriesByIndex(0).getData();
        for (let i = 0; i < 2; i++) {
            const el = data.getItemGraphicEl(i) as any;
            expect(el.ignore || (el.shape.r - el.shape.r0 === 0)).toBe(true);
        }
        for (let i = 2; i < 4; i++) {
            const el = data.getItemGraphicEl(i) as any;
            expect(el.ignore).toBeFalsy();
            expect(el.shape.r).toBeGreaterThan(el.shape.r0);
        }
    });

    it('handles inner radius polar.radius [30%, 80%] without flipping negative radius into ring', function () {
        chart.setOption({
            animation: false,
            angleAxis: { type: 'category', data: ['S1', 'S2', 'S3', 'S4'] },
            dataZoom: { type: 'inside', filterMode: 'none', radiusAxisIndex: 0, startValue: 8, endValue: 15 },
            radiusAxis: { min: -5, max: 15 },
            polar: { radius: ['30%', '80%'] },
            series: [
                { type: 'scatter', data: [-2, 6, 10, 12], coordinateSystem: 'polar' }
            ]
        });

        const polar = getPolar(chart);
        const radiusAxis = polar.getRadiusAxis();
        // -2 maps to negative pixel radius -> NaN (hidden, NOT flipped into [r0, r])
        expect(radiusAxis.dataToRadius(-2)).toBeLessThan(0);
        const ptNeg = polar.dataToPoint([-2, 'S1']);
        expect(isNaN(ptNeg[0])).toBe(true);
        expect(isNaN(ptNeg[1])).toBe(true);

        // 6 maps to 0 <= r < r0 -> valid point clipped by inner ring r0
        const r6 = radiusAxis.dataToRadius(6);
        expect(r6).toBeGreaterThanOrEqual(0);
        expect(r6).toBeLessThan(polar.getArea().r0);
        const pt6 = polar.dataToPoint([6, 'S2']);
        expect(isFinite(pt6[0])).toBe(true);
        expect(isFinite(pt6[1])).toBe(true);

        expect(getSeriesView(chart, 0)._symbolDraw.group.children().length).toBe(2);
    });

    it('handles radiusAxis.inverse true when values exceed endValue', function () {
        chart.setOption({
            animation: false,
            angleAxis: { type: 'category', data: ['S1', 'S2', 'S3', 'S4'] },
            dataZoom: { type: 'inside', filterMode: 'none', radiusAxisIndex: 0, startValue: 0, endValue: 8 },
            radiusAxis: { min: 0, max: 15, inverse: true },
            polar: {},
            series: [
                { type: 'line', data: [10, 12, 14, 15], coordinateSystem: 'polar' }
            ]
        });

        expect(getSeriesView(chart, 0)._symbolDraw.group.children().length).toBe(0);
        const rawPoints = getECModel(chart).getSeriesByIndex(0).getData().getLayout('points') as Float32Array;
        for (let i = 0; i < rawPoints.length; i++) {
            expect(isNaN(rawPoints[i])).toBe(true);
        }
    });

    it('clamps stacked polar area base point with negative radius to origin', function () {
        chart.setOption({
            animation: false,
            angleAxis: { type: 'category', data: ['S1', 'S2', 'S3', 'S4'] },
            dataZoom: { type: 'inside', filterMode: 'none', radiusAxisIndex: 0, startValue: 8, endValue: 15 },
            radiusAxis: { min: 0, max: 15 },
            polar: {},
            series: [
                { type: 'line', stack: 's', areaStyle: {}, data: [2, 2, 2, 2], coordinateSystem: 'polar' },
                { type: 'line', stack: 's', areaStyle: {}, data: [8, 8, 8, 8], coordinateSystem: 'polar' }
            ]
        });

        const polar = getPolar(chart);
        const view0 = getSeriesView(chart, 0);
        const view1 = getSeriesView(chart, 1);

        expect(view0._symbolDraw.group.children().length).toBe(0);
        expect(view1._symbolDraw.group.children().length).toBe(4);

        const stackedOnPoints = view1._polygon.shape.stackedOnPoints as Float32Array;
        for (let i = 0; i < stackedOnPoints.length; i += 2) {
            expect(stackedOnPoints[i]).toBeCloseTo(polar.cx, 3);
            expect(stackedOnPoints[i + 1]).toBeCloseTo(polar.cy, 3);
        }
    });

    it('preserves Polar.dataToPoint clamp and boundary behavior and Polar.coordToPoint contract', function () {
        chart.setOption({
            animation: false,
            angleAxis: { type: 'category', data: ['S1', 'S2', 'S3', 'S4'] },
            dataZoom: { type: 'inside', filterMode: 'none', radiusAxisIndex: 0, startValue: 8, endValue: 15 },
            radiusAxis: { min: 0, max: 15 },
            polar: {}
        });

        const polar = getPolar(chart);

        // Exact boundary value === startValue maps to origin (not NaN)
        const ptEdge = polar.dataToPoint([8, 'S1']);
        expect(ptEdge[0]).toBeCloseTo(polar.cx, 3);
        expect(ptEdge[1]).toBeCloseTo(polar.cy, 3);

        // Clamped dataToPoint maps below-min to origin
        const ptClamped = polar.dataToPoint([2, 'S1'], true);
        expect(ptClamped[0]).toBeCloseTo(polar.cx, 3);
        expect(ptClamped[1]).toBeCloseTo(polar.cy, 3);

        // Raw coordToPoint remains unchanged
        const ptRaw = polar.coordToPoint([-50, 0]);
        expect(ptRaw[0]).toBeCloseTo(polar.cx - 50, 3);
        expect(ptRaw[1]).toBeCloseTo(polar.cy, 3);
    });

    it('updates symbols and polyline correctly when animating dataZoom', function () {
        chart.setOption({
            animation: true,
            angleAxis: { type: 'category', data: ['S1', 'S2', 'S3', 'S4'] },
            dataZoom: { type: 'inside', filterMode: 'none', radiusAxisIndex: 0, startValue: 0, endValue: 15 },
            radiusAxis: { min: 0, max: 15 },
            polar: {},
            series: [
                { type: 'line', data: [2, 10, 12, 4], coordinateSystem: 'polar' }
            ]
        });

        expect(getSeriesView(chart, 0)._symbolDraw.group.children().length).toBe(4);

        chart.dispatchAction({
            type: 'dataZoom',
            startValue: 8,
            endValue: 15
        });

        const view = getSeriesView(chart, 0);
        expect(view._symbolDraw.group.children().length).toBe(2);
    });
});
