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

import { createChart, getViewGroup } from '../../core/utHelper';
import { EChartsType } from '../../../../src/echarts';
import { TreeSeriesOption } from '../../../../src/chart/tree/TreeSeries';
import { Group, Path } from '../../../../src/util/graphic';

describe('series/tree edgeShape', function () {

    let chart: EChartsType;
    let freshChart: EChartsType;
    beforeEach(function () {
        chart = createChart();
        freshChart = createChart();
    });

    afterEach(function () {
        chart.dispose();
        freshChart.dispose();
    });

    function setTree(target: EChartsType, edgeShape: TreeSeriesOption['edgeShape']) {
        target.setOption({
            animation: false,
            series: [{
                type: 'tree',
                edgeShape: edgeShape,
                data: [{
                    name: 'root',
                    children: [
                        { name: 'a', children: [{ name: 'a1' }, { name: 'a2' }] },
                        { name: 'b' }
                    ]
                }]
            }]
        });
    }

    // Get the path commands of all of the displayed edges.
    function getEdges(target: EChartsType): string[] {
        const mainGroup = getViewGroup(target, 'series', 0).childAt(0) as Group;
        return mainGroup.children()
            // Every node is a group, and the others are edges.
            .filter(el => !el.isGroup)
            .map(el => {
                const path = (el as Path).getUpdatedPathProxy();
                return Array.from(path.data).slice(0, path.len()).map(Math.round).join(' ');
            })
            .sort();
    }

    it('should remove curve edges when `edgeShape` is changed to polyline', function () {
        setTree(chart, 'curve');
        chart.setOption({ series: [{ edgeShape: 'polyline' }] });

        setTree(freshChart, 'polyline');
        expect(getEdges(freshChart).length).toEqual(2);
        expect(getEdges(chart)).toEqual(getEdges(freshChart));
    });

    it('should remove polyline edges when `edgeShape` is changed to curve', function () {
        setTree(chart, 'polyline');
        chart.setOption({ series: [{ edgeShape: 'curve' }] });

        setTree(freshChart, 'curve');
        expect(getEdges(freshChart).length).toEqual(4);
        expect(getEdges(chart)).toEqual(getEdges(freshChart));
    });

    // A leaf owns an edge in curve but not in polyline.
    it('should be able to highlight a leaf after `edgeShape` is changed to polyline', function () {
        setTree(chart, 'curve');
        chart.setOption({ series: [{ edgeShape: 'polyline' }] });

        expect(function () {
            chart.dispatchAction({ type: 'highlight', seriesIndex: 0, name: 'b' });
        }).not.toThrow();
    });

});
