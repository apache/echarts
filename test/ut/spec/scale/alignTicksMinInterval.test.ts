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

describe('alignTicks minInterval', function () {
    it('should respect minInterval on aligned yAxis', function () {
        const chart = createChart({width: 400, height: 300});
        try {
            chart.setOption({
                animation: false,
                xAxis: { type: 'category', data: ['Mon', 'Tue', 'Wed'] },
                yAxis: [
                    { type: 'value', alignTicks: true },
                    { type: 'value', alignTicks: true, minInterval: 1 }
                ],
                series: [
                    { type: 'line', yAxisIndex: 0, data: [10, 50, 100] },
                    { type: 'line', yAxisIndex: 1, data: [1] }
                ]
            });

            const model = (chart as any).getModel();
            const ticks0 = model.getComponent('yAxis', 0).axis.scale.getTicks();
            const ticks1 = model.getComponent('yAxis', 1).axis.scale.getTicks();

            expect(ticks1.length).toBe(ticks0.length);
            expect(ticks1[1].value - ticks1[0].value).toBeGreaterThanOrEqual(1);
            for (let i = 0; i < ticks1.length; i++) {
                expect(Number.isInteger(ticks1[i].value)).toBe(true);
            }
        }
        finally {
            chart.dispose();
        }
    });
});
