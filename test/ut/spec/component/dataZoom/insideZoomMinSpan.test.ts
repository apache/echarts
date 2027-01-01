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

function getGridRect(chart: EChartsType) {
    const gridModel = getECModel(chart).getComponent('grid', 0) as any;
    return gridModel.coordinateSystem.getRect() as {
        x: number;
        y: number;
        width: number;
        height: number;
    };
}

function getZoomRange(chart: EChartsType): [number, number] {
    const dzModel = getECModel(chart).getComponent('dataZoom', 0) as DataZoomModel;
    return dzModel.getPercentRange() as [number, number];
}

function triggerWheelZoom(
    chart: EChartsType,
    ratioX: number,
    wheelDelta: number
) {
    const rect = getGridRect(chart);
    const zr = chart.getZr();
    zr.trigger('mousewheel', {
        offsetX: rect.x + rect.width * ratioX,
        offsetY: rect.y + rect.height * 0.5,
        wheelDelta: wheelDelta,
        event: {
            preventDefault() {},
            stopPropagation() {}
        }
    });
}

function triggerPinchZoom(
    chart: EChartsType,
    ratioX: number,
    pinchScale: number
) {
    const rect = getGridRect(chart);
    const zr = chart.getZr();
    zr.trigger('pinch', {
        pinchX: rect.x + rect.width * ratioX,
        pinchY: rect.y + rect.height * 0.5,
        pinchScale: pinchScale,
        event: {
            preventDefault() {},
            stopPropagation() {}
        }
    });
}

function createBaseOption(dataZoomOption: Record<string, any>) {
    const data: number[] = [];
    for (let i = 0; i <= 100; i++) {
        data.push(i);
    }
    return {
        animation: false,
        grid: { left: 50, right: 50, top: 50, bottom: 50 },
        xAxis: {
            type: 'category',
            data: data
        },
        yAxis: {
            type: 'value'
        },
        series: [{
            type: 'line',
            data: data
        }],
        dataZoom: [Object.assign({
            type: 'inside',
            throttle: 0,
            moveOnMouseWheel: false,
            zoomOnMouseWheel: true
        }, dataZoomOption)]
    };
}

