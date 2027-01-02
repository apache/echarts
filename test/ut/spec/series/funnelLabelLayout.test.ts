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

import { createChart, removeChart } from '../../core/utHelper';
import { EChartsType } from '../../../../src/echarts.all';

interface LabelState {
    text: string;
    x: number;
    y: number;
    styleX: number;
    styleY: number;
    totalX: number;
    totalY: number;
    activeStyleTracks: string[];
}

function getFunnelLabels(chart: EChartsType) {
    const labels: any[] = [];
    chart.getZr().storage.getDisplayList().forEach((el: any) => {
        if (el.type === 'polygon') {
            const textEl = el.getTextContent && el.getTextContent();
            if (textEl) {
                labels.push(textEl);
            }
        }
    });
    return labels;
}

function getLabelStates(chart: EChartsType): LabelState[] {
    return getFunnelLabels(chart).map(textEl => {
        const activeStyleTracks: string[] = [];
        (textEl.animators || []).forEach((a: any) => {
            if (a.targetName === 'style' && a._tracks) {
                Object.keys(a._tracks).forEach(k => {
                    const track = a._tracks[k];
                    if (track && !track.isFinished()) {
                        activeStyleTracks.push(k);
                    }
                });
            }
        });
        return {
            text: textEl.style.text,
            x: textEl.x,
            y: textEl.y,
            styleX: textEl.style.x,
            styleY: textEl.style.y,
            totalX: (textEl.x || 0) + (textEl.style.x || 0),
            totalY: (textEl.y || 0) + (textEl.style.y || 0),
            activeStyleTracks
        };
    });
}

function finishLabelAnimations(chart: EChartsType) {
    getFunnelLabels(chart).forEach(textEl => {
        const animators = textEl.animators || [];
        for (let i = animators.length - 1; i >= 0; i--) {
            animators[i].stop(true);
            animators.splice(i, 1);
        }
    });
}

function stepLabelAnimationsHalfway(chart: EChartsType) {
    getFunnelLabels(chart).forEach(textEl => {
        (textEl.animators || []).forEach((a: any) => {
            const clip = a.getClip && a.getClip();
            if (clip && clip.onframe) {
                clip.onframe(0.5);
            }
        });
    });
}

function createBaseOption(labelLayout: any, animation?: boolean) {
    const opt: any = {
        tooltip: {
            trigger: 'item',
            formatter: '{a} <br/>{b} : {c}%'
        },
        legend: {
            data: ['Show', 'Click', 'Visit', 'Inquiry', 'Order']
        },
        series: [
            {
                name: 'Funnel',
                type: 'funnel',
                min: 0,
                max: 100,
                minSize: '0%',
                maxSize: '100%',
                sort: 'descending',
                orient: 'horizontal',
                gap: 1,
                top: '30%',
                height: '70%',
                label: {
                    position: 'leftTop',
                    lineHeight: 16,
                    align: 'left',
                    show: true,
                    color: '#DADFE9',
                    textBorderColor: 'transparent',
                    padding: [0, 0, 0, 10]
                },
                labelLine: {
                    show: true,
                    lineStyle: {
                        color: '#DADFE9'
                    }
                },
                labelLayout,
                data: [
                    { value: 60, name: 'Visit' },
                    { value: 40, name: 'Inquiry' },
                    { value: 20, name: 'Order' },
                    { value: 80, name: 'Click' },
                    { value: 100, name: 'Show' }
                ]
            }
        ]
    };
    if (animation !== undefined) {
        opt.animation = animation;
    }
    return opt;
}

