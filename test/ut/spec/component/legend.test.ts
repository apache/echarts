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

import { EChartsType } from '@/src/echarts';
import { Path } from '@/src/util/graphic';
import { createChart } from '../../core/utHelper';

describe('legend icon size', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    function getIcons() {
        return chart.getZr().storage.getDisplayList(true).filter(
            el => el instanceof Path && el.shape.symbolType === 'rect'
        );
    }

    it.each(['plain', 'scroll'])('inherits each dimension independently in a %s legend', function (type) {
        chart.setOption({
            animation: false,
            legend: {
                type,
                icon: 'rect',
                itemWidth: 30,
                itemHeight: 16,
                data: [
                    { name: 'A', itemWidth: 12 },
                    { name: 'B', itemHeight: 24 },
                    'C'
                ]
            },
            series: [{
                type: 'pie',
                data: ['A', 'B', 'C'].map(name => ({ name, value: 1 }))
            }]
        });

        const icons = getIcons();
        expect(icons).toMatchObject([
            { shape: { width: 12, height: 16 } },
            { shape: { width: 30, height: 24 } },
            { shape: { width: 30, height: 16 } }
        ]);
        expect(icons[0].transformCoordToGlobal(0, 8)[1]).toBe(icons[1].transformCoordToGlobal(0, 12)[1]);
    });

    it('uses the individual heights for vertical spacing and resets overrides on update', function () {
        chart.setOption({
            animation: false,
            legend: {
                orient: 'vertical',
                icon: 'rect',
                itemGap: 10,
                itemWidth: 28,
                itemHeight: 18,
                data: ['A', { name: 'B', itemWidth: 20, itemHeight: 32 }]
            },
            xAxis: { type: 'category', data: ['x'] },
            yAxis: {},
            series: [
                { type: 'bar', name: 'A', data: [1] },
                { type: 'bar', name: 'B', data: [2] }
            ]
        });

        const [a, b] = getIcons();
        expect(b).toMatchObject({ shape: { width: 20, height: 32 } });
        expect(b.transformCoordToGlobal(0, 0)[1] - a.transformCoordToGlobal(0, 18)[1]).toBe(10);

        chart.setOption({ legend: { data: ['A', 'B'] } });
        expect(getIcons()[1]).toMatchObject({ shape: { width: 28, height: 18 } });
    });
});
