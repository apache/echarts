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

describe('dataZoom/slider', function () {
    it('uses a non-blank axis for the handle labels after a legend toggle', function () {
        const chart = createChart();
        const labels: string[] = [];
        try {
            chart.setOption({
                animation: false,
                legend: {},
                xAxis: { type: 'category', data: ['a', 'b'] },
                yAxis: [{}, {}],
                dataZoom: {
                    type: 'slider',
                    yAxisIndex: [0, 1],
                    filterMode: 'none',
                    labelPrecision: 0,
                    labelFormatter: function (value: number, text: string) {
                        labels.push(text);
                        return text;
                    }
                },
                series: [
                    { type: 'line', name: 'Left', data: [50, 200] },
                    { type: 'line', name: 'Right', yAxisIndex: 1, data: [100, 25] }
                ]
            });
            expect(labels.splice(0)).toEqual(['0', '200']);

            chart.dispatchAction({ type: 'legendUnSelect', name: 'Left' });
            expect(labels.splice(0)).toEqual(['0', '100']);

            chart.dispatchAction({ type: 'dataZoom', start: 20, end: 80 });
            expect(labels.splice(0)).toEqual(['20', '80']);

            chart.dispatchAction({ type: 'legendSelect', name: 'Left' });
            expect(labels.splice(0)).toEqual(['40', '160']);

            chart.dispatchAction({ type: 'legendUnSelect', name: 'Left' });
            expect(labels.splice(0)).toEqual(['20', '80']);

            chart.dispatchAction({ type: 'legendUnSelect', name: 'Right' });
            expect(labels).toEqual(['', '']);
        }
        finally {
            chart.dispose();
        }
    });
});
