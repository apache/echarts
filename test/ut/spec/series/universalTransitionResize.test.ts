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
import { EChartsType } from '../../../../src/echarts';
import Path from 'zrender/src/graphic/Path';
import Rect from 'zrender/src/graphic/shape/Rect';
import { isCombineMorphing, isMorphing } from 'zrender/src/tool/morphPath';
import SeriesModel from '../../../../src/model/Series';

function getBarElements(chart: EChartsType): Path[] {
    const model = (chart as any).getModel();
    const seriesModel = model.getSeriesByIndex(0) as SeriesModel;
    const data = seriesModel.getData();
    const els: Path[] = [];
    data.eachItemGraphicEl(el => {
        if (el instanceof Path) {
            els.push(el);
        }
    });
    return els;
}

function getRenderedRectBounds(el: Path) {
    el.createPathProxy();
    const proxy = el.getUpdatedPathProxy();
    const rect = proxy.getBoundingRect();
    return {
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height
    };
}

function createDrilldownOption(divideShape: 'clone' | 'split', delay?: (idx: number, count: number) => number) {
    const ut: any = {
        enabled: true,
        divideShape
    };
    if (delay) {
        ut.delay = delay;
    }
    return {
        parent: {
            xAxis: {
                data: ['Animals', 'Fruits', 'Cars']
            },
            yAxis: {},
            dataGroupId: '',
            animationDurationUpdate: 10000,
            series: {
                type: 'bar' as const,
                id: 'sales',
                data: [
                    { value: 5, groupId: 'animals' },
                    { value: 2, groupId: 'fruits' },
                    { value: 4, groupId: 'cars' }
                ],
                universalTransition: ut
            }
        },
        child: {
            xAxis: {
                data: ['Cats', 'Dogs', 'Cows', 'Sheep', 'Pigs']
            },
            yAxis: {},
            animationDurationUpdate: 10000,
            series: {
                type: 'bar' as const,
                id: 'sales',
                dataGroupId: 'animals',
                data: [
                    ['Cats', 4],
                    ['Dogs', 2],
                    ['Cows', 1],
                    ['Sheep', 2],
                    ['Pigs', 1]
                ],
                universalTransition: ut
            }
        }
    };
}

