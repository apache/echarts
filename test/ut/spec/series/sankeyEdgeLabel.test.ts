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

describe('sankey edgeLabel', function () {
    it('should respect edgeLabel position and distance while defaulting position to inside', function () {
        const chart = createChart({width: 400, height: 300});
        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'sankey',
                    edgeLabel: {
                        show: true,
                        position: 'top',
                        distance: 50
                    },
                    data: [
                        { name: 'a' },
                        { name: 'b' }
                    ],
                    links: [
                        { source: 'a', target: 'b', value: 5 }
                    ]
                }]
            });

            const series = (chart as any).getModel().getSeriesByIndex(0);
            const edgeEl = series.getGraph().getEdgeByIndex(0).getGraphicEl();
            expect(edgeEl.textConfig.position).toBe('top');
            expect(edgeEl.textConfig.distance).toBe(50);

            chart.setOption({
                animation: false,
                series: [{
                    type: 'sankey',
                    edgeLabel: {
                        show: true
                    },
                    data: [
                        { name: 'a' },
                        { name: 'b' }
                    ],
                    links: [
                        { source: 'a', target: 'b', value: 5 }
                    ]
                }]
            }, true);
            const defaultEdgeEl = (chart as any).getModel().getSeriesByIndex(0)
                .getGraph().getEdgeByIndex(0).getGraphicEl();
            expect(defaultEdgeEl.textConfig.position).toBe('inside');
        }
        finally {
            chart.dispose();
        }
    });
});
