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
import type Element from 'zrender/src/Element';
import type { Line, Text, Rect } from '../../../../../src/util/graphic';
import { createAxisTickAnidAllocator } from '../../../../../src/coord/axisHelper';
import OrdinalMeta from '../../../../../src/data/OrdinalMeta';
import OrdinalScale from '../../../../../src/scale/Ordinal';
import Axis from '../../../../../src/coord/Axis';

function getAxisGroup(chart: EChartsType, dim: 'xAxis' | 'yAxis' = 'xAxis'): Element {
    const axisModel = (chart as any).getModel().getComponent(dim, 0);
    return (chart as any).getViewOfComponentModel(axisModel).group;
}

function collectElementsByPrefix(chart: EChartsType, prefix: string, dim: 'xAxis' | 'yAxis' = 'xAxis'): Element[] {
    const result: Element[] = [];
    getAxisGroup(chart, dim).traverse(function (el: Element) {
        if (!el.isGroup && el.anid && el.anid.indexOf(prefix) === 0) {
            result.push(el);
        }
    });
    return result;
}

function findElementByAnid(chart: EChartsType, anid: string, dim: 'xAxis' | 'yAxis' = 'xAxis'): Element | undefined {
    let found: Element | undefined;
    getAxisGroup(chart, dim).traverse(function (el: Element) {
        if (!found && !el.isGroup && el.anid === anid) {
            found = el;
        }
    });
    return found;
}

function getAnimatedKeyframes(
    el: Element,
    targetName: string | undefined,
    propName: string
): { start: number; end: number } | undefined {
    const animators = (el as any).animators || [];
    for (let i = 0; i < animators.length; i++) {
        const animator = animators[i];
        if ((targetName ? animator.targetName === targetName : !animator.targetName) && animator.getTrack) {
            const track = animator.getTrack(propName);
            if (track && track.keyframes && track.keyframes.length >= 2) {
                return {
                    start: track.keyframes[0].value,
                    end: track.keyframes[track.keyframes.length - 1].value
                };
            }
        }
    }
    return undefined;
}

function getAnimatedTargetValue(el: Element, targetName: string | undefined, propName: string): number | undefined {
    const kf = getAnimatedKeyframes(el, targetName, propName);
    return kf ? kf.end : undefined;
}

