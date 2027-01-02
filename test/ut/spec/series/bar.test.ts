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


describe('bar', function () {

    const shown = { label: { show: true } };
    const hidden = { label: { show: false } };

    it.each([
        { initial: shown, updates: [hidden], expected: false },
        { initial: hidden, updates: [shown], expected: true },
        { initial: { ...shown, emphasis: shown }, updates: [hidden], expected: true },
        { initial: { ...hidden, emphasis: hidden }, updates: [shown], expected: false },
        { initial: shown, updates: [{ emphasis: shown }, hidden], expected: true },
        { initial: hidden, updates: [{ emphasis: hidden }, shown], expected: false },
        { initial: { ...shown, emphasis: hidden }, updates: [{ emphasis: shown }], expected: true },
        { initial: { ...hidden, emphasis: shown }, updates: [{ emphasis: hidden }], expected: false }
    ])('updates label visibility on emphasis from $initial with $updates', ({initial, updates, expected}) => {
        const chart = createChart();
        try {
            chart.setOption({
                animation: false,
                xAxis: { type: 'category' },
                yAxis: {},
                series: [{ type: 'bar', data: [1], ...initial }]
            });

            for (const update of updates) {
                chart.setOption({ series: [update] });
            }
            const lastUpdate = updates[updates.length - 1];
            const normal = 'label' in lastUpdate ? lastUpdate.label.show : initial.label.show;
            const bar = getECModel(chart).getSeriesByIndex(0).getData().getItemGraphicEl(0);
            const label = bar.getTextContent();
            expect(!!label && !label.ignore).toBe(normal);

            chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 0 });
            chart.getZr().animation.trigger('frame', 0);
            expect(!!label && !label.ignore).toBe(expected);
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
