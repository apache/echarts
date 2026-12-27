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

import { createChart, getECModel } from '../../core/utHelper';

describe('treemap visuals', function () {
    it('reports the upper label background color for parents and the tile color for leaves', function () {
        const chart = createChart();
        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'treemap',
                    upperLabel: {show: true},
                    data: [{
                        name: 'parent',
                        itemStyle: {color: '#336699', borderColor: '#aabbcc'},
                        children: [{
                            name: 'leaf',
                            value: 5,
                            itemStyle: {color: '#ffeedd'}
                        }]
                    }]
                }]
            });

            const series = getECModel(chart).getSeriesByIndex(0);
            const data = series.getData();
            expect(series.getDataParams(data.indexOfName('parent')).color).toBe('#aabbcc');
            expect(series.getDataParams(data.indexOfName('leaf')).color).toBe('#ffeedd');
        }
        finally {
            chart.dispose();
        }
    });
});
