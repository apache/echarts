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
import Sector from 'zrender/src/graphic/shape/Sector';

describe('circleSeriesBoxLayout', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart({width: 800, height: 400});
    });
    afterEach(function () {
        chart.dispose();
    });

    const seriesBase = {
        pie: {type: 'pie', data: [{value: 1}]},
        sunburst: {type: 'sunburst', data: [{value: 1}]},
        gauge: {type: 'gauge', data: [{value: 1}]}
    } as const;

    // The center and the outer radius of the biggest sector of the series.
    function getCircle(type: keyof typeof seriesBase, seriesOption: object, option?: object) {
        chart.setOption({
            animation: false,
            ...option,
            series: {...seriesBase[type], radius: '60%', ...seriesOption}
        }, true);
        let circle = {cx: NaN, cy: NaN, r: -Infinity};
        chart.getZr().storage.getDisplayList(true).forEach(el => {
            if (el instanceof Sector && el.shape.r > circle.r) {
                const {cx, cy, r} = el.shape;
                circle = {cx, cy, r};
            }
        });
        return circle;
    }

    const matrix = {
        matrix: {x: {data: ['A', 'B']}, y: {data: ['1', '2']}}
    };
    const calendar = {
        calendar: {range: '2026-02', cellSize: [60, 60]}
    };

    // `pie` is the reference: it has supported all of these before.
    describe.each(['sunburst', 'gauge'] as const)('%s', function (type) {

        it('should be in the center of the canvas by default', function () {
            expect(getCircle(type, {})).toEqual({cx: 400, cy: 200, r: 120});
            expect(getCircle(type, {center: ['25%', 100]})).toEqual({cx: 200, cy: 100, r: 120});
        });

        it('should be laid out in a matrix cell', function () {
            const seriesOption = {coordinateSystem: 'matrix', coord: ['B', '2']};
            const circle = getCircle(type, seriesOption, matrix);
            expect(circle.r).toBeLessThan(120);
            expect(circle).toEqual(getCircle('pie', seriesOption, matrix));
        });

        it('should be laid out in a calendar cell', function () {
            const seriesOption = {coordinateSystem: 'calendar', coord: '2026-02-11'};
            const circle = getCircle(type, seriesOption, calendar);
            expect(circle.r).toBeLessThan(120);
            expect(circle).toEqual(getCircle('pie', seriesOption, calendar));
        });

        it('should be laid out in the box of left, top, width and height', function () {
            expect(getCircle(type, {left: 100, top: 50, width: 200, height: 300}))
                .toEqual({cx: 200, cy: 200, r: 60});
            expect(getCircle(type, {right: '50%', bottom: 0})).toEqual({cx: 200, cy: 200, r: 120});
        });
    });

    it('should use the box for the radius of sunburst levels', function () {
        const circle = getCircle('sunburst', {
            left: 0, top: 0, width: 200, height: 200, levels: [{}, {r0: 0, r: '80%'}]
        });
        expect(circle).toEqual({cx: 100, cy: 100, r: 80});
    });
});
