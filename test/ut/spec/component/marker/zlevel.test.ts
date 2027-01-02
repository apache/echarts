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

import { createChart, removeChart } from '../../../core/utHelper';
import { EChartsType } from '../../../../../src/echarts';
import Displayable from 'zrender/src/graphic/Displayable';
import Element from 'zrender/src/Element';
import Group from 'zrender/src/graphic/Group';

function getDisplayablesByMarkerType(
    chart: EChartsType,
    markerType: 'markPoint' | 'markLine' | 'markArea'
): Displayable[] {
    const result: Displayable[] = [];
    const views = (chart as any)._componentsViews;
    for (let i = 0; i < views.length; i++) {
        const view = views[i];
        if (view.type === markerType) {
            const visit = (el: Element) => {
                if (!el) {
                    return;
                }
                if (el.isGroup) {
                    const children = (el as Group).childrenRef();
                    for (let j = 0; j < children.length; j++) {
                        visit(children[j]);
                    }
                }
                else {
                    result.push(el as Displayable);
                }
                const textContent = el.getTextContent();
                if (textContent) {
                    result.push(textContent as Displayable);
                }
                const textGuideLine = el.getTextGuideLine();
                if (textGuideLine) {
                    result.push(textGuideLine as Displayable);
                }
            };
            visit(view.group);
        }
    }
    return result;
}

function getSeriesLineDisplayables(chart: EChartsType): Displayable[] {
    const result: Displayable[] = [];
    const views = (chart as any)._chartsViews;
    for (let i = 0; i < views.length; i++) {
        const view = views[i];
        if (view.type === 'line') {
            const visit = (el: Element) => {
                if (!el) {
                    return;
                }
                if (el.isGroup) {
                    const children = (el as Group).childrenRef();
                    for (let j = 0; j < children.length; j++) {
                        visit(children[j]);
                    }
                }
                else {
                    result.push(el as Displayable);
                }
            };
            visit(view.group);
        }
    }
    return result;
}

