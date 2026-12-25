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

import { createChart } from '../../../core/utHelper';
import { EChartsType } from '../../../../../src/echarts';

describe('visualMap/categoryNames', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
    });
    afterEach(function () {
        chart.dispose();
    });

    function getColors(categories: string[], color: Record<string, string>, names: string[]) {
        chart.setOption({
            xAxis: {},
            yAxis: {},
            visualMap: {type: 'piecewise', dimension: 2, categories, inRange: {color}},
            series: {type: 'scatter', data: names.map((name, idx) => [idx, idx, name])}
        });
        return names.map((name, dataIndex) => chart.getVisual({seriesIndex: 0, dataIndex}, 'color'));
    }

    // Names that also exist on `Object.prototype`.
    describe.each(['constructor', 'toString', 'hasOwnProperty'])('%s', function (name) {

        it('should be a normal category', function () {
            expect(getColors(
                ['apple', name, 'pear'],
                {apple: '#0000ff', [name]: '#ff0000', pear: '#00ff00'},
                ['apple', name, 'pear']
            )).toEqual(['#0000ff', '#ff0000', '#00ff00']);
        });

        it('should be out of range if it is not in the categories', function () {
            const colors = getColors(['pear'], {pear: '#00ff00'}, [name, 'pear', 'other']);
            expect(colors[1]).toBe('#00ff00');
            expect(colors[0]).toBe(colors[2]);
        });
    });
});
