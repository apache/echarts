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
import { EChartsType } from '@/src/echarts';
import CartesianAxisModel from '@/src/coord/cartesian/AxisModel';


describe('scale_log', function () {

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should preserve exact break endpoints in lookup for multiple log axis breaks', function () {
        chart.setOption({
            xAxis: {
                type: 'category',
                data: ['A', 'B']
            },
            yAxis: {
                type: 'log',
                min: 1,
                max: 1000,
                breaks: [
                    { start: 3, end: 6, gap: '5%' },
                    { start: 30, end: 60, gap: '5%' },
                    { start: 300, end: 600, gap: '5%' }
                ]
            },
            series: [{
                type: 'line',
                data: [1, 1000]
            }]
        });

        const yAxis = getECModel(chart).getComponent('yAxis', 0) as CartesianAxisModel;
        const scale = yAxis.axis.scale;
        const breakTicks = scale.getTicks().filter(tick => !!tick.break);

        expect(breakTicks.map(tick => tick.value)).toEqual([3, 6, 30, 60, 300, 600]);
        expect(breakTicks.map(tick => scale.getLabel(tick))).toEqual(['3', '6', '30', '60', '300', '600']);
        expect(breakTicks.map(tick => tick.break.parsedBreak.vmin)).toEqual([3, 3, 30, 30, 300, 300]);
        expect(breakTicks.map(tick => tick.break.parsedBreak.vmax)).toEqual([6, 6, 60, 60, 600, 600]);
    });

});
