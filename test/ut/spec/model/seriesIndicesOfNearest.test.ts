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

describe('series_indicesOfNearest', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should use binary search for ascending values and avoid scanning every point', function () {
        const data: [number, number][] = [];
        for (let i = 0; i < 2000; i++) {
            data.push([i * 10, i]);
        }
        // Duplicate at x = 5000 (indices 500 and 501)
        data.splice(501, 0, [5000, 999]);

        chart.setOption({
            xAxis: { type: 'value' },
            yAxis: { type: 'value' },
            series: [{ type: 'line', data }]
        });

        const seriesModel = (chart as any).getModel().getSeriesByIndex(0);
        const axis = seriesModel.coordinateSystem.getAxis('x');
        const origDataToCoord = axis.dataToCoord.bind(axis);
        let calls = 0;
        axis.dataToCoord = function (val: number) {
            calls++;
            return origDataToCoord(val);
        };

        // Exact match with duplicate values
        expect(seriesModel.indicesOfNearest('x', 'x', 5000)).toEqual([500, 501]);
        // 1 target + 1 left + 2 right = 4 calls instead of 2002
        expect(calls).toBeLessThan(10);

        calls = 0;
        // Midpoint between 100 and 110 (indices 10 and 11): diff >= 0 picks index 10
        expect(seriesModel.indicesOfNearest('x', 'x', 105)).toEqual([10]);
        expect(calls).toBeLessThan(10);

        // Out of bounds clamping
        expect(seriesModel.indicesOfNearest('x', 'x', -100)).toEqual([0]);
        expect(seriesModel.indicesOfNearest('x', 'x', 999999)).toEqual([2000]);
    });

    it('should match linear scan behavior with inverse axis and unsorted data', function () {
        chart.setOption({
            xAxis: { type: 'value', inverse: true },
            yAxis: { type: 'value' },
            series: [{
                type: 'line',
                data: [[10, 1], [20, 2], [20, 3], [30, 4]]
            }]
        });

        const seriesModel = (chart as any).getModel().getSeriesByIndex(0);
        expect(seriesModel.indicesOfNearest('x', 'x', 20)).toEqual([1, 2]);
        expect(seriesModel.indicesOfNearest('x', 'x', 15)).toEqual([1, 2]);

        // Unsorted data falls back to linear scan
        chart.setOption({
            xAxis: { type: 'value', inverse: false },
            series: [{
                type: 'line',
                data: [[30, 1], [10, 2], [20, 3]]
            }]
        });
        expect(seriesModel.indicesOfNearest('x', 'x', 12)).toEqual([1]);
    });
});