describe('universalTransition with chart.resize mid-animation (#16705)', function () {
    let chart: EChartsType;
    let fakeTime = 1000;
    let dateSpy: jest.SpyInstance;

    function advanceTime(ms: number) {
        fakeTime += ms;
        const zr = chart.getZr();
        zr.animation.update(true);
    }

    beforeEach(function () {
        fakeTime = 1000;
        dateSpy = jest.spyOn(Date.prototype, 'getTime').mockImplementation(() => fakeTime);
        chart = createChart({ width: 500, height: 400 });
    });

    afterEach(function () {
        removeChart(chart);
        dateSpy.mockRestore();
    });

    function assertBarsCleanAndMatchShape(els: Path[], expectedCount: number) {
        expect(els.length).toBe(expectedCount);
        for (let i = 0; i < els.length; i++) {
            const el = els[i] as Rect;
            expect(isMorphing(el)).toBe(false);
            expect(isCombineMorphing(el)).toBeFalsy();
            expect((el as any).childrenRef).toBeFalsy();
            expect((el as any).__mOriginal_buildPath).toBeFalsy();
            expect((el as any).__mOriginal_updateTransform).toBeFalsy();
            expect((el as any).__mOriginal_addSelfToZr).toBeFalsy();
            expect((el as any).__mOriginal_removeSelfFromZr).toBeFalsy();

            const bounds = getRenderedRectBounds(el);
            const expectedX = Math.min(el.shape.x, el.shape.x + el.shape.width);
            const expectedY = Math.min(el.shape.y, el.shape.y + el.shape.height);
            expect(bounds.x).toBeCloseTo(expectedX, 1);
            expect(bounds.y).toBeCloseTo(expectedY, 1);
            expect(bounds.width).toBeCloseTo(Math.abs(el.shape.width), 1);
            expect(bounds.height).toBeCloseTo(Math.abs(el.shape.height), 1);
        }
    }

    it('completes cleanly on 1->N drilldown (divideShape: clone) when resized mid-animation', function () {
        const opts = createDrilldownOption('clone');
        chart.setOption(opts.parent);
        advanceTime(11000);

        chart.setOption(opts.child);
        advanceTime(1);
        advanceTime(2000);

        const midEls = getBarElements(chart);
        expect(midEls.some(el => isMorphing(el) && (el as any).__morphT > 0 && (el as any).__morphT < 1)).toBe(true);

        // Resize mid-animation (as happens with ResizeObserver)
        chart.resize({ width: 800, height: 600 });
        advanceTime(15000);

        const finalEls = getBarElements(chart);
        assertBarsCleanAndMatchShape(finalEls, 5);
        // Verify bars actually moved to the wider resized width (rightmost bar x > 500)
        const maxX = Math.max(...finalEls.map(el => (el as Rect).shape.x + (el as Rect).shape.width));
        expect(maxX).toBeGreaterThan(500);
        // Verify rendered path matches resized coordinate too
        const maxRenderedX = Math.max(...finalEls.map(el => {
            const b = getRenderedRectBounds(el);
            return b.x + b.width;
        }));
        expect(maxRenderedX).toBeGreaterThan(500);
    });

    it('completes cleanly on 1->N drilldown (divideShape: split) when resized mid-animation', function () {
        const opts = createDrilldownOption('split');
        chart.setOption(opts.parent);
        advanceTime(11000);

        chart.setOption(opts.child);
        advanceTime(1);
        advanceTime(2000);

        const midEls = getBarElements(chart);
        expect(midEls.some(el => isMorphing(el) && (el as any).__morphT > 0 && (el as any).__morphT < 1)).toBe(true);

        chart.resize({ width: 800, height: 600 });
        advanceTime(15000);

        const finalEls = getBarElements(chart);
        assertBarsCleanAndMatchShape(finalEls, 5);
        const maxRenderedX = Math.max(...finalEls.map(el => {
            const b = getRenderedRectBounds(el);
            return b.x + b.width;
        }));
        expect(maxRenderedX).toBeGreaterThan(500);
    });

    it('completes cleanly on N->1 drill-up (combine, divideShape: clone) when resized mid-animation', function () {
        const opts = createDrilldownOption('clone');
        chart.setOption(opts.child);
        advanceTime(11000);

        chart.setOption(opts.parent);
        advanceTime(1);
        advanceTime(2000);

        const midEls = getBarElements(chart);
        expect(midEls.some(el =>
            isCombineMorphing(el)
            && (el as any).childrenRef().some((sub: any) => sub.__morphT > 0 && sub.__morphT < 1)
        )).toBe(true);

        chart.resize({ width: 800, height: 600 });
        advanceTime(15000);

        const finalEls = getBarElements(chart);
        assertBarsCleanAndMatchShape(finalEls, 3);
        const maxRenderedX = Math.max(...finalEls.map(el => {
            const b = getRenderedRectBounds(el);
            return b.x + b.width;
        }));
        expect(maxRenderedX).toBeGreaterThan(500);
    });

    it('completes cleanly on N->1 drill-up (combine, divideShape: split) when resized mid-animation', function () {
        const opts = createDrilldownOption('split');
        chart.setOption(opts.child);
        advanceTime(11000);

        chart.setOption(opts.parent);
        advanceTime(1);
        advanceTime(2000);

        const midEls = getBarElements(chart);
        expect(midEls.some(el =>
            isCombineMorphing(el)
            && (el as any).childrenRef().some((sub: any) => sub.__morphT > 0 && sub.__morphT < 1)
        )).toBe(true);

        chart.resize({ width: 800, height: 600 });
        advanceTime(15000);

        const finalEls = getBarElements(chart);
        assertBarsCleanAndMatchShape(finalEls, 3);
        const maxRenderedX = Math.max(...finalEls.map(el => {
            const b = getRenderedRectBounds(el);
            return b.x + b.width;
        }));
        expect(maxRenderedX).toBeGreaterThan(500);
    });

    it('completes cleanly on N->1 combine with universalTransition.delay when resized mid-animation', function () {
        const opts = createDrilldownOption('clone', (idx) => idx * 200);
        chart.setOption(opts.child);
        advanceTime(11000);

        chart.setOption(opts.parent);
        advanceTime(1);
        advanceTime(2000);

        const midEls = getBarElements(chart);
        expect(midEls.some(el =>
            isCombineMorphing(el)
            && (el as any).childrenRef().some((sub: any) => sub.__morphT > 0 && sub.__morphT < 1)
        )).toBe(true);

        chart.resize({ width: 800, height: 600 });
        // Must already be restored immediately after resize, not waiting for delayed sub-animators
        assertBarsCleanAndMatchShape(getBarElements(chart), 3);
        advanceTime(15000);

        const finalEls = getBarElements(chart);
        assertBarsCleanAndMatchShape(finalEls, 3);
        const maxRenderedX = Math.max(...finalEls.map(el => {
            const b = getRenderedRectBounds(el);
            return b.x + b.width;
        }));
        expect(maxRenderedX).toBeGreaterThan(500);
    });

    it('completes cleanly on 1->1 morph transition when resized mid-animation', function () {
        chart.setOption({
            xAxis: { data: ['A', 'B'] },
            yAxis: {},
            animationDurationUpdate: 10000,
            series: {
                type: 'bar',
                id: 's',
                data: [
                    { value: 5, groupId: 'g1' },
                    { value: 8, groupId: 'g2' }
                ],
                universalTransition: true
            }
        });
        advanceTime(11000);

        chart.setOption({
            animationDurationUpdate: 10000,
            series: {
                type: 'pie',
                id: 's',
                animationDurationUpdate: 10000,
                data: [
                    { value: 5, name: 'A', groupId: 'g1' },
                    { value: 8, name: 'B', groupId: 'g2' }
                ],
                universalTransition: true
            }
        }, true);
        advanceTime(2000);

        const midEls = getBarElements(chart);
        expect(midEls.some(el => isMorphing(el))).toBe(true);

        chart.resize({ width: 800, height: 600 });
        advanceTime(15000);

        const finalEls = getBarElements(chart);
        expect(finalEls.length).toBe(2);
        for (const el of finalEls) {
            expect(isMorphing(el)).toBe(false);
            expect((el as any).__mOriginal_buildPath).toBeFalsy();
            expect((el as any).__mOriginal_updateTransform).toBeFalsy();
        }
        // Pie center should be near new resized center (400, 300)
        const sector = finalEls[0] as any;
        expect(sector.shape.cx).toBeCloseTo(400, 0);
        expect(sector.shape.cy).toBeCloseTo(300, 0);
    });

    it('handles resize with non-zero animation duration during drilldown', function () {
        const opts = createDrilldownOption('clone');
        chart.setOption(opts.parent);
        advanceTime(11000);

        chart.setOption(opts.child);
        advanceTime(2000);
        expect(getBarElements(chart).some(el => isMorphing(el))).toBe(true);

        chart.resize({ width: 800, height: 600, animation: { duration: 300 } });
        const afterResizeEls = getBarElements(chart);
        expect(afterResizeEls.every(el => !isMorphing(el) && !isCombineMorphing(el))).toBe(true);
        advanceTime(1);
        advanceTime(1000);

        const finalEls = getBarElements(chart);
        assertBarsCleanAndMatchShape(finalEls, 5);
        const maxRenderedX = Math.max(...finalEls.map(el => {
            const b = getRenderedRectBounds(el);
            return b.x + b.width;
        }));
        expect(maxRenderedX).toBeGreaterThan(500);
    });

    it('preserves normal non-resized drilldown and drill-up transitions', function () {
        const opts = createDrilldownOption('clone');
        chart.setOption(opts.parent);
        advanceTime(11000);

        chart.setOption(opts.child);
        advanceTime(2000);
        expect(getBarElements(chart).some(el => isMorphing(el))).toBe(true);
        advanceTime(11000);
        assertBarsCleanAndMatchShape(getBarElements(chart), 5);

        chart.setOption(opts.parent);
        advanceTime(2000);
        expect(getBarElements(chart).some(el => isCombineMorphing(el))).toBe(true);
        advanceTime(11000);
        assertBarsCleanAndMatchShape(getBarElements(chart), 3);
    });

    it('handles chained morph interrupted by resize mid-animation', function () {
        const opts = createDrilldownOption('clone');
        chart.setOption(opts.parent);
        advanceTime(11000);

        // Start 1->N drilldown
        chart.setOption(opts.child);
        advanceTime(1500);
        // Reverse N->1 before drilldown completes
        chart.setOption(opts.parent);
        advanceTime(1500);
        expect(getBarElements(chart).some(el => isCombineMorphing(el))).toBe(true);

        // Resize mid-reverse
        chart.resize({ width: 800, height: 600 });
        advanceTime(15000);

        const finalEls = getBarElements(chart);
        assertBarsCleanAndMatchShape(finalEls, 3);
        const maxRenderedX = Math.max(...finalEls.map(el => {
            const b = getRenderedRectBounds(el);
            return b.x + b.width;
        }));
        expect(maxRenderedX).toBeGreaterThan(500);
    });

    it('handles multiple rapid resize calls during universal transition', function () {
        const opts = createDrilldownOption('clone');
        chart.setOption(opts.parent);
        advanceTime(11000);

        chart.setOption(opts.child);
        advanceTime(1000);
        chart.resize({ width: 600, height: 450 });
        advanceTime(100);
        chart.resize({ width: 700, height: 500 });
        advanceTime(100);
        chart.resize({ width: 800, height: 600 });
        advanceTime(15000);

        const finalEls = getBarElements(chart);
        assertBarsCleanAndMatchShape(finalEls, 5);
        const maxRenderedX = Math.max(...finalEls.map(el => {
            const b = getRenderedRectBounds(el);
            return b.x + b.width;
        }));
        expect(maxRenderedX).toBeGreaterThan(500);
    });
});
