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

            chart.dispatchAction({
                type: 'brush',
                areas: [{
                    brushType: 'rect',
                    coordRange: [[10, 50], [10, 50]],
                    xAxisIndex: 0,
                    yAxisIndex: 0
                }]
            });

            expect(countRenderedPoints(drawGroup)).toBe(10000);

            chart.dispatchAction({
                type: 'brush',
                areas: []
            });

            expect(countRenderedPoints(drawGroup)).toBe(10000);
        }
        finally {
            setPlatformAPI({ getTime: origGetTime });
            chart.dispose();
        }
    });

    it('should preserve multiple LargeSymbolPath children, reset notClear, and not duplicate handlers', function () {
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

            expect(drawGroup.childCount()).toBeGreaterThan(1);
            expect(countRenderedPoints(drawGroup)).toBe(12000);

            // Dispatch brush clear (second brush updateVisual)
            chart.dispatchAction({
                type: 'brush',
                areas: []
            });

            expect(drawGroup.childCount()).toBeGreaterThan(1);
            expect(countRenderedPoints(drawGroup)).toBe(12000);

            drawGroup.eachChild(function (child: any) {
                expect(child.notClear).toBe(false);
                expect(child._$handlers && child._$handlers.mousemove ? child._$handlers.mousemove.length : 0).toBe(1);
            });
        }
        finally {
            setPlatformAPI({ getTime: origGetTime });
            chart.dispose();
        }
    });

});
