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

import { EChartsType } from '@/src/echarts';
import ChordSeriesModel from '@/src/chart/chord/ChordSeries';
import { createChart, getECModel } from '../../core/utHelper';


describe('chord minAngle', function () {

    const DEGREE = 180 / Math.PI;

    type Link = { source: string, target: string, value: number };
    type NodeAngles = { [name: string]: { arc: number, ribbons: number } };

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart({ width: 400, height: 400 });
    });
    afterEach(function () {
        chart.dispose();
    });

    // Get the angle (in degrees) of the arc of each node, and the total angle of the ribbons on it.
    function layout(names: string[], links: Link[], opt: { minAngle: number, clockwise?: boolean }): NodeAngles {
        chart.setOption({
            animation: false,
            series: {
                type: 'chord',
                padAngle: 0,
                ...opt,
                data: names.map(name => ({ name })),
                links
            }
        }, true);
        const graph = (getECModel(chart).getSeriesByIndex(0) as ChordSeriesModel).getData().graph;
        const result: NodeAngles = {};
        graph.eachNode(function (node) {
            const { startAngle, endAngle } = node.getLayout();
            result[node.id] = { arc: Math.abs(endAngle - startAngle) * DEGREE, ribbons: 0 };
        });
        graph.eachEdge(function (edge) {
            const { sStartAngle, sEndAngle, tStartAngle, tEndAngle } = edge.getLayout();
            result[edge.node1.id].ribbons += Math.abs(sEndAngle - sStartAngle) * DEGREE;
            result[edge.node2.id].ribbons += Math.abs(tEndAngle - tStartAngle) * DEGREE;
        });
        return result;
    }

    function sumArcs(angles: NodeAngles): number {
        return Object.keys(angles).reduce((sum, name) => sum + angles[name].arc, 0);
    }

    [true, false].forEach(function (clockwise) {
        [5, 20, 25, 60].forEach(function (count) {
            it(`should fit ${count} nodes in the circle if minAngle is too large, clockwise: ${clockwise}`, function () {
                const names: string[] = [];
                for (let i = 0; i < count; i++) {
                    names.push('n' + i);
                }
                const links = names.map((name, i) => ({
                    source: name,
                    target: names[(i + 1) % count],
                    value: Math.round(1000 / (i + 1))
                }));

                const angles = layout(names, links, { minAngle: 90, clockwise });

                expect(sumArcs(angles)).toBeCloseTo(360);
                names.forEach(name => expect(angles[name].arc).toBeCloseTo(360 / count));
            });
        });
    });

    describe('when some nodes are widened to minAngle', function () {
        const links: Link[] = [
            { source: 'big1', target: 'big2', value: 100 },
            { source: 'small1', target: 'small2', value: 2 }
        ];
        const expected = { big1: 140, big2: 140, small1: 40, small2: 40 };

        [
            ['big1', 'big2', 'small1', 'small2'],
            ['small1', 'small2', 'big1', 'big2'],
            ['big1', 'small1', 'big2', 'small2']
        ].forEach(function (names) {
            it('should share the angle fairly and fill the arcs with ribbons, order: ' + names, function () {
                const angles = layout(names, links, { minAngle: 40 });

                names.forEach(function (name: keyof typeof expected) {
                    expect(angles[name].arc).toBeCloseTo(expected[name]);
                    expect(angles[name].ribbons).toBeCloseTo(expected[name]);
                });
            });
        });
    });

    it('should not change the angles if all of the nodes are larger than minAngle', function () {
        const links = [
            { source: 'a', target: 'b', value: 30 },
            { source: 'c', target: 'd', value: 10 }
        ];
        const angles = layout(['a', 'b', 'c', 'd'], links, { minAngle: 20 });

        expect(angles.a.arc).toBeCloseTo(135);
        expect(angles.b.arc).toBeCloseTo(135);
        expect(angles.c.arc).toBeCloseTo(45);
        expect(angles.d.arc).toBeCloseTo(45);
    });
});
