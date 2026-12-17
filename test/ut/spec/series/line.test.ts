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
import { EChartsType } from '@/src/echarts';


describe('line', function () {

    function makeOption(step: 'end' | false) {
        return {
            animation: false,
            xAxis: { type: 'value' },
            yAxis: { type: 'value' },
            series: [{
                type: 'line',
                name: 'A',
                step,
                data: [[0, 1], [1, 3], [2, 2]],
                endLabel: { show: true, formatter: '{a}' }
            }]
        };
    }

    function getLineView(chart: EChartsType) {
        const seriesModel = (chart as any).getModel().getSeriesByIndex(0);
        return (chart as any).getViewOfSeriesModel(seriesModel);
    }

    function expectEndLabelAttached(chart: EChartsType) {
        const view = getLineView(chart);
        const endLabel = view._endLabel;
        expect(!!endLabel).toBe(true);
        // Compare by identity to avoid jest deep-printing graphic elements.
        expect(view._polyline.getTextContent() === endLabel).toBe(true);
        expect(endLabel.style.text).toBe('A');
    }

    // See #21833
    it('should keep endLabel when step is changed by setOption', function () {
        const chart = createChart({width: 400, height: 300});

        try {
            chart.setOption(makeOption('end'));
            expectEndLabelAttached(chart);

            chart.setOption(makeOption(false), { notMerge: true });
            expectEndLabelAttached(chart);

            chart.setOption(makeOption('end'));
            expectEndLabelAttached(chart);
        }
        finally {
            chart.dispose();
        }
    });

    // See #21833: recreated end labels must still take part in label layout.
    it('should keep overlapping endLabels laid out when step changes by setOption', function () {
        const chart = createChart({width: 400, height: 300});
        const names = ['A', 'B', 'C'];

        function makeMultiOption(step: 'start' | 'middle' | 'end' | false) {
            return {
                animation: false,
                xAxis: { type: 'value' },
                yAxis: { type: 'value' },
                series: names.map(name => ({
                    type: 'line',
                    name,
                    step,
                    // Same last point, so the end labels start on top of each other.
                    data: [[0, 1], [1, 3], [2, 2]],
                    endLabel: { show: true, formatter: '{a}' },
                    labelLayout: { moveOverlap: 'shiftY' }
                }))
            };
        }

        function checkAll(views: any[]) {
            const rects = names.map((name, idx) => {
                const seriesModel = (chart as any).getModel().getSeriesByIndex(idx);
                const view = (chart as any).getViewOfSeriesModel(seriesModel);
                // The same series views are reused across the updates.
                expect(view === views[idx]).toBe(true);
                const endLabel = view._endLabel;
                expect(!!endLabel).toBe(true);
                expect(view._polyline.getTextContent() === endLabel).toBe(true);
                expect(endLabel.style.text).toBe(name);
                const rect = endLabel.getBoundingRect().clone();
                rect.applyTransform(endLabel.getComputedTransform());
                return rect;
            });
            for (let i = 0; i < rects.length; i++) {
                for (let j = i + 1; j < rects.length; j++) {
                    // shiftY stacks labels edge to edge, which BoundingRect#intersect
                    // counts as touching, so compare the vertical extents strictly.
                    const a = rects[i];
                    const b = rects[j];
                    expect(a.y + a.height <= b.y || b.y + b.height <= a.y).toBe(true);
                }
            }
        }

        try {
            chart.setOption(makeMultiOption('end'));
            const views = names.map((name, idx) => (chart as any).getViewOfSeriesModel(
                (chart as any).getModel().getSeriesByIndex(idx)
            ));
            checkAll(views);

            const steps: ('start' | 'middle' | false)[] = [false, 'middle', 'start', false];
            for (const step of steps) {
                chart.setOption(makeMultiOption(step));
                checkAll(views);
            }
        }
        finally {
            chart.dispose();
        }
    });

});
