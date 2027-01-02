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
import DataZoomModel from '../../../../../src/component/dataZoom/DataZoomModel';
import CartesianAxisModel from '../../../../../src/coord/cartesian/AxisModel';


function getAxisExtent(chart: EChartsType, axisType: 'xAxis' | 'yAxis'): number[] {
    return (getECModel(chart).getComponent(axisType, 0) as CartesianAxisModel).axis.scale.getExtent().slice();
}

function dispatchPan(
    chart: EChartsType,
    x0: number,
    y0: number,
    x1: number,
    y1: number
): void {
    const zr = chart.getZr();
    const dummy = { which: 1, button: 0, preventDefault: () => {}, stopPropagation: () => {} };
    zr.handler.dispatch('mousedown', Object.assign({ zrX: x0, zrY: y0 }, dummy));
    zr.handler.dispatch('mousemove', Object.assign({ zrX: x1, zrY: y1 }, dummy));
    zr.handler.dispatch('mouseup', Object.assign({ zrX: x1, zrY: y1 }, dummy));
}

function dispatchWheel(
    chart: EChartsType,
    x: number,
    y: number,
    zrDelta: number
): void {
    chart.getZr().handler.dispatch('mousewheel', {
        zrX: x,
        zrY: y,
        zrDelta,
        preventDefault: () => {},
        stopPropagation: () => {}
    });
}

