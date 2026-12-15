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

describe('sankey zero value layout', function () {
    it('should not produce NaN layouts or overlapping nodes when all link values are 0', function () {
        const chart = createChart({width: 400, height: 300});
        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'sankey',
                    layout: 'none',
                    nodeGap: 10,
                    data: [
                        { name: 'a' },
                        { name: 'b' },
                        { name: 'c' }
                    ],
                    links: [
                        { source: 'a', target: 'c', value: 0 },
                        { source: 'b', target: 'c', value: 0 }
                    ]
                }]
            });

            const series = (chart as any).getModel().getSeriesByIndex(0);
            const graph = series.getGraph();
            const layoutA = graph.getNodeById('a').getLayout();
            const layoutB = graph.getNodeById('b').getLayout();
            const layoutC = graph.getNodeById('c').getLayout();
            const edge0 = graph.getEdgeByIndex(0).getLayout();

            expect(Number.isFinite(layoutA.y)).toBe(true);
            expect(Number.isFinite(layoutB.y)).toBe(true);
            expect(Number.isFinite(layoutC.y)).toBe(true);
            expect(Number.isFinite(layoutA.dy)).toBe(true);
            expect(Number.isFinite(edge0.dy)).toBe(true);
            expect(Math.abs(layoutB.y - layoutA.y)).toBeGreaterThanOrEqual(10);
            expect(layoutC.x).toBeGreaterThan(layoutA.x);
        }
        finally {
            chart.dispose();
        }
    });
});
