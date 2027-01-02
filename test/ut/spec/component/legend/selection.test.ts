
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

import { createChart, getECModel } from '../../../core/utHelper';
import { EChartsType } from '../../../../../src/echarts';


describe('single legend selection', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('falls back to a remaining series when the selected series is removed', function () {
        chart.setOption({
            legend: { data: ['A', 'B', 'C'], selectedMode: 'single' },
            xAxis: { data: ['Q1'] },
            yAxis: {},
            series: [
                { id: 'a', name: 'A', type: 'bar', data: [1] },
                { id: 'b', name: 'B', type: 'bar', data: [2] },
                { id: 'c', name: 'C', type: 'bar', data: [3] }
            ]
        });
        expect(getECModel(chart).getCurrentSeriesIndices()).toEqual([0]);

        chart.setOption({
            series: [{ id: 'b' }, { id: 'c' }]
        }, { replaceMerge: ['series'] });
        expect(getECModel(chart).getCurrentSeriesIndices()).toEqual([1]);
    });

    it('skips line breaks when the first item must be selected', function () {
        chart.setOption({
            legend: { data: ['', '\n', 'B', 'A'], selectedMode: 'single', selected: { A: false, B: false } },
            xAxis: { data: ['Q1'] },
            yAxis: {},
            series: [
                { name: 'A', type: 'bar', data: [1] },
                { name: 'B', type: 'bar', data: [2] }
            ]
        });
        expect(getECModel(chart).getCurrentSeriesIndices()).toEqual([1]);
    });

    it('keeps a selected item ahead of the fallback', function () {
        chart.setOption({
            legend: { data: ['A', 'B'], selectedMode: 'single', selected: { A: false, B: true } },
            xAxis: { data: ['Q1'] },
            yAxis: {},
            series: [
                { name: 'A', type: 'bar', data: [1] },
                { name: 'B', type: 'bar', data: [2] }
            ]
        });
        expect(getECModel(chart).getCurrentSeriesIndices()).toEqual([1]);
    });
});
