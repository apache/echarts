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

import { createChart, getECModel, getGraphicElements } from '../../core/utHelper';
import { EChartsType } from '@/src/echarts.all';
import TreeSeriesModel from '@/src/chart/tree/TreeSeries';
import Path from 'zrender/src/graphic/Path';

describe('tree', function () {

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
        chart.setOption({
            series: [{
                type: 'tree',
                edgeShape: 'polyline',
                initialTreeDepth: -1,
                animationDuration: 10,
                animationDurationUpdate: 10,
                data: [{
                    name: 'root',
                    children: [
                        { name: 'a', children: [{ name: 'a1' }, { name: 'a2' }] },
                        { name: 'b', children: [{ name: 'b1' }, { name: 'b2' }] }
                    ]
                }]
            }]
        });
    });

    afterEach(function () {
        chart.dispose();
    });

    function getDataIndex(name: string): number {
        const data = (getECModel(chart).getSeriesByIndex(0) as TreeSeriesModel).getData();
        return data.tree.root.getDescendantIndices().filter(idx => data.getName(idx) === name)[0];
    }

    function getEdges(): Path[] {
        return (getGraphicElements(chart, 'series', 0) as Path[]).filter(el => el.shape && el.shape.childPoints);
    }

    async function toggle(...names: string[]): Promise<void> {
        for (const name of names) {
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: getDataIndex(name)
            });
            await new Promise(resolve => setTimeout(resolve, 100));
        }
    }

    it('should remove the polyline edge of a node whose children are all collapsed', async function () {
        expect(getEdges().length).toEqual(3);

        await toggle('a', 'b');
        expect(getEdges().length).toEqual(1);

        await toggle('root');
        expect(getEdges().length).toEqual(0);
    });

    it('should draw the polyline edges again when nodes are expanded', async function () {
        await toggle('a', 'b', 'root', 'root');
        expect(getEdges().length).toEqual(1);

        await toggle('a', 'b');
        expect(getEdges().length).toEqual(3);
        getEdges().forEach(edge => {
            expect(edge.shape.childPoints.length).toEqual(2);
            expect(edge.style.opacity).not.toEqual(0);
        });
    });

    it('should support highlighting a collapsed node with a polyline edge', async function () {
        await toggle('a');
        expect(() => {
            chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: getDataIndex('a') });
            chart.dispatchAction({ type: 'downplay', seriesIndex: 0, dataIndex: getDataIndex('a') });
        }).not.toThrow();
    });
});
