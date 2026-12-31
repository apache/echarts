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
import MarkerModel from '../../../../src/component/marker/MarkerModel';
import type Cartesian2D from '../../../../src/coord/cartesian/Cartesian2D';

describe('series/heatmap', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    // Regression test for #19060: a heatmap whose coordinate system cannot be
    // resolved (e.g. `coordinateSystem: 'calendar'` without a calendar
    // component) used to throw "Cannot read properties of undefined (reading
    // 'type')" in HeatmapView.render, aborting the whole chart render.
    it('does not throw when the heatmap coordinate system is missing (#19060)', function () {
        function setMisconfiguredHeatmap() {
            chart.setOption({
                visualMap: {
                    min: 0,
                    max: 10,
                    calculable: true
                },
                series: [{
                    type: 'heatmap',
                    coordinateSystem: 'calendar',
                    data: [['2023-01-01', 5]]
                }]
            });
        }

        expect(setMisconfiguredHeatmap).not.toThrow();
    });

    it.each([false, true])('covers whole marked cells with axis inverse = %s (#20387)', function (inverse) {
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['a', 'b', 'c'], inverse },
            yAxis: { type: 'category', data: ['A', 'B', 'C'], inverse },
            visualMap: { min: 0, max: 10, show: false },
            series: [{
                type: 'heatmap',
                data: [[0, 0, 1], [1, 1, 5], [2, 2, 9]],
                markArea: {
                    data: [
                        [{ xAxis: 'b' }, { xAxis: 'c' }],
                        [{ yAxis: 'A' }, { yAxis: 'B' }],
                        [{ coord: ['c', 'B'] }, { coord: ['b', 'A'] }],
                        [{ coord: ['b', 'B'] }, { coord: ['b', 'B'] }]
                    ]
                }
            }]
        });

        const seriesModel = getECModel(chart).getSeriesByIndex(0);
        const gridRect = (seriesModel.coordinateSystem as Cartesian2D).getArea();
        const markerData = MarkerModel.getMarkerModelFromSeries(seriesModel, 'markArea').getData();
        const [ax, ay] = chart.convertToPixel({ seriesIndex: 0 }, ['a', 'A']) as number[];
        const [bx, by] = chart.convertToPixel({ seriesIndex: 0 }, ['b', 'B']) as number[];
        const [cx] = chart.convertToPixel({ seriesIndex: 0 }, ['c', 'C']) as number[];
        const halfWidth = Math.abs(ax - bx) / 2;
        const halfHeight = Math.abs(ay - by) / 2;

        const markedX = Math.min(bx, cx) - halfWidth;
        const markedY = Math.min(ay, by) - halfHeight;
        const expectedRects = [
            [markedX, gridRect.y, halfWidth * 4, gridRect.height],
            [gridRect.x, markedY, gridRect.width, halfHeight * 4],
            [markedX, markedY, halfWidth * 4, halfHeight * 4],
            [bx - halfWidth, by - halfHeight, halfWidth * 2, halfHeight * 2]
        ];
        expectedRects.forEach(function ([x, y, width, height], idx) {
            const rect = markerData.getItemGraphicEl(idx).getBoundingRect();
            expect(rect.x).toBeCloseTo(x);
            expect(rect.y).toBeCloseTo(y);
            expect(rect.width).toBeCloseTo(width);
            expect(rect.height).toBeCloseTo(height);
        });
    });

});
