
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

    function getMinorTicks(
        min: number,
        max: number,
        splitNumber: number,
        logBase: number = 10
    ): number[][] {
        chart.setOption({
            xAxis: {},
            yAxis: {
                type: 'log',
                min,
                max,
                logBase
            },
            series: [{type: 'line', data: []}]
        });
        const yAxis = getECModel(chart).getComponent('yAxis', 0) as CartesianAxisModel;
        return yAxis.axis.scale.getMinorTicks(splitNumber);
    }

    describe('minorTicks', function () {

        it('within_a_decade', function () {
            expect(getMinorTicks(1e5, 1e6, 5)).toEqual([[2e5, 4e5, 6e5, 8e5]]);
            expect(getMinorTicks(1, 10, 2)).toEqual([[5]]);
            expect(getMinorTicks(1, 10, 10)).toEqual([[2, 3, 4, 5, 6, 7, 8, 9]]);
        });

        it('split_number_9', function () {
            expect(getMinorTicks(1, 10, 9)).toEqual([[2, 3, 4, 5, 6, 7, 8, 9]]);
        });

        it('values_less_than_1', function () {
            // The last groups are beyond the extent.
            expect(getMinorTicks(0.001, 0.1, 5)).toEqual([
                [0.002, 0.004, 0.006, 0.008],
                [0.02, 0.04, 0.06, 0.08],
                []
            ]);
            expect(getMinorTicks(0.001, 0.01, 10)).toEqual([
                [0.002, 0.003, 0.004, 0.005, 0.006, 0.007, 0.008, 0.009],
                []
            ]);
        });

        it('multiple_decades_between_ticks', function () {
            // The major ticks are `1`, `1e10` and `1e12`. The last group is beyond the extent.
            expect(getMinorTicks(1, 1e12, 5)).toEqual([[2e9, 4e9, 6e9, 8e9], []]);
        });

        it('extent_not_on_ticks', function () {
            expect(getMinorTicks(300, 5000, 5)).toEqual([
                [400, 600, 800],
                [2000, 4000]
            ]);
        });

        it('log_base_2', function () {
            expect(getMinorTicks(4, 16, 4, 2)).toEqual([[5, 6, 7], [10, 12, 14]]);
        });
    });
});
