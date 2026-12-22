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

import { EChartsType } from '../../../../src/echarts.all';
import { createChart, getECModel } from '../../core/utHelper';

describe('funnel labelLayout', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({width: 500, height: 400});
    });

    afterEach(function () {
        chart.dispose();
    });

    (['x', 'y'] as const).forEach(axis => {
        it('keeps the configured ' + axis + ' position after toggling a legend item', function () {
            chart.setOption({
                animation: true,
                animationDuration: 100,
                animationDurationUpdate: 100,
                legend: {},
                series: {
                    type: 'funnel',
                    labelLayout: {[axis]: '20%'},
                    data: [{name: 'A', value: 80}, {name: 'B', value: 50}, {name: 'C', value: 30}]
                }
            });

            function checkLabels(names: string[]) {
                const data = getECModel(chart).getSeriesByIndex(0).getData();
                expect(data.count()).toBe(names.length);
                names.forEach((name, idx) => {
                    expect(data.getName(idx)).toBe(name);
                    const label = data.getItemGraphicEl(idx).getTextContent();
                    // Check the rendered anchor at the end of the update, not an intermediate frame.
                    label.stopAnimation(undefined, true);
                    const anchor = label.transformCoordToGlobal(label.style.x || 0, label.style.y || 0);
                    const natural = data.getItemLayout(idx).label;
                    expect(anchor[0]).toBeCloseTo(axis === 'x' ? 100 : natural.x);
                    expect(anchor[1]).toBeCloseTo(axis === 'y' ? 80 : natural.y);
                });
            }

            checkLabels(['A', 'B', 'C']);
            chart.dispatchAction({type: 'legendToggleSelect', name: 'B'});
            checkLabels(['A', 'C']);
            chart.dispatchAction({type: 'legendToggleSelect', name: 'B'});
            checkLabels(['A', 'B', 'C']);
        });
    });
});
