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
import SeriesModel from '@/src/model/Series';
import CartesianAxisModel from '@/src/coord/cartesian/AxisModel';


describe('bar', function () {

    it('should account for barMinHeight when laying out stacked bars', function () {
        const chart = createChart({width: 400, height: 300});

        try {
            chart.setOption({
                animation: false,
                xAxis: {type: 'category', data: ['A']},
                yAxis: {type: 'value', min: 0, max: 10},
                series: [{
                    type: 'bar', stack: 'total', barMinHeight: 20, data: [0.1]
                }, {
                    type: 'bar', stack: 'total', barMinHeight: 20, data: [0.2]
                }, {
                    type: 'bar', stack: 'total', data: [3]
                }]
            });

            const getItemLayout = (seriesIndex: number) => {
                const series = getECModel(chart).getSeriesByIndex(seriesIndex) as SeriesModel;
                return series.getData().getItemLayout(0);
            };
            const first = getItemLayout(0);
            const second = getItemLayout(1);
            const third = getItemLayout(2);

            expect(second.y).toBeCloseTo(first.y + first.height);
            expect(third.y).toBeCloseTo(second.y + second.height);
            const yAxis = getECModel(chart).getComponent('yAxis') as CartesianAxisModel;
            const expectedThirdHeight = yAxis.axis.dataToCoord(0) - yAxis.axis.dataToCoord(3);
            expect(Math.abs(third.height)).toBeCloseTo(Math.abs(expectedThirdHeight));
        }
        finally {
            chart.dispose();
        }
    });

    it.each([false, true])('should follow the actual stack predecessor (horizontal: %s)', function (horizontal) {
        const chart = createChart({width: 400, height: 300});
        const categoryAxis = {type: 'category' as const, data: ['A', 'B']};
        const valueAxis = {type: 'value' as const, min: -10, max: 10};
        try {
            chart.setOption({
                animation: false,
                xAxis: horizontal ? valueAxis : categoryAxis,
                yAxis: horizontal ? categoryAxis : valueAxis,
                series: [{
                    type: 'bar', stack: 'total', barMinHeight: 20, data: [0.1, 0.2]
                }, {
                    type: 'bar', stack: 'total', data: [-2, null]
                }, {
                    type: 'bar', stack: 'total', data: [3, 2]
                }]
            });

            const model = getECModel(chart);
            const position = horizontal ? 'x' : 'y';
            const size = horizontal ? 'width' : 'height';
            for (let i = 0; i < 2; i++) {
                const first = model.getSeriesByIndex(0).getData().getItemLayout(i);
                const last = model.getSeriesByIndex(2).getData().getItemLayout(i);
                expect(Math.abs(first[size])).toBe(20);
                expect(last[position]).toBeCloseTo(first[position] + first[size]);
            }
        }
        finally {
            chart.dispose();
        }
    });

    it('should join bars in descending stack order', function () {
        const chart = createChart({width: 400, height: 300});
        try {
            chart.setOption({
                animation: false,
                xAxis: {type: 'category', data: ['A']},
                yAxis: {type: 'value', min: 0, max: 10},
                series: [{
                    type: 'bar', stack: 'total', stackOrder: 'seriesDesc', data: [3]
                }, {
                    type: 'bar', stack: 'total', barMinHeight: 20, data: [0.1]
                }]
            });
            const model = getECModel(chart);
            const top = model.getSeriesByIndex(0).getData().getItemLayout(0);
            const bottom = model.getSeriesByIndex(1).getData().getItemLayout(0);
            expect(Math.abs(bottom.height)).toBe(20);
            expect(top.y).toBeCloseTo(bottom.y + bottom.height);
        }
        finally {
            chart.dispose();
        }
    });

    it('should respect encoded object-row dimensions missing from earlier rows', function () {
        const chart = createChart({width: 400, height: 300});

        try {
            chart.setOption({
                animation: false,
                dataset: {
                    source: [
                        { timestamp: 1568191020000, ECM: 26311.466666666667 },
                        { timestamp: 1568191140000, ECM: 1666775.3333333333, GSWY: 1332.5333333333333 }
                    ]
                },
                xAxis: { type: 'time' },
                yAxis: { type: 'value' },
                series: [{
                    type: 'bar',
                    name: 'ECM',
                    encode: { x: 'timestamp', y: 'ECM' },
                    stack: 'one'
                }, {
                    type: 'bar',
                    name: 'GSWY',
                    encode: { x: 'timestamp', y: 'GSWY' },
                    stack: 'one'
                }]
            });

            const series = (chart as any).getModel().getSeriesByIndex(1);
            const data = series.getData();
            const yDim = data.mapDimension('y');

            expect(yDim).toBe('GSWY');
            expect(isNaN(data.get(yDim, 0))).toBe(true);
            expect(data.get(yDim, 1)).toBe(1332.5333333333333);
        }
        finally {
            chart.dispose();
        }
    });

});
