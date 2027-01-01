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

import { createChart, removeChart } from '../../core/utHelper';
import { EChartsType } from '../../../../src/echarts';

describe('series selection index cache', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        removeChart(chart);
    });

    it('should refresh selected data indices when named data is reordered', function () {
        let lastSelected: number[] = [];
        chart.on('selectchanged', function (params: any) {
            lastSelected = params.selected && params.selected[0]
                ? params.selected[0].dataIndex.slice().sort()
                : [];
        });

        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [{
                id: 's1',
                type: 'bar',
                selectedMode: 'multiple',
                data: [
                    { name: 'A', value: 10 },
                    { name: 'B', value: 20 },
                    { name: 'C', value: 30 }
                ]
            }]
        });

        chart.dispatchAction({ type: 'select', seriesIndex: 0, dataIndex: 0 });
        chart.dispatchAction({ type: 'select', seriesIndex: 0, dataIndex: 2 });
        expect(lastSelected).toEqual([0, 2]);

        // Reorder to [B, C, A]: C is now index 1, A is now index 2
        chart.setOption({
            xAxis: { data: ['B', 'C', 'A'] },
            series: [{
                id: 's1',
                data: [
                    { name: 'B', value: 20 },
                    { name: 'C', value: 30 },
                    { name: 'A', value: 10 }
                ]
            }]
        });

        // Trigger a new selectchanged event on the updated series
        chart.dispatchAction({ type: 'select', seriesIndex: 0, dataIndex: 1 });
        expect(lastSelected).toEqual([1, 2]);
    });

    it('should exclude disabled items from selected indices and restore on re-enable', function () {
        let lastSelected: number[] = [];
        chart.on('selectchanged', function (params: any) {
            lastSelected = params.selected && params.selected[0]
                ? params.selected[0].dataIndex.slice().sort()
                : [];
        });

        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [{
                id: 's1',
                type: 'bar',
                selectedMode: 'multiple',
                data: [
                    { name: 'A', value: 10 },
                    { name: 'B', value: 20 },
                    { name: 'C', value: 30 }
                ]
            }]
        });

        chart.dispatchAction({ type: 'select', seriesIndex: 0, dataIndex: 0 });
        expect(lastSelected).toEqual([0]);

        // Disable A while reordering to [B, C, A], then select C (index 1)
        chart.setOption({
            xAxis: { data: ['B', 'C', 'A'] },
            series: [{
                id: 's1',
                data: [
                    { name: 'B', value: 20 },
                    { name: 'C', value: 30 },
                    { name: 'A', value: 10, select: { disabled: true } }
                ]
            }]
        });

        chart.dispatchAction({ type: 'select', seriesIndex: 0, dataIndex: 1 });
        expect(lastSelected).toEqual([1]);

        // Re-enable A: both C (1) and A (2) should be included again
        chart.setOption({
            series: [{
                id: 's1',
                data: [
                    { name: 'B', value: 20 },
                    { name: 'C', value: 30 },
                    { name: 'A', value: 10 }
                ]
            }]
        });

        chart.dispatchAction({ type: 'select', seriesIndex: 0, dataIndex: 1 });
        expect(lastSelected).toEqual([1, 2]);
    });
});
