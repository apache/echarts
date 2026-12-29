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
import GraphSeriesModel from '@/src/chart/graph/GraphSeries';
import Line from '@/src/chart/helper/Line';
import { applyTransform } from 'zrender/src/core/vector';

describe('graph line positions', function () {
    function expectEdgePositions(chart: ReturnType<typeof createChart>) {
        const series = getECModel(chart).getSeriesByIndex(0) as GraphSeriesModel;
        const edges = series.getEdgeData();
        edges.eachItemGraphicEl(function (el: Line, index) {
            const line = el.getLinePath();
            const points = edges.getItemLayout(index) as number[][];
            const ctx = {moveTo: jest.fn(), lineTo: jest.fn()};
            line.buildPath(ctx as unknown as CanvasRenderingContext2D, line.shape);
            const transform = line.getComputedTransform() || [1, 0, 0, 1, 0, 0];
            [ctx.moveTo.mock.calls[0], ctx.lineTo.mock.calls[0]].forEach(function (point, index) {
                const actual = applyTransform([], point, transform);
                const expected = applyTransform([], points[index], transform);
                expect(Math.abs(actual[0] - expected[0])).toBeLessThanOrEqual(0.5);
                expect(Math.abs(actual[1] - expected[1])).toBeLessThanOrEqual(0.5);
            });
        });
    }

    it.each([1, 2, 3, 4])('preserves scaled edge coordinates with line width %i', function (width) {
        const chart = createChart({width: 500, height: 400});
        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'graph',
                    layout: 'none',
                    roam: true,
                    symbolSize: 6,
                    lineStyle: {width},
                    data: [
                        {name: 'a', x: 0.05, y: 0.05},
                        {name: 'b', x: 0.1, y: 0.1},
                        {name: 'c', x: 0.1, y: 0.05},
                        {name: 'anchor', x: 1, y: 1}
                    ],
                    links: [
                        {source: 'a', target: 'b'},
                        {source: 'a', target: 'c'},
                        {source: 'c', target: 'b'}
                    ]
                }]
            });
            expectEdgePositions(chart);
            chart.dispatchAction({
                type: 'graphRoam', seriesIndex: 0, zoom: 2, originX: 250, originY: 200
            });
            expectEdgePositions(chart);
            chart.resize({width: 800, height: 600});
            expectEdgePositions(chart);
            chart.setOption({series: [{lineStyle: {width: width + 1}}]});
            expectEdgePositions(chart);
        }
        finally {
            chart.dispose();
        }
    });

    it('keeps subpixel optimization for graph edges laid out in Cartesian pixels', function () {
        const chart = createChart({width: 500, height: 400});
        try {
            chart.setOption({
                animation: false,
                xAxis: {type: 'category', data: ['a', 'b']},
                yAxis: {},
                series: [{
                    type: 'graph',
                    coordinateSystem: 'cartesian2d',
                    symbolSize: 0,
                    data: [{name: 'a', value: 1}, {name: 'b', value: 2}],
                    links: [{source: 'a', target: 'b'}]
                }]
            });
            const series = getECModel(chart).getSeriesByIndex(0) as GraphSeriesModel;
            const line = (series.getEdgeData().getItemGraphicEl(0) as Line).getLinePath();
            expect(line.subPixelOptimize).toBe(true);
            expectEdgePositions(chart);
        }
        finally {
            chart.dispose();
        }
    });
});