describe('dataZoom/insidePan', function () {

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({ width: 600, height: 400 });
    });

    afterEach(function () {
        chart.dispose();
    });

    it('keeps zoomed y-axis extent stable when panning horizontally from initial percent mode (#21265)', function () {
        // Points in x=[0, 10] have y in [0, 100]. Outlier at x=12 drops minY to -100.
        const data = [
            [0, 0],
            [5, 30],
            [10, 100],
            [12, -100],
            [20, 40],
            [30, 80]
        ];
        chart.setOption({
            animation: false,
            grid: { left: 50, right: 50, top: 50, bottom: 50 },
            xAxis: { type: 'value' },
            yAxis: { type: 'value' },
            dataZoom: [
                { type: 'inside', xAxisIndex: 0, start: 0, end: 35, throttle: 0 },
                { type: 'inside', yAxisIndex: 0, start: 20, end: 40, throttle: 0 }
            ],
            series: [{ type: 'scatter', data }]
        });

        const initialYExtent = getAxisExtent(chart, 'yAxis');
        expect(initialYExtent).toEqual([20, 40]);

        // Pure horizontal pan (dy = 0) across x = 12 where minY drops to -100.
        dispatchPan(chart, 300, 200, 220, 200);
        expect(getAxisExtent(chart, 'xAxis')[1]).toBeGreaterThan(12);
        expect(getAxisExtent(chart, 'yAxis')[0]).toBeCloseTo(initialYExtent[0], 6);
        expect(getAxisExtent(chart, 'yAxis')[1]).toBeCloseTo(initialYExtent[1], 6);

        // Continue panning right across [20, 30] where filtered data only has y in [40, 80].
        dispatchPan(chart, 450, 200, 50, 200);
        dispatchPan(chart, 450, 200, 50, 200);
        expect(getAxisExtent(chart, 'xAxis')[0]).toBeGreaterThan(12);
        expect(getAxisExtent(chart, 'yAxis')[0]).toBeCloseTo(initialYExtent[0], 6);
        expect(getAxisExtent(chart, 'yAxis')[1]).toBeCloseTo(initialYExtent[1], 6);
    });

    it('preserves value mode across small dy jitter and sparse orthogonal slices (#21265)', function () {
        const data = [
            [0, -150],
            [5, 0],
            [10, 100],
            [12, -200],
            [25, 20],
            [35, 80]
        ];
        chart.setOption({
            animation: false,
            grid: { left: 50, right: 50, top: 50, bottom: 50 },
            xAxis: { type: 'value' },
            yAxis: { type: 'value' },
            dataZoom: [
                { type: 'inside', xAxisIndex: 0, startValue: 0, endValue: 10, throttle: 0 },
                { type: 'inside', yAxisIndex: 0, startValue: -120, endValue: -80, throttle: 0 }
            ],
            series: [{ type: 'scatter', data }]
        });

        const yDz = getECModel(chart).getComponent('dataZoom', 1) as DataZoomModel;
        expect(yDz.getRangePropMode()).toEqual(['value', 'value']);
        expect(getAxisExtent(chart, 'yAxis')).toEqual([-120, -80]);

        // Horizontal drag with 1px vertical tremor must keep Y in value mode.
        dispatchPan(chart, 300, 200, 220, 201);
        expect(yDz.getRangePropMode()).toEqual(['value', 'value']);
        const afterJitterExtent = getAxisExtent(chart, 'yAxis');
        expect(Math.abs(afterJitterExtent[0] - (-120))).toBeLessThan(1);
        expect(Math.abs(afterJitterExtent[1] - (-80))).toBeLessThan(1);

        // Further horizontal pans into [17, 27] where only [25, 20] falls in X (minY=20 > -80) must NOT clamp Y.
        dispatchPan(chart, 450, 200, 50, 200);
        dispatchPan(chart, 450, 200, 50, 200);
        expect(getAxisExtent(chart, 'xAxis')[0]).toBeGreaterThan(15);
        expect(getAxisExtent(chart, 'yAxis')[0]).toBeCloseTo(afterJitterExtent[0], 6);
        expect(getAxisExtent(chart, 'yAxis')[1]).toBeCloseTo(afterJitterExtent[1], 6);
    });

    it('keeps y stable after wheel zoom + horizontal pan and returns to percent mode at 0..100', function () {
        const data = [
            [0, 0],
            [10, 50],
            [20, 100],
            [25, -200],
            [40, 60],
            [50, 90]
        ];
        chart.setOption({
            animation: false,
            grid: { left: 50, right: 50, top: 50, bottom: 50 },
            xAxis: { type: 'value' },
            yAxis: { type: 'value' },
            dataZoom: [
                { type: 'inside', xAxisIndex: 0, throttle: 0 },
                { type: 'inside', yAxisIndex: 0, throttle: 0 }
            ],
            series: [{ type: 'scatter', data }]
        });

        for (let i = 0; i < 4; i++) {
            dispatchWheel(chart, 200, 200, 5);
        }

        const yDz = getECModel(chart).getComponent('dataZoom', 1) as DataZoomModel;
        expect(yDz.getRangePropMode()).toEqual(['value', 'value']);
        const zoomedXExtent = getAxisExtent(chart, 'xAxis');
        const zoomedYExtent = getAxisExtent(chart, 'yAxis');

        // Horizontal pan across outlier [25, -200] moves X while keeping wheel-zoomed Y intact.
        dispatchPan(chart, 350, 200, 150, 200);
        expect(getAxisExtent(chart, 'xAxis')[0]).toBeGreaterThan(zoomedXExtent[0]);
        expect(getAxisExtent(chart, 'yAxis')[0]).toBeCloseTo(zoomedYExtent[0], 6);
        expect(getAxisExtent(chart, 'yAxis')[1]).toBeCloseTo(zoomedYExtent[1], 6);

        // Zooming all the way back out restores [0, 100] percent mode.
        for (let i = 0; i < 10; i++) {
            dispatchWheel(chart, 200, 200, -5);
        }
        expect(yDz.getRangePropMode()).toEqual(['percent', 'percent']);
        expect([yDz.option.start, yDz.option.end]).toEqual([0, 100]);
    });

    it('continues auto-fitting unzoomed y-axis [0, 100] when panning zoomed x-axis', function () {
        const data = [
            [0, 10],
            [5, 20],
            [20, 500],
            [30, 1000]
        ];
        chart.setOption({
            animation: false,
            grid: { left: 50, right: 50, top: 50, bottom: 50 },
            xAxis: { type: 'value' },
            yAxis: { type: 'value', scale: true },
            dataZoom: [
                { type: 'inside', xAxisIndex: 0, start: 0, end: 40, throttle: 0 },
                { type: 'inside', yAxisIndex: 0, start: 0, end: 100, filterMode: 'empty', throttle: 0 }
            ],
            series: [{ type: 'line', data }]
        });

        const yDz = getECModel(chart).getComponent('dataZoom', 1) as DataZoomModel;
        expect(getAxisExtent(chart, 'yAxis')).toEqual([10, 20]);

        dispatchPan(chart, 450, 200, 50, 200);
        expect(yDz.getRangePropMode()).toEqual(['percent', 'percent']);
        expect(getAxisExtent(chart, 'yAxis')[1]).toBeGreaterThan(20);
    });

    it('pans category axis smoothly in percent mode and handles empty series safely', function () {
        chart.setOption({
            animation: false,
            grid: { left: 50, right: 50, top: 50, bottom: 50 },
            xAxis: { type: 'category', data: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'inside', xAxisIndex: 0, start: 0, end: 50, throttle: 0 }],
            series: [{ type: 'bar', data: [1, 2, 3, 4, 5, 6, 7, 8] }]
        });

        const xDz = getECModel(chart).getComponent('dataZoom', 0) as DataZoomModel;
        // Small 5px drag (< 1 category width) must advance percent smoothly rather than rounding-lock.
        dispatchPan(chart, 300, 200, 295, 200);
        expect(xDz.getRangePropMode()).toEqual(['percent', 'percent']);
        expect(xDz.option.start).toBeGreaterThan(0);

        // Empty series must not throw when roaming.
        chart.setOption({
            xAxis: { type: 'value' },
            yAxis: { type: 'value' },
            dataZoom: [
                { type: 'inside', xAxisIndex: 0, throttle: 0 },
                { type: 'inside', yAxisIndex: 0, throttle: 0 }
            ],
            series: []
        }, true);
        expect(() => {
            dispatchWheel(chart, 250, 200, 5);
            dispatchPan(chart, 250, 200, 200, 210);
        }).not.toThrow();
    });

    it('keeps linked vertical slider synchronized in value mode during canvas horizontal pan', function () {
        const data = [
            [0, 0],
            [5, 30],
            [10, 100],
            [12, -100],
            [20, 40],
            [30, 80]
        ];
        chart.setOption({
            animation: false,
            grid: { left: 50, right: 50, top: 50, bottom: 50 },
            xAxis: { type: 'value' },
            yAxis: { type: 'value' },
            dataZoom: [
                { type: 'inside', xAxisIndex: 0, start: 0, end: 35, throttle: 0 },
                { type: 'slider', xAxisIndex: 0, start: 0, end: 35 },
                { type: 'slider', orient: 'vertical', yAxisIndex: 0, start: 20, end: 40 }
            ],
            series: [{ type: 'scatter', data }]
        });

        const ySlider = getECModel(chart).getComponent('dataZoom', 2) as DataZoomModel;
        const initialYExtent = getAxisExtent(chart, 'yAxis');
        expect(initialYExtent).toEqual([20, 40]);

        dispatchPan(chart, 300, 200, 220, 200);
        expect(getAxisExtent(chart, 'xAxis')[1]).toBeGreaterThan(12);
        expect(ySlider.getRangePropMode()).toEqual(['value', 'value']);
        expect(getAxisExtent(chart, 'yAxis')[0]).toBeCloseTo(initialYExtent[0], 6);
        expect(getAxisExtent(chart, 'yAxis')[1]).toBeCloseTo(initialYExtent[1], 6);
    });

});
