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

import { EChartsType } from '@/src/echarts.all';
import { EChartsOption } from '@/src/export/option';
import { createChart, getECModel } from '../../core/utHelper';


describe('pictorialBar symbolPatternSize', function () {

    function createOption(patternSize: number, repeat: boolean, clip: boolean): EChartsOption {
        return {
            animation: false,
            xAxis: { type: 'category', data: ['a', 'b'] },
            yAxis: { type: 'value', max: 100 },
            series: [{
                type: 'pictorialBar',
                symbol: 'rect',
                symbolSize: repeat ? [20, 20] : ['80%', '100%'],
                symbolRepeat: repeat,
                symbolClip: clip,
                data: [
                    { value: 60, symbolPatternSize: patternSize },
                    { value: 60, symbolPatternSize: 400 }
                ]
            }]
        };
    }

    function getSymbolBounds(chart: EChartsType, dataIndex: number): number[][] {
        const data = getECModel(chart).getSeriesByIndex(0).getData();
        const bar = data.getItemGraphicEl(dataIndex) as any;
        return bar.__pictorialBundle.children()
            .filter((path: any) => path !== bar.__pictorialBarRect)
            .map((path: any) => {
                const rect = path.getBoundingRect().clone();
                rect.applyTransform(path.getComputedTransform());
                return [rect.x, rect.y, rect.width, rect.height];
            });
    }

    for (const repeat of [false, true]) {
        for (const clip of [false, true]) {
            it(`should preserve symbol bounds after pattern size changes (repeat=${repeat}, clip=${clip})`, function () {
                const chart = createChart({width: 500, height: 400});
                const freshChart = createChart({width: 500, height: 400});
                try {
                    chart.setOption(createOption(400, repeat, clip));
                    const before = getSymbolBounds(chart, 0);
                    const unchanged = getSymbolBounds(chart, 1);
                    expect(before.length).toBeGreaterThan(0);

                    chart.setOption(createOption(800, repeat, clip));
                    freshChart.setOption(createOption(800, repeat, clip));
                    const after = getSymbolBounds(chart, 0);
                    const fresh = getSymbolBounds(freshChart, 0);
                    expect(after.length).toBe(fresh.length);
                    after.forEach((bounds, index) => {
                        bounds.forEach((value, dimension) => {
                            expect(value).toBeCloseTo(fresh[index][dimension], 5);
                            expect(value).toBeCloseTo(before[index][dimension], 5);
                        });
                    });
                    expect(getSymbolBounds(chart, 1)).toEqual(unchanged);
                }
                finally {
                    chart.dispose();
                    freshChart.dispose();
                }
            });
        }
    }
});
