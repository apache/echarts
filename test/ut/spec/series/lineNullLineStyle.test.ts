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
import { ECPolyline } from '../../../../src/chart/line/poly';
import { HOVER_STATE_EMPHASIS, HOVER_STATE_NORMAL } from '../../../../src/util/states';
import type { ECElement } from '../../../../src/util/types';
import type { LineSeriesOption } from '../../../../src/chart/line/LineSeries';

type Segment = { from: number[], to: number[], curve: boolean };

/**
 * Collect what is really stroked, ignoring `moveTo`s that stroke nothing.
 */
function getSegments(el: ECPolyline): Segment[] {
    const segments: Segment[] = [];
    let pen: number[];
    function drawTo(x: number, y: number, curve: boolean) {
        segments.push({ from: pen, to: [x, y], curve });
        pen = [x, y];
    }
    el.buildPath({
        moveTo(x: number, y: number) {
            pen = [x, y];
        },
        lineTo(x: number, y: number) {
            drawTo(x, y, false);
        },
        bezierCurveTo(x1: number, y1: number, x2: number, y2: number, x: number, y: number) {
            drawTo(x, y, true);
        }
    } as any, el.shape);
    return segments;
}

describe('line_nullLineStyle', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart({ width: 600, height: 400 });
    });
    afterEach(function () {
        chart.dispose();
    });

    function render(series: LineSeriesOption, extra?: object) {
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['a', 'b', 'c', 'd', 'e', 'f'] },
            yAxis: {},
            series: [{ type: 'line', connectNulls: true, data: [1, 2, null, 4, 3, 5], ...series }],
            ...extra
        });
    }

    function getPolylines(): ECPolyline[] {
        return chart.getZr().storage.getDisplayList(true)
            .filter(el => el.type === 'ec-polyline') as ECPolyline[];
    }

    function getPoint(dataIndex: number): number[] {
        const points = (chart as any).getModel().getSeriesByIndex(0).getData().getLayout('points');
        return [points[dataIndex * 2], points[dataIndex * 2 + 1]];
    }

    it('should draw a single line when it is not specified', function () {
        render({});
        const lines = getPolylines();
        expect(lines.length).toBe(1);
        expect(getSegments(lines[0]).length).toBe(4);
    });

    it('should have no effect when `connectNulls` is false', function () {
        render({ connectNulls: false, nullLineStyle: { type: 'dashed' } });
        const lines = getPolylines();
        expect(lines.length).toBe(1);
        expect(getSegments(lines[0]).length).toBe(3);
    });

    it('should only style the segments that connect across null data', function () {
        render({ nullLineStyle: { type: 'dashed' } });
        const [line, nullLine] = getPolylines();

        expect(getSegments(line).map(seg => [seg.from, seg.to])).toEqual([
            [getPoint(0), getPoint(1)],
            [getPoint(3), getPoint(4)],
            [getPoint(4), getPoint(5)]
        ]);
        expect(getSegments(nullLine).map(seg => [seg.from, seg.to])).toEqual([
            [getPoint(1), getPoint(3)]
        ]);
        expect(line.style.lineDash).toBe('solid');
        expect(nullLine.style.lineDash).toBe('dashed');
    });

    it('should not draw leading and trailing null data', function () {
        render({ data: [null, 2, null, null, 3, null], nullLineStyle: { type: 'dashed' } });
        const [line, nullLine] = getPolylines();
        expect(getSegments(line)).toEqual([]);
        expect(getSegments(nullLine).map(seg => [seg.from, seg.to])).toEqual([
            [getPoint(1), getPoint(4)]
        ]);
    });

    it('should inherit unspecified properties from `lineStyle` and the series color', function () {
        render({
            lineStyle: { width: 5, opacity: 0.6 },
            nullLineStyle: { type: 'dotted' }
        }, { color: ['#123456'] });
        const nullLine = getPolylines()[1];
        expect(nullLine.style.lineWidth).toBe(5);
        expect(nullLine.style.opacity).toBe(0.6);
        expect(nullLine.style.stroke).toBe('#123456');

        render({ nullLineStyle: { color: '#f00', width: 1 } });
        expect(getPolylines()[1].style.stroke).toBe('#f00');
        expect(getPolylines()[1].style.lineWidth).toBe(1);
        expect(getPolylines()[0].style.stroke).toBe('#123456');
    });

    it('should keep the curve of a smooth line', function () {
        render({ smooth: true });
        const expected = getSegments(getPolylines()[0]);
        expect(expected.every(seg => seg.curve)).toBe(true);

        render({ smooth: true, nullLineStyle: { type: 'dashed' } });
        const [line, nullLine] = getPolylines();
        const actual = getSegments(line).concat(getSegments(nullLine))
            .sort((a, b) => a.from[0] - b.from[0]);
        expect(actual).toEqual(expected);
        expect(getSegments(nullLine).length).toBe(1);
    });

    (['start', 'middle', 'end'] as const).forEach(function (step) {
        it(`should style the whole connection when step is "${step}"`, function () {
            render({ step });
            const expected = getSegments(getPolylines()[0]);

            chart.clear();
            render({ step, areaStyle: {}, nullLineStyle: { type: 'dashed' } });
            const [line, nullLine] = getPolylines();
            const nullSegments = getSegments(nullLine);

            expect(nullSegments.length).toBe(step === 'middle' ? 3 : 2);
            expect(nullSegments[0].from).toEqual(getPoint(1));
            expect(nullSegments[nullSegments.length - 1].to).toEqual(getPoint(3));
            expect(getSegments(line).length + nullSegments.length).toBe(expected.length);
        });
    });

    it('should not style the segments after a flat step across null data', function () {
        render({ step: 'end', data: [5, null, 5, 8, 8, 8], nullLineStyle: { type: 'dashed' } });
        const nullSegments = getSegments(getPolylines()[1]);
        expect(nullSegments.map(seg => [seg.from, seg.to])).toEqual([
            [getPoint(0), getPoint(2)]
        ]);
    });

    it('should not generate invalid curves when both step and smooth are specified', function () {
        render({ step: 'end', smooth: true, data: [5, 5, null, 5, 8, 8], nullLineStyle: { type: 'dashed' } });
        const coords: number[] = [];
        const ctx = {
            moveTo: (...args: number[]) => coords.push(...args),
            lineTo: (...args: number[]) => coords.push(...args),
            bezierCurveTo: (...args: number[]) => coords.push(...args)
        } as any;
        getPolylines().forEach(line => line.buildPath(ctx, line.shape));
        expect(coords.length).toBeGreaterThan(0);
        expect(coords.every(isFinite)).toBe(true);
    });

    it('should be able to be toggled on step line', function () {
        render({ step: 'end' });
        const count = getSegments(getPolylines()[0]).length;
        render({ step: 'end', nullLineStyle: { type: 'dashed' } });
        expect(getSegments(getPolylines()[1]).length).toBe(2);
        expect(getSegments(getPolylines()[0]).length).toBe(count - 2);
        render({ step: 'end', nullLineStyle: null });
        expect(getPolylines().length).toBe(1);
        expect(getSegments(getPolylines()[0]).length).toBe(count);
    });

    it('should be able to be toggled on step line with non-finite points in log axis', function () {
        const extra = { yAxis: { type: 'log' }, animation: true };
        const series: LineSeriesOption = { step: 'end', data: [10, 0, 100] };
        render(series, extra);
        render(series, extra);
        render({ ...series, nullLineStyle: { type: 'dashed' } }, extra);
        const [line, nullLine] = getPolylines();
        expect(getSegments(line).length).toBe(0);
        expect(getSegments(nullLine).length).toBe(2);
    });

    it('should have the bounding rect of the whole line to share the gradient color', function () {
        const getRect = (line: ECPolyline) => {
            const { x, y, width, height } = line.getBoundingRect();
            return { x, y, width, height };
        };
        render({});
        const expected = getRect(getPolylines()[0]);
        render({ nullLineStyle: { type: 'dashed' } });
        expect(getPolylines().map(getRect)).toEqual([expected, expected]);

        // Should be updated with data.
        render({ data: [1, 9, null, 4, 3, null], nullLineStyle: null });
        const expected2 = getRect(getPolylines()[0]);
        expect(expected2).not.toEqual(expected);
        render({ data: [1, 2, null, 4, 3, 5], nullLineStyle: { type: 'dashed' } });
        render({ data: [1, 9, null, 4, 3, null], nullLineStyle: { type: 'dashed' } });
        expect(getPolylines().map(getRect)).toEqual([expected2, expected2]);
    });

    it('should work on polar', function () {
        chart.setOption({
            animation: false,
            polar: {},
            angleAxis: { type: 'category', data: ['a', 'b', 'c', 'd'] },
            radiusAxis: {},
            series: [{
                type: 'line',
                coordinateSystem: 'polar',
                connectNulls: true,
                nullLineStyle: { type: 'dashed' },
                data: [1, null, 3, 4]
            }]
        });
        const [line, nullLine] = getPolylines();
        expect(getSegments(line).length).toBe(1);
        expect(getSegments(nullLine).map(seg => [seg.from, seg.to])).toEqual([
            [getPoint(0), getPoint(2)]
        ]);
    });

    it('should follow data and option updates', function () {
        render({ nullLineStyle: { type: 'dashed' } });
        render({ data: [1, null, 3, 4, null, 5], nullLineStyle: { type: 'dashed' } });
        expect(getSegments(getPolylines()[1]).map(seg => [seg.from, seg.to])).toEqual([
            [getPoint(0), getPoint(2)],
            [getPoint(3), getPoint(5)]
        ]);

        render({ nullLineStyle: null });
        expect(getPolylines().length).toBe(1);
        expect(getSegments(getPolylines()[0]).length).toBe(4);

        render({ nullLineStyle: { type: 'dashed' } });
        expect(getPolylines().length).toBe(2);

        chart.setOption({ series: [] }, { replaceMerge: ['series'] });
        expect(getPolylines().length).toBe(0);
    });

    it('should share the animated points with the line during update', function () {
        render({ nullLineStyle: { type: 'dashed' } }, { animation: true });
        render({ data: [5, 4, null, 1, 2, 1], nullLineStyle: { type: 'dashed' } }, { animation: true });
        const [line, nullLine] = getPolylines();
        expect(line.animators.length).toBeGreaterThan(0);
        expect(nullLine.shape.points).toBe(line.shape.points);

        // Go to the middle of the animation.
        const start = getSegments(nullLine)[0].from[1];
        line.animators[0].getClip().step(Date.now() + 150, 150);
        const nullSegments = getSegments(nullLine);
        expect(nullSegments.length).toBe(1);
        expect(nullSegments[0].from).toEqual(getSegments(line)[0].to);
        expect(nullSegments[0].from[1]).toBeLessThan(start);
        expect(nullSegments[0].from[1]).toBeGreaterThan(getPoint(1)[1]);
    });

    it('should be highlighted together with the line', function () {
        render({ nullLineStyle: { type: 'dashed' } });
        const [line, nullLine] = getPolylines() as ECElement[];
        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 0 });
        expect(line.hoverState).toBe(HOVER_STATE_EMPHASIS);
        expect(nullLine.hoverState).toBe(HOVER_STATE_EMPHASIS);

        chart.dispatchAction({ type: 'downplay', seriesIndex: 0, dataIndex: 0 });
        expect(line.hoverState).toBe(HOVER_STATE_NORMAL);
        expect(nullLine.hoverState).toBe(HOVER_STATE_NORMAL);
    });
});
