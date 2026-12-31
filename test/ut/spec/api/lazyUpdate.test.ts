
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

import { createChart } from '../../core/utHelper';
import { EChartsType } from '../../../../src/echarts.all';
import lifecycle, { UpdateLifecycleParams } from '../../../../src/core/lifecycle';


describe('api/lazyUpdate', function () {

    let chart: EChartsType;
    let updates: UpdateLifecycleParams[];

    const onTransition = (ecModel: unknown, api: unknown, params: UpdateLifecycleParams) => {
        updates.push({
            optionChanged: params.optionChanged,
            seriesTransition: params.seriesTransition
        });
    };
    const transition = {from: {seriesIndex: 0, dimension: 'x'}, to: {seriesIndex: 0, dimension: 'x'}};

    beforeEach(function () {
        chart = createChart();
        chart.setOption({
            xAxis: {type: 'category', data: ['a', 'b']},
            yAxis: {},
            legend: {data: ['s']},
            series: [{name: 's', type: 'bar', data: [1, 2], universalTransition: true}]
        });
        updates = [];
        lifecycle.on('series:transition', onTransition as any);
    });

    afterEach(function () {
        lifecycle.off('series:transition', onTransition as any);
        chart.dispose();
    });

    it('keeps update params of a pending lazy setOption when resize is called', function () {
        chart.setOption({series: [{data: [3, 4]}]}, {lazyUpdate: true, transition});
        chart.resize();

        expect(updates.length).toBe(1);
        expect(updates[0].optionChanged).toBe(true);
        expect(updates[0].seriesTransition).toBe(transition);
    });

    it('keeps update params of a pending lazy setOption when an action is dispatched', function () {
        chart.setOption({series: [{data: [3, 4]}]}, {lazyUpdate: true, transition});
        chart.dispatchAction({type: 'legendToggleSelect', name: 's'});

        expect(updates.length).toBe(1);
        expect(updates[0].optionChanged).toBe(true);
        expect(updates[0].seriesTransition).toBe(transition);
    });

    it('does not mark option changed when resize is called without a pending update', function () {
        chart.resize();

        expect(updates.length).toBe(1);
        expect(updates[0].optionChanged).toBeFalsy();
    });
});
