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

import { createChart, getECModel, getViewGroup } from '../../core/utHelper';
import { EChartsType } from '@/src/echarts';
import Element from 'zrender/src/Element';
import Text from 'zrender/src/graphic/Text';

function flushAnimations(chart: EChartsType): void {
    const displayList = chart.getZr().storage.getDisplayList(true);
    for (let i = 0; i < displayList.length; i++) {
        displayList[i].stopAnimation(null, true);
    }

    // Labels attached as text content are not always in the cached display list.
    const group = getViewGroup(chart, 'series', 0);
    if (group) {
        group.traverse(function (el: Element) {
            el.stopAnimation(null, true);
            const textEl = el.getTextContent();
            if (textEl) {
                textEl.stopAnimation(null, true);
            }
            const guideLine = el.getTextGuideLine();
            if (guideLine) {
                guideLine.stopAnimation(null, true);
            }
        });
    }
}

function getFunnelLabels(chart: EChartsType): Text[] {
    const group = getViewGroup(chart, 'series', 0);
    const labels: Text[] = [];
    if (group) {
        group.traverse(function (el: Element) {
            const textEl = el.getTextContent();
            if (textEl) {
                labels.push(textEl as Text);
            }
        });
    }
    return labels;
}

function isZeroOrUndefined(value: number): boolean {
    return value === 0 || value === undefined;
}

const DATA = [
    { name: 'A', value: 100 },
    { name: 'B', value: 80 },
    { name: 'C', value: 60 },
    { name: 'D', value: 40 }
];

describe('funnel label layout on legend toggle', function () {

    it('positions labels via transform after legend unselect with custom labelLayout', function () {
        const chart = createChart({ width: 500, height: 400 });
        const expectedLayout: { [name: string]: { x: number, y: number } } = {};

        try {
            chart.setOption({
                animation: true,
                animationDurationUpdate: 200,
                legend: {
                    data: ['A', 'B', 'C', 'D']
                },
                series: [{
                    type: 'funnel',
                    name: 'Funnel',
                    left: 40,
                    top: 40,
                    bottom: 40,
                    width: '50%',
                    label: {
                        show: true,
                        position: 'right'
                    },
                    labelLine: {
                        show: true
                    },
                    data: DATA,
                    labelLayout: function (params: any) {
                        const x = params.rect.x + 20;
                        const y = params.rect.y + params.rect.height / 2;
                        if (params.text != null) {
                            expectedLayout[params.text] = { x: x, y: y };
                        }
                        return {
                            x: x,
                            y: y,
                            verticalAlign: 'middle' as const,
                            align: 'left' as const
                        };
                    }
                }]
            });

            flushAnimations(chart);
            chart.dispatchAction({ type: 'legendUnSelect', name: 'A' });
            flushAnimations(chart);

            const labels = getFunnelLabels(chart);
            expect(labels.length).toEqual(3);

            const remainingNames: string[] = [];
            for (let i = 0; i < labels.length; i++) {
                const label = labels[i];
                const name = label.style.text as string;
                remainingNames.push(name);

                const expected = expectedLayout[name];
                expect(expected).toBeDefined();

                expect(isZeroOrUndefined(label.style.x)).toBe(true);
                expect(isZeroOrUndefined(label.style.y)).toBe(true);
                expect(label.x).toBeCloseTo(expected.x, 5);
                expect(label.y).toBeCloseTo(expected.y, 5);
            }
            expect(remainingNames.sort()).toEqual(['B', 'C', 'D']);
        }
        finally {
            chart.dispose();
        }
    });

    (['inside', 'right'] as const).forEach(function (position) {
        it('keeps normal ' + position + ' label positions on legend toggle', function () {
            const chart = createChart({ width: 500, height: 400 });

            try {
                chart.setOption({
                    animation: true,
                    animationDurationUpdate: 200,
                    legend: {
                        data: ['A', 'B', 'C', 'D']
                    },
                    series: [{
                        type: 'funnel',
                        name: 'Funnel',
                        left: 40,
                        top: 40,
                        bottom: 40,
                        width: '50%',
                        label: {
                            show: true,
                            position: position
                        },
                        labelLine: {
                            show: true
                        },
                        data: DATA
                    }]
                });

                flushAnimations(chart);
                assertLabelsMatchLayout(chart);

                chart.dispatchAction({ type: 'legendUnSelect', name: 'A' });
                flushAnimations(chart);
                assertLabelsMatchLayout(chart);
            }
            finally {
                chart.dispose();
            }
        });
    });

});

function assertLabelsMatchLayout(chart: EChartsType): void {
    const seriesModel = getECModel(chart).getSeriesByIndex(0);
    const data = seriesModel.getData();
    const labels = getFunnelLabels(chart);

    expect(labels.length).toEqual(data.count());

    const labelByName: { [name: string]: Text } = {};
    for (let i = 0; i < labels.length; i++) {
        const label = labels[i];
        labelByName[label.style.text as string] = label;
    }

    for (let idx = 0; idx < data.count(); idx++) {
        const name = data.getName(idx);
        const label = labelByName[name];
        expect(label).toBeDefined();

        const layout = data.getItemLayout(idx);
        expect(label.x).toBeCloseTo(layout.label.x, 5);
        expect(label.y).toBeCloseTo(layout.label.y, 5);
    }
}
