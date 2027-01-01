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

import { createChart, getViewGroup } from '../../../core/utHelper';
import Element from 'zrender/src/Element';

function makeIssue17707Option(is7Days: boolean, extra?: {
    inverse?: boolean;
    useUTC?: boolean;
    animation?: boolean;
    vertical?: boolean;
}): any {
    const timeAxis: any = {
        type: 'time',
        boundaryGap: false,
        inverse: extra && extra.inverse,
        splitLine: { show: true, lineStyle: { color: '#d8dce6', type: 'dashed' } },
        axisLine: { show: true, lineStyle: { color: '#d8dce6' } },
        axisLabel: { show: true, color: '#9AA1B1' },
        axisPointer: { snap: true, label: { fontSize: 12 } }
    };
    const valueAxis: any = {
        type: 'value',
        minInterval: 1,
        splitLine: { lineStyle: { color: '#d8dce6', type: 'dashed' } },
        axisLine: { show: true, lineStyle: { color: '#d8dce6' } },
        axisLabel: { show: true, color: '#9AA1B1' },
        axisPointer: { snap: true, label: { fontSize: 12, fontWeight: 'bold' } }
    };
    const rawData: [string, number][] = is7Days
        ? [
            ['2022-09-21', 213],
            ['2022-09-22', 13],
            ['2022-09-23', 146],
            ['2022-09-24', 41],
            ['2022-09-25', 55],
            ['2022-09-26', 245],
            ['2022-09-27', 122]
        ]
        : [['2022-09-27', 124]];
    const data = extra && extra.vertical
        ? rawData.map(([t, v]) => [v, t])
        : rawData;

    return {
        useUTC: extra && extra.useUTC,
        animation: extra && extra.animation !== undefined ? extra.animation : true,
        legend: { left: 0, textStyle: { color: '#1F2533', fontSize: 12 }, itemWidth: 8, itemHeight: 8, icon: 'circle' },
        grid: { left: 0, right: 56, top: 40, bottom: 0, containLabel: true },
        tooltip: { show: true, trigger: 'item', axisPointer: { type: 'cross' }, borderColor: '#fff' },
        xAxis: extra && extra.vertical ? valueAxis : timeAxis,
        yAxis: extra && extra.vertical ? timeAxis : valueAxis,
        series: [{
            data,
            type: 'line',
            name: 'Orders',
            smooth: true,
            showSymbol: !is7Days,
            symbol: 'circle',
            symbolSize: 8
        }]
    };
}

interface AxisElSnapshot {
    anid: string;
    tickValue: number;
    coord: number;
    opacity: number;
    animatorCount: number;
}

function sampleAxisElements(
    chart: any,
    axisType: 'xAxis' | 'yAxis',
    prefix: 'label_' | 'ticks_' | 'line_',
    isHorizontal: boolean
): AxisElSnapshot[] {
    const group = getViewGroup(chart, axisType, 0);
    const items: AxisElSnapshot[] = [];
    group.traverse((el: any) => {
        if (el.isGroup || !el.anid || el.anid.indexOf(prefix) !== 0 || el.ignore) {
            return;
        }
        const tickValue = Number(el.anid.slice(prefix.length));
        if (!isFinite(tickValue)) {
            return;
        }
        let coord: number;
        if (prefix === 'label_') {
            coord = isHorizontal ? el.x : el.y;
        }
        else {
            coord = isHorizontal ? el.shape.x1 : el.shape.y1;
        }
        items.push({
            anid: el.anid,
            tickValue,
            coord,
            opacity: el.style && el.style.opacity != null ? el.style.opacity : 1,
            animatorCount: (el.animators || []).length
        });
    });
    items.sort((a, b) => a.tickValue - b.tickValue);
    return items;
}

function stepAxisAnimationsTo(chart: any, axisType: 'xAxis' | 'yAxis', percent: number) {
    const group = getViewGroup(chart, axisType, 0);
    group.traverse((el: any) => {
        if (el.isGroup || !el.animators) {
            return;
        }
        for (let i = 0; i < el.animators.length; i++) {
            const clip = el.animators[i].getClip();
            if (clip && clip.onframe) {
                clip.onframe(percent);
            }
        }
    });
}

