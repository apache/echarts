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

describe('line visualMap single piece', function () {
    it('should not throw TypeError when visualMap.pieces has a single piece with only gt', function () {
        const chart = createChart({width: 400, height: 300});
        try {
            expect(function () {
                chart.setOption({
                    animation: false,
                    xAxis: {
                        type: 'category',
                        boundaryGap: false,
                        data: ['17', '18', '19', '20', '21', '22', '24']
                    },
                    yAxis: {
                        type: 'value'
                    },
                    visualMap: {
                        show: false,
                        dimension: 0,
                        pieces: [{
                            gt: 0,
                            color: 'blue'
                        }]
                    },
                    series: [{
                        type: 'line',
                        data: [4, 4, 4, 10, 10, 10, 10]
                    }]
                });
            }).not.toThrow();
        }
        finally {
            chart.dispose();
        }
    });
});
