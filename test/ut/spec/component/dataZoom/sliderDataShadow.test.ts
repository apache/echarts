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

import { createChart, getGraphicElements } from '../../../core/utHelper';
import { EChartsType } from '../../../../../src/echarts';
import * as graphic from '../../../../../src/util/graphic';

function getDataShadowShapes(chart: EChartsType, dataZoomIndex = 0) {
    const elements = getGraphicElements(chart, 'dataZoom', dataZoomIndex);
    const polygons = elements.filter(
        (el): el is graphic.Polygon => el instanceof graphic.Polygon
    );
    const polylines = elements.filter(
        (el): el is graphic.Polyline => el instanceof graphic.Polyline
    );
    return { polygons, polylines };
}

function expectNoNaNPoints(points: number[][]) {
    points.forEach(pt => {
        expect(Number.isFinite(pt[0])).toBe(true);
        expect(Number.isFinite(pt[1])).toBe(true);
    });
}

describe('dataZoom/sliderDataShadow connectNulls', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart({ width: 500, height: 400 });
    });

    afterEach(function () {
        chart.dispose();
    });

    it('connects interior null/undefined/NaN gaps when connectNulls is true', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C', 'D', 'E'] },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', showDataShadow: true, start: 20, end: 80 }],
            series: [{
                type: 'line',
                connectNulls: true,
                data: [10, null, undefined, NaN, 20]
            }]
        });

        const { polygons, polylines } = getDataShadowShapes(chart);
        // 3 segments: left unselected (dataBackground), selected (selectedDataBackground), right unselected
        expect(polygons.length).toBe(3);
        expect(polylines.length).toBe(3);

        polylines.forEach(polyline => {
            const pts = polyline.shape.points;
            expectNoNaNPoints(pts);
            // Should only contain the two valid endpoints, with no baseline drop (y === 0) in between
            expect(pts.length).toBe(2);
            expect(pts[0][0]).toBeCloseTo(0);
            expect(pts[0][1]).toBeGreaterThan(0);
            expect(pts[1][0]).toBeGreaterThan(pts[0][0]);
            expect(pts[1][1]).toBeGreaterThan(pts[0][1]);
        });

        polygons.forEach(polygon => {
            const pts = polygon.shape.points;
            expectNoNaNPoints(pts);
            // 2 baseline closing points + 2 valid data points
            expect(pts.length).toBe(4);
            expect(pts[0][1]).toBe(0);
            expect(pts[1][1]).toBe(0);
            expect(pts[2][1]).toBeGreaterThan(0);
            expect(pts[3][1]).toBeGreaterThan(pts[2][1]);
            // Baseline closing x coords match last and first valid x coords
            expect(pts[0][0]).toBeCloseTo(pts[3][0]);
            expect(pts[1][0]).toBeCloseTo(pts[2][0]);
        });
    });

    it('keeps leading nulls empty and starts polygon at first valid point when connectNulls is true', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C', 'D'] },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', showDataShadow: true }],
            series: [{
                type: 'line',
                connectNulls: true,
                data: [null, null, 10, 20]
            }]
        });

        const { polygons, polylines } = getDataShadowShapes(chart);
        const linePts = polylines[0].shape.points;
        const polyPts = polygons[0].shape.points;

        expectNoNaNPoints(linePts);
        expectNoNaNPoints(polyPts);

        expect(linePts.length).toBe(2);
        // First valid point is at index 2 of 4 -> 2/3 of slider width (strictly > 0)
        expect(linePts[0][0]).toBeGreaterThan(0);
        expect(linePts[1][0]).toBeGreaterThan(linePts[0][0]);

        // Polygon must close at first valid x (not x=0) and last valid x
        expect(polyPts.length).toBe(4);
        expect(polyPts[0][0]).toBeCloseTo(linePts[1][0]);
        expect(polyPts[0][1]).toBe(0);
        expect(polyPts[1][0]).toBeCloseTo(linePts[0][0]);
        expect(polyPts[1][1]).toBe(0);
    });

    it('keeps trailing nulls empty and ends polygon at last valid point when connectNulls is true', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C', 'D'] },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', showDataShadow: true }],
            series: [{
                type: 'line',
                connectNulls: true,
                data: [10, 20, null, null]
            }]
        });

        const { polygons, polylines } = getDataShadowShapes(chart);
        const linePts = polylines[0].shape.points;
        const polyPts = polygons[0].shape.points;

        expectNoNaNPoints(linePts);
        expectNoNaNPoints(polyPts);

        expect(linePts.length).toBe(2);
        expect(linePts[0][0]).toBeCloseTo(0);
        // Last valid point is at index 1 of 4 -> 1/3 of slider width
        expect(linePts[1][0]).toBeGreaterThan(0);

        // Polygon must close at last valid x (not full slider width)
        expect(polyPts.length).toBe(4);
        expect(polyPts[0][0]).toBeCloseTo(linePts[1][0]);
        expect(polyPts[0][1]).toBe(0);
        expect(polyPts[1][0]).toBeCloseTo(0);
        expect(polyPts[1][1]).toBe(0);
    });

    it('handles all-null series without errors or NaN geometry', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', showDataShadow: true }],
            series: [{
                type: 'line',
                connectNulls: true,
                data: [null, null, null]
            }]
        });

        const { polygons, polylines } = getDataShadowShapes(chart);
        expect(polygons.length).toBe(3);
        expect(polylines.length).toBe(3);
        expect(polylines[0].shape.points.length).toBe(0);
        expect(polygons[0].shape.points.length).toBe(0);
    });

    it('handles single valid point surrounded by nulls cleanly', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', showDataShadow: true }],
            series: [{
                type: 'line',
                connectNulls: true,
                data: [null, 10, null]
            }]
        });

        const { polygons, polylines } = getDataShadowShapes(chart);
        const linePts = polylines[0].shape.points;
        const polyPts = polygons[0].shape.points;

        expectNoNaNPoints(linePts);
        expectNoNaNPoints(polyPts);
        expect(linePts.length).toBe(1);
        expect(linePts[0][0]).toBeGreaterThan(0);
        expect(polyPts.length).toBe(3);
        expect(polyPts[0][0]).toBeCloseTo(linePts[0][0]);
        expect(polyPts[1][0]).toBeCloseTo(linePts[0][0]);
    });

    it('preserves existing gap behavior when connectNulls is false or omitted', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', showDataShadow: true }],
            series: [{
                type: 'line',
                data: [10, null, 20]
            }]
        });

        const { polygons, polylines } = getDataShadowShapes(chart);
        const linePts = polylines[0].shape.points;
        const polyPts = polygons[0].shape.points;

        // Drops to baseline y=0 at null boundary: [x0, y0], [x0, 0], [x2, 0], [x2, y2]
        expect(linePts.length).toBe(4);
        expect(linePts[1][1]).toBe(0);
        expect(linePts[2][1]).toBe(0);
        expect(polyPts.length).toBe(6);
    });

    it('supports time axis with non-uniform timestamps and connectNulls: true', function () {
        const t0 = new Date('2020-01-01T00:00:00Z').getTime();
        const t1 = new Date('2020-01-02T00:00:00Z').getTime();
        const t2 = new Date('2020-01-05T00:00:00Z').getTime();
        const t3 = new Date('2020-01-11T00:00:00Z').getTime();

        chart.setOption({
            xAxis: { type: 'time' },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', showDataShadow: true }],
            series: [{
                type: 'line',
                connectNulls: true,
                data: [[t0, 10], [t1, null], [t2, 30], [t3, 20]]
            }]
        });

        const { polygons, polylines } = getDataShadowShapes(chart);
        const linePts = polylines[0].shape.points;
        const polyPts = polygons[0].shape.points;

        expectNoNaNPoints(linePts);
        expectNoNaNPoints(polyPts);
        expect(linePts.length).toBe(3);
        // Non-uniform spacing: (t2 - t0) / (t3 - t0) = 4 / 10 = 0.4
        const totalWidth = linePts[2][0] - linePts[0][0];
        expect(totalWidth).toBeGreaterThan(0);
        expect((linePts[1][0] - linePts[0][0]) / totalWidth).toBeCloseTo(0.4, 5);
        expect(polyPts.length).toBe(5);
    });

    it('supports value axis, vertical orient, and inverse axis with connectNulls: true', function () {
        chart.setOption({
            xAxis: { type: 'value' },
            yAxis: { type: 'value', inverse: true },
            dataZoom: [{
                type: 'slider',
                yAxisIndex: 0,
                orient: 'vertical',
                showDataShadow: true
            }],
            series: [{
                type: 'line',
                connectNulls: true,
                data: [[10, 0], [null, 5], [30, 10]]
            }]
        });

        const { polygons, polylines } = getDataShadowShapes(chart);
        const linePts = polylines[0].shape.points;
        const polyPts = polygons[0].shape.points;

        expectNoNaNPoints(linePts);
        expectNoNaNPoints(polyPts);
        expect(linePts.length).toBe(2);
        expect(linePts[0][1]).toBeGreaterThan(0);
        expect(linePts[1][1]).toBeGreaterThan(linePts[0][1]);
        expect(polyPts.length).toBe(4);
        expect(polyPts[0][0]).toBeCloseTo(linePts[1][0]);
        expect(polyPts[1][0]).toBeCloseTo(linePts[0][0]);
    });

    it('handles negative and mixed positive/negative value ranges cleanly', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C', 'D'] },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', showDataShadow: true }],
            series: [{
                type: 'line',
                connectNulls: true,
                data: [-50, null, 30, -10]
            }]
        });

        const { polygons, polylines } = getDataShadowShapes(chart);
        const linePts = polylines[0].shape.points;
        const polyPts = polygons[0].shape.points;

        expectNoNaNPoints(linePts);
        expectNoNaNPoints(polyPts);
        expect(linePts.length).toBe(3);
        expect(polyPts.length).toBe(5);
        expect(polyPts[0][1]).toBe(0);
        expect(polyPts[1][1]).toBe(0);
        // -50 < -10 < 30 in shadow y-coords
        expect(linePts[0][1]).toBeLessThan(linePts[2][1]);
        expect(linePts[2][1]).toBeLessThan(linePts[1][1]);
    });

    it('does not affect non-line series such as bar', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', showDataShadow: true }],
            series: [{
                type: 'bar',
                data: [10, null, 20]
            }]
        });

        const { polylines } = getDataShadowShapes(chart);
        const linePts = polylines[0].shape.points;
        expect(linePts.length).toBe(4);
        expect(linePts[1][1]).toBe(0);
        expect(linePts[2][1]).toBe(0);
    });

    it('updates data shadow when connectNulls is toggled via setOption', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', showDataShadow: true }],
            series: [{
                type: 'line',
                connectNulls: false,
                data: [10, null, 20]
            }]
        });

        expect(getDataShadowShapes(chart).polylines[0].shape.points.length).toBe(4);

        chart.setOption({
            series: [{
                connectNulls: true
            }]
        });

        expect(getDataShadowShapes(chart).polylines[0].shape.points.length).toBe(2);

        chart.setOption({
            series: [{
                connectNulls: false
            }]
        });

        expect(getDataShadowShapes(chart).polylines[0].shape.points.length).toBe(4);
    });

});
