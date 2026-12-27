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
import { getECData } from '../../../../src/util/innerStore';


describe('gauge', function () {
    it('applies the series and item cursors to both pointers and progress arcs (#20643)', function () {
        const chart = createChart();

        function getCursors(dataIndex: number) {
            return chart.getZr().storage.getDisplayList()
                .filter(el => getECData(el).dataIndex === dataIndex)
                .map(el => el.cursor);
        }

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'gauge',
                    cursor: 'default',
                    progress: {show: true},
                    data: [25, {value: 75, cursor: 'crosshair'}]
                }]
            });

            expect(getCursors(0)).toEqual(['default', 'default']);
            expect(getCursors(1)).toEqual(['crosshair', 'crosshair']);

            chart.setOption({series: [{cursor: 'help'}]});
            expect(getCursors(0)).toEqual(['help', 'help']);
            expect(getCursors(1)).toEqual(['crosshair', 'crosshair']);
        }
        finally {
            chart.dispose();
        }
    });
});
