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
import { EChartsType } from '../../../../src/echarts';


describe('createGraphFromNodeEdge', function () {

    let chart: EChartsType;
    let consoleErrorSpy: jest.SpyInstance;

    beforeEach(function () {
        chart = createChart({width: 400, height: 300});
        // Graph#addNode also logs the duplicate in dev mode.
        consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    });

    afterEach(function () {
        consoleErrorSpy.mockRestore();
        chart.dispose();
    });

    ['chord', 'graph', 'sankey'].forEach(function (seriesType) {

        it(seriesType + ' should throw a clear error on duplicate node names', function () {
            expect(function () {
                chart.setOption({
                    series: [{
                        type: seriesType,
                        data: [{ name: 'a' }, { name: 'a' }],
                        links: [{ source: 'a', target: 'a', value: 1 }]
                    }]
                } as any);
            }).toThrowError(/duplicate node name or id "a"/i);
        });

        it(seriesType + ' should throw a clear error on empty node names', function () {
            expect(function () {
                chart.setOption({
                    series: [{
                        type: seriesType,
                        data: [{ name: '' }, { name: '' }],
                        links: []
                    }]
                } as any);
            }).toThrowError(/duplicate node name or id ""/i);
        });

        it(seriesType + ' should throw a clear error on duplicate node ids', function () {
            expect(function () {
                chart.setOption({
                    series: [{
                        type: seriesType,
                        data: [{ id: 'x', name: 'a' }, { id: 'x', name: 'b' }],
                        links: []
                    }]
                } as any);
            }).toThrowError(/duplicate node name or id "x"/i);
        });

        it(seriesType + ' should accept unique node names', function () {
            chart.setOption({
                series: [{
                    type: seriesType,
                    data: [{ name: 'a' }, { name: 'b' }],
                    links: [{ source: 'a', target: 'b', value: 1 }]
                }]
            } as any);

            const graph = (chart as any).getModel().getSeriesByIndex(0).getGraph();
            expect(graph.nodes.length).toEqual(2);
            expect(graph.edges.length).toEqual(1);
        });

    });

});
