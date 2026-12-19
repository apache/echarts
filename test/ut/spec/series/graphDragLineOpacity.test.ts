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
import type { EChartsType } from '../../../../src/echarts.all';
import type GraphSeriesModel from '../../../../src/chart/graph/GraphSeries';
import type Line from '../../../../src/chart/helper/Line';
import type ECLinePath from '../../../../src/chart/helper/LinePath';
import type { ElementEvent } from 'zrender/src/Element';

function setupGraphChart(chart: EChartsType) {
    chart.setOption({
        animation: true,
        animationDuration: 1500,
        series: [{
            type: 'graph',
            layout: 'none',
            draggable: true,
            emphasis: {
                focus: 'adjacency'
            },
            lineStyle: {
                opacity: 1
            },
            data: [
                { name: 'A', x: 0, y: 0 },
                { name: 'B', x: 100, y: 0 },
                { name: 'C', x: 0, y: 100 },
                { name: 'D', x: 100, y: 100 }
            ],
            links: [
                { source: 'A', target: 'B' },
                { source: 'C', target: 'D' }
            ]
        }]
    });

    const series = (chart as any).getModel().getSeriesByIndex(0) as GraphSeriesModel;
    const nodeData = series.getData();
    const edgeData = series.getData('edge');
    const nodeAEl = nodeData.getItemGraphicEl(0);
    const edgeABGroup = edgeData.getItemGraphicEl(0) as Line;
    const edgeCDGroup = edgeData.getItemGraphicEl(1) as Line;
    const edgeABLine = edgeABGroup.childOfName('line') as ECLinePath;
    const edgeCDLine = edgeCDGroup.childOfName('line') as ECLinePath;

    return {
        edgeData,
        nodeAEl,
        edgeABLine,
        edgeCDLine
    };
}

describe('graph drag line opacity', function () {

    it('should preserve state transition animations on unrelated edges when dragging a node', function () {
        let now = 10000;
        const getTimeSpy = jest.spyOn(Date.prototype, 'getTime').mockImplementation(() => now);
        const chart = createChart({ width: 500, height: 400 });

        try {
            const zr = chart.getZr();
            const { nodeAEl, edgeCDLine } = setupGraphChart(chart);

            // Finish initial enter animation.
            zr.animation.update();
            now += 2000;
            zr.animation.update();

            expect(edgeCDLine.style.opacity).toBe(1);

            for (let cycle = 0; cycle < 3; cycle++) {
                // Hover node A -> unrelated edge C-D blurs to reduced opacity.
                zr.trigger('mouseover', { target: nodeAEl });
                zr.animation.update();
                zr.animation.update();
                now += 500;
                zr.animation.update();

                expect(edgeCDLine.style.opacity).toBeCloseTo(0.1, 5);

                // Leave hover on node A -> edge C-D starts transitioning back to normal opacity 1.
                zr.trigger('mouseout', { target: nodeAEl });
                zr.animation.update();
                zr.animation.update();

                // Advance partially mid-transition.
                now += 100;
                zr.animation.update();

                expect(edgeCDLine.style.opacity).toBeGreaterThan(0.1);
                expect(edgeCDLine.style.opacity).toBeLessThan(1);
                expect(edgeCDLine.animators.some(a => !!a.__fromStateTransition)).toBe(true);

                // Drag node A while edge C-D is still transitioning back to normal.
                nodeAEl.x += 10;
                nodeAEl.y += 5;
                nodeAEl.trigger('drag', {} as ElementEvent);

                // State transition animator on C-D must still be running.
                expect(edgeCDLine.animators.some(a => !!a.__fromStateTransition)).toBe(true);

                // Complete the state transition animation.
                now += 500;
                zr.animation.update();

                expect(edgeCDLine.style.opacity).toBeCloseTo(1, 5);
            }
        }
        finally {
            chart.dispose();
            getTimeSpy.mockRestore();
        }
    });

    it('should stop enter animation and apply updated points when dragging during enter animation', function () {
        let now = 10000;
        const getTimeSpy = jest.spyOn(Date.prototype, 'getTime').mockImplementation(() => now);
        const chart = createChart({ width: 500, height: 400 });

        try {
            const zr = chart.getZr();
            const { edgeData, nodeAEl, edgeABLine } = setupGraphChart(chart);

            // Advance enter animation partially.
            zr.animation.update();
            now += 300;
            zr.animation.update();

            expect(edgeABLine.animators.some(a => a.scope === 'enter')).toBe(true);
            expect(edgeABLine.shape.percent).toBeGreaterThan(0);
            expect(edgeABLine.shape.percent).toBeLessThan(1);

            const prevX1 = edgeABLine.shape.x1;
            const prevY1 = edgeABLine.shape.y1;

            nodeAEl.x += 25;
            nodeAEl.y += 35;
            nodeAEl.trigger('drag', {} as ElementEvent);

            const updatedPoints = edgeData.getItemLayout(0) as number[][];

            expect(edgeABLine.animators.some(a => a.scope === 'enter')).toBe(false);
            expect(edgeABLine.shape.percent).toBe(1);
            expect(edgeABLine.shape.x1).not.toBe(prevX1);
            expect(edgeABLine.shape.y1).not.toBe(prevY1);
            expect(edgeABLine.shape.x1).toBe(updatedPoints[0][0]);
            expect(edgeABLine.shape.y1).toBe(updatedPoints[0][1]);

            // Advancing time further should keep percent at 1 and preserve dragged points.
            now += 2000;
            zr.animation.update();

            expect(edgeABLine.shape.percent).toBe(1);
            expect(edgeABLine.shape.x1).toBe(updatedPoints[0][0]);
            expect(edgeABLine.shape.y1).toBe(updatedPoints[0][1]);
        }
        finally {
            chart.dispose();
            getTimeSpy.mockRestore();
        }
    });

});
