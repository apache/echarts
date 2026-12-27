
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
import type Group from 'zrender/src/graphic/Group';

describe('hover focus', function () {
    let chart: ReturnType<typeof createChart>;

    beforeEach(function () {
        chart = createChart();
        chart.setOption({
            animation: false,
            xAxis: {},
            yAxis: {},
            series: ['a', 'b', 'c'].map((id, index) => ({
                id, type: 'scatter', data: [[index, index]], emphasis: {focus: 'series'}
            }))
        });
    });
    afterEach(function () {
        chart.dispose();
    });

    function symbol(index: number) {
        const group = getECModel(chart).getSeriesByIndex(index).getData().getItemGraphicEl(0) as Group;
        return group.childAt(0);
    }
    function states(index: number) {
        chart.getZr().animation.trigger('frame', 0);
        return symbol(index).currentStates;
    }

    it('clears blur when the hovered point is removed', function () {
        chart.getZr().trigger('mouseover', {target: symbol(0)});
        expect(states(1)).toContain('blur');

        chart.setOption({series: [{id: 'c', data: []}]});
        expect(states(1)).toContain('blur');
        chart.setOption({series: [{id: 'a', data: []}]});
        expect(states(1)).not.toContain('blur');
    });

    it('keeps focus from a highlight action when the previous hover target is removed', function () {
        chart.getZr().trigger('mouseover', {target: symbol(0)});
        chart.dispatchAction({type: 'highlight', seriesIndex: 1, dataIndex: 0});
        chart.setOption({series: [{id: 'a', data: []}]});
        expect(states(2)).toContain('blur');
    });
});
