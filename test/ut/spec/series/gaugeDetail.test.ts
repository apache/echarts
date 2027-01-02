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

import { createChart, getGraphicElements } from '../../core/utHelper';
import type Text from 'zrender/src/graphic/Text';

describe('gauge detail', function () {
    it('inherits the axis line section color when progress is shown', function () {
        const chart = createChart();
        function detailColors() {
            return getGraphicElements(chart, 'series', 0)
                .filter(el => el.type === 'text')
                .map(el => (el as Text).style.fill);
        }

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'gauge',
                    axisLine: {lineStyle: {color: [[0.5, '#963333'], [1, '#339966']]}},
                    axisLabel: {show: false},
                    title: {show: false},
                    progress: {show: false, itemStyle: {color: 'auto'}},
                    detail: {color: 'inherit'},
                    data: [25]
                }]
            });
            expect(detailColors()).toEqual(['#963333']);

            chart.setOption({series: [{progress: {show: true}}]});
            expect(detailColors()).toEqual(['#963333']);

            chart.setOption({series: [{data: [75]}]});
            expect(detailColors()).toEqual(['#339966']);

            chart.setOption({series: [{progress: {itemStyle: {color: '#334499'}}}]});
            expect(detailColors()).toEqual(['#334499']);

            chart.setOption({series: [{detail: {color: '#123456'}}]});
            expect(detailColors()).toEqual(['#123456']);
        }
        finally {
            chart.dispose();
        }
    });
});
