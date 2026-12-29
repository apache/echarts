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
import { EChartsOption } from '../../../../../src/export/option';

describe('calendar background layering', function () {
    const dates = ['2024-03-04', '2024-03-12', '2024-03-21', '2024-03-27'];

    function makeOption(count: number): EChartsOption {
        return {
            animation: false,
            calendar: {
                range: '2024-03',
                cellSize: [40, 40],
                itemStyle: {color: '#fff'}
            },
            series: [{
                type: 'custom',
                coordinateSystem: 'calendar',
                data: dates.slice(0, count).map(date => [date, 1]),
                renderItem: function (params, api) {
                    const point = api.coord(api.value(0));
                    return {
                        type: 'circle',
                        shape: {cx: point[0], cy: point[1], r: 5},
                        style: {fill: '#ff8000'}
                    };
                }
            }]
        };
    }

    for (const renderer of ['canvas', 'svg'] as const) {
        it('keeps day cells below series and split lines above after notMerge (' + renderer + ')', function () {
            const chart = createChart({width: 640, height: 420, opts: {renderer}});
            function expectLayerOrder(count: number): void {
                const list = chart.getZr().storage.getDisplayList(true);
                const cells = list.filter(el => el.type === 'rect');
                const dots = list.filter(el => el.type === 'circle');
                const monthLines = list.filter(el => el.type === 'polyline');
                expect(cells).toHaveLength(31);
                expect(dots).toHaveLength(count);
                expect(monthLines.length).toBeGreaterThan(0);
                expect(list.indexOf(cells[cells.length - 1])).toBeLessThan(list.indexOf(dots[0]));
                expect(list.indexOf(dots[dots.length - 1])).toBeLessThan(list.indexOf(monthLines[0]));
            }
            try {
                chart.setOption(makeOption(3));
                expectLayerOrder(3);
                chart.setOption(makeOption(4), true);
                expectLayerOrder(4);
            }
            finally {
                chart.dispose();
            }
        });
    }
});