describe('category axis anid (#17706)', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should animate tick, label, and splitLine by category label when prepending categories', function () {
        chart.setOption({
            animation: true,
            xAxis: {
                type: 'category',
                boundaryGap: false,
                axisTick: { show: true },
                axisLabel: { show: true },
                splitLine: { show: true },
                data: ['2022-09-27']
            },
            yAxis: {
                type: 'value'
            },
            series: [{
                type: 'line',
                data: [['2022-09-27', 124]]
            }]
        });

        const oldTick = findElementByAnid(chart, 'ticks_2022-09-27') as Line;
        const oldLabel = findElementByAnid(chart, 'label_2022-09-27') as Text;
        const oldLine = findElementByAnid(chart, 'line_2022-09-27') as Line;

        expect(oldTick).toBeDefined();
        expect(oldLabel).toBeDefined();
        expect(oldLine).toBeDefined();

        const oldTickX = oldTick.shape.x1;
        const oldLabelX = oldLabel.x;
        const oldLineX = oldLine.shape.x1;

        chart.setOption({
            xAxis: {
                data: [
                    '2022-09-21',
                    '2022-09-22',
                    '2022-09-23',
                    '2022-09-24',
                    '2022-09-25',
                    '2022-09-26',
                    '2022-09-27'
                ]
            },
            series: [{
                type: 'line',
                data: [
                    ['2022-09-21', 213],
                    ['2022-09-22', 190],
                    ['2022-09-23', 180],
                    ['2022-09-24', 160],
                    ['2022-09-25', 140],
                    ['2022-09-26', 130],
                    ['2022-09-27', 122]
                ]
            }]
        });

        const newTick27 = findElementByAnid(chart, 'ticks_2022-09-27') as Line;
        const newLabel27 = findElementByAnid(chart, 'label_2022-09-27') as Text;
        const newLine27 = findElementByAnid(chart, 'line_2022-09-27') as Line;

        expect(newTick27).toBeDefined();
        expect(newLabel27).toBeDefined();
        expect(newLine27).toBeDefined();

        // '2022-09-27' starts animating from its previous x-position rightward.
        expect(newTick27.shape.x1).toBeCloseTo(oldTickX);
        expect(newLabel27.x).toBeCloseTo(oldLabelX);
        expect(newLine27.shape.x1).toBeCloseTo(oldLineX);

        const targetTickX = getAnimatedTargetValue(newTick27, 'shape', 'x1');
        const targetLabelX = getAnimatedTargetValue(newLabel27, undefined, 'x');
        const targetLineX = getAnimatedTargetValue(newLine27, 'shape', 'x1');

        expect(targetTickX).toBeGreaterThan(oldTickX);
        expect(targetLabelX).toBeGreaterThan(oldLabelX);
        expect(targetLineX).toBeGreaterThan(oldLineX);

        // New category '2022-09-21' must NOT animate from old '2022-09-27'.
        const newTick21 = findElementByAnid(chart, 'ticks_2022-09-21') as Line;
        const newLabel21 = findElementByAnid(chart, 'label_2022-09-21') as Text;
        const newLine21 = findElementByAnid(chart, 'line_2022-09-21') as Line;

        expect(newTick21).toBeDefined();
        expect(newLabel21).toBeDefined();
        expect(newLine21).toBeDefined();

        expect(getAnimatedTargetValue(newTick21, 'shape', 'x1')).toBeUndefined();
        expect(getAnimatedTargetValue(newLabel21, undefined, 'x')).toBeUndefined();
        expect(getAnimatedTargetValue(newLine21, 'shape', 'x1')).toBeUndefined();
    });

    it('should preserve splitArea anid by category label and give trailing onBand tick null anid', function () {
        chart.setOption({
            animation: true,
            xAxis: {
                type: 'category',
                boundaryGap: true,
                data: ['2022-09-27'],
                axisTick: { show: true },
                splitArea: { show: true }
            },
            yAxis: {
                type: 'value'
            },
            series: [{
                type: 'bar',
                data: [124]
            }]
        });

        const area27 = findElementByAnid(chart, 'area_2022-09-27') as Rect;
        expect(area27).toBeDefined();

        const ticks = collectElementsByPrefix(chart, 'ticks_');
        expect(ticks.map(el => el.anid)).toEqual(['ticks_2022-09-27']);

        const xAxisModel = (chart as any).getModel().getComponent('xAxis', 0);
        const tickLines: Element[] = [];
        xAxisModel.axis.axisBuilder.group.traverse(function (el: Element) {
            if (!el.isGroup && el.type === 'line' && (el as Line).shape.x1 === (el as Line).shape.x2) {
                tickLines.push(el);
            }
        });
        expect(tickLines.length).toBe(2);
        expect(tickLines[0].anid).toBe('ticks_2022-09-27');
        expect(tickLines[1].anid).toBeNull();
    });

    it('should assign distinct anids for duplicate category labels', function () {
        chart.setOption({
            xAxis: {
                type: 'category',
                boundaryGap: false,
                data: ['A', 'A', 'B'],
                axisTick: { show: true },
                axisLabel: { show: true },
                splitLine: { show: true }
            },
            yAxis: {
                type: 'value'
            },
            series: [{
                type: 'line',
                data: [1, 2, 3]
            }]
        });

        const ticks = collectElementsByPrefix(chart, 'ticks_');
        const labels = collectElementsByPrefix(chart, 'label_');
        const lines = collectElementsByPrefix(chart, 'line_');

        expect(ticks.map(el => el.anid)).toEqual(['ticks_A', 'ticks_A\u00001', 'ticks_B']);
        expect(labels.map(el => el.anid)).toEqual(['label_A', 'label_A\u00001', 'label_B']);
        expect(lines.map(el => el.anid)).toEqual(['line_A', 'line_A\u00001', 'line_B']);
    });

    it('should keep tick, splitLine, and splitArea anids unsorted on realtimeSort swap', function () {
        const areaColors = ['#f00', '#0f0'];
        chart.setOption({
            animation: true,
            xAxis: {
                type: 'value'
            },
            yAxis: {
                type: 'category',
                boundaryGap: true,
                inverse: true,
                data: ['a', 'b', 'c'],
                axisTick: { show: true },
                axisLabel: { show: true },
                splitLine: { show: true },
                splitArea: {
                    show: true,
                    areaStyle: { color: areaColors }
                }
            },
            series: [{
                type: 'bar',
                realtimeSort: true,
                data: [30, 20, 10]
            }]
        });

        const initialTicks = collectElementsByPrefix(chart, 'ticks_', 'yAxis');
        const initialLines = collectElementsByPrefix(chart, 'line_', 'yAxis');
        const initialAreas = collectElementsByPrefix(chart, 'area_', 'yAxis') as Rect[];
        const initialLabelA = findElementByAnid(chart, 'label_a', 'yAxis') as Text;
        const initialLabelB = findElementByAnid(chart, 'label_b', 'yAxis') as Text;

        expect(initialTicks.map(el => el.anid)).toEqual(['ticks_0', 'ticks_1', 'ticks_2']);
        expect(initialLines.map(el => el.anid)).toEqual(['line_0', 'line_1', 'line_2']);
        expect(initialAreas.map(el => el.anid)).toEqual(['area_0', 'area_1', 'area_2']);
        expect(initialAreas.map(el => el.style.fill)).toEqual(['#f00', '#0f0', '#f00']);
        expect(initialLabelA).toBeDefined();
        expect(initialLabelB).toBeDefined();

        const oldLabelAY = initialLabelA.y;
        const oldLabelBY = initialLabelB.y;
        const oldArea0Y = initialAreas[0].shape.y;
        const oldArea1Y = initialAreas[1].shape.y;

        // Simulate rank swap: ['a', 'b', 'c'] -> ['b', 'a', 'c'].
        chart.dispatchAction({
            type: 'changeAxisOrder',
            componentType: 'yAxis',
            yAxisIndex: 0,
            sortInfo: {
                ordinalNumbers: [1, 0, 2]
            }
        });

        const swappedTicks = collectElementsByPrefix(chart, 'ticks_', 'yAxis');
        const swappedLines = collectElementsByPrefix(chart, 'line_', 'yAxis');
        const swappedAreas = collectElementsByPrefix(chart, 'area_', 'yAxis') as Rect[];
        const swappedLabelA = findElementByAnid(chart, 'label_a', 'yAxis') as Text;
        const swappedLabelB = findElementByAnid(chart, 'label_b', 'yAxis') as Text;

        expect(swappedTicks.map(el => el.anid)).toEqual(['ticks_0', 'ticks_1', 'ticks_2']);
        expect(swappedLines.map(el => el.anid)).toEqual(['line_0', 'line_1', 'line_2']);
        expect(swappedAreas.map(el => el.anid)).toEqual(['area_0', 'area_1', 'area_2']);

        // Alternating splitArea colors must NOT flip on rank swap.
        expect(swappedAreas.map(el => el.style.fill)).toEqual(['#f00', '#0f0', '#f00']);

        // Slots 0 and 1 must stay anchored instead of crossing over.
        expect(swappedAreas[0].shape.y).toBeCloseTo(oldArea0Y);
        expect(swappedAreas[1].shape.y).toBeCloseTo(oldArea1Y);
        expect(getAnimatedTargetValue(swappedAreas[0], 'shape', 'y')).toBeUndefined();
        expect(getAnimatedTargetValue(swappedAreas[1], 'shape', 'y')).toBeUndefined();

        // Labels still follow their category identity.
        expect(swappedLabelA).toBeDefined();
        expect(swappedLabelB).toBeDefined();
        const labelAKf = getAnimatedKeyframes(swappedLabelA, undefined, 'y');
        const labelBKf = getAnimatedKeyframes(swappedLabelB, undefined, 'y');
        expect(labelAKf).toBeDefined();
        expect(labelBKf).toBeDefined();
        expect(labelAKf.start).toBeCloseTo(oldLabelAY);
        expect(labelAKf.end).toBeCloseTo(oldLabelBY);
        expect(labelBKf.start).toBeCloseTo(oldLabelBY);
        expect(labelBKf.end).toBeCloseTo(oldLabelAY);
    });

    it('should keep stable duplicate category anids when dataZoom hides earlier occurrences', function () {
        chart.setOption({
            animation: true,
            xAxis: {
                type: 'category',
                boundaryGap: false,
                data: ['A', 'A', 'B'],
                axisTick: { show: true },
                axisLabel: { show: true },
                splitLine: { show: true },
                splitArea: { show: true }
            },
            yAxis: {
                type: 'value'
            },
            dataZoom: [{
                type: 'slider',
                xAxisIndex: 0,
                startValue: 0,
                endValue: 2
            }],
            series: [{
                type: 'line',
                data: [1, 2, 3]
            }]
        });

        expect(collectElementsByPrefix(chart, 'ticks_').map(el => el.anid))
            .toEqual(['ticks_A', 'ticks_A\u00001', 'ticks_B']);
        expect(collectElementsByPrefix(chart, 'label_').map(el => el.anid))
            .toEqual(['label_A', 'label_A\u00001', 'label_B']);
        expect(collectElementsByPrefix(chart, 'line_').map(el => el.anid))
            .toEqual(['line_A', 'line_A\u00001', 'line_B']);
        expect(collectElementsByPrefix(chart, 'area_').map(el => el.anid))
            .toEqual(['area_A', 'area_A\u00001']);

        // Scroll out index 0 so index 1 (second 'A') is now the first visible category.
        chart.setOption({
            dataZoom: [{
                type: 'slider',
                xAxisIndex: 0,
                startValue: 1,
                endValue: 2
            }]
        });

        expect(collectElementsByPrefix(chart, 'ticks_').map(el => el.anid))
            .toEqual(['ticks_A\u00001', 'ticks_B']);
        expect(collectElementsByPrefix(chart, 'label_').map(el => el.anid))
            .toEqual(['label_A\u00001', 'label_B']);
        expect(collectElementsByPrefix(chart, 'line_').map(el => el.anid))
            .toEqual(['line_A\u00001', 'line_B']);
        expect(collectElementsByPrefix(chart, 'area_').map(el => el.anid))
            .toEqual(['area_A\u00001']);
    });

    it('should distinguish explicit null category entries from out-of-range trailing onBand ticks', function () {
        const ordinalMeta = new OrdinalMeta({
            categories: [null, 'A', undefined]
        });
        const scale = new OrdinalScale({ ordinalMeta });
        const axis = new Axis('x', scale, [0, 300]);
        axis.type = 'category';

        const nextAnid = createAxisTickAnidAllocator(axis, 'ticks');
        expect(nextAnid(0)).toBe('ticks_');
        expect(nextAnid(1)).toBe('ticks_A');
        expect(nextAnid(2)).toBe('ticks_\u00001');
        // Trailing onBand tick (categories.length) and negative indices are out of range.
        expect(nextAnid(3)).toBeNull();
        expect(nextAnid(-1)).toBeNull();
    });

});
