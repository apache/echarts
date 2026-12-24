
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

import { createChart, getECModel } from '../../core/utHelper';
import { EChartsType } from '../../../../src/echarts';
import { DataZoomComponentOption } from '../../../../src/export/option';
import { LogAxisBaseOption, ValueAxisBaseOption } from '../../../../src/coord/axisCommonTypes';
import CartesianAxisModel from '../../../../src/coord/cartesian/AxisModel';

describe('axisAlignZero', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
    });
    afterEach(function () {
        chart.dispose();
    });

    type AxisOption = ValueAxisBaseOption | LogAxisBaseOption;

    function render(
        axisDim: 'x' | 'y', axes: AxisOption[], data: number[][], dataZoom: DataZoomComponentOption[] = []
    ) {
        const categoryAxis = {type: 'category' as const, data: ['a', 'b', 'c']};
        const valueAxes = axes.map(axis => ({type: 'value' as const, ...axis}));
        chart.setOption({
            xAxis: axisDim === 'x' ? valueAxes : categoryAxis,
            yAxis: axisDim === 'x' ? categoryAxis : valueAxes,
            dataZoom,
            series: data.map((seriesData, idx) => ({
                type: 'bar' as const,
                [`${axisDim}AxisIndex`]: idx,
                data: seriesData
            }))
        }, true);
        return axes.map(function (axisOption, idx) {
            const axis = (getECModel(chart).getComponent(`${axisDim}Axis`, idx) as CartesianAxisModel).axis;
            return {
                extent: axis.scale.getExtent(),
                zero: chart.convertToPixel({[`${axisDim}AxisIndex`]: idx}, 0) as unknown as number,
                ticks: axis.getTicksCoords().map(tick => tick.coord).sort((a, b) => a - b)
            };
        });
    }

    const zero = {alignZero: true};

    it.each<[string, 'x' | 'y', AxisOption[], number[][]]>([
        ['only the first axis has negative data', 'y', [{}, zero], [[1.5e9, -5.9e7, 8e8], [0.08, 0.03, 0.05]]],
        ['only the second axis has negative data', 'y', [{}, zero], [[35, 200, 50], [-0.039, 0.08, 0.01]]],
        ['the data have opposite signs', 'y', [{}, zero], [[100, 80, 20], [-3, -7, -1]]],
        ['there are three axes', 'y', [{}, zero, zero], [[100, 80, 20], [-3, 12, 5], [-900, 40, 10]]],
        ['all axes request it', 'y', [zero, zero], [[100, 80, 20], [-3, 12, 5]]],
        ['`scale` is true', 'y', [{scale: true}, {alignZero: true, scale: true}], [[90, 80, 85], [-12, -15, -11]]],
        ['one axis is inverse', 'y', [{}, {alignZero: true, inverse: true}], [[100, 80, 20], [3, 12, 5]]],
        ['one axis is inverse and the last tick is not nice', 'y', [{min: -30, max: 100}, {...zero, inverse: true}],
            [[-20, 90], [-3, 12]]],
        ['one axis is inverse and the first tick is not nice', 'y', [{min: -25}, {...zero, inverse: true}],
            [[-20, 10], [-100, 0]]],
        ['the first axis has only a max', 'y', [{max: 100}, zero], [[100, 80, 20], [-3, 12, 5]]],
        ['the first axis has a small min', 'y', [{min: -10}, zero], [[-5, 60], [-1, 100]]],
        ['the first axis has a small max', 'y', [{max: 10}, zero], [[-60, 5], [-130, 1]]],
        ['another axis requests `alignTicks`', 'y', [zero, {alignTicks: true}], [[-3, 12, 5], [100, 80, 20]]],
        ['the first axis has no data', 'y', [{}, zero, zero], [[], [10, 50, 20], [-10, 50, 20]]],
        ['the first axis has only a min', 'y', [{min: 100}, zero, zero], [[], [10, 50, 20], [-10, 50, 20]]],
        ['the second axis has no data', 'y', [{}, zero, zero], [[10, 50, 20], [], [-10, 50, 20]]],
        ['the negative data are tiny', 'y', [{}, zero], [[10, 100, 50], [-1, 1e10, 1e9]]],
        ['the data are close together', 'y', [{}, {alignZero: true, scale: true}], [[-100, 100], [0.3, 0.1 + 0.2]]],
        ['all data are zero on one axis', 'y', [{}, zero], [[-100, -80, -20], [0, 0, 0]]],
        ['the value axes are x axes', 'x', [{}, zero], [[100, 80, 20], [-3, 12, 5]]]
    ])('aligns zero and ticks when %s', function (name, axisDim, axes, data) {
        const [first, ...others] = render(axisDim, axes, data);
        others.forEach(function (other) {
            expect(other.zero).toBeCloseTo(first.zero, 1);
            expect(other.ticks.length).toEqual(first.ticks.length);
            other.ticks.forEach((coord, idx) => expect(coord).toBeCloseTo(first.ticks[idx], 1));
        });
        [first, ...others].forEach(function ({extent}, idx) {
            expect(extent[0]).toBeLessThanOrEqual(Math.min(...data[idx]));
            expect(extent[1]).toBeGreaterThanOrEqual(Math.max(...data[idx]));
        });
    });

    it.each<[string, AxisOption[], number[][], number[][]]>([
        ['zero is there already', [{}, zero], [[1.5e9, -5.9e7, 8e8], [0.08, 0.03, 0.05]],
            [[-3e8, 1.5e9], [-0.02, 0.1]]],
        ['the first axis is symmetric', [{}, zero, zero], [[-100, 100], [-100, 0], [0, 100]],
            [[-100, 100], [-100, 100], [-100, 100]]]
    ])('does not extend the first axis when %s', function (name, axes, data, extents) {
        expect(render('y', axes, data).map(({extent}) => extent)).toEqual(extents);
    });

    it.each<[string, AxisOption[]]>([
        ['is the first', [{type: 'log', alignTicks: true}, zero, zero]],
        ['is the last', [zero, zero, {type: 'log', alignTicks: true}]],
        ['does not request `alignTicks`', [{type: 'log'}, {}, zero]]
    ])('aligns the zero of the value axes when a log axis %s', function (name, axes) {
        const data = axes.map((axis, idx) => (idx % 2 ? [-10, 50, 20] : [10, 100, 50]));
        const [first, second] = render('y', axes, data).filter((axis, idx) => axes[idx].type !== 'log');
        expect(second.zero).toBeCloseTo(first.zero, 5);
    });

    it.each<[string, AxisOption[]]>([
        ['requests `alignTicks`', [zero, zero, {alignTicks: true, min: 10, max: 100}]],
        ['is after an axis with an interval', [{...zero, interval: 20}, zero, {min: 10, max: 100}]]
    ])('does not align to an axis without zero when it %s', function (name, axes) {
        const [first, second] = render('y', axes, [[-20, 50], [-3, 12], [20, 80]]);
        expect(second.zero).toBeCloseTo(first.zero, 5);
    });

    it('does not change the axis that `alignTicks` aligns to', function () {
        const axes: AxisOption[] = [{type: 'log'}, {}, {alignTicks: true}];
        const [first, second, third] = render('y', axes, [[1, 10, 1e8], [100, 80, 20], [-3, 12, 5]]);
        expect(third.ticks.length).toEqual(first.ticks.length);
        expect(third.ticks.length).not.toEqual(second.ticks.length);
    });

    function expectSameAsAlignTicks(axes: AxisOption[], data: number[][], dataZoom?: DataZoomComponentOption[]) {
        const alignTicks = axes.map(
            ({alignZero, ...rest}: ValueAxisBaseOption) => (alignZero ? {...rest, alignTicks: true} : rest)
        );
        expect(render('y', axes, data, dataZoom)).toEqual(render('y', alignTicks, data, dataZoom));
    }

    it.each<[string, AxisOption[], number[][]]>([
        ['the first axis has no room for negative data', [{min: 0, max: 130}, zero], [[100, 80, 20], [-3, 12, 5]]],
        ['the first axis has little room for negative data', [{min: -0.008, max: 100}, zero], [[10, 80], [-1, 12]]],
        ['the first axis has little room for positive data', [{min: -100, max: 0.008}, zero], [[-80, -10], [-12, 1]]],
        ['min and max are specified', [{scale: true}, {...zero, min: -4, max: 13}], [[100, 80, 90], [-3, 12, 5]]],
        ['min is specified', [{}, {...zero, min: 1000}], [[-100, 100], [1001, 1005]]],
        ['max is specified', [{}, {...zero, max: -1000}], [[-100, 100], [-1005, -1001]]],
        ['min is zero and all data are zero', [{}, {...zero, min: 0}], [[-100, -20], [0, 0]]],
        ['zero is not on a nice tick', [{min: -100, max: 0, interval: 30}, zero], [[-90, -10], [-10, -2]]],
        ['the first axis is a log axis', [{type: 'log'}, zero], [[0.1, 1, 100], [3, 12, 5]]],
        ['the first axis is a log axis with `alignTicks`', [{type: 'log', alignTicks: true}, zero],
            [[0.1, 1, 100], [3, 12, 5]]],
        ['the second axis is a log axis', [{}, {type: 'log', ...zero} as AxisOption], [[-3, 12, 5], [0.1, 1, 100]]],
        ['the first axis has only zero and its min is zero', [{min: 0}, zero], [[0, 0], [-10, 1]]],
        ['the first axis has an interval', [{interval: 25}, zero], [[10, 90], [-10, 30]]],
        ['interval is specified', [{}, {...zero, interval: 7}], [[-100, 100], [3, 12]]]
    ])('is the same as `alignTicks` when %s', function (name, axes, data) {
        expectSameAsAlignTicks(axes, data);
    });

    it.each<[string, number, number, number[][]]>([
        ['the first axis is zoomed', 0, 80, [[-3, 12, 5], [100, 80, 20]]],
        ['the second axis is zoomed', 1, 80, [[-3, 12, 5], [100, 80, 20]]],
        ['the first axis is zoomed at one end', 0, 100, [[-100, -20, 20], [20, 60, 100]]],
        ['the first axis is zoomed and has no data', 0, 80, [[], [10, 50], [-50, 500]]]
    ])('is the same as `alignTicks` when %s', function (name, yAxisIndex, end, data) {
        const dataZoom = [{type: 'inside' as const, yAxisIndex, start: 20, end}];
        expectSameAsAlignTicks([{}, zero, zero].slice(0, data.length), data, dataZoom);
    });
});
