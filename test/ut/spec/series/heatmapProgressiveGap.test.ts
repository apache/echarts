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
import { createChart, getViewGroup } from '../../core/utHelper';

function countRects(chart: ReturnType<typeof createChart>): number {
    const group = getViewGroup(chart, 'series', 0);
    let count = 0;
    if (group) {
        group.traverse(function (el) {
            if (el.type === 'rect') {
                count++;
            }
        });
    }
    return count;
}

describe('heatmap progressive gap', function () {

    it('should stay awake across >10 empty progressive chunks in setOption and sleep after finishing', function () {
        const origGetTime = platformApi.getTime;
        let fakeTime = 0;
        const chart = createChart({ width: 400, height: 300 });

        try {
            setPlatformAPI({
                getTime() {
                    fakeTime += 100;
                    return fakeTime;
                }
            });

            const xData: number[] = [];
            const data: [number, number, number | undefined][] = [];
            for (let i = 0; i < 200; i++) {
                xData.push(i);
                const val = (i < 10 || i >= 170) ? 1 : undefined;
                data.push([i, 0, val]);
            }

            chart.setOption({
                animation: false,
                xAxis: { type: 'category', data: xData },
                yAxis: { type: 'category', data: [0] },
                visualMap: { min: 0, max: 1, show: false },
                series: [{
                    type: 'heatmap',
                    progressive: 10,
                    progressiveThreshold: 10,
                    data: data
                }]
            });

            const zr = chart.getZr();
            const scheduler = (chart as any)._scheduler;

            expect(scheduler.unfinished).toBe(true);

            let frames = 0;
            while ((zr.animation as any)._running && frames < 50) {
                zr.animation.update();
                frames++;
            }

            expect(scheduler.unfinished).toBe(false);
            expect(countRects(chart)).toBe(40);

            for (let i = 0; i < 15 && (zr.animation as any)._running; i++) {
                zr.animation.update();
            }
            expect((zr.animation as any)._running).toBe(false);
        }
        finally {
            setPlatformAPI({ getTime: origGetTime });
            chart.dispose();
        }
    });

    it('should stay awake across >10 empty progressive chunks in appendData and sleep after finishing', function () {
        const origGetTime = platformApi.getTime;
        let fakeTime = 0;
        const chart = createChart({ width: 400, height: 300 });

        try {
            setPlatformAPI({
                getTime() {
                    fakeTime += 100;
                    return fakeTime;
                }
            });

            const xData: number[] = [];
            for (let i = 0; i < 200; i++) {
                xData.push(i);
            }

            const initialData: [number, number, number][] = [];
            for (let i = 0; i < 10; i++) {
                initialData.push([i, 0, 1]);
            }

            chart.setOption({
                animation: false,
                xAxis: { type: 'category', data: xData },
                yAxis: { type: 'category', data: [0] },
                visualMap: { min: 0, max: 1, show: false },
                series: [{
                    type: 'heatmap',
                    progressive: 10,
                    progressiveThreshold: 10,
                    data: initialData
                }]
            });

            const zr = chart.getZr();
            for (let i = 0; i < 20 && (zr.animation as any)._running; i++) {
                zr.animation.update();
            }
            expect((zr.animation as any)._running).toBe(false);
            expect(countRects(chart)).toBe(10);

            const appended: [number, number, number | undefined][] = [];
            for (let i = 10; i < 200; i++) {
                appended.push([i, 0, i >= 170 ? 1 : undefined]);
            }
            chart.appendData({ seriesIndex: 0, data: appended });

            const scheduler = (chart as any)._scheduler;
            expect(scheduler.unfinished).toBe(true);

            let frames = 0;
            while ((zr.animation as any)._running && frames < 50) {
                zr.animation.update();
                frames++;
            }

            expect(scheduler.unfinished).toBe(false);
            expect(countRects(chart)).toBe(40);

            for (let i = 0; i < 15 && (zr.animation as any)._running; i++) {
                zr.animation.update();
            }
            expect((zr.animation as any)._running).toBe(false);
        }
        finally {
            setPlatformAPI({ getTime: origGetTime });
            chart.dispose();
        }
    });

});