describe('marker zlevel', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        removeChart(chart);
    });

    it('should inherit series zlevel for markPoint when markPoint.zlevel is not set', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'line',
                zlevel: 2,
                data: [10, 30, 20],
                markPoint: {
                    data: [{ type: 'max' }]
                }
            }]
        });

        const lineEls = getSeriesLineDisplayables(chart);
        expect(lineEls.length).toBeGreaterThan(0);
        lineEls.forEach(el => {
            expect(el.zlevel).toBe(2);
        });

        const mpEls = getDisplayablesByMarkerType(chart, 'markPoint');
        expect(mpEls.length).toBeGreaterThan(1);
        expect(mpEls.some(el => el.type === 'tspan' || el.type === 'text')).toBe(true);
        mpEls.forEach(el => {
            expect(el.zlevel).toBe(2);
        });
    });

    it('should honor explicit markPoint.zlevel over series zlevel', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'line',
                zlevel: 2,
                data: [10, 30, 20],
                markPoint: {
                    zlevel: 3,
                    data: [{ type: 'max' }]
                }
            }]
        });

        const mpEls = getDisplayablesByMarkerType(chart, 'markPoint');
        expect(mpEls.length).toBeGreaterThan(0);
        mpEls.forEach(el => {
            expect(el.zlevel).toBe(3);
        });
    });

    it('should honor explicit markPoint.zlevel: 0 over series zlevel', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'line',
                zlevel: 2,
                data: [10, 30, 20],
                markPoint: {
                    zlevel: 0,
                    data: [{ type: 'max' }]
                }
            }]
        });

        const mpEls = getDisplayablesByMarkerType(chart, 'markPoint');
        expect(mpEls.length).toBeGreaterThan(0);
        mpEls.forEach(el => {
            expect(el.zlevel).toBe(0);
        });
    });

    it('should inherit series zlevel for markLine and honor explicit markLine.zlevel', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'line',
                zlevel: 2,
                data: [10, 30, 20],
                markLine: {
                    data: [{ type: 'average' }]
                }
            }]
        });

        let mlEls = getDisplayablesByMarkerType(chart, 'markLine');
        expect(mlEls.length).toBeGreaterThan(2);
        expect(mlEls.some(el => el.type === 'tspan' || el.type === 'text')).toBe(true);
        mlEls.forEach(el => {
            expect(el.zlevel).toBe(2);
        });

        chart.setOption({
            series: [{
                markLine: {
                    zlevel: 4
                }
            }]
        });

        mlEls = getDisplayablesByMarkerType(chart, 'markLine');
        expect(mlEls.length).toBeGreaterThan(0);
        mlEls.forEach(el => {
            expect(el.zlevel).toBe(4);
        });

        chart.setOption({
            series: [{
                markLine: {
                    zlevel: 0
                }
            }]
        });

        mlEls = getDisplayablesByMarkerType(chart, 'markLine');
        expect(mlEls.length).toBeGreaterThan(0);
        mlEls.forEach(el => {
            expect(el.zlevel).toBe(0);
        });
    });

    it('should inherit series zlevel for markArea and honor explicit markArea.zlevel', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'line',
                zlevel: 2,
                data: [10, 30, 20],
                markArea: {
                    data: [[{ xAxis: 'A' }, { xAxis: 'B' }]]
                }
            }]
        });

        let maEls = getDisplayablesByMarkerType(chart, 'markArea');
        expect(maEls.length).toBeGreaterThan(1);
        expect(maEls.some(el => el.type === 'tspan' || el.type === 'text')).toBe(true);
        maEls.forEach(el => {
            expect(el.zlevel).toBe(2);
        });

        chart.setOption({
            series: [{
                markArea: {
                    zlevel: 5
                }
            }]
        });

        maEls = getDisplayablesByMarkerType(chart, 'markArea');
        expect(maEls.length).toBeGreaterThan(0);
        maEls.forEach(el => {
            expect(el.zlevel).toBe(5);
        });

        chart.setOption({
            series: [{
                markArea: {
                    zlevel: 0
                }
            }]
        });

        maEls = getDisplayablesByMarkerType(chart, 'markArea');
        expect(maEls.length).toBeGreaterThan(0);
        maEls.forEach(el => {
            expect(el.zlevel).toBe(0);
        });
    });

    it('should update marker zlevel dynamically via setOption', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'line',
                zlevel: 2,
                data: [10, 30, 20],
                markPoint: {
                    data: [{ type: 'max' }]
                }
            }]
        });

        getDisplayablesByMarkerType(chart, 'markPoint').forEach(el => {
            expect(el.zlevel).toBe(2);
        });

        chart.setOption({
            series: [{
                zlevel: 4
            }]
        });

        getDisplayablesByMarkerType(chart, 'markPoint').forEach(el => {
            expect(el.zlevel).toBe(4);
        });

        chart.setOption({
            series: [{
                markPoint: {
                    zlevel: 1
                }
            }]
        });

        getDisplayablesByMarkerType(chart, 'markPoint').forEach(el => {
            expect(el.zlevel).toBe(1);
        });

        chart.setOption({
            series: [{
                markPoint: {
                    zlevel: 0
                }
            }]
        });

        getDisplayablesByMarkerType(chart, 'markPoint').forEach(el => {
            expect(el.zlevel).toBe(0);
        });
    });

    it('should preserve default zlevel 0 and default z values when neither series nor marker sets zlevel', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'line',
                data: [10, 30, 20],
                markPoint: {
                    data: [{ type: 'max' }]
                },
                markLine: {
                    data: [{ type: 'average' }]
                },
                markArea: {
                    data: [[{ xAxis: 'A' }, { xAxis: 'B' }]]
                }
            }]
        });

        const mpEls = getDisplayablesByMarkerType(chart, 'markPoint');
        expect(mpEls.length).toBeGreaterThan(0);
        mpEls.forEach(el => {
            expect(el.zlevel).toBe(0);
            expect(el.z).toBe(5);
        });

        const mlEls = getDisplayablesByMarkerType(chart, 'markLine');
        expect(mlEls.length).toBeGreaterThan(0);
        mlEls.forEach(el => {
            expect(el.zlevel).toBe(0);
            expect(el.z).toBe(5);
        });

        const maEls = getDisplayablesByMarkerType(chart, 'markArea');
        expect(maEls.length).toBeGreaterThan(0);
        maEls.forEach(el => {
            expect(el.zlevel).toBe(0);
            expect(el.z).toBe(1);
        });
    });

    it('should keep each series marker zlevel independent across multiple series', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [
                {
                    type: 'line',
                    zlevel: 1,
                    data: [10, 20, 30],
                    markPoint: {
                        data: [{ type: 'max' }]
                    }
                },
                {
                    type: 'line',
                    zlevel: 3,
                    data: [30, 20, 10],
                    markPoint: {
                        data: [{ type: 'max' }]
                    }
                },
                {
                    type: 'line',
                    zlevel: 2,
                    data: [15, 25, 15],
                    markPoint: {
                        zlevel: 5,
                        data: [{ type: 'max' }]
                    }
                }
            ]
        });

        const mpEls = getDisplayablesByMarkerType(chart, 'markPoint');
        const zlevels = Array.from(new Set(mpEls.map(el => el.zlevel))).sort();
        expect(zlevels).toEqual([1, 3, 5]);
    });

    it('should honor top-level marker zlevel over series zlevel', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            markPoint: {
                zlevel: 4
            },
            series: [{
                type: 'line',
                zlevel: 2,
                data: [10, 30, 20],
                markPoint: {
                    data: [{ type: 'max' }]
                }
            }]
        });

        const mpEls = getDisplayablesByMarkerType(chart, 'markPoint');
        expect(mpEls.length).toBeGreaterThan(1);
        mpEls.forEach(el => {
            expect(el.zlevel).toBe(4);
        });
    });

    it('should update marker zlevel when setOption clears explicit zlevel with notMerge', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'line',
                zlevel: 2,
                data: [10, 30, 20],
                markPoint: {
                    zlevel: 5,
                    data: [{ type: 'max' }]
                }
            }]
        });

        getDisplayablesByMarkerType(chart, 'markPoint').forEach(el => {
            expect(el.zlevel).toBe(5);
        });

        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'line',
                zlevel: 2,
                data: [10, 30, 20],
                markPoint: {
                    data: [{ type: 'max' }]
                }
            }]
        }, { notMerge: true });

        getDisplayablesByMarkerType(chart, 'markPoint').forEach(el => {
            expect(el.zlevel).toBe(2);
        });
    });
});
