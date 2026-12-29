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

    it('should not mix adjacent bar groups on a narrow category axis', function () {
        const chart = createChart({width: 100, height: 200});
        const seriesCount = 15;
        const series = [];
        for (let i = 0; i < seriesCount; i++) {
            series.push({
                type: 'bar',
                data: [10, 20, 30, 40]
            });
        }

        try {
            chart.setOption({
                animation: false,
                grid: { left: 10, right: 10 },
                xAxis: { type: 'category', data: ['A', 'B', 'C', 'D'] },
                yAxis: { type: 'value' },
                series
            });

            const model = (chart as any).getModel();
            const firstData = model.getSeriesByIndex(0).getData();
            const lastData = model.getSeriesByIndex(seriesCount - 1).getData();
            const bandWidth = firstData.getLayout('bandWidth');
            const firstOffset = firstData.getLayout('offset');
            const firstSize = firstData.getLayout('size');
            const lastOffset = lastData.getLayout('offset');
            const lastSize = lastData.getLayout('size');
            const groupSpan = (lastOffset + lastSize) - firstOffset;

            expect(groupSpan).toBeLessThanOrEqual(bandWidth);
            expect(firstSize).toBeGreaterThan(0);
        }
        finally {
            chart.dispose();
        }
    });

});
