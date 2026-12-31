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

describe('legend single selection', function () {

    it('keeps one visible series per group when switching between disjoint legends', function () {
        const chart = createChart();
        try {
            chart.setOption({
                animation: false,
                legend: [
                    {selectedMode: 'single', data: ['A', 'B']},
                    {selectedMode: 'single', data: ['C', 'D']}
                ],
                xAxis: {type: 'category', data: ['Q1']},
                yAxis: {},
                series: ['A', 'B', 'C', 'D'].map(name => ({type: 'bar', name, data: [1]}))
            });

            const model = (chart as any).getModel();
            let selected: unknown;
            chart.on('legendselectchanged', function (params: any) {
                selected = params.selected;
            });

            expect(model.getCurrentSeriesIndices()).toEqual([0, 2]);
            chart.dispatchAction({type: 'legendToggleSelect', name: 'B'});
            expect(model.getCurrentSeriesIndices()).toEqual([1, 2]);
            expect(selected).toEqual({A: false, B: true, C: true, D: false});

            chart.dispatchAction({type: 'legendSelect', name: 'D'});
            expect(model.getCurrentSeriesIndices()).toEqual([1, 3]);
        }
        finally {
            chart.dispose();
        }
    });

    it('still synchronizes a shared name across single-select legends', function () {
        const chart = createChart();
        try {
            chart.setOption({
                animation: false,
                legend: [
                    {selectedMode: 'single', data: ['A', 'B']},
                    {selectedMode: 'single', data: ['C', 'B']}
                ],
                xAxis: {type: 'category', data: ['Q1']},
                yAxis: {},
                series: ['A', 'B', 'C'].map(name => ({type: 'bar', name, data: [1]}))
            });

            chart.dispatchAction({type: 'legendSelect', legendIndex: 0, name: 'B'});
            expect((chart as any).getModel().getCurrentSeriesIndices()).toEqual([1]);
        }
        finally {
            chart.dispose();
        }
    });

});
