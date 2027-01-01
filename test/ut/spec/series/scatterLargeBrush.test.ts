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

import { platformApi, setPlatformAPI } from 'zrender/src/core/platform';
import { createChart, getECModel } from '../../core/utHelper';

function makeScatterData(count: number): [number, number][] {
    const data: [number, number][] = [];
    for (let i = 0; i < count; i++) {
        data.push([i % 100, Math.floor(i / 100)]);
    }
    return data;
}

function getLargeSymbolDrawGroup(chart: ReturnType<typeof createChart>) {
    const ecModel = getECModel(chart);
    const seriesModel = ecModel.getSeriesByIndex(0);
    const view = (chart as any)._chartsMap[seriesModel.__viewId];
    return view._symbolDraw.group;
}

function countRenderedPoints(group: any): number {
    let total = 0;
    group.eachChild(function (child: any) {
        if (child.shape && child.shape.points) {
            total += child.shape.points.length / 2;
        }
    });
    return total;
}

function snapshotRenderedPoints(group: any): number[] {
    const out: number[] = [];
    group.eachChild(function (child: any) {
        const pts = child.shape && child.shape.points;
        if (pts) {
            for (let i = 0; i < pts.length; i++) {
                out.push(pts[i]);
            }
        }
    });
    return out;
}

function runProgressiveToCompletion(chart: ReturnType<typeof createChart>) {
    const zr = chart.getZr();
    const scheduler = (chart as any)._scheduler;
    let frames = 0;
    while (scheduler.unfinished && frames < 50) {
        zr.animation.update();
        frames++;
    }
    return scheduler;
}

