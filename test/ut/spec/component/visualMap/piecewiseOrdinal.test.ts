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
import { EChartsType } from '../../../../../src/echarts';
import SeriesModel from '../../../../../src/model/Series';
import PiecewiseModel from '../../../../../src/component/visualMap/PiecewiseModel';


describe('visualMap_piecewise_ordinal', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('applies piecewise categories colors on parallel ordinal dimension (#14961)', function () {
        chart.setOption({
            parallelAxis: [
                { dim: 0, name: 'Price' },
                { dim: 1, name: 'Net Weight' },
                {
                    dim: 2,
                    name: 'Type',
                    type: 'category',
                    data: ['flat', 'linear']
                }
            ],
            visualMap: {
                orient: 'horizontal',
                top: 0,
                left: 'center',
                seriesIndex: [0],
                type: 'piecewise',
                categories: ['flat', 'linear'],
                dimension: 2,
                inRange: {
                    color: ['#155872', '#1cd841']
                },
                outOfRange: {
                    color: '#ddd',
                    opacity: 0.1
                }
            },
            series: [
                {
                    type: 'parallel',
                    data: [
                        [12.99, 100, 'flat'],
                        [9.99, 80, 'linear'],
                        [20, 120, 'flat']
                    ]
                }
            ]
        });

        const ecModel = getECModel(chart);
        const seriesModel = ecModel.getSeriesByIndex(0) as SeriesModel;
        const data = seriesModel.getData();

        expect(data.getItemVisual(0, 'style').stroke).toEqual('#155872');
        expect(data.getItemVisual(1, 'style').stroke).toEqual('#1cd841');
        expect(data.getItemVisual(2, 'style').stroke).toEqual('#155872');
    });

    it('finds target data indices for piecewise categories on ordinal dimension', function () {
        chart.setOption({
            parallelAxis: [
                { dim: 0, name: 'Price' },
                { dim: 1, name: 'Net Weight' },
                {
                    dim: 2,
                    name: 'Type',
                    type: 'category',
                    data: ['flat', 'linear']
                }
            ],
            visualMap: {
                orient: 'horizontal',
                top: 0,
                left: 'center',
                seriesIndex: [0],
                type: 'piecewise',
                categories: ['flat', 'linear'],
                dimension: 2,
                inRange: {
                    color: ['#155872', '#1cd841']
                },
                outOfRange: {
                    color: '#ddd',
                    opacity: 0.1
                }
            },
            series: [
                {
                    type: 'parallel',
                    data: [
                        [12.99, 100, 'flat'],
                        [9.99, 80, 'linear'],
                        [20, 120, 'flat']
                    ]
                }
            ]
        });

        const ecModel = getECModel(chart);
        const visualMapModel = ecModel.getComponent('visualMap', 0) as PiecewiseModel;
        const pieceList = visualMapModel.getPieceList();
        const flatPieceIndex = pieceList.findIndex(piece => piece.value === 'flat');
        const linearPieceIndex = pieceList.findIndex(piece => piece.value === 'linear');

        expect(flatPieceIndex).toBeGreaterThanOrEqual(0);
        expect(linearPieceIndex).toBeGreaterThanOrEqual(0);

        const flatTargets = visualMapModel.findTargetDataIndices(flatPieceIndex);
        const linearTargets = visualMapModel.findTargetDataIndices(linearPieceIndex);

        expect(flatTargets[0].dataIndex).toEqual([0, 2]);
        expect(linearTargets[0].dataIndex).toEqual([1]);
    });

    it('applies piecewise categories colors on cartesian category axis', function () {
        chart.setOption({
            xAxis: {
                type: 'category',
                data: ['A', 'B', 'C']
            },
            yAxis: {
                type: 'value'
            },
            visualMap: {
                type: 'piecewise',
                dimension: 0,
                categories: ['A', 'C'],
                inRange: {
                    color: ['#ff0000', '#00ff00']
                },
                outOfRange: {
                    color: '#cccccc'
                }
            },
            series: [
                {
                    type: 'scatter',
                    data: [
                        ['A', 10],
                        ['B', 20],
                        ['C', 30]
                    ]
                }
            ]
        });

        const ecModel = getECModel(chart);
        const seriesModel = ecModel.getSeriesByIndex(0) as SeriesModel;
        const data = seriesModel.getData();

        expect(data.getItemVisual(0, 'style').fill).toEqual('#ff0000');
        expect(data.getItemVisual(1, 'style').fill).toEqual('#cccccc');
        expect(data.getItemVisual(2, 'style').fill).toEqual('#00ff00');
    });

    it('keeps numeric pieces visualMap mapping by ordinal index on category axis', function () {
        chart.setOption({
            xAxis: {
                type: 'category',
                data: ['Mon', 'Tue', 'Wed', 'Thu']
            },
            yAxis: {
                type: 'value'
            },
            visualMap: {
                type: 'piecewise',
                dimension: 0,
                pieces: [
                    { lte: 1, color: '#00aa00' },
                    { gt: 1, color: '#aa0000' }
                ]
            },
            series: [
                {
                    type: 'bar',
                    data: [10, 20, 30, 40]
                }
            ]
        });

        const ecModel = getECModel(chart);
        const seriesModel = ecModel.getSeriesByIndex(0) as SeriesModel;
        const data = seriesModel.getData();

        expect(data.getItemVisual(0, 'style').fill).toEqual('#00aa00');
        expect(data.getItemVisual(1, 'style').fill).toEqual('#00aa00');
        expect(data.getItemVisual(2, 'style').fill).toEqual('#aa0000');
        expect(data.getItemVisual(3, 'style').fill).toEqual('#aa0000');
    });

    it('keeps continuous visualMap mapping by ordinal index on category axis', function () {
        chart.setOption({
            xAxis: {
                type: 'category',
                data: ['Mon', 'Tue', 'Wed', 'Thu']
            },
            yAxis: {
                type: 'value'
            },
            visualMap: {
                type: 'continuous',
                dimension: 0,
                min: 0,
                max: 3,
                inRange: {
                    color: ['#0000ff', '#ff0000']
                }
            },
            series: [
                {
                    type: 'bar',
                    data: [10, 20, 30, 40]
                }
            ]
        });

        const ecModel = getECModel(chart);
        const seriesModel = ecModel.getSeriesByIndex(0) as SeriesModel;
        const data = seriesModel.getData();

        expect(data.getItemVisual(0, 'style').fill).toEqual('rgba(0,0,255,1)');
        expect(data.getItemVisual(1, 'style').fill).toEqual('rgba(85,0,170,1)');
        expect(data.getItemVisual(2, 'style').fill).toEqual('rgba(170,0,85,1)');
        expect(data.getItemVisual(3, 'style').fill).toEqual('rgba(255,0,0,1)');
    });
});
