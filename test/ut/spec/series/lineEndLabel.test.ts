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

describe('line endLabel', function () {
    it('removes the end label when a transform leaves no drawable points', function () {
        const chart = createChart({opts: {renderer: 'svg'}});
        const formatter = jest.fn(() => 'last point');
        function filter(gte: number) {
            return {transform: {type: 'filter', config: {dimension: 'x', gte}}};
        }

        try {
            chart.setOption({
                animation: false,
                xAxis: {},
                yAxis: {},
                dataset: [
                    {source: [['x', 'y'], [0, 42], [1, null]]},
                    filter(0)
                ],
                series: [{
                    type: 'line',
                    datasetIndex: 1,
                    encode: {x: 'x', y: 'y'},
                    endLabel: {show: true, formatter}
                }]
            });
            expect(chart.renderToSVGString()).toContain('last point');

            formatter.mockClear();
            // First keep only the null value, then filter out all rows.
            for (const gte of [1, 2]) {
                chart.setOption({dataset: [{}, filter(gte)]});
                expect(chart.renderToSVGString()).not.toContain('last point');
                expect(formatter).not.toHaveBeenCalled();
            }

            chart.setOption({dataset: [{}, filter(0)]});
            expect(chart.renderToSVGString()).toContain('last point');
        }
        finally {
            chart.dispose();
        }
    });
});
