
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

describe('scale_time', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should not emit a day tick that overshoots the month boundary (#22114)', function () {
        const start = +new Date(2026, 10, 28, 18, 30);
        const end = +new Date(2026, 11, 28, 18, 30);
        const data: number[][] = [];
        for (let i = 0; i < 1441; i++) {
            data.push([start + i * 30 * 60 * 1000, i]);
        }
        expect(data[data.length - 1][0]).toEqual(end);

        chart.setOption({
            xAxis: {
                type: 'time',
                boundaryGap: false,
                splitNumber: 5,
                max: 'dataMax',
                axisLabel: {
                    formatter: {
                        day: '{MM}-{dd}',
                        month: '{MM}-{dd}'
                    },
                    hideOverlap: true
                }
            },
            yAxis: {},
            series: [{type: 'line', data: data}]
        });

        const xAxis = getECModel(chart).getComponent('xAxis', 0) as CartesianAxisModel;
        const ticks = xAxis.axis.scale.getTicks();
        expect(ticks.map(tick => tick.value)).toEqual([
            start,
            +new Date(2026, 10, 29),
            +new Date(2026, 11, 1),
            +new Date(2026, 11, 5),
            +new Date(2026, 11, 9),
            +new Date(2026, 11, 13),
            +new Date(2026, 11, 17),
            +new Date(2026, 11, 21),
            +new Date(2026, 11, 25),
            end
        ]);
    });
});
