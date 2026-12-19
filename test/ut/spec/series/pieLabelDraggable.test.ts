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

import { createChart, getGraphicElements } from '../../core/utHelper';
import { EChartsType } from '../../../../src/echarts.all';
import ZRText from 'zrender/src/graphic/Text';


function getPieLabels(chart: EChartsType): ZRText[] {
    const labels: ZRText[] = [];
    const els = getGraphicElements(chart, 'series', 0);
    for (let i = 0; i < els.length; i++) {
        const textContent = els[i].getTextContent();
        if (textContent) {
            labels.push(textContent);
        }
    }
    return labels;
}

const PIE_DATA = [
    { value: 1048, name: 'Search Engine' },
    { value: 735, name: 'Direct' },
    { value: 580, name: 'Email' }
];

describe('pie labelLayout draggable reset', function () {

    it('should reset draggable and cursor when labelLayout draggable is disabled or cleared', function () {
        const chart = createChart({ width: 500, height: 400 });

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'pie',
                    radius: '50%',
                    data: PIE_DATA
                }]
            });

            const initialLabels = getPieLabels(chart);
            expect(initialLabels.length).toBe(PIE_DATA.length);
            const originalCursor = initialLabels[0].cursor;
            expect(originalCursor).not.toBe('move');
            initialLabels.forEach(label => {
                expect(label.draggable).toBe(false);
                expect(label.cursor).toBe(originalCursor);
            });

            // Case 1: Enable draggable via labelLayout callback, then disable via setOption.
            chart.setOption({
                series: [{
                    labelLayout: () => ({ draggable: true })
                }]
            });

            let labels = getPieLabels(chart);
            expect(labels.length).toBe(PIE_DATA.length);
            labels.forEach(label => {
                expect(label.draggable).toBe(true);
                expect(label.cursor).toBe('move');
            });

            chart.setOption({
                series: [{
                    labelLayout: () => ({ draggable: false })
                }]
            });

            labels = getPieLabels(chart);
            expect(labels.length).toBe(PIE_DATA.length);
            labels.forEach(label => {
                expect(label.draggable).toBe(false);
                expect(label.cursor).toBe(originalCursor);
            });

            // Case 2: Re-enable draggable, then clear labelLayout completely with {}.
            chart.setOption({
                series: [{
                    labelLayout: () => ({ draggable: true })
                }]
            });

            labels = getPieLabels(chart);
            labels.forEach(label => {
                expect(label.draggable).toBe(true);
                expect(label.cursor).toBe('move');
            });

            chart.setOption({
                series: [{
                    labelLayout: {}
                }]
            });

            labels = getPieLabels(chart);
            expect(labels.length).toBe(PIE_DATA.length);
            labels.forEach(label => {
                expect(label.draggable).toBe(false);
                expect(label.cursor).toBe(originalCursor);
            });
        }
        finally {
            chart.dispose();
        }
    });

    it('should reset draggable and cursor on partial updateLabelLayout when draggable becomes false', function () {
        const chart = createChart({ width: 500, height: 400 });

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'pie',
                    radius: '50%',
                    data: PIE_DATA
                }]
            });

            const originalCursor = getPieLabels(chart)[0].cursor;
            expect(originalCursor).not.toBe('move');

            let isDraggable = true;
            chart.setOption({
                series: [{
                    labelLayout: () => ({ draggable: isDraggable })
                }]
            });

            let labels = getPieLabels(chart);
            expect(labels.length).toBe(PIE_DATA.length);
            labels.forEach(label => {
                expect(label.draggable).toBe(true);
                expect(label.cursor).toBe('move');
            });

            // Case 3: Toggle flag and run partial updateLabelLayout (no series:beforeupdate).
            isDraggable = false;
            (chart as any)._api.updateLabelLayout();

            labels = getPieLabels(chart);
            expect(labels.length).toBe(PIE_DATA.length);
            labels.forEach(label => {
                expect(label.draggable).toBe(false);
                expect(label.cursor).toBe(originalCursor);
            });
        }
        finally {
            chart.dispose();
        }
    });

});
