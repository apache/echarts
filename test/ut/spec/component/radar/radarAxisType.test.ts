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
import RadarModel from '../../../../../src/coord/radar/RadarModel';
import IndicatorAxis from '../../../../../src/coord/radar/IndicatorAxis';

function getIndicatorAxes(chart: EChartsType): IndicatorAxis[] {
    const radarModel = getECModel(chart).getComponent('radar', 0) as RadarModel;
    return radarModel.coordinateSystem.getIndicatorAxes();
}

describe('radar_axisType', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('supports radar-level axisType: log', function () {
        chart.setOption({
            radar: {
                axisType: 'log',
                indicator: [
                    { name: 'A', max: 10000 },
                    { name: 'B', max: 10000 },
                    { name: 'C', max: 10000 }
                ]
            },
            series: [{
                type: 'radar',
                data: [{ value: [10, 100, 1000] }]
            }]
        });

        const indicatorAxes = getIndicatorAxes(chart);
        expect(indicatorAxes.length).toBe(3);

        indicatorAxes.forEach(function (axis) {
            expect(axis.type).toBe('log');
            expect(axis.scale.type).toBe('log');

            const tickValues = axis.scale.getTicks().map(function (tick) {
                return tick.value;
            });
            expect(tickValues.length).toBeGreaterThan(1);
            tickValues.forEach(function (v) {
                expect(v).toBeGreaterThan(0);
                const exp = Math.log(v) / Math.LN10;
                expect(exp).toBeCloseTo(Math.round(exp), 6);
            });
            expect(tickValues).not.toEqual([0, 2000, 4000, 6000, 8000, 10000]);

            const coord10 = axis.dataToCoord(10);
            const coord100 = axis.dataToCoord(100);
            const coord1000 = axis.dataToCoord(1000);
            expect(coord100).toBeCloseTo((coord10 + coord1000) / 2, 6);
        });
    });

    it('supports per-indicator axisType: log override on default value radar', function () {
        chart.setOption({
            radar: {
                indicator: [
                    { name: 'A', max: 10000, axisType: 'log' },
                    { name: 'B', max: 100 }
                ]
            },
            series: [{
                type: 'radar',
                data: [{ value: [10, 50] }]
            }]
        });

        const indicatorAxes = getIndicatorAxes(chart);
        expect(indicatorAxes[0].type).toBe('log');
        expect(indicatorAxes[0].scale.type).toBe('log');
        expect(indicatorAxes[1].type).toBe('value');
        expect(indicatorAxes[1].scale.type).toBe('interval');
    });

    it('supports per-indicator axisType: value override on log radar', function () {
        chart.setOption({
            radar: {
                axisType: 'log',
                indicator: [
                    { name: 'A', max: 10000 },
                    { name: 'B', max: 100, axisType: 'value' }
                ]
            },
            series: [{
                type: 'radar',
                data: [{ value: [100, 50] }]
            }]
        });

        const indicatorAxes = getIndicatorAxes(chart);
        expect(indicatorAxes[0].type).toBe('log');
        expect(indicatorAxes[0].scale.type).toBe('log');
        expect(indicatorAxes[1].type).toBe('value');
        expect(indicatorAxes[1].scale.type).toBe('interval');
    });

    it('generates exact power-of-10 ticks with explicit min, max, and splitNumber', function () {
        chart.setOption({
            radar: {
                axisType: 'log',
                splitNumber: 5,
                indicator: [
                    { name: 'A', min: 1, max: 100000 },
                    { name: 'B', min: 1, max: 100000 }
                ]
            },
            series: [{
                type: 'radar',
                data: [{ value: [10, 1000] }]
            }]
        });

        const indicatorAxes = getIndicatorAxes(chart);
        const tickValues = indicatorAxes[0].scale.getTicks().map(function (tick) {
            return tick.value;
        });
        expect(tickValues).toEqual([1, 10, 100, 1000, 10000, 100000]);
    });

    it('does not mutate indicator option with min: 0 when axisType is log', function () {
        const radarLevelLogIndicator = { name: 'A', max: 10000 };
        chart.setOption({
            radar: {
                axisType: 'log',
                indicator: [radarLevelLogIndicator]
            },
            series: [{
                type: 'radar',
                data: [{ value: [100] }]
            }]
        });
        expect(radarLevelLogIndicator).not.toHaveProperty('min');
        const radarModel1 = getECModel(chart).getComponent('radar', 0) as RadarModel;
        expect(radarModel1.get('indicator')[0]).not.toHaveProperty('min');
        expect(radarModel1.coordinateSystem.getIndicatorAxes()[0].model.get('min')).toBeUndefined();

        const perIndicatorLogIndicator = { name: 'B', max: 10000, axisType: 'log' as const };
        chart.setOption({
            radar: {
                indicator: [perIndicatorLogIndicator]
            },
            series: [{
                type: 'radar',
                data: [{ value: [100] }]
            }]
        }, true);
        expect(perIndicatorLogIndicator).not.toHaveProperty('min');
        const radarModel2 = getECModel(chart).getComponent('radar', 0) as RadarModel;
        expect(radarModel2.get('indicator')[0]).not.toHaveProperty('min');
        expect(radarModel2.coordinateSystem.getIndicatorAxes()[0].model.get('min')).toBeUndefined();
    });

    it('falls back to center for non-positive values on log radar axis', function () {
        chart.setOption({
            radar: {
                axisType: 'log',
                startAngle: 90,
                indicator: [
                    { name: 'A', max: 10000 },
                    { name: 'B', max: 10000 },
                    { name: 'C', max: 10000 }
                ]
            },
            series: [{
                type: 'radar',
                data: [
                    { value: [0, 100, 1000] },
                    { value: [-10, 100, 1000] }
                ]
            }]
        });

        const radarModel = getECModel(chart).getComponent('radar', 0) as RadarModel;
        const coordSys = radarModel.coordinateSystem;
        const center = [coordSys.cx, coordSys.cy];
        const data = getECModel(chart).getSeriesByIndex(0).getData();

        [0, 1].forEach(function (dataIndex) {
            const points = data.getItemLayout(dataIndex) as number[][];
            expect(points.length).toBe(4);
            points.forEach(function (pt) {
                expect(isFinite(pt[0])).toBe(true);
                expect(isFinite(pt[1])).toBe(true);
            });
            expect(points[0]).toEqual(center);
            expect(points[1]).toEqual(coordSys.dataToPoint(100, 1));
            expect(points[2]).toEqual(coordSys.dataToPoint(1000, 2));
            expect(points[3]).toEqual(points[0]);
        });
    });
});
