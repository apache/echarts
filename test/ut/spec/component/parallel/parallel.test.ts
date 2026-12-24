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
import ParallelModel from '@/src/coord/parallel/ParallelModel';

describe('parallel layout', function () {
    (['horizontal', 'vertical'] as const).forEach(function (layout) {
        it('lays out a single axis at finite coordinates when ' + layout, function () {
            const chart = createChart({width: 400, height: 300});

            try {
                chart.setOption({
                    animation: false,
                    parallel: {layout},
                    parallelAxis: [{dim: 0}],
                    series: [{type: 'parallel' as const, data: [[1], [2]]}]
                });

                const parallelModel = getECModel(chart).getComponent('parallel') as ParallelModel;
                const axisLayout = parallelModel.coordinateSystem.getAxisLayout('dim0');

                expect(isFinite(axisLayout.position[0])).toBe(true);
                expect(isFinite(axisLayout.position[1])).toBe(true);
                expect(isFinite(axisLayout.axisNameAvailableWidth)).toBe(true);

                // A lone axis sits at the start of the layout area.
                const rect = parallelModel.coordinateSystem.getRect();
                const along = layout === 'horizontal' ? 0 : 1;
                expect(axisLayout.position[along]).toBe(along === 0 ? rect.x : rect.y);
            }
            finally {
                chart.dispose();
            }
        });
    });
});
