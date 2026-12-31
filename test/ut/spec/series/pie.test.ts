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

describe('pie', function () {
    it('passes dataset dimension names to the tooltip formatter in source order', function () {
        const chart = createChart();
        const dimensions = ['activity', 'id', 'duration'];
        const formatter = jest.fn().mockReturnValue('');

        try {
            chart.setOption({
                animation: false,
                tooltip: {},
                dataset: {dimensions, source: [['Inspection', 15, 4]]},
                series: {
                    type: 'pie',
                    encode: {itemName: 'activity', value: 'duration'},
                    tooltip: {formatter}
                }
            });

            chart.dispatchAction({type: 'showTip', seriesIndex: 0, dataIndex: 0});

            const params = formatter.mock.calls[0][0];
            expect(params.encode.value).toEqual([2]);
            expect(params.dimensionNames).toEqual(dimensions);
        }
        finally {
            chart.dispose();
        }
    });
});
