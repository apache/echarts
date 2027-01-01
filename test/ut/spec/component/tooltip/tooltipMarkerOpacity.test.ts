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

import { createChart } from '../../../core/utHelper';
import { EChartsType } from '../../../../../src/echarts';
import { getTooltipMarker } from '../../../../../src/util/format';
import type ZRText from 'zrender/src/graphic/Text';

function getTooltipView(chart: EChartsType): any {
    const model = (chart as any)._model;
    const tooltipModel = model.getComponent('tooltip');
    return (chart as any).getViewOfComponentModel(tooltipModel);
}

function getTooltipHTML(chart: EChartsType): string {
    const view = getTooltipView(chart);
    return view._tooltipContent.el.innerHTML;
}

function getTooltipRichTextEl(chart: EChartsType): ZRText {
    const view = getTooltipView(chart);
    return view._tooltipContent.el;
}

describe('tooltip marker opacity', function () {

    describe('getTooltipMarker', function () {
        it('should omit opacity CSS and richText opacity when opacity is unset or 1', function () {
            const htmlDefault = getTooltipMarker({ color: '#5470c6', renderMode: 'html' }) as string;
            expect(htmlDefault).not.toContain('opacity:');
            expect(htmlDefault).not.toContain(';;');

            const htmlFull = getTooltipMarker({ color: '#5470c6', renderMode: 'html', opacity: 1 }) as string;
            expect(htmlFull).toBe(htmlDefault);

            const richDefault = getTooltipMarker({
                color: '#5470c6', renderMode: 'richText', markerId: 'm0'
            }) as { style: Record<string, unknown> };
            expect(richDefault.style.opacity).toBeUndefined();

            const richFull = getTooltipMarker({
                color: '#5470c6', renderMode: 'richText', markerId: 'm0', opacity: 1
            }) as { style: Record<string, unknown> };
            expect(richFull.style.opacity).toBeUndefined();
        });

        it('should apply finite opacity including 0 without duplicate semicolons', function () {
            const htmlPartial = getTooltipMarker({
                color: '#5470c6', renderMode: 'html', opacity: 0.3
            }) as string;
            expect(htmlPartial).toContain('background-color:#5470c6;opacity:0.3;');
            expect(htmlPartial).not.toContain(';;');

            const htmlZero = getTooltipMarker({
                color: '#5470c6', renderMode: 'html', opacity: 0
            }) as string;
            expect(htmlZero).toContain('background-color:#5470c6;opacity:0;');
            expect(htmlZero).not.toContain(';;');

            const htmlSubItem = getTooltipMarker({
                color: '#5470c6', type: 'subItem', renderMode: 'html', opacity: 0.4
            }) as string;
            expect(htmlSubItem).toContain('background-color:#5470c6;opacity:0.4;');
            expect(htmlSubItem).not.toContain(';;');

            const richPartial = getTooltipMarker({
                color: '#5470c6', renderMode: 'richText', markerId: 'm1', opacity: 0.3
            }) as { style: Record<string, unknown> };
            expect(richPartial.style.opacity).toBe(0.3);

            const richZero = getTooltipMarker({
                color: '#5470c6', renderMode: 'richText', markerId: 'm2', opacity: 0
            }) as { style: Record<string, unknown> };
            expect(richZero.style.opacity).toBe(0);
        });
    });

    it('should respect series.itemStyle.opacity for bar, scatter, and line (default HTML & custom formatter)', function () {
        const seriesTypes = ['bar', 'scatter', 'line'] as const;

        for (const seriesType of seriesTypes) {
            const chart = createChart({ width: 400, height: 300 });
            chart.setOption({
                animation: false,
                tooltip: { trigger: 'item' },
                xAxis: { type: 'category', data: ['A', 'B'] },
                yAxis: { type: 'value' },
                series: [{
                    type: seriesType,
                    name: 'S1',
                    itemStyle: { color: '#5470c6', opacity: 0.3 },
                    data: [10, 20]
                }]
            });

            chart.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: 0 });
            const html = getTooltipHTML(chart);
            expect(html).toContain('opacity:0.3;');
            expect(html).not.toContain(';;');

            let capturedMarker = '';
            chart.setOption({
                tooltip: {
                    trigger: 'item',
                    formatter: function (params: any) {
                        capturedMarker = params.marker;
                        return params.marker + params.name;
                    }
                }
            });
            chart.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: 1 });
            expect(capturedMarker).toContain('opacity:0.3;');
            expect(capturedMarker).not.toContain(';;');

            chart.dispose();
        }
    });

    it('should respect per-datum data[i].itemStyle.opacity overriding series.itemStyle.opacity for pie and bar', function () {
        const chartPie = createChart({ width: 400, height: 300 });
        chartPie.setOption({
            animation: false,
            tooltip: { trigger: 'item' },
            series: [{
                type: 'pie',
                itemStyle: { opacity: 0.6 },
                data: [
                    { name: 'Slice A', value: 30, itemStyle: { opacity: 0.25 } },
                    { name: 'Slice B', value: 70 }
                ]
            }]
        });

        chartPie.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: 0 });
        expect(getTooltipHTML(chartPie)).toContain('opacity:0.25;');

        chartPie.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: 1 });
        expect(getTooltipHTML(chartPie)).toContain('opacity:0.6;');

        let pieFormatterMarker = '';
        chartPie.setOption({
            tooltip: {
                trigger: 'item',
                formatter: function (params: any) {
                    pieFormatterMarker = params.marker;
                    return params.marker + params.name;
                }
            }
        });
        chartPie.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: 0 });
        expect(pieFormatterMarker).toContain('opacity:0.25;');
        chartPie.dispose();

        const chartBar = createChart({ width: 400, height: 300 });
        chartBar.setOption({
            animation: false,
            tooltip: { trigger: 'item' },
            xAxis: { type: 'category', data: ['A', 'B'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'bar',
                itemStyle: { opacity: 0.7 },
                data: [
                    { value: 10, itemStyle: { opacity: 0.25 } },
                    20
                ]
            }]
        });

        chartBar.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: 0 });
        expect(getTooltipHTML(chartBar)).toContain('opacity:0.25;');

        chartBar.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: 1 });
        expect(getTooltipHTML(chartBar)).toContain('opacity:0.7;');
        chartBar.dispose();
    });

    it('should preserve opacity: 0 (falsy zero guard)', function () {
        const chart = createChart({ width: 400, height: 300 });
        chart.setOption({
            animation: false,
            tooltip: { trigger: 'item' },
            xAxis: { type: 'category', data: ['A', 'B'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'bar',
                itemStyle: { opacity: 0 },
                data: [10, 20]
            }]
        });

        chart.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: 0 });
        const html = getTooltipHTML(chart);
        expect(html).toContain('opacity:0;');
        expect(html).not.toContain(';;');
        chart.dispose();
    });

    it('should not emit opacity style or duplicate semicolons when opacity is omitted or 1', function () {
        const chart = createChart({ width: 400, height: 300 });
        chart.setOption({
            animation: false,
            tooltip: { trigger: 'axis' },
            xAxis: { type: 'category', data: ['A'] },
            yAxis: { type: 'value' },
            series: [
                { type: 'bar', name: 'Default', data: [10] },
                { type: 'bar', name: 'Opaque', itemStyle: { opacity: 1 }, data: [20] }
            ]
        });

        chart.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: 0 });
        const html = getTooltipHTML(chart);
        expect(html).not.toContain('opacity:');
        expect(html).not.toContain(';;');
        chart.dispose();
    });

    it('should not leak brush outOfBrush opacity into tooltip markers', function () {
        const chart = createChart({ width: 400, height: 300 });
        chart.setOption({
            animation: false,
            tooltip: { trigger: 'item' },
            brush: {
                toolbox: ['rect'],
                xAxisIndex: 0,
                outOfBrush: {
                    colorAlpha: 0.1
                }
            },
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'bar',
                name: 'S1',
                data: [10, 20, 30]
            }]
        });

        // Brush only category 'A' (index 0); items 'B' (1) and 'C' (2) are outOfBrush.
        chart.dispatchAction({
            type: 'brush',
            areas: [{
                brushType: 'lineX',
                coordRange: [0, 0],
                xAxisIndex: 0
            }]
        });

        // Show tooltip for outOfBrush item 'C' (dataIndex 2).
        chart.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: 2 });
        const html = getTooltipHTML(chart);
        expect(html).not.toContain('opacity:');

        let capturedMarker = '';
        chart.setOption({
            tooltip: {
                trigger: 'item',
                formatter: function (params: any) {
                    capturedMarker = params.marker;
                    return params.marker + params.name;
                }
            }
        });
        chart.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: 2 });
        expect(capturedMarker).not.toContain('opacity:');
        chart.dispose();
    });

    it('should apply numeric opacity on richText marker styles', function () {
        const chart = createChart({ width: 400, height: 300 });
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis',
                renderMode: 'richText'
            },
            xAxis: { type: 'category', data: ['A'] },
            yAxis: { type: 'value' },
            series: [
                { type: 'bar', name: 'Default', data: [10] },
                { type: 'bar', name: 'Partial', itemStyle: { opacity: 0.3 }, data: [20] },
                { type: 'bar', name: 'Zero', itemStyle: { opacity: 0 }, data: [30] }
            ]
        });

        chart.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: 0 });
        const richTextEl = getTooltipRichTextEl(chart);
        const richStyles = richTextEl.style.rich || {};
        const text = richTextEl.style.text || '';
        const usedKeys = (text.match(/\{(__EC_aUTo_\d+)\|\}/g) || [])
            .map(m => m.slice(1, -2));
        const markerStyles = usedKeys
            .map(key => richStyles[key])
            .filter(stl => stl && stl.width === 10 && stl.height === 10);

        expect(markerStyles.length).toBe(3);
        const opacities = markerStyles.map(stl => stl.opacity);
        expect(opacities).toContain(undefined);
        expect(opacities).toContain(0.3);
        expect(opacities).toContain(0);
        chart.dispose();
    });

    it('should respect different itemStyle.opacity values across multiple series in axis trigger tooltip', function () {
        const chart = createChart({ width: 400, height: 300 });
        const capturedMarkers: string[] = [];
        chart.setOption({
            animation: false,
            tooltip: { trigger: 'axis' },
            xAxis: { type: 'category', data: ['Cat1', 'Cat2'] },
            yAxis: { type: 'value' },
            series: [
                { type: 'bar', name: 'Full', itemStyle: { color: '#111111' }, data: [10, 20] },
                { type: 'bar', name: 'Half', itemStyle: { color: '#222222', opacity: 0.5 }, data: [15, 25] },
                { type: 'bar', name: 'Zero', itemStyle: { color: '#333333', opacity: 0 }, data: [5, 10] },
                {
                    type: 'bar',
                    name: 'DatumOverride',
                    itemStyle: { color: '#444444', opacity: 0.8 },
                    data: [{ value: 12, itemStyle: { opacity: 0.25 } }, 22]
                }
            ]
        });

        chart.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: 0 });
        const html = getTooltipHTML(chart);
        expect(html).toContain('background-color:#111111;"></span>');
        expect(html).toContain('background-color:#222222;opacity:0.5;"></span>');
        expect(html).toContain('background-color:#333333;opacity:0;"></span>');
        expect(html).toContain('background-color:#444444;opacity:0.25;"></span>');
        expect(html).not.toContain(';;');

        chart.dispatchAction({ type: 'hideTip' });
        chart.setOption({
            tooltip: {
                trigger: 'axis',
                formatter: function (paramsList: any[]) {
                    capturedMarkers.length = 0;
                    for (let i = 0; i < paramsList.length; i++) {
                        capturedMarkers.push(paramsList[i].marker);
                    }
                    return capturedMarkers.join('');
                }
            }
        });
        chart.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: 0 });
        expect(capturedMarkers.length).toBe(4);
        expect(capturedMarkers[0]).toContain('background-color:#111111;"></span>');
        expect(capturedMarkers[1]).toContain('background-color:#222222;opacity:0.5;"></span>');
        expect(capturedMarkers[2]).toContain('background-color:#333333;opacity:0;"></span>');
        expect(capturedMarkers[3]).toContain('background-color:#444444;opacity:0.25;"></span>');
        chart.dispose();
    });

});
