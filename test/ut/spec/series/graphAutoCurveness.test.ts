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

import GraphSeriesModel from '@/src/chart/graph/GraphSeries';
import { createChart, getECModel } from '../../core/utHelper';

describe('graph autoCurveness', function () {
    const layouts: ('none' | 'force')[] = ['none', 'force'];

    layouts.forEach(function (layout) {
        it('keeps parallel links separate after category filtering with layout ' + layout, function () {
            const chart = createChart();

            try {
                chart.setOption({
                    animation: false,
                    legend: { selected: { hidden: false } },
                    series: [{
                        type: 'graph',
                        layout: layout,
                        autoCurveness: true,
                        force: { layoutAnimation: false, friction: 0 },
                        categories: [{ name: 'hidden' }, { name: 'visible' }],
                        data: [
                            { name: 'A', category: 0, x: 0, y: 10, fixed: true },
                            { name: 'B', category: 1, x: 0, y: 0, fixed: true },
                            { name: 'C', category: 1, x: 20, y: 0, fixed: true }
                        ],
                        links: [
                            { source: 'A', target: 'B' },
                            { source: 'B', target: 'C' },
                            { source: 'B', target: 'C' }
                        ]
                    }]
                });

                const series = getECModel(chart).getSeriesByIndex(0) as GraphSeriesModel;
                const edges = series.getEdgeData();
                expect(edges.count()).toBe(2);
                expect(edges.getRawIndex(0)).toBe(1);

                const first = edges.getItemLayout(0);
                const second = edges.getItemLayout(1);
                expect(first).toHaveLength(3);
                expect(second).toHaveLength(3);
                expect(first[2]).not.toEqual(second[2]);
            }
            finally {
                chart.dispose();
            }
        });
    });
});
