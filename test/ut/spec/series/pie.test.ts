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


describe('pie', function () {

    it('should lay out equal tiny values as equal slices', function () {
        const chart = createChart();

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'pie',
                    data: [
                        { name: 'A', value: 1e-308 },
                        { name: 'B', value: 1e-308 }
                    ]
                }]
            });

            const data = getECModel(chart).getSeriesByIndex(0).getData();
            [0, 1].forEach(function (idx) {
                const layout = data.getItemLayout(idx);
                expect(isFinite(layout.angle)).toBe(true);
                expect(layout.angle).toBeCloseTo(Math.PI);
                expect(isFinite(layout.startAngle)).toBe(true);
                expect(isFinite(layout.endAngle)).toBe(true);
                expect(layout.endAngle - layout.startAngle).toBeCloseTo(Math.PI);
            });
        }
        finally {
            chart.dispose();
        }
    });

    it('should recalculate tiny values correctly with minAngle', function () {
        const chart = createChart();
        const minAngle = 10 * Math.PI / 180;

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'pie',
                    minAngle: 10,
                    data: [
                        { name: 'A', value: 1e-308 },
                        { name: 'B', value: 1e-308 },
                        { name: 'C', value: 1e-320 }
                    ]
                }]
            });

            const data = getECModel(chart).getSeriesByIndex(0).getData();
            const expectedAngles = [
                (Math.PI * 2 - minAngle) / 2,
                (Math.PI * 2 - minAngle) / 2,
                minAngle
            ];
            expectedAngles.forEach(function (expectedAngle, idx) {
                const layout = data.getItemLayout(idx);
                expect(isFinite(layout.startAngle)).toBe(true);
                expect(isFinite(layout.endAngle)).toBe(true);
                expect(layout.endAngle - layout.startAngle).toBeCloseTo(expectedAngle);
            });
        }
        finally {
            chart.dispose();
        }
    });

});
