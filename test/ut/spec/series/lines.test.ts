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
import Group from 'zrender/src/graphic/Group';

describe('series/lines', function () {

    it('should animate the new effect symbol after changing symbol type (#15663)', function () {
        const chart = createChart({width: 400, height: 300});

        function getEffectSymbol() {
            const series = getECModel(chart).getSeriesByIndex(0);
            const group = series.getData().getItemGraphicEl(0) as Group;
            return group.childAt(1);
        }

        try {
            chart.setOption({
                xAxis: { min: 0, max: 100 },
                yAxis: { min: 0, max: 100 },
                series: [{
                    type: 'lines',
                    coordinateSystem: 'cartesian2d',
                    effect: {
                        show: true,
                        symbol: 'triangle',
                        period: 4
                    },
                    data: [{
                        coords: [[10, 20], [90, 80]]
                    }]
                }]
            });

            const triangle = getEffectSymbol();
            expect(triangle.animators.length).toBeGreaterThan(0);

            chart.setOption({
                series: [{
                    effect: { symbol: 'circle' }
                }]
            });

            const circle = getEffectSymbol();
            expect(circle).not.toBe(triangle);
            expect(circle.animators.length).toBeGreaterThan(0);
        }
        finally {
            chart.dispose();
        }
    });

});
