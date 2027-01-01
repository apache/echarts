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

import Element from 'zrender/src/Element';
import { EChartsType } from '@/src/echarts.all';
import { getECData } from '@/src/util/innerStore';
import { createChart, getECModel } from '../../core/utHelper';
import SeriesModel from '@/src/model/Series';
import Cartesian2D from '@/src/coord/cartesian/Cartesian2D';

interface LargeBarElement extends Element {
    shape: {
        points: ArrayLike<number>;
    };
    baseDimIdx: number;
    largeDataIndices: ArrayLike<number>;
    barWidth: number;
}

function flushProgressive(chart: EChartsType) {
    const zr = chart.getZr();
    let guard = 0;
    while ((chart as any)._scheduler.unfinished && guard < 50) {
        zr.animation.update();
        guard++;
    }
    zr.flush();
    expect((chart as any)._scheduler.unfinished).toBe(false);
}

function getLargeBarElements(chart: EChartsType): LargeBarElement[] {
    const displayList = chart.getZr().storage.getDisplayList();
    const largeBars: LargeBarElement[] = [];
    for (let i = 0; i < displayList.length; i++) {
        const el = displayList[i];
        if (el.type === 'largeBar') {
            largeBars.push(el as unknown as LargeBarElement);
        }
    }
    return largeBars;
}

function buildData(count: number) {
    const categories: string[] = [];
    const data: { name: string; value: number }[] = [];
    for (let i = 0; i < count; i++) {
        const name = 'bar-' + i;
        categories.push(name);
        data.push({ name: name, value: 100 + i });
    }
    return { categories: categories, data: data };
}

describe('bar large progressive tooltip dataIndex', function () {

    it('should store chunk-offset largeDataIndices and resolve dataIndex on mouse event for vertical large bars', function () {
        const chart = createChart({
            width: 800,
            height: 400,
            opts: { renderer: 'canvas' }
        });

        try {
            const built = buildData(350);
            chart.setOption({
                animation: false,
                tooltip: {
                    trigger: 'item'
                },
                xAxis: {
                    type: 'category',
                    data: built.categories
                },
                yAxis: {
                    type: 'value'
                },
                series: [{
                    type: 'bar',
                    large: true,
                    largeThreshold: 100,
                    progressive: 100,
                    progressiveThreshold: 100,
                    progressiveChunkMode: 'sequential',
                    data: built.data
                }]
            });

            flushProgressive(chart);

            const largeBars = getLargeBarElements(chart);
            const expectedChunkSizes = [100, 100, 100, 50];
            expect(largeBars.length).toBe(expectedChunkSizes.length);

            let chunkStart = 0;
            for (let c = 0; c < largeBars.length; c++) {
                const el = largeBars[c];
                const expectedLen = expectedChunkSizes[c];
                expect(el.largeDataIndices.length).toBe(expectedLen);
                expect(el.shape.points.length / 3).toBe(expectedLen);

                for (let i = 0; i < expectedLen; i++) {
                    expect(el.largeDataIndices[i]).toBe(chunkStart + i);
                }
                chunkStart += expectedLen;
            }

            // Trigger mousedown on chunk 2 at the midpoint of local bar i = 25 (dataIndex = 225)
            const chunk2El = largeBars[2];
            const localIdx = 25;
            const ptOffset = localIdx * 3;
            const points = chunk2El.shape.points;
            const midX = points[ptOffset] + chunk2El.barWidth / 2;
            const midY = points[ptOffset + 1] + points[ptOffset + 2] / 2;

            chunk2El.trigger('mousedown', {
                offsetX: midX,
                offsetY: midY
            } as any);

            expect(getECData(chunk2El).dataIndex).toBe(225);
        }
        finally {
            chart.dispose();
        }
    });

    it('should store chunk-offset largeDataIndices for horizontal large bars in progressive mode', function () {
        const chart = createChart({
            width: 800,
            height: 400,
            opts: { renderer: 'canvas' }
        });

        try {
            const built = buildData(350);
            chart.setOption({
                animation: false,
                tooltip: {
                    trigger: 'item'
                },
                xAxis: {
                    type: 'value'
                },
                yAxis: {
                    type: 'category',
                    data: built.categories
                },
                series: [{
                    type: 'bar',
                    large: true,
                    largeThreshold: 100,
                    progressive: 100,
                    progressiveThreshold: 100,
                    progressiveChunkMode: 'sequential',
                    data: built.data
                }]
            });

            flushProgressive(chart);

            const largeBars = getLargeBarElements(chart);
            const expectedChunkSizes = [100, 100, 100, 50];
            expect(largeBars.length).toBe(expectedChunkSizes.length);

            let chunkStart = 0;
            for (let c = 0; c < largeBars.length; c++) {
                const el = largeBars[c];
                const expectedLen = expectedChunkSizes[c];
                expect(el.largeDataIndices.length).toBe(expectedLen);
                expect(el.shape.points.length / 3).toBe(expectedLen);

                for (let i = 0; i < expectedLen; i++) {
                    expect(el.largeDataIndices[i]).toBe(chunkStart + i);
                }
                chunkStart += expectedLen;
            }
        }
        finally {
            chart.dispose();
        }
    });

    it('should store matching largeDataIndices for default mod progressiveChunkMode', function () {
        const chart = createChart({
            width: 800,
            height: 400,
            opts: { renderer: 'canvas' }
        });

        try {
            const total = 350;
            const built = buildData(total);
            chart.setOption({
                animation: false,
                tooltip: {
                    trigger: 'item'
                },
                xAxis: {
                    type: 'category',
                    data: built.categories
                },
                yAxis: {
                    type: 'value'
                },
                series: [{
                    type: 'bar',
                    large: true,
                    largeThreshold: 100,
                    progressive: 100,
                    progressiveThreshold: 100,
                    data: built.data
                }]
            });

            flushProgressive(chart);

            const largeBars = getLargeBarElements(chart);
            const expectedChunkSizes = [100, 100, 100, 50];
            expect(largeBars.length).toBe(expectedChunkSizes.length);

            const seriesModel = getECModel(chart).getSeriesByIndex(0) as SeriesModel;
            const data = seriesModel.getData();
            const cartesian = seriesModel.coordinateSystem as Cartesian2D;
            const columnOffset = data.getLayout('offset');
            const baseY = cartesian.dataToPoint([0, 0])[1];

            for (let c = 0; c < largeBars.length; c++) {
                const el = largeBars[c];
                const expectedLen = expectedChunkSizes[c];
                expect(el.largeDataIndices.length).toBe(expectedLen);
                expect(el.shape.points.length / 3).toBe(expectedLen);

                for (let i = 0; i < expectedLen; i++) {
                    const dataIndex = el.largeDataIndices[i];
                    expect(dataIndex).toBeGreaterThanOrEqual(0);
                    expect(dataIndex).toBeLessThan(total);

                    const pt = cartesian.dataToPoint([dataIndex, 100 + dataIndex]);
                    expect(el.shape.points[i * 3]).toBeCloseTo(pt[0] + columnOffset, 3);
                    expect(el.shape.points[i * 3 + 2]).toBeCloseTo(pt[1] - baseY, 3);
                }
            }
        }
        finally {
            chart.dispose();
        }
    });

});
