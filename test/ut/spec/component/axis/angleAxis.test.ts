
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

import { EChartsType } from '@/src/echarts.all';
import { Text } from '@/src/util/graphic';
import { createChart, getGraphicElements } from '../../../core/utHelper';

describe('angleAxis labels', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    function getLabels() {
        return getGraphicElements(chart, 'angleAxis')
            .filter(el => el.type === 'text' && !el.ignore)
            .map((el: Text) => [el.style.text, el.style.fill]);
    }

    it('hides the endpoints and colors value labels by tick and index (#20899)', function () {
        chart.setOption({
            polar: {},
            radiusAxis: {},
            angleAxis: {
                min: 0, max: 4, interval: 1,
                axisLabel: {
                    showMinLabel: false,
                    showMaxLabel: false,
                    color: (value: string, index: number) => (value === '2' && index === 2 ? 'red' : 'blue')
                }
            }
        });

        expect(getLabels()).toEqual([['1', 'blue'], ['2', 'red'], ['3', 'blue']]);
    });

    it('shows only the requested endpoint when the first and last labels coincide', function () {
        chart.setOption({
            polar: {},
            radiusAxis: {},
            angleAxis: {
                min: 0, max: 3, interval: 1,
                axisLabel: {color: 'blue'}
            }
        });
        expect(getLabels().map(label => label[0])).toEqual(['0', '1', '2']);

        chart.setOption({angleAxis: {axisLabel: {showMinLabel: false, showMaxLabel: true}}});
        expect(getLabels().map(label => label[0])).toEqual(['1', '2', '3']);
    });

    it('hides the maximum on a partial circle without changing the other labels', function () {
        chart.setOption({
            polar: {},
            radiusAxis: {},
            angleAxis: {
                startAngle: 180, endAngle: 0,
                min: 0, max: 3, interval: 1,
                axisLabel: {showMaxLabel: false}
            }
        });

        expect(getLabels().map(label => label[0])).toEqual(['0', '1', '2']);
    });

    it('passes raw categories to color callbacks and respects item colors', function () {
        chart.setOption({
            polar: {},
            radiusAxis: {},
            angleAxis: {
                type: 'category',
                data: ['a', {value: 'b', textStyle: {color: 'green'}}, 'c'],
                axisLabel: {
                    formatter: '[{value}]',
                    color: (value: string) => (value === 'a' ? 'red' : 'blue')
                }
            }
        });

        expect(getLabels()).toEqual([['[a]', 'red'], ['[b]', 'green'], ['[c]', 'blue']]);
    });
});
