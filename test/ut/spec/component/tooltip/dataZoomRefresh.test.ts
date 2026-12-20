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

/* global jest */

import { each } from 'zrender/src/core/util';
import { createChart, getECModel } from '../../../core/utHelper';
import { connect, disconnect, EChartsType } from '../../../../../src/echarts.all';
import AxisPointerModel from '../../../../../src/component/axisPointer/AxisPointerModel';
import TooltipView from '../../../../../src/component/tooltip/TooltipView';

type AxisTooltipParam = {
    name?: string
    value?: unknown
    axisValue?: string | number
    axisValueLabel?: string
    dataIndex?: number
    seriesName?: string
    seriesIndex?: number
};

describe('tooltip_dataZoom_refresh', function () {
    let charts: EChartsType[] = [];

    beforeEach(function () {
        jest.useFakeTimers();
        charts = [];
    });

    afterEach(function () {
        each(charts, function (chart) {
            if (!chart.isDisposed()) {
                chart.dispose();
            }
        });
        charts = [];
        jest.useRealTimers();
    });

    function makeChart(width = 500, height = 300): EChartsType {
        const chart = createChart({ width: width, height: height });
        charts.push(chart);
        return chart;
    }

    function getTooltipView(chart: EChartsType): TooltipView {
        const ecModel = getECModel(chart);
        const tooltipModel = ecModel.getComponent('tooltip');
        return (chart as any)._componentsMap[tooltipModel.__viewId] as TooltipView;
    }

    function getTooltipContent(chart: EChartsType): any {
        return (getTooltipView(chart) as any)._tooltipContent;
    }

    function getAxisPointerOption(chart: EChartsType, axisDim = 'x', axisIndex = 0): any {
        const ecModel = getECModel(chart);
        const axisPointerModel = ecModel.getComponent('axisPointer') as AxisPointerModel;
        const coordSysAxesInfo = (axisPointerModel as any).coordSysAxesInfo;
        let found: any = null;
        each(coordSysAxesInfo && coordSysAxesInfo.axesInfo, function (axisInfo: any) {
            if (axisInfo.axis.dim === axisDim && axisInfo.axis.model.componentIndex === axisIndex) {
                found = axisInfo.axisPointerModel.option;
            }
        });
        return found;
    }

    function triggerHover(chart: EChartsType, x: number, y: number, target?: any): void {
        const zr = chart.getZr();
        zr.trigger('mousemove', {
            offsetX: x,
            offsetY: y,
            target: target !== undefined ? target : zr.findHover(x, y).target
        });
    }

    function triggerWheel(chart: EChartsType, x: number, y: number, wheelDelta: number): void {
        const zr = chart.getZr();
        const eventObj = {
            offsetX: x,
            offsetY: y,
            wheelDelta: wheelDelta,
            target: zr.findHover(x, y).target,
            event: {
                preventDefault: function () {},
                stopPropagation: function () {}
            }
        };
        zr.trigger('mousewheel', eventObj);
    }

    const dates = [
        '2020-01-01', '2020-01-02', '2020-01-03', '2020-01-04', '2020-01-05',
        '2020-01-06', '2020-01-07', '2020-01-08', '2020-01-09', '2020-01-10'
    ];
    const values = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    const dateToValue: { [key: string]: number } = {};
    each(dates, function (d, idx) {
        dateToValue[d] = values[idx];
    });

    it('should update axis tooltip X, Y, and axisPointer consistently on dataZoom over empty grid space', function () {
        let lastParams: AxisTooltipParam[] = null;
        const chart = makeChart();
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis',
                formatter: function (params: AxisTooltipParam[]) {
                    lastParams = params;
                    return params[0].axisValue + ': ' + params[0].value;
                }
            },
            dataZoom: [
                { type: 'inside', throttle: 0 },
                { type: 'slider', throttle: 0 }
            ],
            xAxis: { type: 'category', data: dates },
            yAxis: { type: 'value', min: 0, max: 120 },
            series: [{ type: 'line', name: 'S1', data: values }]
        });

        // Hover over empty space above 2020-01-06 (y = 110 is well above value 60)
        const pt = chart.convertToPixel('grid', [5, 110]);
        triggerHover(chart, pt[0], pt[1], null);

        expect(lastParams).not.toBeNull();
        expect(lastParams[0].axisValue).toBe('2020-01-06');
        expect(lastParams[0].name).toBe('2020-01-06');
        expect(lastParams[0].value).toBe(60);
        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(getTooltipContent(chart).el.innerHTML).toBe('2020-01-06: 60');

        // Zoom to [40, 100]: previously stale dataIndexInside=5 paired 2020-01-06 with 100!
        chart.dispatchAction({ type: 'dataZoom', start: 40, end: 100 });
        jest.runAllTimers();

        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(lastParams).not.toBeNull();
        expect(lastParams[0].axisValue).toBe(lastParams[0].name);
        expect(lastParams[0].value).toBe(dateToValue[lastParams[0].name]);
        expect(lastParams[0].axisValue).not.toBe('2020-01-06');
        expect(getTooltipContent(chart).el.innerHTML).toBe(lastParams[0].axisValue + ': ' + lastParams[0].value);

        const apOpt1 = getAxisPointerOption(chart, 'x', 0);
        expect(apOpt1.status).toBe('show');
        expect(dates[apOpt1.value]).toBe(lastParams[0].axisValue);
        expect(apOpt1.seriesDataIndices[0].dataIndex).toBe(lastParams[0].dataIndex);

        // Zoom to [60, 100]: original 2020-01-06 is completely outside the visible window
        chart.dispatchAction({ type: 'dataZoom', start: 60, end: 100 });
        jest.runAllTimers();

        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(lastParams[0].axisValue).toBe(lastParams[0].name);
        expect(lastParams[0].value).toBe(dateToValue[lastParams[0].name]);
        expect(lastParams[0].dataIndex).toBeGreaterThanOrEqual(6);

        // Zoom to [0, 50]: shift window back to earlier dates
        chart.dispatchAction({ type: 'dataZoom', start: 0, end: 50 });
        jest.runAllTimers();

        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(lastParams[0].axisValue).toBe(lastParams[0].name);
        expect(lastParams[0].value).toBe(dateToValue[lastParams[0].name]);
        expect(lastParams[0].dataIndex).toBeLessThanOrEqual(5);
    });

    it('should keep axis tooltip consistent when hovering directly on a bar element', function () {
        let lastParams: AxisTooltipParam[] = null;
        const chart = makeChart();
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis',
                formatter: function (params: AxisTooltipParam[]) {
                    lastParams = params;
                    return params[0].axisValue + ': ' + params[0].value;
                }
            },
            dataZoom: [{ type: 'inside', throttle: 0 }],
            xAxis: { type: 'category', data: dates },
            yAxis: { type: 'value', min: 0, max: 120 },
            series: [{ type: 'bar', name: 'Bar1', data: values }]
        });

        // Hover directly on the bar for 2020-01-06 (value 60 -> y=30 is inside the bar)
        const pt = chart.convertToPixel('grid', [5, 30]);
        const target = chart.getZr().findHover(pt[0], pt[1]).target;
        expect(target).toBeTruthy();

        triggerHover(chart, pt[0], pt[1], target);
        expect(Array.isArray(lastParams)).toBe(true);
        expect(lastParams[0].axisValue).toBe('2020-01-06');
        expect(lastParams[0].value).toBe(60);

        chart.dispatchAction({ type: 'dataZoom', start: 40, end: 100 });
        jest.runAllTimers();

        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(Array.isArray(lastParams)).toBe(true);
        expect(lastParams[0].axisValue).toBe(lastParams[0].name);
        expect(lastParams[0].value).toBe(dateToValue[lastParams[0].name]);
    });

    it('should keep X and Y matched on inside dataZoom wheel zoom centered at cursor', function () {
        let lastParams: AxisTooltipParam[] = null;
        const chart = makeChart();
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis',
                // Exclude mousewheel from triggerOn so refresh relies strictly on _keepShow
                triggerOn: 'mousemove',
                formatter: function (params: AxisTooltipParam[]) {
                    lastParams = params;
                    return params[0].axisValue + ': ' + params[0].value;
                }
            },
            dataZoom: [{ type: 'inside', throttle: 0 }],
            xAxis: { type: 'category', data: dates },
            yAxis: { type: 'value', min: 0, max: 120 },
            series: [{ type: 'line', data: values }]
        });

        const pt = chart.convertToPixel('grid', [5, 110]);
        triggerHover(chart, pt[0], pt[1], null);
        expect(lastParams[0].axisValue).toBe('2020-01-06');
        expect(lastParams[0].value).toBe(60);

        // Zoom in centered at cursor
        triggerWheel(chart, pt[0], pt[1], 5);
        jest.runAllTimers();

        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(lastParams[0].axisValue).toBe('2020-01-06');
        expect(lastParams[0].name).toBe('2020-01-06');
        expect(lastParams[0].value).toBe(60);
    });

    it('should update X and Y together on inside dataZoom pan', function () {
        let lastParams: AxisTooltipParam[] = null;
        const chart = makeChart();
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis',
                formatter: function (params: AxisTooltipParam[]) {
                    lastParams = params;
                    return params[0].axisValue + ': ' + params[0].value;
                }
            },
            dataZoom: [{ type: 'inside', throttle: 0, start: 20, end: 80 }],
            xAxis: { type: 'category', data: dates },
            yAxis: { type: 'value', min: 0, max: 120 },
            series: [{ type: 'line', data: values }]
        });

        const pt = chart.convertToPixel('grid', [5, 110]);
        triggerHover(chart, pt[0], pt[1], null);
        const beforeName = lastParams[0].name;
        expect(lastParams[0].value).toBe(dateToValue[beforeName]);

        // Simulate inside pan drag to the left (revealing later dates)
        const zr = chart.getZr();
        zr.trigger('mousedown', {
            offsetX: pt[0],
            offsetY: pt[1],
            event: { button: 0, preventDefault: function () {}, stopPropagation: function () {} }
        });
        zr.trigger('mousemove', {
            offsetX: pt[0] - 100,
            offsetY: pt[1],
            event: { button: 0, preventDefault: function () {}, stopPropagation: function () {} }
        });
        zr.trigger('mouseup', {
            offsetX: pt[0] - 100,
            offsetY: pt[1],
            event: { button: 0 }
        });
        jest.runAllTimers();

        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(lastParams[0].axisValue).toBe(lastParams[0].name);
        expect(lastParams[0].value).toBe(dateToValue[lastParams[0].name]);
    });

    each(['filter', 'weakFilter', 'empty', 'none'] as const, function (filterMode) {
        it(`should keep X and Y consistent on dataZoom with filterMode: '${filterMode}'`, function () {
            let lastParams: AxisTooltipParam[] = null;
            const chart = makeChart();
            chart.setOption({
                animation: false,
                tooltip: {
                    trigger: 'axis',
                    formatter: function (params: AxisTooltipParam[]) {
                        lastParams = params;
                        return params[0].axisValue + ': ' + params[0].value;
                    }
                },
                dataZoom: [{ type: 'inside', throttle: 0, filterMode: filterMode }],
                xAxis: { type: 'category', data: dates },
                yAxis: { type: 'value', min: 0, max: 120 },
                series: [{ type: 'line', data: values }]
            });

            const pt = chart.convertToPixel('grid', [5, 110]);
            triggerHover(chart, pt[0], pt[1], null);
            expect(lastParams[0].axisValue).toBe('2020-01-06');
            expect(lastParams[0].value).toBe(60);

            chart.dispatchAction({ type: 'dataZoom', start: 40, end: 100 });
            jest.runAllTimers();

            expect(getTooltipContent(chart).isShow()).toBe(true);
            expect(lastParams[0].axisValue).toBe(lastParams[0].name);
            expect(lastParams[0].value).toBe(dateToValue[lastParams[0].name]);
            expect(lastParams[0].axisValue).not.toBe('2020-01-06');
        });
    });

    it('should keep X and Y consistent on dataZoom for time xAxis', function () {
        let lastParams: AxisTooltipParam[] = null;
        const baseTime = Date.UTC(2020, 0, 1);
        const dayMs = 24 * 3600 * 1000;
        const timeData: [number, number][] = [];
        for (let i = 0; i < 10; i++) {
            timeData.push([baseTime + i * dayMs, (i + 1) * 10]);
        }

        const chart = makeChart();
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis',
                formatter: function (params: AxisTooltipParam[]) {
                    lastParams = params;
                    const pair = params[0].value as [number, number];
                    return params[0].axisValue + ': ' + pair[1];
                }
            },
            dataZoom: [{ type: 'inside', throttle: 0 }],
            xAxis: { type: 'time' },
            yAxis: { type: 'value', min: 0, max: 120 },
            series: [{ type: 'line', data: timeData }]
        });

        const pt = chart.convertToPixel('grid', [timeData[5][0], 110]);
        triggerHover(chart, pt[0], pt[1], null);
        expect(lastParams[0].axisValue).toBe(timeData[5][0]);
        expect((lastParams[0].value as [number, number])[1]).toBe(60);

        chart.dispatchAction({ type: 'dataZoom', start: 40, end: 100 });
        jest.runAllTimers();

        expect(getTooltipContent(chart).isShow()).toBe(true);
        const pair = lastParams[0].value as [number, number];
        expect(lastParams[0].axisValue).toBe(pair[0]);
        const expectedIdx = Math.round((pair[0] - baseTime) / dayMs);
        expect(pair[1]).toBe((expectedIdx + 1) * 10);
        expect(lastParams[0].axisValue).not.toBe(timeData[5][0]);
    });

    it('should keep X and Y consistent on dataZoom for value xAxis', function () {
        let lastParams: AxisTooltipParam[] = null;
        const valueData: [number, number][] = [];
        for (let i = 1; i <= 10; i++) {
            valueData.push([i, i * 10]);
        }

        const chart = makeChart();
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis',
                formatter: function (params: AxisTooltipParam[]) {
                    lastParams = params;
                    const pair = params[0].value as [number, number];
                    return params[0].axisValue + ': ' + pair[1];
                }
            },
            dataZoom: [{ type: 'inside', throttle: 0 }],
            xAxis: { type: 'value', min: 1, max: 10 },
            yAxis: { type: 'value', min: 0, max: 120 },
            series: [{ type: 'line', data: valueData }]
        });

        const pt = chart.convertToPixel('grid', [6, 110]);
        triggerHover(chart, pt[0], pt[1], null);
        expect(lastParams[0].axisValue).toBe(6);
        expect((lastParams[0].value as [number, number])[1]).toBe(60);

        chart.dispatchAction({ type: 'dataZoom', start: 40, end: 100 });
        jest.runAllTimers();

        expect(getTooltipContent(chart).isShow()).toBe(true);
        const pair = lastParams[0].value as [number, number];
        expect(lastParams[0].axisValue).toBe(pair[0]);
        expect(pair[1]).toBe(pair[0] * 10);
        expect(lastParams[0].axisValue).not.toBe(6);
    });

    it('should update multi-series axis tooltip on legendUnSelect and hide when all series are hidden', function () {
        let lastParams: AxisTooltipParam[] = null;
        const chart = makeChart();
        chart.setOption({
            animation: false,
            legend: { data: ['SeriesA', 'SeriesB'] },
            tooltip: {
                trigger: 'axis',
                formatter: function (params: AxisTooltipParam[]) {
                    lastParams = params;
                    return params.map(function (p) {
                        return p.seriesName + '=' + p.value;
                    }).join(',');
                }
            },
            xAxis: { type: 'category', data: dates },
            yAxis: { type: 'value', min: 0, max: 220 },
            series: [
                { type: 'line', name: 'SeriesA', data: values },
                {
                    type: 'line',
                    name: 'SeriesB',
                    data: values.map(function (v) {
                        return v * 2;
                    })
                }
            ]
        });

        const pt = chart.convertToPixel('grid', [5, 210]);
        triggerHover(chart, pt[0], pt[1], null);
        expect(lastParams.length).toBe(2);
        expect(lastParams[0].seriesName).toBe('SeriesA');
        expect(lastParams[1].seriesName).toBe('SeriesB');

        // Unselect SeriesA -> tooltip should contain only SeriesB
        chart.dispatchAction({ type: 'legendUnSelect', name: 'SeriesA' });
        jest.runAllTimers();

        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(lastParams.length).toBe(1);
        expect(lastParams[0].seriesName).toBe('SeriesB');
        expect(lastParams[0].value).toBe(120);

        // Unselect SeriesB -> all series hidden, tooltip should hide cleanly
        chart.dispatchAction({ type: 'legendUnSelect', name: 'SeriesB' });
        jest.runAllTimers();

        expect(getTooltipContent(chart).isShow()).toBe(false);
    });

    it('should refresh axis tooltip on streaming setOption and not crash on replaceMerge removing series', function () {
        let lastParams: AxisTooltipParam[] = null;
        const chart = makeChart();
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis',
                formatter: function (params: AxisTooltipParam[]) {
                    lastParams = params;
                    return params[0].axisValue + ': ' + params[0].value;
                }
            },
            xAxis: { type: 'category', data: ['T1', 'T2', 'T3', 'T4', 'T5'] },
            yAxis: { type: 'value', min: 0, max: 100 },
            series: [{ type: 'line', name: 'Stream', data: [10, 20, 30, 40, 50] }]
        });

        const pt = chart.convertToPixel('grid', [2, 90]);
        triggerHover(chart, pt[0], pt[1], null);
        expect(lastParams[0].axisValue).toBe('T3');
        expect(lastParams[0].value).toBe(30);

        // Streaming update: shift window forward by 1 tick
        chart.setOption({
            xAxis: { data: ['T2', 'T3', 'T4', 'T5', 'T6'] },
            series: [{ data: [20, 30, 40, 50, 60] }]
        });
        jest.runAllTimers();

        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(lastParams[0].axisValue).toBe('T4');
        expect(lastParams[0].name).toBe('T4');
        expect(lastParams[0].value).toBe(40);

        // Removing all series via replaceMerge must not throw and should hide tooltip
        expect(function () {
            chart.setOption({ series: [] }, { replaceMerge: ['series'] });
            jest.runAllTimers();
        }).not.toThrow();

        expect(getTooltipContent(chart).isShow()).toBe(false);
    });

    it('should re-render axis tooltip when formatter, valueFormatter, or backgroundColor changes', function () {
        const chart = makeChart();
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis'
            },
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value', min: 0, max: 100 },
            series: [{ type: 'line', name: 'S1', data: [10, 20, 30] }]
        });

        const pt = chart.convertToPixel('grid', [1, 90]);
        triggerHover(chart, pt[0], pt[1], null);
        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(getTooltipContent(chart).el.innerHTML).toContain('20');

        chart.setOption({
            tooltip: {
                valueFormatter: function (val: number) {
                    return val + ' units';
                },
                backgroundColor: 'rgb(255, 0, 0)'
            }
        });
        jest.runAllTimers();

        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(getTooltipContent(chart).el.innerHTML).toContain('20 units');
        expect(getTooltipContent(chart).el.style.backgroundColor).toBe('rgb(255, 0, 0)');

        chart.setOption({
            tooltip: {
                formatter: function (params: AxisTooltipParam[]) {
                    return 'CUSTOM:' + params[0].axisValue + '=' + params[0].value;
                }
            }
        });
        jest.runAllTimers();

        expect(getTooltipContent(chart).el.innerHTML).toBe('CUSTOM:B=20');
    });

    it('should switch cleanly from axis tooltip to item tooltip via setOption', function () {
        let lastParams: any = null;
        const chart = makeChart();
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis',
                formatter: function (params: any) {
                    lastParams = params;
                    return Array.isArray(params) ? 'AXIS:' + params.length : 'ITEM:' + params.seriesName;
                }
            },
            xAxis: { type: 'category', data: ['2012', '2013', '2014'] },
            yAxis: { type: 'value', min: 0, max: 400 },
            series: [
                { type: 'bar', name: 'Forest', data: [320, 332, 301] },
                { type: 'bar', name: 'Steppe', data: [220, 182, 191] }
            ]
        });

        // Hover directly on the Forest bar for 2013
        const pt = chart.convertToPixel('grid', [1, 100]);
        // Find a bar element near x of category 1
        let barTarget: any = null;
        let hoverX = pt[0];
        for (let dx = -40; dx <= 40; dx += 5) {
            const candidate = chart.getZr().findHover(pt[0] + dx, pt[1]).target;
            if (candidate) {
                barTarget = candidate;
                hoverX = pt[0] + dx;
                break;
            }
        }
        expect(barTarget).toBeTruthy();

        triggerHover(chart, hoverX, pt[1], barTarget);
        expect(Array.isArray(lastParams)).toBe(true);
        expect(getTooltipContent(chart).el.innerHTML).toBe('AXIS:2');

        // Switch tooltip trigger to 'item' (mirrors test/tooltip-refresh.html)
        chart.setOption({ tooltip: { trigger: 'item' } });
        jest.runAllTimers();

        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(Array.isArray(lastParams)).toBe(false);
        expect(getTooltipContent(chart).el.innerHTML).toContain('ITEM:');

        // Switch back to 'axis', hover empty grid space, then switch to 'item' -> should hide
        chart.setOption({ tooltip: { trigger: 'axis' } });
        jest.runAllTimers();
        const emptyPt = chart.convertToPixel('grid', [1, 380]);
        triggerHover(chart, emptyPt[0], emptyPt[1], null);
        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(Array.isArray(lastParams)).toBe(true);

        chart.setOption({ tooltip: { trigger: 'item' } });
        jest.runAllTimers();
        expect(getTooltipContent(chart).isShow()).toBe(false);
    });

    it('should keep item tooltip working on chart refresh', function () {
        let lastParams: any = null;
        const chart = makeChart();
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'item',
                formatter: function (params: any) {
                    lastParams = params;
                    return params.name + ':' + params.value;
                }
            },
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value', min: 0, max: 100 },
            series: [{ type: 'bar', data: [50, 80, 60] }]
        });

        const pt = chart.convertToPixel('grid', [1, 40]);
        const barTarget = chart.getZr().findHover(pt[0], pt[1]).target;
        expect(barTarget).toBeTruthy();

        triggerHover(chart, pt[0], pt[1], barTarget);
        expect(lastParams.name).toBe('B');
        expect(lastParams.value).toBe(80);

        chart.setOption({
            series: [{ data: [50, 95, 60] }]
        });
        jest.runAllTimers();

        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(lastParams.name).toBe('B');
        expect(lastParams.value).toBe(95);
    });

    each(['click', 'none'] as const, function (triggerOn) {
        it(`should skip refresh in _keepShow when triggerOn is '${triggerOn}'`, function () {
            const chart = makeChart();
            chart.setOption({
                animation: false,
                tooltip: {
                    trigger: 'axis',
                    triggerOn: triggerOn
                },
                dataZoom: [{ type: 'inside', throttle: 0 }],
                xAxis: { type: 'category', data: dates },
                yAxis: { type: 'value', min: 0, max: 120 },
                series: [{ type: 'line', data: values }]
            });

            chart.dispatchAction({ type: 'showTip', seriesIndex: 0, dataIndex: 5 });
            jest.runAllTimers();
            expect(getTooltipContent(chart).isShow()).toBe(true);

            const dispatchSpy = jest.spyOn(chart, 'dispatchAction');
            chart.dispatchAction({ type: 'dataZoom', start: 40, end: 100 });
            dispatchSpy.mockClear();

            jest.runAllTimers();
            expect(dispatchSpy).not.toHaveBeenCalledWith(expect.objectContaining({
                type: 'updateAxisPointer'
            }));
            dispatchSpy.mockRestore();
        });
    });

    it('should work with alwaysShowContent, showDelay, consecutive dataZoom, and dispose', function () {
        let lastParams: AxisTooltipParam[] = null;
        const chart = makeChart();
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis',
                alwaysShowContent: true,
                showDelay: 200,
                formatter: function (params: AxisTooltipParam[]) {
                    lastParams = params;
                    return params[0].axisValue + ': ' + params[0].value;
                }
            },
            dataZoom: [{ type: 'inside', throttle: 0 }],
            xAxis: { type: 'category', data: dates },
            yAxis: { type: 'value', min: 0, max: 120 },
            series: [{ type: 'line', data: values }]
        });

        const pt = chart.convertToPixel('grid', [5, 110]);
        triggerHover(chart, pt[0], pt[1], null);
        jest.advanceTimersByTime(250);
        expect(lastParams[0].axisValue).toBe('2020-01-06');
        expect(lastParams[0].value).toBe(60);

        // Two consecutive dataZoom updates within the showDelay window
        chart.dispatchAction({ type: 'dataZoom', start: 20, end: 100 });
        jest.advanceTimersByTime(50);
        chart.dispatchAction({ type: 'dataZoom', start: 50, end: 100 });
        jest.advanceTimersByTime(250);

        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(lastParams[0].axisValue).toBe(lastParams[0].name);
        expect(lastParams[0].value).toBe(dateToValue[lastParams[0].name]);
        expect(lastParams[0].axisValue).not.toBe('2020-01-06');
        expect(lastParams[0].dataIndex).toBeGreaterThanOrEqual(5);

        // Dispose while refresh timer is pending must not throw
        chart.dispatchAction({ type: 'dataZoom', start: 60, end: 100 });
        expect(jest.getTimerCount()).toBeGreaterThan(0);
        chart.dispose();
        expect(function () {
            jest.runAllTimers();
        }).not.toThrow();
    });

    it('should update connected charts cleanly on dataZoom without mismatch', function () {
        let lastParams1: AxisTooltipParam[] = null;
        let lastParams2: AxisTooltipParam[] = null;
        const chart1 = makeChart();
        const chart2 = makeChart();
        const groupId = 'tooltip-datazoom-connect-test';

        const makeOpt = function (onFormat: (params: AxisTooltipParam[]) => void) {
            return {
                animation: false,
                tooltip: {
                    trigger: 'axis' as const,
                    formatter: function (params: AxisTooltipParam[]) {
                        onFormat(params);
                        return params[0].axisValue + ': ' + params[0].value;
                    }
                },
                dataZoom: [{ type: 'inside' as const, throttle: 0 }],
                xAxis: { type: 'category' as const, data: dates },
                yAxis: { type: 'value' as const, min: 0, max: 120 },
                series: [{ type: 'line' as const, data: values }]
            };
        };

        chart1.setOption(makeOpt(function (p) {
            lastParams1 = p;
        }));
        chart2.setOption(makeOpt(function (p) {
            lastParams2 = p;
        }));
        chart1.group = groupId;
        chart2.group = groupId;
        connect(groupId);

        try {
            const pt = chart1.convertToPixel('grid', [5, 110]);
            triggerHover(chart1, pt[0], pt[1], null);
            expect(lastParams1[0].axisValue).toBe('2020-01-06');
            expect(lastParams2[0].axisValue).toBe('2020-01-06');

            chart1.dispatchAction({ type: 'dataZoom', start: 40, end: 100 });
            jest.runAllTimers();

            expect(lastParams1[0].axisValue).toBe(lastParams1[0].name);
            expect(lastParams1[0].value).toBe(dateToValue[lastParams1[0].name]);
            expect(lastParams2[0].axisValue).toBe(lastParams2[0].name);
            expect(lastParams2[0].value).toBe(dateToValue[lastParams2[0].name]);
            expect(lastParams1[0].axisValue).toBe(lastParams2[0].axisValue);
        }
        finally {
            disconnect(groupId);
        }
    });

    it('should not loop infinitely when updateAxisPointer listener calls setOption', function () {
        let uapCount = 0;
        let setOptionCount = 0;
        const chart = makeChart();
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis',
                showContent: false
            },
            xAxis: { type: 'category', data: dates },
            yAxis: { type: 'value', min: 0, max: 120 },
            series: [
                { type: 'line', name: 'S1', data: values },
                {
                    id: 'pie',
                    type: 'pie',
                    radius: '20%',
                    center: ['80%', '25%'],
                    data: [{ name: 'A', value: 10 }, { name: 'B', value: 20 }]
                }
            ]
        });

        chart.on('updateAxisPointer', function () {
            uapCount++;
            setOptionCount++;
            chart.setOption({
                series: {
                    id: 'pie',
                    label: {
                        formatter: 'val-' + setOptionCount
                    }
                }
            });
        });

        const pt1 = chart.convertToPixel('grid', [4, 110]);
        const pt2 = chart.convertToPixel('grid', [5, 110]);
        triggerHover(chart, pt1[0], pt1[1], null);
        triggerHover(chart, pt2[0], pt2[1], null);

        for (let i = 0; i < 6; i++) {
            jest.runOnlyPendingTimers();
        }

        expect(uapCount).toBe(2);
        expect(setOptionCount).toBe(2);
        expect(jest.getTimerCount()).toBe(0);
    });

    it('should not emit spurious updateAxisPointer event on unrelated setOption while hovered', function () {
        let uapCount = 0;
        const chart = makeChart();
        chart.setOption({
            animation: false,
            title: { text: 'initial' },
            tooltip: {
                trigger: 'axis'
            },
            xAxis: { type: 'category', data: dates },
            yAxis: { type: 'value', min: 0, max: 120 },
            series: [{ type: 'line', name: 'S1', data: values }]
        });

        chart.on('updateAxisPointer', function () {
            uapCount++;
        });

        const pt = chart.convertToPixel('grid', [5, 110]);
        triggerHover(chart, pt[0], pt[1], null);
        expect(uapCount).toBe(1);
        expect(getTooltipContent(chart).isShow()).toBe(true);

        chart.setOption({ title: { text: 'new title' } });
        jest.runAllTimers();

        expect(uapCount).toBe(1);
        expect(getTooltipContent(chart).isShow()).toBe(true);
    });

    it('should not enter cross-chart loop under connect when updateAxisPointer calls setOption', function () {
        let c1Uap = 0;
        let c2SetOpt = 0;
        const chart1 = makeChart();
        const chart2 = makeChart();
        const groupId = 'tooltip-connect-loop-test';

        const baseOpt = {
            animation: false,
            title: { text: 'init' },
            tooltip: { trigger: 'axis' as const },
            xAxis: { type: 'category' as const, data: dates },
            yAxis: { type: 'value' as const, min: 0, max: 120 },
            series: [{ type: 'line' as const, data: values }]
        };

        chart1.setOption(baseOpt);
        chart2.setOption(baseOpt);
        chart1.group = groupId;
        chart2.group = groupId;
        connect(groupId);

        chart1.on('updateAxisPointer', function () {
            c1Uap++;
            c2SetOpt++;
            chart2.setOption({ title: { text: 'sync-' + c2SetOpt } });
        });

        try {
            const pt1 = chart1.convertToPixel('grid', [4, 110]);
            const pt2 = chart1.convertToPixel('grid', [5, 110]);
            triggerHover(chart1, pt1[0], pt1[1], null);
            triggerHover(chart1, pt2[0], pt2[1], null);

            for (let i = 0; i < 6; i++) {
                jest.runOnlyPendingTimers();
            }

            expect(c1Uap).toBe(2);
            expect(c2SetOpt).toBe(2);
            expect(jest.getTimerCount()).toBe(0);
        }
        finally {
            disconnect(groupId);
        }
    });

    it('should keep tooltip visible on dataZoom with per-axis axisPointer.triggerTooltip', function () {
        let lastParams: AxisTooltipParam[] = null;
        const chart = makeChart();
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'item',
                formatter: function (params: AxisTooltipParam[]) {
                    lastParams = params;
                    return params[0].axisValue + ': ' + params[0].value;
                }
            },
            dataZoom: [{ type: 'inside', throttle: 0 }],
            xAxis: {
                type: 'category',
                data: dates,
                axisPointer: {
                    show: true,
                    triggerTooltip: true
                }
            },
            yAxis: { type: 'value', min: 0, max: 120 },
            series: [{ type: 'line', data: values }]
        });

        const pt = chart.convertToPixel('grid', [5, 110]);
        triggerHover(chart, pt[0], pt[1], null);
        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(lastParams[0].axisValue).toBe('2020-01-06');
        expect(lastParams[0].value).toBe(60);

        chart.dispatchAction({ type: 'dataZoom', start: 40, end: 100 });
        jest.runAllTimers();

        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(lastParams[0].axisValue).toBe(lastParams[0].name);
        expect(lastParams[0].value).toBe(dateToValue[lastParams[0].name]);
        expect(lastParams[0].axisValue).not.toBe('2020-01-06');
    });

    it('should keep tooltip visible on dataZoom with global axisPointer.triggerTooltip', function () {
        let lastParams: AxisTooltipParam[] = null;
        const chart = makeChart();
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'item',
                formatter: function (params: AxisTooltipParam[]) {
                    lastParams = params;
                    return params[0].axisValue + ': ' + params[0].value;
                }
            },
            axisPointer: {
                show: true,
                triggerTooltip: true
            },
            dataZoom: [{ type: 'inside', throttle: 0 }],
            xAxis: { type: 'category', data: dates },
            yAxis: { type: 'value', min: 0, max: 120 },
            series: [{ type: 'line', data: values }]
        });

        const pt = chart.convertToPixel('grid', [5, 110]);
        triggerHover(chart, pt[0], pt[1], null);
        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(lastParams[0].axisValue).toBe('2020-01-06');
        expect(lastParams[0].value).toBe(60);

        chart.dispatchAction({ type: 'dataZoom', start: 40, end: 100 });
        jest.runAllTimers();

        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(lastParams[0].axisValue).toBe(lastParams[0].name);
        expect(lastParams[0].value).toBe(dateToValue[lastParams[0].name]);
        expect(lastParams[0].axisValue).not.toBe('2020-01-06');
    });

    it('should keep tooltip visible on dataZoom with grid.tooltip.trigger axis', function () {
        let lastParams: AxisTooltipParam[] = null;
        const chart = makeChart();
        chart.setOption({
            animation: false,
            tooltip: {
                formatter: function (params: AxisTooltipParam[]) {
                    lastParams = params;
                    return params[0].axisValue + ': ' + params[0].value;
                }
            },
            grid: {
                tooltip: {
                    trigger: 'axis'
                }
            },
            dataZoom: [{ type: 'inside', throttle: 0 }],
            xAxis: { type: 'category', data: dates },
            yAxis: { type: 'value', min: 0, max: 120 },
            series: [{ type: 'line', data: values }]
        });

        const pt = chart.convertToPixel('grid', [5, 110]);
        triggerHover(chart, pt[0], pt[1], null);
        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(lastParams[0].axisValue).toBe('2020-01-06');
        expect(lastParams[0].value).toBe(60);

        chart.dispatchAction({ type: 'dataZoom', start: 40, end: 100 });
        jest.runAllTimers();

        expect(getTooltipContent(chart).isShow()).toBe(true);
        expect(lastParams[0].axisValue).toBe(lastParams[0].name);
        expect(lastParams[0].value).toBe(dateToValue[lastParams[0].name]);
        expect(lastParams[0].axisValue).not.toBe('2020-01-06');
    });
});
