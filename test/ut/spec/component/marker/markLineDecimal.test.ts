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

describe('markLine_decimal', function () {
    it('should preserve explicit yAxis decimal value without rounding to precision=2', function () {
        const chart = createChart({width: 400, height: 300});
        const formattedValues: Array<unknown> = [];
        chart.setOption({
            animation: false,
            xAxis: {
                data: ['A', 'B', 'C', 'D']
            },
            yAxis: {},
            series: [{
                type: 'line',
                data: [0.003, 0.004, 0.008, 0.002],
                markLine: {
                    label: {
                        formatter: function (params: { value?: unknown }) {
                            formattedValues.push(params.value);
                            return String(params.value);
                        }
                    },
                    data: [
                        { yAxis: 0.005 },
                        { type: 'average' }
                    ]
                }
            }]
        });

        // Explicit yAxis: 0.005 must not be truncated by default precision=2
        expect(formattedValues[0]).toBe(0.005);

        // Statistical type ('average' of [0.003, 0.004, 0.008, 0.002] = 0.00425) still uses precision=2
        expect(formattedValues[1]).toBe(0);

        chart.dispose();
    });
});