function finishAllAnimations(chart: any) {
    const zr = chart.getZr();
    zr.storage.getDisplayList().forEach((el: Element) => {
        el.stopAnimation(null, true);
    });
}

function expectMonotoneCoords(items: AxisElSnapshot[], ascending: boolean, strict: boolean) {
    expect(items.length).toBeGreaterThan(1);
    for (let i = 0; i < items.length; i++) {
        expect(isFinite(items[i].coord)).toBe(true);
    }
    for (let i = 1; i < items.length; i++) {
        const prev = items[i - 1].coord;
        const curr = items[i].coord;
        if (ascending) {
            if (strict) {
                expect(curr).toBeGreaterThan(prev);
            }
            else {
                expect(curr).toBeGreaterThanOrEqual(prev - 1e-6);
            }
        }
        else {
            if (strict) {
                expect(curr).toBeLessThan(prev);
            }
            else {
                expect(curr).toBeLessThanOrEqual(prev + 1e-6);
            }
        }
    }
}

describe('time axis animation (#17707)', () => {
    it('keeps labels, ticks, and splitLines strictly ordered across 1-day <-> 7-day transitions', () => {
        const chart = createChart({ width: 800, height: 400 });
        const opt1 = makeIssue17707Option(false);
        const opt7 = makeIssue17707Option(true);

        // Initial 1-day render
        chart.setOption(opt1);
        finishAllAnimations(chart);

        // Switch 1-day -> 7-day
        chart.setOption(opt7);
        for (const prefix of ['label_', 'ticks_', 'line_'] as const) {
            // At t = 0, entering elements start at non-crossing positions and fade in from opacity 0
            const atStart = sampleAxisElements(chart, 'xAxis', prefix, true);
            expectMonotoneCoords(atStart, true, false);
            // Entering element (e.g. first tick 2022-09-21) must animate instead of snapping statically
            expect(atStart[0].animatorCount).toBeGreaterThan(0);
            expect(atStart[0].opacity).toBe(0);
        }

        // Mid-animation frames must be strictly increasing (no label/tick/splitLine crossing)
        for (const p of [0.25, 0.5, 0.75, 1]) {
            stepAxisAnimationsTo(chart, 'xAxis', p);
            for (const prefix of ['label_', 'ticks_', 'line_'] as const) {
                const snap = sampleAxisElements(chart, 'xAxis', prefix, true);
                expectMonotoneCoords(snap, true, true);
            }
        }

        finishAllAnimations(chart);
        for (const prefix of ['label_', 'ticks_', 'line_'] as const) {
            const after7 = sampleAxisElements(chart, 'xAxis', prefix, true);
            expectMonotoneCoords(after7, true, true);
            after7.forEach(item => expect(item.opacity).toBe(1));
        }

        // Switch 7-day -> 1-day
        chart.setOption(opt1);
        for (const prefix of ['label_', 'ticks_', 'line_'] as const) {
            const atStart = sampleAxisElements(chart, 'xAxis', prefix, true);
            expectMonotoneCoords(atStart, true, false);
            // Entering sub-day ticks between 26 and 27 must start between 26 and 27
            expect(atStart[1].animatorCount).toBeGreaterThan(0);
            expect(atStart[1].opacity).toBe(0);
            expect(atStart[1].coord).toBeGreaterThan(atStart[0].coord);
        }

        for (const p of [0.25, 0.5, 0.75, 1]) {
            stepAxisAnimationsTo(chart, 'xAxis', p);
            for (const prefix of ['label_', 'ticks_', 'line_'] as const) {
                const snap = sampleAxisElements(chart, 'xAxis', prefix, true);
                expectMonotoneCoords(snap, true, true);
            }
        }

        finishAllAnimations(chart);
        for (const prefix of ['label_', 'ticks_', 'line_'] as const) {
            const after1 = sampleAxisElements(chart, 'xAxis', prefix, true);
            expectMonotoneCoords(after1, true, true);
            after1.forEach(item => expect(item.opacity).toBe(1));
        }

        chart.dispose();
    });

    it('keeps elements ordered when switching mid-animation', () => {
        const chart = createChart({ width: 800, height: 400 });
        const opt1 = makeIssue17707Option(false);
        const opt7 = makeIssue17707Option(true);

        chart.setOption(opt1);
        finishAllAnimations(chart);

        // Start 1-day -> 7-day, advance to 50%
        chart.setOption(opt7);
        stepAxisAnimationsTo(chart, 'xAxis', 0.5);

        // Interrupt mid-animation and switch back to 1-day
        chart.setOption(opt1);
        for (const prefix of ['label_', 'ticks_', 'line_'] as const) {
            const atStart = sampleAxisElements(chart, 'xAxis', prefix, true);
            expectMonotoneCoords(atStart, true, false);
        }
        for (const p of [0.25, 0.5, 0.75, 1]) {
            stepAxisAnimationsTo(chart, 'xAxis', p);
            for (const prefix of ['label_', 'ticks_', 'line_'] as const) {
                const snap = sampleAxisElements(chart, 'xAxis', prefix, true);
                expectMonotoneCoords(snap, true, true);
            }
        }

        finishAllAnimations(chart);
        chart.dispose();
    });

    it('supports inverse time xAxis, vertical time yAxis, and useUTC', () => {
        // Inverse horizontal xAxis
        const chartInv = createChart({ width: 800, height: 400 });
        chartInv.setOption(makeIssue17707Option(false, { inverse: true, useUTC: true }));
        finishAllAnimations(chartInv);
        chartInv.setOption(makeIssue17707Option(true, { inverse: true, useUTC: true }));
        for (const p of [0.25, 0.5, 0.75, 1]) {
            stepAxisAnimationsTo(chartInv, 'xAxis', p);
            const labels = sampleAxisElements(chartInv, 'xAxis', 'label_', true);
            expectMonotoneCoords(labels, false, true);
        }
        finishAllAnimations(chartInv);
        chartInv.dispose();

        // Vertical time yAxis (normal: larger timestamp -> smaller pixel y)
        const chartVert = createChart({ width: 800, height: 400 });
        chartVert.setOption(makeIssue17707Option(false, { vertical: true, useUTC: true }));
        finishAllAnimations(chartVert);
        chartVert.setOption(makeIssue17707Option(true, { vertical: true, useUTC: true }));
        for (const p of [0.25, 0.5, 0.75, 1]) {
            stepAxisAnimationsTo(chartVert, 'yAxis', p);
            const labels = sampleAxisElements(chartVert, 'yAxis', 'label_', false);
            expectMonotoneCoords(labels, false, true);
        }
        finishAllAnimations(chartVert);
        chartVert.dispose();
    });

    it('keeps elements ordered across multi-point <-> multi-point time range shifts', () => {
        const chart = createChart({ width: 800, height: 400 });
        const optA = makeIssue17707Option(true);
        const optB = makeIssue17707Option(true);
        optB.series[0].data = [
            ['2022-09-25', 80],
            ['2022-09-26', 120],
            ['2022-09-27', 90],
            ['2022-09-28', 150],
            ['2022-09-29', 60],
            ['2022-09-30', 200],
            ['2022-10-01', 110]
        ];

        chart.setOption(optA);
        finishAllAnimations(chart);

        chart.setOption(optB);
        for (const p of [0.25, 0.5, 0.75, 1]) {
            stepAxisAnimationsTo(chart, 'xAxis', p);
            for (const prefix of ['label_', 'ticks_', 'line_'] as const) {
                expectMonotoneCoords(sampleAxisElements(chart, 'xAxis', prefix, true), true, true);
            }
        }
        finishAllAnimations(chart);
        chart.dispose();
    });

    it('does not attach entering animations when animation is disabled', () => {
        const chart = createChart({ width: 800, height: 400 });
        chart.setOption(makeIssue17707Option(false, { animation: false }));
        chart.setOption(makeIssue17707Option(true, { animation: false }));
        const labels = sampleAxisElements(chart, 'xAxis', 'label_', true);
        expectMonotoneCoords(labels, true, true);
        labels.forEach(item => {
            expect(item.animatorCount).toBe(0);
            expect(item.opacity).toBe(1);
        });
        chart.dispose();
    });
});
