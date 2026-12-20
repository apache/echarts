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
import MarkerModel from '../../../../../src/component/marker/MarkerModel';
import MarkPointModel from '../../../../../src/component/marker/MarkPointModel';

describe('marker empty option array', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should enable markPoint, markLine, and markArea when top-level options are empty arrays', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            markPoint: [],
            markLine: [],
            markArea: [],
            series: [{
                type: 'line',
                data: [10, 20, 30],
                markPoint: {
                    data: [{ type: 'max' }]
                },
                markLine: {
                    data: [{ type: 'average' }]
                },
                markArea: {
                    data: [[{ xAxis: 0 }, { xAxis: 1 }]]
                }
            }]
        });

        const ecModel = getECModel(chart);
        expect(ecModel.getComponent('markPoint')).toBeDefined();
        expect(ecModel.getComponent('markLine')).toBeDefined();
        expect(ecModel.getComponent('markArea')).toBeDefined();

        const seriesModel = ecModel.getSeriesByIndex(0);
        const markPointModel = MarkerModel.getMarkerModelFromSeries(seriesModel, 'markPoint');
        const markLineModel = MarkerModel.getMarkerModelFromSeries(seriesModel, 'markLine');
        const markAreaModel = MarkerModel.getMarkerModelFromSeries(seriesModel, 'markArea');

        expect(markPointModel).toBeDefined();
        expect(markPointModel.getData().count()).toBeGreaterThan(0);

        expect(markLineModel).toBeDefined();
        expect(markLineModel.getData().count()).toBeGreaterThan(0);

        expect(markAreaModel).toBeDefined();
        expect(markAreaModel.getData().count()).toBeGreaterThan(0);
    });

    it('should re-enable markPoint after replaceMerge reset and getOption round-trip', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'line',
                data: [10, 20, 30],
                markPoint: {
                    data: [{ type: 'max' }]
                }
            }]
        });

        chart.setOption({ markPoint: [] }, { replaceMerge: ['markPoint'] });

        const opt = chart.getOption() as any;
        expect(opt.markPoint).toEqual([]);

        opt.series[0].markPoint = {
            data: [{ type: 'max' }]
        };
        chart.setOption(opt, true);

        const ecModel = getECModel(chart);
        expect(ecModel.getComponent('markPoint')).toBeDefined();

        const seriesModel = ecModel.getSeriesByIndex(0);
        const markPointModel = MarkerModel.getMarkerModelFromSeries(seriesModel, 'markPoint');
        expect(markPointModel).toBeDefined();
        expect(markPointModel.getData().count()).toBeGreaterThan(0);
    });

    it('should not create marker components when series has no markers and top-level options are empty arrays', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            markPoint: [],
            markLine: [],
            markArea: [],
            series: [{
                type: 'line',
                data: [10, 20, 30]
            }]
        });

        const ecModel = getECModel(chart);
        expect(ecModel.getComponent('markPoint')).toBeUndefined();
        expect(ecModel.getComponent('markLine')).toBeUndefined();
        expect(ecModel.getComponent('markArea')).toBeUndefined();
    });

    it('should preserve top-level markPoint option properties when provided', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            markPoint: {
                symbol: 'rect'
            },
            series: [{
                type: 'line',
                data: [10, 20, 30],
                markPoint: {
                    data: [{ type: 'max' }]
                }
            }]
        });

        const ecModel = getECModel(chart);
        const topMarkPointModel = ecModel.getComponent('markPoint') as MarkPointModel;
        expect(topMarkPointModel).toBeDefined();
        expect(topMarkPointModel.get('symbol')).toBe('rect');

        const seriesModel = ecModel.getSeriesByIndex(0);
        const seriesMarkPointModel = MarkerModel.getMarkerModelFromSeries(seriesModel, 'markPoint') as MarkPointModel;
        expect(seriesMarkPointModel).toBeDefined();
        expect(seriesMarkPointModel.get('symbol')).toBe('rect');
    });
});
