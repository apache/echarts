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
import type { Text } from '../../../../../src/util/graphic';

describe('visualMap/continuous#handleLabel', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    function getHandleLabels(): Text[] {
        const vmModel = getECModel(chart).getComponent('visualMap', 0);
        const view = (chart as any).getViewOfComponentModel(vmModel);
        return view._shapes.handleLabels;
    }

    function setRange(orient: 'horizontal' | 'vertical', range: number[], precision?: number, formatter?: any) {
        chart.setOption({
            visualMap: {
                type: 'continuous',
                min: 0,
                max: 100,
                orient,
                calculable: true,
                precision,
                formatter,
                range
            },
            xAxis: { type: 'category', data: ['a', 'b', 'c'] },
            yAxis: { type: 'category', data: ['x', 'y'] },
            series: [{
                type: 'heatmap',
                data: [['a', 'x', 10], ['b', 'y', 50], ['c', 'x', 90]]
            }]
        });
    }

    (['horizontal', 'vertical'] as const).forEach(orient => {

        it(`shows_single_label_when_values_are_same_${orient}`, function () {
            setRange(orient, [50, 50]);
            const labels = getHandleLabels();
            expect(labels[0].invisible).toBeFalsy();
            expect(labels[0].style.text).toEqual('50');
            expect(labels[1].invisible).toBe(true);
            expect(labels[1].silent).toBe(true);
        });

        it(`shows_single_label_when_formatted_values_are_same_${orient}`, function () {
            // 50.2 and 50.4 are both displayed as '50' with precision 0.
            setRange(orient, [50.2, 50.4], 0);
            const labels = getHandleLabels();
            expect(labels[0].invisible).toBeFalsy();
            expect(labels[1].invisible).toBe(true);
        });

        it(`keeps_two_labels_when_same_text_but_far_apart_${orient}`, function () {
            setRange(orient, [20, 80], undefined, () => 'x');
            const labels = getHandleLabels();
            expect(labels[0].style.text).toEqual('x');
            expect(labels[1].style.text).toEqual('x');
            expect(labels[0].invisible).toBeFalsy();
            expect(labels[1].invisible).toBeFalsy();
        });

        it(`shows_two_labels_again_when_values_differ_${orient}`, function () {
            setRange(orient, [50, 50]);
            setRange(orient, [20, 80]);
            const labels = getHandleLabels();
            expect(labels[0].invisible).toBeFalsy();
            expect(labels[1].invisible).toBeFalsy();
            expect(labels[1].silent).toBeFalsy();
            expect(labels[0].style.text).toEqual('20');
            expect(labels[1].style.text).toEqual('80');
        });

    });
});
