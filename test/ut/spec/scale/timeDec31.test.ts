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

describe('time scale dec 31 single point', function () {
    it('should include day ticks when single point is Dec 31 with minInterval=1 day', function () {
        const chart = createChart({width: 600, height: 300});
        try {
            chart.setOption({
                animation: false,
                xAxis: {
                    type: 'time',
                    minInterval: 3600 * 24 * 1000,
                    axisLabel: { formatter: '{yyyy}-{MM}-{dd}', hideOverlap: true }
                },
                yAxis: [{ type: 'value' }],
                series: [{
                    data: [['2021-12-31', 10]],
                    type: 'line'
                }]
            });

            const xAxisModel = (chart as any).getModel().getComponent('xAxis', 0);
            const labels = xAxisModel.axis.getViewLabels().map((item: any) => item.formattedLabel);
            expect(labels).toContain('2021-12-31');
        }
        finally {
            chart.dispose();
        }
    });
});
