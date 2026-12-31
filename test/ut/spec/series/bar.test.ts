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


describe('bar', function () {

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

    describe('style', function () {
        let chart: ReturnType<typeof createChart>;
        beforeEach(function () {
            chart = createChart({width: 400, height: 300});
        });
        afterEach(function () {
            chart.dispose();
        });

        function getBar(dataIndex: number) {
            return (chart as any).getModel().getSeriesByIndex(0).getData().getItemGraphicEl(dataIndex);
        }

        it('should apply series options to all bars and update them', function () {
            const createOption = (borderRadius: number, color: string) => ({
                animation: false,
                xAxis: { type: 'category', data: ['a', 'b'] },
                yAxis: {},
                series: [{
                    type: 'bar',
                    data: [1, 2],
                    cursor: 'help',
                    itemStyle: { borderRadius },
                    emphasis: { itemStyle: { color } }
                }]
            }) as any;

            chart.setOption(createOption(3, 'red'));
            chart.setOption(createOption(5, 'blue'));
            for (let i = 0; i < 2; i++) {
                expect(getBar(i).shape.r).toBe(5);
                expect(getBar(i).cursor).toBe('help');
                expect(getBar(i).states.emphasis.style.fill).toBe('blue');
            }
        });

        it('should apply item options only to the item', function () {
            chart.setOption({
                animation: false,
                xAxis: { type: 'category', data: ['a', 'b'] },
                yAxis: {},
                series: [{
                    type: 'bar',
                    itemStyle: { borderRadius: 3 },
                    emphasis: { itemStyle: { color: 'red' } },
                    data: [1, {
                        value: 2,
                        itemStyle: { borderRadius: 9 },
                        emphasis: { itemStyle: { color: 'blue' } }
                    }]
                }]
            });
            expect(getBar(0).shape.r).toBe(3);
            expect(getBar(0).states.emphasis.style.fill).toBe('red');
            expect(getBar(1).shape.r).toBe(9);
            expect(getBar(1).states.emphasis.style.fill).toBe('blue');
        });

        it('should hide only the zero bar on polar', function () {
            chart.setOption({
                animation: false,
                polar: {},
                angleAxis: {},
                radiusAxis: { type: 'category', data: ['a', 'b', 'c'] },
                series: [{
                    type: 'bar',
                    coordinateSystem: 'polar',
                    emphasis: { itemStyle: { color: 'red' } },
                    data: [1, 0, 3]
                }]
            });
            expect(getBar(0).states.emphasis.style.fill).toBe('red');
            expect(getBar(1).states.emphasis.style.fill).toBe('none');
            expect(getBar(2).states.emphasis.style.fill).toBe('red');
        });
    });

});
