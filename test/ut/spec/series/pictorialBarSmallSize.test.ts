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

describe('pictorialBar small size', function () {
    it('should not freeze when grid height shrinks to 0 or near-zero with small symbolSize', function () {
        const chart = createChart({width: 400, height: 10});
        try {
            expect(function () {
                chart.setOption({
                    animation: false,
                    grid: { top: 5, bottom: 5 },
                    xAxis: { type: 'category', data: ['a', 'b'] },
                    yAxis: { type: 'value' },
                    series: [{
                        type: 'pictorialBar',
                        symbol: 'roundRect',
                        symbolRepeat: true,
                        symbolSize: [10, 4],
                        symbolMargin: '15%!',
                        data: [10, 20]
                    }]
                });
            }).not.toThrow();
        }
        finally {
            chart.dispose();
        }
    });
});