describe('funnel labelLayout with legend toggle and animation (#19460)', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({ width: 800, height: 600 });
    });

    afterEach(function () {
        removeChart(chart);
    });

    it('keeps labels at labelLayout.y across repeated legend toggles with animation enabled', function () {
        chart.setOption(createBaseOption({
            align: 'left',
            verticalAlign: 'top',
            y: 50
        }));

        const initial = getLabelStates(chart);
        expect(initial).toHaveLength(5);
        initial.forEach(s => {
            expect(s.totalY).toBe(50);
            expect(s.styleY).toBe(0);
            expect(s.activeStyleTracks).not.toContain('y');
        });
        finishLabelAnimations(chart);

        // Toggle off 'Order': remaining labels must stay at y = 50 and have no active style.y animation
        chart.dispatchAction({ type: 'legendToggleSelect', name: 'Order' });
        const afterHideSync = getLabelStates(chart);
        expect(afterHideSync).toHaveLength(4);
        afterHideSync.forEach(s => {
            expect(s.y).toBe(50);
            expect(s.styleY).toBe(0);
            expect(s.activeStyleTracks).not.toContain('y');
        });
        // Horizontal style.x animation should be preserved for moved items
        const visitAfterHide = afterHideSync.find(s => s.text === 'Visit');
        expect(visitAfterHide.activeStyleTracks).toContain('x');

        // Mid-animation
        stepLabelAnimationsHalfway(chart);
        getLabelStates(chart).forEach(s => {
            expect(s.totalY).toBe(50);
            expect(s.styleY).toBe(0);
        });

        // Settled
        finishLabelAnimations(chart);
        getLabelStates(chart).forEach(s => {
            expect(s.totalY).toBe(50);
            expect(s.styleY).toBe(0);
        });

        // Toggle 'Order' back on, then off again
        chart.dispatchAction({ type: 'legendToggleSelect', name: 'Order' });
        stepLabelAnimationsHalfway(chart);
        getLabelStates(chart).forEach(s => {
            expect(s.totalY).toBe(50);
            expect(s.styleY).toBe(0);
            expect(s.activeStyleTracks).not.toContain('y');
        });
        finishLabelAnimations(chart);

        chart.dispatchAction({ type: 'legendToggleSelect', name: 'Order' });
        finishLabelAnimations(chart);
        getLabelStates(chart).forEach(s => {
            expect(s.totalY).toBe(50);
            expect(s.styleY).toBe(0);
        });
    });

    it('keeps labels at labelLayout.x across legend toggles with animation enabled', function () {
        chart.setOption(createBaseOption({
            x: 120
        }));
        finishLabelAnimations(chart);

        chart.dispatchAction({ type: 'legendToggleSelect', name: 'Order' });
        const afterHide = getLabelStates(chart);
        expect(afterHide).toHaveLength(4);
        afterHide.forEach(s => {
            expect(s.x).toBe(120);
            expect(s.styleX).toBe(0);
            expect(s.activeStyleTracks).not.toContain('x');
        });
        stepLabelAnimationsHalfway(chart);
        getLabelStates(chart).forEach(s => {
            expect(s.totalX).toBe(120);
            expect(s.styleX).toBe(0);
        });
        finishLabelAnimations(chart);
        getLabelStates(chart).forEach(s => {
            expect(s.totalX).toBe(120);
            expect(s.styleX).toBe(0);
        });
    });

    it('keeps labels at both labelLayout.x and labelLayout.y across legend toggles', function () {
        chart.setOption(createBaseOption({
            x: 120,
            y: 50
        }));
        finishLabelAnimations(chart);

        chart.dispatchAction({ type: 'legendToggleSelect', name: 'Order' });
        const afterHide = getLabelStates(chart);
        expect(afterHide).toHaveLength(4);
        afterHide.forEach(s => {
            expect(s.totalX).toBe(120);
            expect(s.totalY).toBe(50);
            expect(s.styleX).toBe(0);
            expect(s.styleY).toBe(0);
            expect(s.activeStyleTracks).not.toContain('x');
            expect(s.activeStyleTracks).not.toContain('y');
        });
        finishLabelAnimations(chart);
        getLabelStates(chart).forEach(s => {
            expect(s.totalX).toBe(120);
            expect(s.totalY).toBe(50);
        });
    });

    it('works with labelLayout callback returning y', function () {
        chart.setOption(createBaseOption(() => ({
            align: 'left',
            verticalAlign: 'top',
            y: 50
        })));
        finishLabelAnimations(chart);

        chart.dispatchAction({ type: 'legendToggleSelect', name: 'Order' });
        stepLabelAnimationsHalfway(chart);
        finishLabelAnimations(chart);
        getLabelStates(chart).forEach(s => {
            expect(s.totalY).toBe(50);
            expect(s.styleY).toBe(0);
        });
    });

    it('keeps labels at labelLayout.y with animation disabled', function () {
        chart.setOption(createBaseOption({
            align: 'left',
            verticalAlign: 'top',
            y: 50
        }, false));

        chart.dispatchAction({ type: 'legendToggleSelect', name: 'Order' });
        getLabelStates(chart).forEach(s => {
            expect(s.totalY).toBe(50);
            expect(s.styleY).toBe(0);
        });
    });
});
