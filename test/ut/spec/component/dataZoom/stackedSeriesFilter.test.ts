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
import SeriesModel from '../../../../../src/model/Series';
import { getStackedDimension } from '../../../../../src/data/helper/dataStackHelper';

describe('dataZoom/stackedSeriesFilter', function () {
    let chart: EChartsType;

    const negData = [-0.015, -0.012, -0.01];
    const posData = [0.299, 0.3005, 0.295];
    const expectedStacked = posData.map((val, i) => val + negData[i]); // [0.284, 0.2885, 0.285]

    function getSeries1Data() {
        const seriesModel = getECModel(chart).getSeriesByIndex(1) as SeriesModel;
        const data = seriesModel.getData();
        const stackResultDim = getStackedDimension(data, 'y');
        return { data, stackResultDim };
    }

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should keep all stacked series points with toolbox dataZoom (issue #18850)', function () {
        chart.setOption({
            toolbox: {
                feature: {
                    dataZoom: {}
                }
            },
            xAxis: {
                type: 'category',
                data: ['A', 'B', 'C']
            },
            yAxis: {
                type: 'value',
                scale: true
            },
            series: [
                {
                    type: 'line',
                    stack: 'total',
                    stackStrategy: 'all',
                    data: negData
                },
                {
                    type: 'line',
                    stack: 'total',
                    stackStrategy: 'all',
                    data: posData
                }
            ]
        });

        const { data, stackResultDim } = getSeries1Data();
        expect(data.count()).toBe(3);

        for (let i = 0; i < 3; i++) {
            const rawVal = data.get('y', i) as number;
            const stackedVal = data.get(stackResultDim, i) as number;
            expect(Number.isFinite(rawVal)).toBe(true);
            expect(Number.isFinite(stackedVal)).toBe(true);
            expect(rawVal).toBeCloseTo(posData[i], 6);
            expect(stackedVal).toBeCloseTo(expectedStacked[i], 6);
        }
    });

    const filterModes = ['filter', 'empty', 'weakFilter'] as const;

    filterModes.forEach(function (filterMode) {
        it(`should keep all points when unzoomed (0-100%) with filterMode: '${filterMode}'`, function () {
            chart.setOption({
                xAxis: {
                    type: 'category',
                    data: ['A', 'B', 'C']
                },
                yAxis: {
                    type: 'value',
                    scale: true
                },
                dataZoom: [
                    {
                        type: 'slider',
                        yAxisIndex: 0,
                        filterMode: filterMode,
                        start: 0,
                        end: 100
                    }
                ],
                series: [
                    {
                        type: 'line',
                        stack: 'total',
                        stackStrategy: 'all',
                        data: negData
                    },
                    {
                        type: 'line',
                        stack: 'total',
                        stackStrategy: 'all',
                        data: posData
                    }
                ]
            });

            const { data, stackResultDim } = getSeries1Data();
            expect(data.count()).toBe(3);

            for (let i = 0; i < 3; i++) {
                const rawVal = data.get('y', i) as number;
                const stackedVal = data.get(stackResultDim, i) as number;
                expect(Number.isFinite(rawVal)).toBe(true);
                expect(Number.isFinite(stackedVal)).toBe(true);
                expect(rawVal).toBeCloseTo(posData[i], 6);
                expect(stackedVal).toBeCloseTo(expectedStacked[i], 6);
            }
        });

        it(`should filter by stacked values when zoomed to sub-range with filterMode: '${filterMode}'`, function () {
            // Stacked values for series 1: [0.284, 0.2885, 0.285]
            // Raw values for series 1:     [0.299, 0.3005, 0.295]
            // Window [0.2845, 0.286] is strictly within dataExtent [-0.015, 0.2885],
            // contains index 2 (0.285), excludes index 0 (0.284) below and index 1 (0.2885) above,
            // while ALL raw values are above 0.286.
            chart.setOption({
                xAxis: {
                    type: 'category',
                    data: ['A', 'B', 'C']
                },
                yAxis: {
                    type: 'value',
                    scale: true
                },
                dataZoom: [
                    {
                        type: 'slider',
                        yAxisIndex: 0,
                        filterMode: filterMode,
                        startValue: 0.2845,
                        endValue: 0.286
                    }
                ],
                series: [
                    {
                        type: 'line',
                        stack: 'total',
                        stackStrategy: 'all',
                        data: negData
                    },
                    {
                        type: 'line',
                        stack: 'total',
                        stackStrategy: 'all',
                        data: posData
                    }
                ]
            });

            const { data, stackResultDim } = getSeries1Data();

            if (filterMode === 'empty') {
                expect(data.count()).toBe(3);
                expect(isNaN(data.get(stackResultDim, 0) as number)).toBe(true);
                expect(isNaN(data.get(stackResultDim, 1) as number)).toBe(true);
                expect(data.get(stackResultDim, 2) as number).toBeCloseTo(expectedStacked[2], 6);
                // Raw y values remain untouched in 'empty' mode
                expect(data.get('y', 0) as number).toBeCloseTo(posData[0], 6);
                expect(data.get('y', 1) as number).toBeCloseTo(posData[1], 6);
                expect(data.get('y', 2) as number).toBeCloseTo(posData[2], 6);
            }
            else {
                expect(data.count()).toBe(1);
                expect(data.get(stackResultDim, 0) as number).toBeCloseTo(expectedStacked[2], 6);
                expect(data.get('y', 0) as number).toBeCloseTo(posData[2], 6);
            }
        });
    });
});