describe('large scatter progressive updateVisual (brush)', function () {

    it('should preserve all progressive chunks after brush select and clear (#20700)', function () {
        const origGetTime = platformApi.getTime;
        let fakeTime = 0;
        const chart = createChart({ width: 500, height: 400 });

        try {
            setPlatformAPI({
                getTime() {
                    fakeTime += 100;
                    return fakeTime;
                }
            });

            chart.setOption({
                animation: false,
                brush: {
                    xAxisIndex: 'all'
                },
                xAxis: { type: 'value' },
                yAxis: { type: 'value' },
                series: [{
                    type: 'scatter',
                    large: true,
                    progressive: 5000,
                    progressiveThreshold: 10000,
                    data: makeScatterData(10000)
                }]
            });

            const scheduler = runProgressiveToCompletion(chart);
            expect(scheduler.unfinished).toBe(false);

            const seriesModel = getECModel(chart).getSeriesByIndex(0);
            expect(seriesModel.pipelineContext.progressiveRender).toBe(true);
            expect(seriesModel.pipelineContext.large).toBe(true);

            const drawGroup = getLargeSymbolDrawGroup(chart);
            expect(countRenderedPoints(drawGroup)).toBe(10000);
            const expectedPoints = snapshotRenderedPoints(drawGroup);

            chart.dispatchAction({
                type: 'brush',
                areas: [{
                    brushType: 'rect',
                    coordRange: [[10, 50], [10, 50]],
                    xAxisIndex: 0,
                    yAxisIndex: 0
                }]
            });

            runProgressiveToCompletion(chart);
            expect(scheduler.unfinished).toBe(false);
            expect(countRenderedPoints(drawGroup)).toBe(10000);
            expect(snapshotRenderedPoints(drawGroup)).toEqual(expectedPoints);

            chart.dispatchAction({
                type: 'brush',
                areas: []
            });

            runProgressiveToCompletion(chart);
            expect(scheduler.unfinished).toBe(false);
            expect(countRenderedPoints(drawGroup)).toBe(10000);
            expect(snapshotRenderedPoints(drawGroup)).toEqual(expectedPoints);
        }
        finally {
            setPlatformAPI({ getTime: origGetTime });
            chart.dispose();
        }
    });

    it('should preserve multiple LargeSymbolPath children and not duplicate handlers', function () {
        const origGetTime = platformApi.getTime;
        let fakeTime = 0;
        const chart = createChart({ width: 500, height: 400 });

        try {
            setPlatformAPI({
                getTime() {
                    fakeTime += 100;
                    return fakeTime;
                }
            });

            chart.setOption({
                animation: false,
                brush: {
                    xAxisIndex: 'all'
                },
                xAxis: { type: 'value' },
                yAxis: { type: 'value' },
                series: [{
                    type: 'scatter',
                    large: true,
                    progressive: 5000,
                    progressiveThreshold: 10000,
                    data: makeScatterData(12000)
                }]
            });

            const scheduler = runProgressiveToCompletion(chart);
            expect(scheduler.unfinished).toBe(false);

            const seriesModel = getECModel(chart).getSeriesByIndex(0);
            expect(seriesModel.pipelineContext.progressiveRender).toBe(true);
            expect(seriesModel.pipelineContext.large).toBe(true);

            const drawGroup = getLargeSymbolDrawGroup(chart);
            expect(drawGroup.childCount()).toBeGreaterThan(1);
            expect(countRenderedPoints(drawGroup)).toBe(12000);
            const expectedPoints = snapshotRenderedPoints(drawGroup);

            // Dispatch brush select
            chart.dispatchAction({
                type: 'brush',
                areas: [{
                    brushType: 'rect',
                    coordRange: [[10, 50], [10, 50]],
                    xAxisIndex: 0,
                    yAxisIndex: 0
                }]
            });

            runProgressiveToCompletion(chart);
            expect(scheduler.unfinished).toBe(false);
            expect(drawGroup.childCount()).toBeGreaterThan(1);
            expect(countRenderedPoints(drawGroup)).toBe(12000);
            expect(snapshotRenderedPoints(drawGroup)).toEqual(expectedPoints);

            // Dispatch brush clear (second brush updateVisual)
            chart.dispatchAction({
                type: 'brush',
                areas: []
            });

            runProgressiveToCompletion(chart);
            expect(scheduler.unfinished).toBe(false);
            expect(drawGroup.childCount()).toBeGreaterThan(1);
            expect(countRenderedPoints(drawGroup)).toBe(12000);
            expect(snapshotRenderedPoints(drawGroup)).toEqual(expectedPoints);

            drawGroup.eachChild(function (child: any) {
                expect(child._$handlers && child._$handlers.mousemove ? child._$handlers.mousemove.length : 0).toBe(1);
            });
        }
        finally {
            setPlatformAPI({ getTime: origGetTime });
            chart.dispose();
        }
    });

    it('should preserve both points on minimal 2-point progressive large scatter after brush select and clear', function () {
        const origGetTime = platformApi.getTime;
        let fakeTime = 0;
        const chart = createChart({ width: 500, height: 400 });

        try {
            setPlatformAPI({
                getTime() {
                    fakeTime += 100;
                    return fakeTime;
                }
            });

            chart.setOption({
                animation: false,
                brush: {
                    xAxisIndex: 'all'
                },
                xAxis: { type: 'value' },
                yAxis: { type: 'value' },
                series: [{
                    type: 'scatter',
                    large: true,
                    largeThreshold: 1,
                    progressiveThreshold: 2,
                    progressive: 1,
                    data: [[10, 10], [80, 80]]
                }]
            });

            const scheduler = runProgressiveToCompletion(chart);
            expect(scheduler.unfinished).toBe(false);

            const seriesModel = getECModel(chart).getSeriesByIndex(0);
            expect(seriesModel.pipelineContext.progressiveRender).toBe(true);
            expect(seriesModel.pipelineContext.large).toBe(true);

            const drawGroup = getLargeSymbolDrawGroup(chart);
            expect(countRenderedPoints(drawGroup)).toBe(2);
            const expectedPoints = snapshotRenderedPoints(drawGroup);
            expect(expectedPoints[0]).not.toBe(expectedPoints[2]);
            expect(expectedPoints[1]).not.toBe(expectedPoints[3]);

            chart.dispatchAction({
                type: 'brush',
                areas: [{
                    brushType: 'rect',
                    coordRange: [[0, 30], [0, 30]],
                    xAxisIndex: 0,
                    yAxisIndex: 0
                }]
            });

            runProgressiveToCompletion(chart);
            expect(scheduler.unfinished).toBe(false);
            expect(countRenderedPoints(drawGroup)).toBe(2);
            expect(snapshotRenderedPoints(drawGroup)).toEqual(expectedPoints);

            chart.dispatchAction({
                type: 'brush',
                areas: []
            });

            runProgressiveToCompletion(chart);
            expect(scheduler.unfinished).toBe(false);
            expect(countRenderedPoints(drawGroup)).toBe(2);
            expect(snapshotRenderedPoints(drawGroup)).toEqual(expectedPoints);
        }
        finally {
            setPlatformAPI({ getTime: origGetTime });
            chart.dispose();
        }
    });

});
