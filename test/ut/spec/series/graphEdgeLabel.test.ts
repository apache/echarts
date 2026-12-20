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
import { createChart, getECModel } from '../../core/utHelper';

function getCenter(el: Element): number[] {
    const rect = el.getBoundingRect();
    return el.transformCoordToGlobal(rect.x + rect.width / 2, rect.y + rect.height / 2);
}

describe('graph edge labels', function () {
    let chart: ReturnType<typeof createChart>;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('keeps a dragged label in place when an endpoint moves', function () {
        chart.setOption({
            animation: false,
            series: {
                type: 'graph',
                layout: 'none',
                draggable: true,
                emphasis: { disabled: true },
                labelLayout: { draggable: true },
                edgeLabel: { show: true, position: 'insideMiddle', formatter: 'Edge' },
                data: [
                    { x: 50, y: 80 },
                    { x: 250, y: 80 },
                    { x: 150, y: 240 }
                ],
                links: [
                    { source: 0, target: 1 },
                    { source: 1, target: 2 }
                ]
            }
        });

        const zr = chart.getZr();
        zr.refreshImmediately();

        const series = getECModel(chart).getSeriesByIndex(0);
        const edges = series.getData('edge');
        const draggedLabel = edges.getItemGraphicEl(0).getTextContent();
        const untouchedLabel = edges.getItemGraphicEl(1).getTextContent();
        const [labelX, labelY] = getCenter(draggedLabel);
        const initialRotation = draggedLabel.rotation;
        const [untouchedX, untouchedY] = getCenter(untouchedLabel);

        function drag(x: number, y: number, dx: number, dy: number) {
            zr.handler.dispatch('mousedown', { zrX: x, zrY: y });
            zr.handler.dispatch('mousemove', { zrX: x + dx, zrY: y + dy });
            zr.refreshImmediately();
            zr.handler.dispatch('mouseup', { zrX: x + dx, zrY: y + dy });
            zr.refreshImmediately();
        }

        drag(labelX, labelY, 25, 35);
        const [droppedX, droppedY] = getCenter(draggedLabel);
        expect(droppedX).toBeCloseTo(labelX + 25);
        expect(droppedY).toBeCloseTo(labelY + 35);

        const [nodeX, nodeY] = getCenter(series.getData().getItemGraphicEl(1));
        drag(nodeX, nodeY, 0, 50);

        const [updatedX, updatedY] = getCenter(draggedLabel);
        expect(updatedX).toBeCloseTo(droppedX);
        expect(updatedY).toBeCloseTo(droppedY);
        expect(draggedLabel.rotation).not.toBeCloseTo(initialRotation);
        expect(getCenter(untouchedLabel)).not.toEqual([untouchedX, untouchedY]);
    });
});
