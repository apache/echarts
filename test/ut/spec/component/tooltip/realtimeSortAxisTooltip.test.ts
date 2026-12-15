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

describe('realtimeSort axis tooltip', function () {
    it('should match sorted axis label when tooltip trigger is axis', function () {
        const chart = createChart({width: 400, height: 300});
        try {
            let tooltipParams: any;
            chart.setOption({
                animation: false,
                tooltip: {
                    show: true,
                    trigger: 'axis',
                    formatter: function (params: any) {
                        tooltipParams = params;
                        return '';
                    }
                },
                xAxis: { max: 'dataMax' },
                yAxis: {
                    type: 'category',
                    data: ['A', 'B', 'C'],
                    inverse: true
                },
                series: [{
                    realtimeSort: true,
                    type: 'bar',
                    data: [10, 30, 20]
                }]
            });

            // After sorting with inverse: true, order from top (y=0) is B (30), C (20), A (10).
            // Hovering at the pixel coordinate of category 'B' (dataIndex 1, value 30):
            const pt = chart.convertToPixel({ seriesIndex: 0 }, [30, 1]);
            chart.getZr().trigger('mousemove', {
                offsetX: pt[0],
                offsetY: pt[1],
                zrX: pt[0],
                zrY: pt[1],
                event: { zrX: pt[0], zrY: pt[1] }
            });

            expect(tooltipParams).toBeDefined();
            expect(tooltipParams[0].name).toBe('B');
            expect(tooltipParams[0].axisValueLabel).toBe('B');
            expect(tooltipParams[0].value).toBe(30);
        }
        finally {
            chart.dispose();
        }
    });
});
