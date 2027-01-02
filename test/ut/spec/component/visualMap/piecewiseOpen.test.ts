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
import { parseDate } from '../../../../../src/util/number';
import SeriesModel from '../../../../../src/model/Series';
import PiecewiseModel from '../../../../../src/component/visualMap/PiecewiseModel';
import { VisualMeta } from '../../../../../src/component/visualMap/VisualMapModel';

describe('visualMap_piecewise_open_and_date', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    function getVisualMeta(seriesIndex = 0): VisualMeta {
        const seriesModel = getECModel(chart).getSeriesByIndex(seriesIndex) as SeriesModel;
        const visualMetaList = seriesModel.getData().getVisual('visualMeta');
        return visualMetaList && visualMetaList[0];
    }

    function getLineStroke(seriesIndex = 0): any {
        const seriesModel = getECModel(chart).getSeriesByIndex(seriesIndex) as SeriesModel;
        return (chart as any).getViewOfSeriesModel(seriesModel)._polyline.style.stroke;
    }

    function getItemColors(seriesIndex = 0): string[] {
        const seriesModel = getECModel(chart).getSeriesByIndex(seriesIndex) as SeriesModel;
        const data = seriesModel.getData();
        const colors: string[] = [];
        for (let i = 0; i < data.count(); i++) {
            const style = data.getItemVisual(i, 'style');
            colors.push(style && (style.fill || style.stroke) as string);
        }
        return colors;
    }

    function getPieceList(vmIndex = 0) {
        const vmModel = getECModel(chart).getComponent('visualMap', vmIndex) as PiecewiseModel;
        return vmModel.getPieceList();
    }

    it('supports exact issue #12374 option (Date open pieces on time xAxis dimension 0)', function () {
        const splitDate = new Date('2020-04-01T01:00');
        const splitTs = splitDate.getTime();

        chart.setOption({
            xAxis: { type: 'time' },
            yAxis: { type: 'value' },
            visualMap: {
                type: 'piecewise',
                show: false,
                dimension: 0,
                pieces: [{
                    lte: splitDate,
                    color: 'blue'
                }, {
                    gt: new Date('2020-04-01T01:00'),
                    color: 'red'
                }]
            },
            tooltip: { trigger: 'axis' },
            series: [{
                type: 'line',
                data: [
                    ['2020-04-01T00:00', 200],
                    ['2020-04-01T01:00', 400],
                    ['2020-04-01T02:00', 650],
                    ['2020-04-01T03:00', 500]
                ]
            }]
        });

        const pieces = getPieceList();
        expect(pieces[0].interval).toEqual([-Infinity, splitTs]);
        expect(pieces[0].close).toEqual([0, 1]);
        expect(pieces[1].interval).toEqual([splitTs, Infinity]);
        expect(pieces[1].close).toEqual([0, 0]);

        const meta = getVisualMeta();
        expect(meta.outerColors).toEqual(['blue', 'red']);
        expect(meta.stops).toEqual([
            { value: splitTs, color: 'blue' },
            { value: splitTs, color: 'red' }
        ]);

        const stroke = getLineStroke();
        expect(stroke.type).toBe('linear');
        expect(stroke.colorStops[0].color).toBe('blue');
        expect(stroke.colorStops[stroke.colorStops.length - 1].color).toBe('red');
        expect(stroke.colorStops[0].offset).toBeCloseTo(0.5, 5);
        expect(stroke.colorStops[stroke.colorStops.length - 1].offset).toBeCloseTo(0.5, 5);
    });

    it('supports timestamp open pieces on time xAxis dimension 0', function () {
        const splitTs = new Date('2020-04-01T01:00').getTime();

        chart.setOption({
            xAxis: { type: 'time' },
            yAxis: { type: 'value' },
            visualMap: {
                type: 'piecewise',
                show: false,
                dimension: 0,
                pieces: [{
                    lte: splitTs,
                    color: 'blue'
                }, {
                    gt: splitTs,
                    color: 'red'
                }]
            },
            series: [{
                type: 'line',
                data: [
                    ['2020-04-01T00:00', 200],
                    ['2020-04-01T01:00', 400],
                    ['2020-04-01T02:00', 650],
                    ['2020-04-01T03:00', 500]
                ]
            }]
        });

        const meta = getVisualMeta();
        expect(meta.outerColors).toEqual(['blue', 'red']);
        expect(meta.stops).toEqual([
            { value: splitTs, color: 'blue' },
            { value: splitTs, color: 'red' }
        ]);
        const stroke = getLineStroke();
        expect(stroke.type).toBe('linear');
        expect(stroke.colorStops[0].color).toBe('blue');
        expect(stroke.colorStops[stroke.colorStops.length - 1].color).toBe('red');
    });

    it('supports ISO date string open pieces on time xAxis dimension 0', function () {
        const splitStr = '2020-04-01T01:00';
        const splitTs = parseDate(splitStr).getTime();

        chart.setOption({
            xAxis: { type: 'time' },
            yAxis: { type: 'value' },
            visualMap: {
                type: 'piecewise',
                show: false,
                dimension: 0,
                pieces: [{
                    lte: splitStr,
                    color: 'blue'
                }, {
                    gt: splitStr,
                    color: 'red'
                }]
            },
            series: [{
                type: 'line',
                data: [
                    ['2020-04-01T00:00', 200],
                    ['2020-04-01T01:00', 400],
                    ['2020-04-01T02:00', 650],
                    ['2020-04-01T03:00', 500]
                ]
            }]
        });

        const meta = getVisualMeta();
        expect(meta.outerColors).toEqual(['blue', 'red']);
        expect(meta.stops).toEqual([
            { value: splitTs, color: 'blue' },
            { value: splitTs, color: 'red' }
        ]);
        const stroke = getLineStroke();
        expect(stroke.type).toBe('linear');
        expect(stroke.colorStops[0].color).toBe('blue');
        expect(stroke.colorStops[stroke.colorStops.length - 1].color).toBe('red');
    });

    it('supports closed Date pieces on time xAxis without NaN representValue', function () {
        const t0 = new Date('2020-04-01T00:00');
        const t1 = new Date('2020-04-01T01:00');
        const t4 = new Date('2020-04-01T04:00');

        chart.setOption({
            xAxis: { type: 'time' },
            yAxis: { type: 'value' },
            visualMap: {
                type: 'piecewise',
                show: false,
                dimension: 0,
                pieces: [{
                    gte: t0,
                    lte: t1,
                    color: 'blue'
                }, {
                    gt: t1,
                    lte: t4,
                    color: 'red'
                }]
            },
            series: [{
                type: 'line',
                data: [
                    ['2020-04-01T00:00', 200],
                    ['2020-04-01T01:00', 400],
                    ['2020-04-01T02:00', 650],
                    ['2020-04-01T03:00', 500]
                ]
            }]
        });

        const meta = getVisualMeta();
        expect(meta.outerColors).toEqual(['rgba(0,0,0,0)', 'rgba(0,0,0,0)']);
        expect(meta.stops).toEqual([
            { value: t0.getTime(), color: 'rgba(0,0,0,0)' },
            { value: t0.getTime(), color: 'blue' },
            { value: t1.getTime(), color: 'blue' },
            { value: t1.getTime(), color: 'red' },
            { value: t4.getTime(), color: 'red' },
            { value: t4.getTime(), color: 'rgba(0,0,0,0)' }
        ]);
        const stroke = getLineStroke();
        expect(stroke.type).toBe('linear');
    });

    it('supports closed ISO date string pieces on time xAxis', function () {
        const t0 = parseDate('2020-04-01T00:00').getTime();
        const t1 = parseDate('2020-04-01T01:00').getTime();
        const t4 = parseDate('2020-04-01T04:00').getTime();

        chart.setOption({
            xAxis: { type: 'time' },
            yAxis: { type: 'value' },
            visualMap: {
                type: 'piecewise',
                show: false,
                dimension: 0,
                pieces: [{
                    gte: '2020-04-01T00:00',
                    lte: '2020-04-01T01:00',
                    color: 'blue'
                }, {
                    gt: '2020-04-01T01:00',
                    lte: '2020-04-01T04:00',
                    color: 'red'
                }]
            },
            series: [{
                type: 'line',
                data: [
                    ['2020-04-01T00:00', 200],
                    ['2020-04-01T01:00', 400],
                    ['2020-04-01T02:00', 650]
                ]
            }]
        });

        const meta = getVisualMeta();
        expect(meta.outerColors).toEqual(['rgba(0,0,0,0)', 'rgba(0,0,0,0)']);
        expect(meta.stops).toEqual([
            { value: t0, color: 'rgba(0,0,0,0)' },
            { value: t0, color: 'blue' },
            { value: t1, color: 'blue' },
            { value: t1, color: 'red' },
            { value: t4, color: 'red' },
            { value: t4, color: 'rgba(0,0,0,0)' }
        ]);
        const stroke = getLineStroke();
        expect(stroke.type).toBe('linear');
    });

    it('supports Date min/max open pieces with show: true without crashing PiecewiseView', function () {
        const splitDate = new Date('2020-04-01T01:00');
        const splitTs = splitDate.getTime();

        chart.setOption({
            xAxis: { type: 'time' },
            yAxis: { type: 'value' },
            visualMap: {
                type: 'piecewise',
                show: true,
                dimension: 0,
                pieces: [{
                    max: splitDate,
                    color: 'blue'
                }, {
                    min: new Date('2020-04-01T01:00'),
                    color: 'red'
                }]
            },
            series: [{
                type: 'line',
                data: [
                    ['2020-04-01T00:00', 200],
                    ['2020-04-01T01:00', 400],
                    ['2020-04-01T02:00', 650]
                ]
            }]
        });

        const meta = getVisualMeta();
        expect(meta.outerColors).toEqual(['blue', 'red']);
        expect(meta.stops).toEqual([
            { value: splitTs, color: 'blue' },
            { value: splitTs, color: 'red' }
        ]);
        const stroke = getLineStroke();
        expect(stroke.type).toBe('linear');
    });

    it('supports Date value piece on scatter series with time xAxis', function () {
        const target = new Date('2020-04-01T01:00');

        chart.setOption({
            xAxis: { type: 'time' },
            yAxis: { type: 'value' },
            visualMap: {
                type: 'piecewise',
                show: false,
                dimension: 0,
                pieces: [{
                    value: target,
                    color: 'green'
                }],
                outOfRange: { color: 'gray' }
            },
            series: [{
                type: 'scatter',
                data: [
                    ['2020-04-01T00:00', 200],
                    ['2020-04-01T01:00', 400],
                    ['2020-04-01T02:00', 650]
                ]
            }]
        });

        expect(getItemColors()).toEqual(['rgba(128,128,128,1)', 'green', 'rgba(128,128,128,1)']);
    });

    it('handles numeric open pieces on value xAxis (normal and inverse)', function () {
        chart.setOption({
            xAxis: { type: 'value' },
            yAxis: { type: 'value' },
            visualMap: {
                type: 'piecewise',
                show: false,
                dimension: 0,
                pieces: [
                    { lte: 100, color: 'blue' },
                    { gt: 100, color: 'red' }
                ]
            },
            series: [{
                type: 'line',
                data: [[50, 10], [100, 20], [150, 30], [200, 40]]
            }]
        });

        let stroke = getLineStroke();
        expect(stroke.type).toBe('linear');
        expect(stroke.colorStops[0].color).toBe('blue');
        expect(stroke.colorStops[stroke.colorStops.length - 1].color).toBe('red');

        chart.setOption({ xAxis: { type: 'value', inverse: true } });
        stroke = getLineStroke();
        expect(stroke.type).toBe('linear');
        expect(stroke.colorStops[0].color).toBe('red');
        expect(stroke.colorStops[stroke.colorStops.length - 1].color).toBe('blue');
    });

    it('reverses numeric open pieces correctly on value yAxis (normal and inverse)', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['a', 'b', 'c', 'd'] },
            yAxis: { type: 'value' },
            visualMap: {
                type: 'piecewise',
                show: false,
                dimension: 1,
                pieces: [
                    { lte: 100, color: 'blue' },
                    { gt: 100, color: 'red' }
                ]
            },
            series: [{
                type: 'line',
                data: [50, 100, 150, 200]
            }]
        });

        // Standard yAxis has smaller pixel y (top) for larger values (> 100 = red).
        let stroke = getLineStroke();
        expect(stroke.type).toBe('linear');
        expect(stroke.colorStops[0].color).toBe('red');
        expect(stroke.colorStops[stroke.colorStops.length - 1].color).toBe('blue');

        // Inverted yAxis has smaller pixel y (top) for smaller values (<= 100 = blue).
        chart.setOption({ yAxis: { type: 'value', inverse: true } });
        stroke = getLineStroke();
        expect(stroke.type).toBe('linear');
        expect(stroke.colorStops[0].color).toBe('blue');
        expect(stroke.colorStops[stroke.colorStops.length - 1].color).toBe('red');
    });

    it('handles single open piece (lte only and gt only) with outOfRange color', function () {
        chart.setOption({
            xAxis: { type: 'value' },
            yAxis: { type: 'value' },
            visualMap: {
                type: 'piecewise',
                show: false,
                dimension: 1,
                pieces: [{ lte: 100, color: 'blue' }],
                outOfRange: { color: 'gray' }
            },
            series: [{
                type: 'line',
                data: [[0, 50], [1, 150]]
            }]
        });

        let meta = getVisualMeta();
        expect(meta.outerColors).toEqual(['blue', 'rgba(128,128,128,1)']);
        expect(meta.stops).toEqual([
            { value: 100, color: 'blue' },
            { value: 100, color: 'rgba(128,128,128,1)' }
        ]);
        let stroke = getLineStroke();
        expect(stroke.type).toBe('linear');
        expect(stroke.colorStops[0].color).toBe('rgba(128,128,128,1)');
        expect(stroke.colorStops[stroke.colorStops.length - 1].color).toBe('blue');

        chart.setOption({
            visualMap: {
                type: 'piecewise',
                show: false,
                dimension: 1,
                pieces: [{ gt: 100, color: 'red' }],
                outOfRange: { color: 'gray' }
            }
        });

        meta = getVisualMeta();
        expect(meta.outerColors).toEqual(['rgba(128,128,128,1)', 'red']);
        expect(meta.stops).toEqual([
            { value: 100, color: 'rgba(128,128,128,1)' },
            { value: 100, color: 'red' }
        ]);
        stroke = getLineStroke();
        expect(stroke.type).toBe('linear');
        expect(stroke.colorStops[0].color).toBe('red');
        expect(stroke.colorStops[stroke.colorStops.length - 1].color).toBe('rgba(128,128,128,1)');
    });

    it('handles fully infinite piece without crashing', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['a', 'b', 'c'] },
            yAxis: { type: 'value' },
            visualMap: {
                type: 'piecewise',
                show: false,
                pieces: [{ lte: null, color: 'red' }]
            },
            series: [{
                type: 'line',
                data: [10, 20, 30]
            }]
        });

        const meta = getVisualMeta();
        expect(meta.stops).toEqual([]);
        expect(meta.outerColors).toEqual(['red', 'red']);
        expect(getLineStroke()).toBe('red');
    });

    it('handles mixed closed and open pieces on line series', function () {
        chart.setOption({
            xAxis: { type: 'value' },
            yAxis: { type: 'value' },
            visualMap: {
                type: 'piecewise',
                show: false,
                dimension: 0,
                pieces: [
                    { lt: 100, color: 'blue' },
                    { gte: 100, lte: 200, color: 'green' },
                    { gt: 200, color: 'red' }
                ]
            },
            series: [{
                type: 'line',
                data: [[50, 10], [150, 20], [250, 30]]
            }]
        });

        const meta = getVisualMeta();
        expect(meta.outerColors).toEqual(['blue', 'red']);
        expect(meta.stops).toEqual([
            { value: 100, color: 'blue' },
            { value: 100, color: 'green' },
            { value: 200, color: 'green' },
            { value: 200, color: 'red' }
        ]);
        const stroke = getLineStroke();
        expect(stroke.type).toBe('linear');
        expect(stroke.colorStops[0].color).toBe('blue');
        expect(stroke.colorStops[stroke.colorStops.length - 1].color).toBe('red');
    });

    it('returns solid outer color when open-piece boundary is outside axis range', function () {
        chart.setOption({
            xAxis: { type: 'value', min: 150, max: 200 },
            yAxis: { type: 'value' },
            visualMap: {
                type: 'piecewise',
                show: false,
                dimension: 0,
                pieces: [
                    { lte: 100, color: 'blue' },
                    { gt: 100, color: 'red' }
                ]
            },
            series: [{
                type: 'line',
                data: [[150, 10], [200, 20]]
            }]
        });
        expect(getLineStroke()).toBe('red');

        chart.setOption({ xAxis: { type: 'value', min: 0, max: 50 } });
        expect(getLineStroke()).toBe('blue');
    });

    it('keeps string values untouched on category dimension', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['2020-04-01', '2020-04-02'] },
            yAxis: { type: 'value' },
            visualMap: {
                type: 'piecewise',
                show: false,
                dimension: 0,
                categories: ['2020-04-01', '2020-04-02'],
                inRange: { color: ['blue', 'red'] }
            },
            series: [{
                type: 'scatter',
                data: [10, 20]
            }]
        });

        const pieces = getPieceList();
        // Default vertical orient reverses categories order: [low, ..., high]
        expect(pieces[0].value).toBe('2020-04-02');
        expect(pieces[1].value).toBe('2020-04-01');
    });

    it('sets correct outerColors and itemColors on scatter and bar with Date open pieces', function () {
        const splitDate = new Date('2020-04-01T01:00');
        chart.setOption({
            xAxis: { type: 'time' },
            yAxis: { type: 'value' },
            visualMap: {
                type: 'piecewise',
                show: false,
                dimension: 0,
                pieces: [
                    { lte: splitDate, color: 'blue' },
                    { gt: splitDate, color: 'red' }
                ]
            },
            series: [{
                type: 'scatter',
                data: [
                    ['2020-04-01T00:00', 200],
                    ['2020-04-01T01:00', 400],
                    ['2020-04-01T02:00', 650]
                ]
            }, {
                type: 'bar',
                data: [
                    ['2020-04-01T00:00', 200],
                    ['2020-04-01T01:00', 400],
                    ['2020-04-01T02:00', 650]
                ]
            }]
        });

        expect(getItemColors(0)).toEqual(['blue', 'blue', 'red']);
        expect(getItemColors(1)).toEqual(['blue', 'blue', 'red']);
        expect(getVisualMeta(0).outerColors).toEqual(['blue', 'red']);
        expect(getVisualMeta(1).outerColors).toEqual(['blue', 'red']);
    });
});
