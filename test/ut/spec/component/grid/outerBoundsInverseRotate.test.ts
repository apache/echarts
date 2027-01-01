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

import { createChart } from '../../../core/utHelper';
import { EChartsType } from '../../../../../src/echarts.all';
import { EChartsOption } from '../../../../../src/export/option';
import GridModel from '../../../../../src/coord/cartesian/GridModel';

// Note: jest-canvas-mock measures text width as `text.length` (1px per char),
// so labels are intentionally long (~140 chars, matching ~20 real-browser chars
// at ~7px/char) so inner labels near the outer edge also overflow outerBounds.
// All labels share identical length so inverse vs normal rects match exactly.
const Y_CATEGORIES = [1, 2, 3, 4, 5, 6, 7].map(
    i => `Category ${i} ` + 'Long Label Text '.repeat(8)
);

const X_CATEGORIES = [1, 2, 3, 4, 5, 6, 7].map(
    i => `X Cat ${i} ` + 'Long Label Text '.repeat(8)
);

function getGridRect(chart: EChartsType) {
    return ((chart as any).getModel().getComponent('grid') as GridModel)
        .coordinateSystem.getRect().clone();
}

describe('grid outerBounds with rotated inverted axis (#21454)', function () {
    let chart: EChartsType;

    afterEach(function () {
        if (chart) {
            chart.dispose();
            chart = null;
        }
    });

    function createYOption(inverse: boolean, rotate: number): EChartsOption {
        return {
            grid: {
                left: 120,
                right: 20,
                top: 20,
                bottom: 20
            },
            xAxis: {
                type: 'value'
            },
            yAxis: {
                type: 'category',
                inverse,
                data: Y_CATEGORIES,
                axisLabel: {
                    rotate,
                    interval: 0
                }
            },
            series: [{
                type: 'bar',
                data: [10, 20, 30, 40, 50, 60, 70]
            }]
        };
    }

    function createXOption(inverse: boolean, rotate: number): EChartsOption {
        return {
            grid: {
                left: 20,
                right: 20,
                top: 20,
                bottom: 100
            },
            xAxis: {
                type: 'category',
                inverse,
                data: X_CATEGORIES,
                axisLabel: {
                    rotate,
                    interval: 0
                }
            },
            yAxis: {
                type: 'value'
            },
            series: [{
                type: 'bar',
                data: [10, 20, 30, 40, 50, 60, 70]
            }]
        };
    }

    it('should compute matching grid height when yAxis is rotated 45 and inverted', function () {
        chart = createChart({ width: 600, height: 240 });

        chart.setOption(createYOption(false, 45));
        const normalRect = getGridRect(chart);

        chart.setOption(createYOption(true, 45), true);
        const inverseRect = getGridRect(chart);

        expect(inverseRect.height).toBeCloseTo(normalRect.height, 4);
        expect(inverseRect.y).toBeCloseTo(normalRect.y, 4);
    });

    it('should compute matching grid height when yAxis is rotated -45 and inverted', function () {
        chart = createChart({ width: 600, height: 240 });

        chart.setOption(createYOption(false, -45));
        const normalRect = getGridRect(chart);

        chart.setOption(createYOption(true, -45), true);
        const inverseRect = getGridRect(chart);

        expect(inverseRect.height).toBeCloseTo(normalRect.height, 4);
        expect(inverseRect.y).toBeCloseTo(normalRect.y, 4);
    });

    it('should compute matching grid width when xAxis is rotated 45 and inverted', function () {
        chart = createChart({ width: 260, height: 300 });

        chart.setOption(createXOption(false, 45));
        const normalRect = getGridRect(chart);

        chart.setOption(createXOption(true, 45), true);
        const inverseRect = getGridRect(chart);

        expect(inverseRect.width).toBeCloseTo(normalRect.width, 4);
        expect(inverseRect.x).toBeCloseTo(normalRect.x, 4);
    });

    it('should compute matching grid width when xAxis is rotated -45 and inverted', function () {
        chart = createChart({ width: 260, height: 300 });

        chart.setOption(createXOption(false, -45));
        const normalRect = getGridRect(chart);

        chart.setOption(createXOption(true, -45), true);
        const inverseRect = getGridRect(chart);

        expect(inverseRect.width).toBeCloseTo(normalRect.width, 4);
        expect(inverseRect.x).toBeCloseTo(normalRect.x, 4);
    });
});
