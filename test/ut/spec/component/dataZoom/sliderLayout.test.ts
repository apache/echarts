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

import BoundingRect from 'zrender/src/core/BoundingRect';
import Group from 'zrender/src/graphic/Group';
import { Rect as ZRect } from '../../../../../src/util/graphic';
import { createChart, getViewGroup } from '../../../core/utHelper';
import { EChartsType } from '../../../../../src/echarts';

function getSliderGroupBounds(chart: EChartsType): BoundingRect {
    const viewGroup = getViewGroup(chart, 'dataZoom', 0);
    const sliderGroup = viewGroup.children().find((child): child is Group => child instanceof Group);
    let unionRect: BoundingRect = null;
    sliderGroup.eachChild(function (child) {
        if (!(child instanceof ZRect) || child.invisible) {
            return;
        }
        const childRect = child.getBoundingRect().clone();
        const tr = child.getComputedTransform();
        tr && childRect.applyTransform(tr);
        if (!unionRect) {
            unionRect = childRect;
        }
        else {
            unionRect.union(childRect);
        }
    });
    return unionRect;
}

describe('dataZoom/slider moveHandle layout', function () {
    let chart: EChartsType;
    const width = 500;
    const height = 300;

    beforeEach(function () {
        chart = createChart({ width, height });
    });

    afterEach(function () {
        chart.dispose();
    });

    it('keeps vertical slider with right: 0 and default moveHandleSize inside container bounds', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', yAxisIndex: 0, right: 0 }],
            series: [{ type: 'line', data: [10, 20, 30] }]
        });

        const bounds = getSliderGroupBounds(chart);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 0.01);
        expect(bounds.x).toBeGreaterThanOrEqual(0);
    });

    it('respects custom moveHandleSize for default vertical slider edge gap', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', yAxisIndex: 0, moveHandleSize: 20 }],
            series: [{ type: 'line', data: [10, 20, 30] }]
        });

        const bounds = getSliderGroupBounds(chart);
        // defaultLocationEdgeGap is 15
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width - 15 + 0.01);
    });

    it('keeps vertical slider with inverse orthogonal axis inside right: 0', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'], inverse: true },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', yAxisIndex: 0, right: 0 }],
            series: [{ type: 'line', data: [10, 20, 30] }]
        });

        const bounds = getSliderGroupBounds(chart);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 0.01);
        expect(bounds.x).toBeGreaterThanOrEqual(0);
    });

    it('keeps horizontal slider with bottom: 0 inside container bounds', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', xAxisIndex: 0, bottom: 0 }],
            series: [{ type: 'line', data: [10, 20, 30] }]
        });

        const bounds = getSliderGroupBounds(chart);
        expect(bounds.y + bounds.height).toBeLessThanOrEqual(height + 0.01);
        expect(bounds.y).toBeGreaterThanOrEqual(0);
    });

    it('respects custom moveHandleSize for default horizontal slider edge gap', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', xAxisIndex: 0, moveHandleSize: 25 }],
            series: [{ type: 'line', data: [10, 20, 30] }]
        });

        const bounds = getSliderGroupBounds(chart);
        expect(bounds.y + bounds.height).toBeLessThanOrEqual(height - 15 + 0.01);
    });

    it('keeps vertical slider inside explicit width and right constraint with percentage moveHandleSize', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', yAxisIndex: 0, right: 0, width: 36, moveHandleSize: '20%' as unknown as number }],
            series: [{ type: 'line', data: [10, 20, 30] }]
        });

        const bounds = getSliderGroupBounds(chart);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 0.01);
        expect(bounds.x).toBeGreaterThanOrEqual(width - 36 - 0.5);
    });

    it('does not reserve moveHandle space when brushSelect is false', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', yAxisIndex: 0, right: 0, brushSelect: false, moveHandleSize: 20 }],
            series: [{ type: 'line', data: [10, 20, 30] }]
        });

        const bounds = getSliderGroupBounds(chart);
        // Width matches default filler size (30) when brushSelect is disabled
        expect(bounds.width).toBe(30);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 0.5);
    });

    it('clamps moveHandleSize when larger than explicit container width', function () {
        chart.setOption({
            xAxis: { type: 'category', data: ['A', 'B', 'C'] },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'slider', yAxisIndex: 0, right: 0, width: 15, moveHandleSize: 25 }],
            series: [{ type: 'line', data: [10, 20, 30] }]
        });

        const bounds = getSliderGroupBounds(chart);
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 0.5);
        expect(bounds.x).toBeGreaterThanOrEqual(width - 15 - 0.5);
    });
});
