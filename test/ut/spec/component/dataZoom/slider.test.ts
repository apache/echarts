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

import { ElementEvent } from 'zrender/src/Element';
import Polyline from 'zrender/src/graphic/shape/Polyline';
import Text from 'zrender/src/graphic/Text';
import { EChartsType } from '../../../../../src/echarts';
import DataZoomModel from '../../../../../src/component/dataZoom/DataZoomModel';
import SliderZoomModel, { SliderDataZoomOption } from '../../../../../src/component/dataZoom/SliderZoomModel';
import { createChart, getECModel, getGraphicElements } from '../../../core/utHelper';

describe('dataZoom slider on a log axis', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({ height: 500 });
    });

    afterEach(function () {
        chart.dispose();
    });

    function setup(zoom: SliderDataZoomOption = {}) {
        chart.setOption({
            animation: false,
            xAxis: { type: 'value' },
            yAxis: { type: 'log', min: 1, max: 1e6 },
            dataZoom: {
                type: 'slider', yAxisIndex: 0, height: 360, throttle: 0,
                filterMode: 'none', ...zoom
            },
            series: [{ type: 'line', data: [[1, 1], [2, 10], [3, 1000], [1, 1e6]] }]
        });
        return getECModel(chart).getComponent('dataZoom') as SliderZoomModel;
    }

    function drag(index: number, dy: number, dx = 0) {
        const handles = getGraphicElements(chart, 'dataZoom').filter(el => el.draggable && el.type === 'path');
        const event = { event: new MouseEvent('mousemove') } as ElementEvent;
        handles[index].drift(dx, dy, event);
        const labels = getGraphicElements(chart, 'dataZoom')
            .filter(el => el.type === 'text')
            .map(el => (el as Text).style.text);
        handles[index].ondragend(event);
        return labels;
    }

    it('maps equal distances to equal ratios without changing data percentages', function () {
        const zoom = setup();
        drag(1, 180);
        expect(zoom.getValueRange('y', 0)).toEqual([1, 1000]);
        expect(zoom.getPercentRange()[1]).toBeCloseTo(999 / 999999 * 100, 8);
        drag(1, 60);
        expect(zoom.getValueRange('y', 0)).toEqual([1, 100]);
    });

    it('starts a drag at the position of an explicit value', function () {
        const zoom = setup({ startValue: 10, endValue: 1000, realtime: false, handleLabel: { show: true } });
        expect(drag(0, -60)).toEqual(['100', '1000']);
        expect(zoom.getValueRange('y', 0)).toEqual([100, 1000]);
    });

    it('keeps programmatic percentages linear in the data values', function () {
        const zoom = setup({ end: (234567 - 1) / (1e6 - 1) * 100 });
        expect(zoom.getValueRange('y', 0)).toEqual([1, 234567]);
    });

    it('keeps explicit values when a drag does not move the handle', function () {
        const zoom = setup({ startValue: 1, endValue: 1000 });
        let events = 0;
        chart.on('datazoom', () => {
            events++;
        });
        drag(0, 15); // Clamped at the bottom.
        drag(0, 0, 12); // Perpendicular to the slider.
        expect(events).toBe(0);
        chart.setOption({ yAxis: { max: 1e9 } });
        expect(zoom.getValueRange('y', 0)).toEqual([1, 1000]);
    });

    it('keeps fractional values at the lower end of a wide range', function () {
        const zoom = setup();
        drag(0, -12);
        expect(zoom.getValueRange('y', 0)[0]).toBeCloseTo(Math.pow(10, 0.2), 2);
    });

    it('preserves a small lower bound when the percentage span rounds to 100', function () {
        const zoom = setup({ minSpan: 0, maxSpan: 100 });
        chart.setOption({ yAxis: { min: 1e-8, max: 1e12 } });
        drag(0, -18);
        expect(zoom.getValueRange('y', 0)).toEqual([1e-7, 1e12]);
    });

    it('preserves the log span when panning a locked window to the edge', function () {
        const zoom = setup({ zoomLock: true, minValueSpan: 1 });
        chart.setOption({
            yAxis: { min: 1e-8, max: 1e12 },
            dataZoom: { startValue: 1e-8, endValue: 1e11 }
        });
        drag(0, -18);
        expect(zoom.getValueRange('y', 0)).toEqual([1e-7, 1e12]);
    });

    it('applies minValueSpan in data units', function () {
        const zoom = setup({ minValueSpan: 999 });
        drag(1, 300);
        expect(zoom.getValueRange('y', 0)).toEqual([1, 1000]);
    });

    it('keeps a linked inside zoom in sync when the axis extent changes', function () {
        const zoom = setup();
        chart.setOption({ dataZoom: [{}, { type: 'inside', yAxisIndex: 0 }] });
        const inside = getECModel(chart).getComponent('dataZoom', 1) as DataZoomModel;
        const ends: number[] = [];
        chart.on('datazoom', event => {
            ends.push((event as { end: number }).end);
        });

        drag(1, 180);
        expect(ends).toHaveLength(1);
        expect(ends[0]).toBeCloseTo(999 / 999999 * 100, 8);
        expect(inside.getValueRange('y', 0)).toEqual([1, 1000]);

        chart.dispatchAction({ type: 'dataZoom', dataZoomIndex: 1, startValue: 10, endValue: 1000 });
        chart.setOption({ yAxis: { max: 1e9 } });
        expect(ends).toHaveLength(2);
        expect(zoom.getValueRange('y', 0)).toEqual([10, 1000]);
        // The same slider now spans nine decades, i.e. 40 pixels per decade.
        drag(0, -40);
        expect(inside.getValueRange('y', 0)).toEqual([100, 1000]);
    });

    it('handles a reversed horizontal axis with a different log base', function () {
        chart.setOption({
            animation: false,
            xAxis: { type: 'log', logBase: 2, inverse: true, min: 1, max: 4096 },
            yAxis: {},
            dataZoom: { type: 'slider', xAxisIndex: 0, width: 360, throttle: 0 },
            series: [{ type: 'line', data: [[1, 0], [64, 1], [4096, 2]] }]
        });
        drag(1, 0, 180);
        const zoom = getECModel(chart).getComponent('dataZoom') as SliderZoomModel;
        expect(zoom.getValueRange('x', 0)).toEqual([1, 64]);
    });

    it('positions each preview point by its value on the full axis', function () {
        setup({ endValue: 1000, showDataShadow: true });
        const line = getGraphicElements(chart, 'dataZoom').find(el => el.type === 'polyline') as Polyline;
        const points = line.shape.points;
        expect(points[1][0]).toBeCloseTo(60);
        expect(points[2][0]).toBeCloseTo(180);
    });

    it('skips non-positive values before gaps in the preview', function () {
        setup({ showDataShadow: true });
        chart.setOption({ series: [{ data: [[1, -1], [null, 10], [3, 1000], [1, 1e6]] }] });
        const line = getGraphicElements(chart, 'dataZoom').find(el => el.type === 'polyline') as Polyline;
        expect(line.shape.points[0][0]).toBeCloseTo(180);
    });
});
