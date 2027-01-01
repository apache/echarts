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

import { EChartsType } from '../../../../src/echarts';
import { ECElement } from '../../../../src/util/types';
import { createChart } from '../../core/utHelper';

function getSeriesItemEl(chart: EChartsType, seriesIndex: number, dataIndex: number): ECElement {
    const ecModel = (chart as any).getModel();
    const seriesModel = ecModel.getSeriesByIndex(seriesIndex);
    return seriesModel.getData().getItemGraphicEl(dataIndex) as ECElement;
}

function flushStates(chart: EChartsType): void {
    chart.getZr().animation.trigger('frame', 0);
}

describe('api/globaloutState', function () {

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should clear emphasis and blur states on globalout with focus: self', function () {
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'bar',
                data: [10, 20, 30],
                emphasis: { focus: 'self' }
            }]
        });

        const bar0 = getSeriesItemEl(chart, 0, 0);
        const bar1 = getSeriesItemEl(chart, 0, 1);
        const bar2 = getSeriesItemEl(chart, 0, 2);
        const zr = chart.getZr();

        zr.trigger('mouseover', { target: bar0 });
        flushStates(chart);

        expect(bar0.currentStates).toEqual(['emphasis']);
        expect(bar1.currentStates).toEqual(['blur']);
        expect(bar2.currentStates).toEqual(['blur']);

        zr.handler.dispatch('mouseout', { zrEventControl: 'only_globalout' } as any);
        flushStates(chart);

        expect(bar0.currentStates).toEqual([]);
        expect(bar1.currentStates).toEqual([]);
        expect(bar2.currentStates).toEqual([]);
    });

    it('should clear emphasis and blur states on globalout with focus: series', function () {
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['A', 'B'] },
            yAxis: { type: 'value' },
            series: [
                {
                    name: 'S1',
                    type: 'bar',
                    data: [10, 20],
                    emphasis: { focus: 'series' }
                },
                {
                    name: 'S2',
                    type: 'bar',
                    data: [15, 25],
                    emphasis: { focus: 'series' }
                }
            ]
        });

        const s1Bar0 = getSeriesItemEl(chart, 0, 0);
        const s1Bar1 = getSeriesItemEl(chart, 0, 1);
        const s2Bar0 = getSeriesItemEl(chart, 1, 0);
        const s2Bar1 = getSeriesItemEl(chart, 1, 1);
        const zr = chart.getZr();

        zr.trigger('mouseover', { target: s1Bar0 });
        flushStates(chart);

        expect(s1Bar0.currentStates).toEqual(['emphasis']);
        expect(s1Bar1.currentStates).toEqual([]);
        expect(s2Bar0.currentStates).toEqual(['blur']);
        expect(s2Bar1.currentStates).toEqual(['blur']);

        zr.trigger('globalout', { type: 'globalout' });
        flushStates(chart);

        expect(s1Bar0.currentStates).toEqual([]);
        expect(s1Bar1.currentStates).toEqual([]);
        expect(s2Bar0.currentStates).toEqual([]);
        expect(s2Bar1.currentStates).toEqual([]);
    });

    it('should clear emphasis state on globalout without focus', function () {
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['A', 'B'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'bar',
                data: [10, 20]
            }]
        });

        const bar0 = getSeriesItemEl(chart, 0, 0);
        const bar1 = getSeriesItemEl(chart, 0, 1);
        const zr = chart.getZr();

        zr.trigger('mouseover', { target: bar0 });
        flushStates(chart);

        expect(bar0.currentStates).toEqual(['emphasis']);
        expect(bar1.currentStates).toEqual([]);

        zr.trigger('globalout', { type: 'globalout' });
        flushStates(chart);

        expect(bar0.currentStates).toEqual([]);
        expect(bar1.currentStates).toEqual([]);
    });

    it('should preserve programmatic highlight across globalout', function () {
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'bar',
                data: [10, 20, 30],
                emphasis: { focus: 'self' }
            }]
        });

        const bar0 = getSeriesItemEl(chart, 0, 0);
        const bar1 = getSeriesItemEl(chart, 0, 1);
        const bar2 = getSeriesItemEl(chart, 0, 2);
        const zr = chart.getZr();

        // Programmatic highlight with focus: self
        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 0 });
        flushStates(chart);

        expect(bar0.currentStates).toEqual(['emphasis']);
        expect(bar1.currentStates).toEqual(['blur']);
        expect(bar2.currentStates).toEqual(['blur']);

        // globalout when nothing was hovered should NOT clear programmatic highlight or its blur
        zr.trigger('globalout', { type: 'globalout' });
        flushStates(chart);

        expect(bar0.currentStates).toEqual(['emphasis']);
        expect(bar1.currentStates).toEqual(['blur']);
        expect(bar2.currentStates).toEqual(['blur']);

        // Hover another element then globalout: hovered element clears, programmatic highlight stays
        zr.trigger('mouseover', { target: bar1 });
        flushStates(chart);
        expect(bar1.currentStates).toEqual(['emphasis']);

        zr.trigger('globalout', { type: 'globalout' });
        flushStates(chart);

        expect(bar0.currentStates).toEqual(['emphasis']);
        expect(bar1.currentStates).toEqual([]);
        expect(bar2.currentStates).toEqual([]);
    });

    it('should preserve select state across hover and globalout', function () {
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'bar',
                data: [10, 20, 30],
                selectedMode: 'multiple',
                emphasis: { focus: 'self' }
            }]
        });

        const bar0 = getSeriesItemEl(chart, 0, 0);
        const bar1 = getSeriesItemEl(chart, 0, 1);
        const zr = chart.getZr();

        chart.dispatchAction({ type: 'select', seriesIndex: 0, dataIndex: 0 });
        flushStates(chart);
        expect(bar0.currentStates).toEqual(['select']);

        // Hover selected element then globalout
        zr.trigger('mouseover', { target: bar0 });
        flushStates(chart);
        expect(bar0.currentStates).toEqual(['select', 'emphasis']);
        expect(bar1.currentStates).toEqual(['blur']);

        zr.trigger('globalout', { type: 'globalout' });
        flushStates(chart);
        expect(bar0.currentStates).toEqual(['select']);
        expect(bar1.currentStates).toEqual([]);

        // Hover unselected element then globalout
        zr.trigger('mouseover', { target: bar1 });
        flushStates(chart);
        expect(bar0.currentStates).toEqual(['select', 'blur']);
        expect(bar1.currentStates).toEqual(['emphasis']);

        zr.trigger('globalout', { type: 'globalout' });
        flushStates(chart);
        expect(bar0.currentStates).toEqual(['select']);
        expect(bar1.currentStates).toEqual([]);
    });

    it('should clear legend hover highlight and blur on globalout', function () {
        chart.setOption({
            animation: false,
            legend: { data: ['S1', 'S2'] },
            xAxis: { type: 'category', data: ['A', 'B'] },
            yAxis: { type: 'value' },
            series: [
                {
                    name: 'S1',
                    type: 'bar',
                    data: [10, 20],
                    emphasis: { focus: 'series' }
                },
                {
                    name: 'S2',
                    type: 'bar',
                    data: [15, 25],
                    emphasis: { focus: 'series' }
                }
            ]
        });

        const s1Bar0 = getSeriesItemEl(chart, 0, 0);
        const s2Bar0 = getSeriesItemEl(chart, 1, 0);
        const ecModel = (chart as any).getModel();
        const legendModel = ecModel.getComponent('legend', 0);
        const legendView = (chart as any)._componentsMap[legendModel.__viewId];
        const legendItemGroup = legendView.getContentGroup().childAt(0);
        const zr = chart.getZr();

        legendItemGroup.trigger('mouseover', { target: legendItemGroup });
        zr.trigger('mouseover', { target: legendItemGroup });
        flushStates(chart);

        expect(s1Bar0.currentStates).toEqual(['emphasis']);
        expect(s2Bar0.currentStates).toEqual(['blur']);

        zr.trigger('globalout', { type: 'globalout' });
        flushStates(chart);

        expect(s1Bar0.currentStates).toEqual([]);
        expect(s2Bar0.currentStates).toEqual([]);
    });

    it('should safely no-op when globalout fires with nothing hovered or after mouseout', function () {
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['A', 'B'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'bar',
                data: [10, 20],
                emphasis: { focus: 'self' }
            }]
        });

        const bar0 = getSeriesItemEl(chart, 0, 0);
        const bar1 = getSeriesItemEl(chart, 0, 1);
        const zr = chart.getZr();

        // Firing globalout with nothing hovered
        expect(() => {
            zr.trigger('globalout', { type: 'globalout' });
            flushStates(chart);
        }).not.toThrow();

        // Normal mouseover -> mouseout -> globalout
        zr.trigger('mouseover', { target: bar0 });
        flushStates(chart);
        expect(bar0.currentStates).toEqual(['emphasis']);
        expect(bar1.currentStates).toEqual(['blur']);

        zr.trigger('mouseout', { target: bar0 });
        zr.trigger('globalout', { type: 'globalout' });
        flushStates(chart);

        expect(bar0.currentStates).toEqual([]);
        expect(bar1.currentStates).toEqual([]);
    });

});
