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

import { GraphSeriesOption } from '../../../../src/chart/graph/GraphSeries';
import { GraphNode } from '../../../../src/data/Graph';
import { createChart, getECModel } from '../../core/utHelper';


describe('graph', function () {
    it('keeps dragged positions when filtering categories with the legend', function () {
        const chart = createChart();
        const nodes = [
            { id: 'a', x: 0, y: 0, category: 0 },
            { id: 'b', x: 100, y: 80, category: 1 },
            { id: 'c', x: 80, y: 100, category: 1 }
        ];

        try {
            chart.setOption({
                animation: false,
                legend: {},
                series: [{
                    type: 'graph',
                    layout: 'none',
                    draggable: true,
                    categories: [{ name: 'First' }, { name: 'Second' }],
                    data: nodes,
                    links: [{ source: 'a', target: 'b' }]
                }]
            });

            const series = getECModel(chart).getSeriesByIndex(0);
            const graph = series.getData().graph;
            const a = graph.getNodeById('a');
            const b = graph.getNodeById('b');

            dragNode(a, 10, 20);
            dragNode(b, 70, 50);
            expect(a.getLayout()).toEqual([10, 20]);
            expect(b.getLayout()).toEqual([70, 50]);

            chart.dispatchAction({ type: 'legendUnSelect', name: 'First' });
            expect(a.dataIndex).toBe(-1);
            expect(b.getLayout()).toEqual([70, 50]);

            dragNode(b, 60, 40);
            chart.dispatchAction({ type: 'legendSelect', name: 'First' });
            expect(a.getLayout()).toEqual([10, 20]);
            expect(b.getLayout()).toEqual([60, 40]);
            expect(graph.getEdge('a', 'b').getLayout().slice(0, 2)).toEqual([[10, 20], [60, 40]]);
            expect((chart.getOption().series as GraphSeriesOption[])[0].data).toMatchObject(nodes);

            chart.setOption({ series: [{ data: [{ ...nodes[0], x: 30, y: 20 }, nodes[1], nodes[2]] }] });
            const updatedGraph = series.getData().graph;
            expect(updatedGraph.getNodeById('a').getLayout()).toEqual([30, 20]);
            expect(updatedGraph.getNodeById('b').getLayout()).toEqual([100, 80]);
        }
        finally {
            chart.dispose();
        }
    });
});

function dragNode(node: GraphNode, x: number, y: number): void {
    const el = node.getGraphicEl();
    el.attr({ x, y });
    el.trigger('drag', null);
    el.trigger('dragend', null);
}