describe('dataZoom/insideZoomMinSpan', function () {

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({ width: 500, height: 300 });
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should not pan when zooming in repeatedly at minSpan with off-center cursor', function () {
        chart.setOption(createBaseOption({
            minSpan: 30,
            maxSpan: 100,
            start: 0,
            end: 100
        }));

        // Zoom in at 85% until minSpan (30) is just reached (4 steps from 100 -> 30).
        for (let i = 0; i < 4; i++) {
            triggerWheelZoom(chart, 0.85, 5);
        }

        const rangeAtMinSpan = getZoomRange(chart);
        expect(rangeAtMinSpan[1] - rangeAtMinSpan[0]).toBeCloseTo(30, 5);
        expect(rangeAtMinSpan[1]).toBeLessThan(100);

        // Continue zooming in with cursor right-of-center: range must not shift.
        for (let i = 0; i < 5; i++) {
            triggerWheelZoom(chart, 0.85, 5);
        }
        const rangeAfterRightZoom = getZoomRange(chart);
        expect(rangeAfterRightZoom[0]).toBeCloseTo(rangeAtMinSpan[0], 5);
        expect(rangeAfterRightZoom[1]).toBeCloseTo(rangeAtMinSpan[1], 5);

        // Continue zooming in with cursor left-of-center: range must not shift.
        for (let i = 0; i < 5; i++) {
            triggerWheelZoom(chart, 0.15, 5);
        }
        const rangeAfterLeftZoom = getZoomRange(chart);
        expect(rangeAfterLeftZoom[0]).toBeCloseTo(rangeAtMinSpan[0], 5);
        expect(rangeAfterLeftZoom[1]).toBeCloseTo(rangeAtMinSpan[1], 5);
    });

    it('should still anchor at cursor on the transition step reaching minSpan', function () {
        chart.setOption(createBaseOption({
            minSpan: 30,
            maxSpan: 100,
            start: 50,
            end: 85 // span = 35; wheelDelta=5 scales by 1/1.4 -> 25 < 30
        }));

        // Cursor at ratio 0.85 within [50, 85] => percentPoint = 50 + 0.85 * 35 = 79.75
        // Clamped scale = 30 / 35
        // Expected start = (50 - 79.75) * (30 / 35) + 79.75 = 54.25
        // Expected end   = (85 - 79.75) * (30 / 35) + 79.75 = 84.25
        triggerWheelZoom(chart, 0.85, 5);
        const range = getZoomRange(chart);
        expect(range[0]).toBeCloseTo(54.25, 5);
        expect(range[1]).toBeCloseTo(84.25, 5);
    });

    it('should still zoom out normally from minSpan', function () {
        chart.setOption(createBaseOption({
            minSpan: 30,
            maxSpan: 100,
            start: 35,
            end: 65
        }));

        triggerWheelZoom(chart, 0.5, -5);
        const range = getZoomRange(chart);
        expect(range[1] - range[0]).toBeCloseTo(42, 5);
        expect(range[0]).toBeLessThan(35);
        expect(range[1]).toBeGreaterThan(65);
    });

    it('should not pan when pinching in repeatedly at minSpan', function () {
        chart.setOption(createBaseOption({
            minSpan: 30,
            maxSpan: 100,
            start: 40,
            end: 70
        }));

        for (let i = 0; i < 5; i++) {
            triggerPinchZoom(chart, 0.85, 1.5);
        }

        const range = getZoomRange(chart);
        expect(range[0]).toBeCloseTo(40, 5);
        expect(range[1]).toBeCloseTo(70, 5);
    });

    it('should not pan when zooming out repeatedly at maxSpan with off-center cursor', function () {
        chart.setOption(createBaseOption({
            maxSpan: 50,
            start: 20,
            end: 70
        }));

        // Continue zooming out with cursor right-of-center: range must not shift.
        for (let i = 0; i < 5; i++) {
            triggerWheelZoom(chart, 0.85, -5);
        }
        const rangeAfterRightZoom = getZoomRange(chart);
        expect(rangeAfterRightZoom[0]).toBeCloseTo(20, 5);
        expect(rangeAfterRightZoom[1]).toBeCloseTo(70, 5);

        // Continue zooming out with cursor left-of-center: range must not shift.
        for (let i = 0; i < 5; i++) {
            triggerWheelZoom(chart, 0.15, -5);
        }
        const rangeAfterLeftZoom = getZoomRange(chart);
        expect(rangeAfterLeftZoom[0]).toBeCloseTo(20, 5);
        expect(rangeAfterLeftZoom[1]).toBeCloseTo(70, 5);
    });

    it('should zoom in and out normally when minSpan and maxSpan are null', function () {
        chart.setOption(createBaseOption({
            minSpan: null,
            maxSpan: null,
            start: 20,
            end: 80
        }));

        triggerWheelZoom(chart, 0.5, 5);
        const zoomedIn = getZoomRange(chart);
        expect(zoomedIn[1] - zoomedIn[0]).toBeCloseTo(60 / 1.4, 5);

        triggerWheelZoom(chart, 0.5, -5);
        const zoomedOut = getZoomRange(chart);
        expect(zoomedOut[1] - zoomedOut[0]).toBeCloseTo(60, 5);
    });

    it('should not pan when minValueSpan is reached', function () {
        chart.setOption(createBaseOption({
            minValueSpan: 30,
            start: 20,
            end: 50 // value span is 30 out of 100
        }));

        for (let i = 0; i < 5; i++) {
            triggerWheelZoom(chart, 0.85, 5);
        }
        const range = getZoomRange(chart);
        expect(range[0]).toBeCloseTo(20, 5);
        expect(range[1]).toBeCloseTo(50, 5);
    });

});
