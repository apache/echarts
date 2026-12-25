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

describe('tooltip valueFormatter', function () {
    (['html', 'richText'] as const).forEach(function (renderMode) {
        it('passes the raw index for each named dimension after dataZoom in ' + renderMode, function () {
            const chart = createChart();
            const calls: [unknown, number][] = [];

            try {
                chart.setOption({
                    animation: false,
                    dataset: {source: [['x', 'y'], [1, 10], [2, 20], [3, 30]]},
                    xAxis: {},
                    yAxis: {},
                    dataZoom: {type: 'inside', xAxisIndex: 0, startValue: 2},
                    tooltip: {trigger: 'item', renderMode},
                    series: [{
                        type: 'scatter',
                        encode: {x: 'x', y: 'y', tooltip: ['x', 'y']},
                        tooltip: {
                            valueFormatter(value: unknown, dataIndex: number) {
                                calls.push([value, dataIndex]);
                                return String(value);
                            }
                        }
                    }]
                });

                const data = getECModel(chart).getSeriesByIndex(0).getData();
                expect(data.getRawIndex(1)).toBe(2);
                chart.dispatchAction({type: 'showTip', seriesIndex: 0, dataIndex: 2});
                expect(calls).toContainEqual([3, 2]);
                expect(calls).toContainEqual([30, 2]);
            }
            finally {
                chart.dispose();
            }
        });
    });
});
