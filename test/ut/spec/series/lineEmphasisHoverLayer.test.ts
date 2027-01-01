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
import env from 'zrender/src/core/env';
import type { EChartsType } from '../../../../src/echarts';

function flushStateFrame(chart: EChartsType) {
    (chart as any)._onframe();
    chart.getZr().flush();
}

function finishAnimators(el: any) {
    (el.animators || []).slice().forEach((animator: any) => {
        animator.stop(true);
    });
}

function stepAnimators(el: any, percent: number) {
    (el.animators || []).slice().forEach((animator: any) => {
        if (animator._clip) {
            animator._clip.onframe(percent);
        }
    });
}

describe('line emphasis/blur with hoverLayer (#19958)', function () {
    let origNode: boolean;

    beforeEach(function () {
        origNode = env.node;
        // Enable threshold-based hoverLayer as in browser environments
        env.node = false;
    });

    afterEach(function () {
        env.node = origNode;
    });

    function createLineChart(blurScope: 'global' | 'coordinateSystem', lineOpacity?: number) {
        const chart = createChart({ width: 600, height: 400 });
        chart.setOption({
            hoverLayerThreshold: 5,
            animation: true,
            stateAnimation: { duration: 300 },
            xAxis: { type: 'category', data: ['A', 'B', 'C', 'D', 'E'] },
            yAxis: { type: 'value' },
            series: [
                {
                    type: 'line',
                    name: 'S0',
                    data: [10, 20, 30, 40, 50],
                    lineStyle: lineOpacity != null ? { opacity: lineOpacity } : undefined,
                    emphasis: { focus: 'self', blurScope },
                    showAllSymbol: true
                },
                {
                    type: 'line',
                    name: 'S1',
                    data: [50, 40, 30, 20, 10],
                    lineStyle: lineOpacity != null ? { opacity: lineOpacity } : undefined,
                    emphasis: { focus: 'self', blurScope },
                    showAllSymbol: true
                }
            ]
        });
        return chart;
    }

    it('should restore polyline opacity after rapid blur -> emphasis -> normal cycles', function () {
        const chart = createLineChart('global');
        try {
            const zr = chart.getZr();
            const view0 = (chart as any)._chartsViews[0];
            const view1 = (chart as any)._chartsViews[1];
            const poly0 = view0._polyline;
            const poly1 = view1._polyline;
            const sym0Path = view0._data.getItemGraphicEl(0).getSymbolPath();
            const sym1Path = view1._data.getItemGraphicEl(0).getSymbolPath();

            expect(poly0.states.emphasis.hoverLayer).toBeTruthy();
            expect(poly1.states.emphasis.hoverLayer).toBeTruthy();

            for (let c = 0; c < 3; c++) {
                // Hover S0 -> S1 blurs
                zr.handler.trigger('mouseover', { target: sym0Path, zrByTouch: false });
                flushStateFrame(chart);
                finishAnimators(poly1);
                expect(poly1.style.opacity).toBeCloseTo(0.1, 5);

                // Move directly from S0 to S1 in the same frame
                zr.handler.trigger('mouseout', { target: sym0Path, zrByTouch: false });
                zr.handler.trigger('mouseover', { target: sym1Path, zrByTouch: false });
                flushStateFrame(chart);
                finishAnimators(poly0);
                finishAnimators(poly1);
                // S0 should properly blur when leaving hoverLayer to blur
                expect(poly0.style.opacity).toBeCloseTo(0.1, 5);

                // Leave S1 -> no series highlighted
                zr.handler.trigger('mouseout', { target: sym1Path, zrByTouch: false });
                flushStateFrame(chart);
                finishAnimators(poly0);
                finishAnimators(poly1);

                expect(poly0.currentStates).toEqual([]);
                expect(poly1.currentStates).toEqual([]);
                expect(poly0.style.opacity).toBeCloseTo(1, 5);
                expect(poly1.style.opacity).toBeCloseTo(1, 5);
            }
        }
        finally {
            chart.dispose();
        }
    });

    it('should restore lineStyle.opacity with blurScope: coordinateSystem and mid-animation switches', function () {
        const chart = createLineChart('coordinateSystem', 0.6);
        try {
            const zr = chart.getZr();
            const view0 = (chart as any)._chartsViews[0];
            const view1 = (chart as any)._chartsViews[1];
            const poly0 = view0._polyline;
            const poly1 = view1._polyline;
            const sym0Path = view0._data.getItemGraphicEl(0).getSymbolPath();
            const sym1Path = view1._data.getItemGraphicEl(0).getSymbolPath();

            // 1. Hover S0 -> S1 starts blurring (step mid-animation)
            zr.handler.trigger('mouseover', { target: sym0Path, zrByTouch: false });
            flushStateFrame(chart);
            stepAnimators(poly1, 0.5);

            // 2. Move directly to S1 while S1 blur animation is mid-flight
            zr.handler.trigger('mouseout', { target: sym0Path, zrByTouch: false });
            zr.handler.trigger('mouseover', { target: sym1Path, zrByTouch: false });
            flushStateFrame(chart);
            stepAnimators(poly0, 0.5);

            // 3. Leave S1 -> step mid-animation -> hover S0 -> leave S0
            zr.handler.trigger('mouseout', { target: sym1Path, zrByTouch: false });
            flushStateFrame(chart);
            stepAnimators(poly0, 0.5);

            zr.handler.trigger('mouseover', { target: sym0Path, zrByTouch: false });
            flushStateFrame(chart);
            zr.handler.trigger('mouseout', { target: sym0Path, zrByTouch: false });
            flushStateFrame(chart);

            finishAnimators(poly0);
            finishAnimators(poly1);

            expect(poly0.currentStates).toEqual([]);
            expect(poly1.currentStates).toEqual([]);
            expect(poly0.style.opacity).toBeCloseTo(0.6, 5);
            expect(poly1.style.opacity).toBeCloseTo(0.6, 5);
        }
        finally {
            chart.dispose();
        }
    });
});
