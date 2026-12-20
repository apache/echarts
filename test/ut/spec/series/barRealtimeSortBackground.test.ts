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
import { EChartsType } from '../../../../src/echarts.all';
import Rect from 'zrender/src/graphic/shape/Rect';
import Animator from 'zrender/src/animation/Animator';

function getBarSeriesInternals(chart: EChartsType, seriesIndex = 0) {
    const ecModel = (chart as any).getModel();
    const seriesModel = ecModel.getSeriesByIndex(seriesIndex);
    const data = seriesModel.getData();
    const barView = (chart as any)._chartsMap[seriesModel.__viewId];
    return {
        seriesModel,
        data,
        barView,
        bgEls: barView._backgroundEls as Rect[]
    };
}

function findShapeAnimatorWithTrack(el: Rect, propName: string): Animator<any> | undefined {
    for (let i = 0; i < el.animators.length; i++) {
        const animator = el.animators[i];
        if (animator.targetName === 'shape' && animator.getTrack(propName)) {
            return animator;
        }
    }
    return undefined;
}

describe('bar realtimeSort background', function () {

    it('should sync background immediately on isInitSort and hide clipped background', function () {
        const chart = createChart({ width: 500, height: 400 });

        try {
            chart.setOption({
                animationDuration: 0,
                animationDurationUpdate: 3000,
                xAxis: {
                    max: 'dataMax'
                },
                yAxis: {
                    type: 'category',
                    inverse: true,
                    max: 2,
                    animationDurationUpdate: 300,
                    data: ['A', 'B', 'C', 'D']
                },
                series: [{
                    type: 'bar',
                    realtimeSort: true,
                    showBackground: true,
                    data: [10, 30, 20, 5]
                }]
            });

            const { data, bgEls } = getBarSeriesInternals(chart);

            expect(bgEls.length).toBe(4);

            // Visible bars after init sort: B (index 1, val 30), C (index 2, val 20), A (index 0, val 10)
            for (const idx of [0, 1, 2]) {
                const el = data.getItemGraphicEl(idx) as Rect;
                const bgEl = bgEls[idx];
                expect(el).toBeTruthy();
                expect(bgEl).toBeTruthy();
                expect(el.ignore).toBe(false);
                expect(bgEl.ignore).toBe(false);
                expect(bgEl.shape.y).toBeCloseTo(el.shape.y, 5);
                expect(bgEl.shape.height).toBeCloseTo(el.shape.height, 5);
                // On isInitSort, background should snap immediately without starting a 3000ms animation.
                expect(findShapeAnimatorWithTrack(bgEl, 'y')).toBeUndefined();
            }

            // 4th bar (D, index 3, val 5) is clipped by yAxis.max = 2
            const clippedEl = data.getItemGraphicEl(3) as Rect;
            const clippedBgEl = bgEls[3];
            expect(clippedEl.ignore).toBe(true);
            expect(clippedBgEl.ignore).toBe(true);
        }
        finally {
            chart.dispose();
        }
    });

    it('should animate background with baseAxis animationDurationUpdate on changeAxisOrder swap', function () {
        const chart = createChart({ width: 500, height: 400 });

        try {
            chart.setOption({
                animationDuration: 0,
                animationDurationUpdate: 3000,
                xAxis: {
                    max: 'dataMax'
                },
                yAxis: {
                    type: 'category',
                    inverse: true,
                    max: 2,
                    animationDurationUpdate: 300,
                    data: ['A', 'B', 'C', 'D']
                },
                series: [{
                    type: 'bar',
                    realtimeSort: true,
                    showBackground: true,
                    data: [10, 30, 20, 5]
                }]
            });

            // Ensure any initial animations are settled before testing the reorder transition
            const initInternals = getBarSeriesInternals(chart);
            for (let i = 0; i < initInternals.bgEls.length; i++) {
                initInternals.bgEls[i] && initInternals.bgEls[i].stopAnimation(null, true);
                const initEl = initInternals.data.getItemGraphicEl(i) as Rect;
                initEl && initEl.stopAnimation(null, true);
            }

            // Update data so A (index 0) jumps above B (index 1), and dispatch changeAxisOrder to swap positions
            chart.setOption({
                series: [{
                    data: [40, 30, 20, 5]
                }]
            });

            chart.dispatchAction({
                type: 'changeAxisOrder',
                componentType: 'yAxis',
                axisId: 0,
                sortInfo: {
                    ordinalNumbers: [0, 1, 2, 3]
                }
            });

            const { data, bgEls } = getBarSeriesInternals(chart);

            // Bars 0 (A) and 1 (B) swapped y positions
            for (const idx of [0, 1]) {
                const el = data.getItemGraphicEl(idx) as Rect;
                const bgEl = bgEls[idx];

                const elYAnimator = findShapeAnimatorWithTrack(el, 'y');
                const bgYAnimator = findShapeAnimatorWithTrack(bgEl, 'y');

                expect(elYAnimator).toBeDefined();
                expect(bgYAnimator).toBeDefined();

                // Background y animation must use yAxis.animationDurationUpdate (300),
                // NOT series.animationDurationUpdate (3000).
                expect(elYAnimator.getMaxTime()).toBe(300);
                expect(bgYAnimator.getMaxTime()).toBe(300);

                const elYTrack = elYAnimator.getTrack('y');
                const bgYTrack = bgYAnimator.getTrack('y');
                const elTargetY = elYTrack.keyframes[elYTrack.keyframes.length - 1].rawValue as number;
                const bgTargetY = bgYTrack.keyframes[bgYTrack.keyframes.length - 1].rawValue as number;
                expect(bgTargetY).toBeCloseTo(elTargetY, 5);
            }

            // Clipped bar (index 3) remains hidden
            expect(bgEls[3].ignore).toBe(true);
        }
        finally {
            chart.dispose();
        }
    });

    it('should still render background for missing values in non-realtimeSort bars', function () {
        const chart = createChart({ width: 500, height: 400 });

        try {
            chart.setOption({
                animation: false,
                xAxis: {
                    type: 'category',
                    data: ['A', 'B', 'C']
                },
                yAxis: {
                    type: 'value'
                },
                series: [{
                    type: 'bar',
                    showBackground: true,
                    data: [10, null, '-']
                }]
            });

            let internals = getBarSeriesInternals(chart);
            expect(internals.bgEls.length).toBe(3);
            expect(internals.bgEls[0].ignore).toBe(false);
            expect(internals.bgEls[1].ignore).toBe(false);
            expect(internals.bgEls[2].ignore).toBe(false);
            expect(internals.data.getItemGraphicEl(1)).toBeFalsy();
            expect(internals.data.getItemGraphicEl(2)).toBeFalsy();

            // Update values including toggling between valid and missing values
            chart.setOption({
                series: [{
                    data: [20, 15, null]
                }]
            });

            internals = getBarSeriesInternals(chart);
            expect(internals.bgEls.length).toBe(3);
            for (let i = 0; i < 3; i++) {
                expect(internals.bgEls[i].ignore).toBe(false);
            }

            const el1 = internals.data.getItemGraphicEl(1) as Rect;
            expect(el1).toBeTruthy();
            expect(internals.bgEls[1].shape.x).toBeCloseTo(el1.shape.x, 5);
            expect(internals.bgEls[1].shape.width).toBeCloseTo(el1.shape.width, 5);
        }
        finally {
            chart.dispose();
        }
    });

});
