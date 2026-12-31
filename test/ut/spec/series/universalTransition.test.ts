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
import { EChartsOption } from '../../../../src/export/option';
import Rect from 'zrender/src/graphic/shape/Rect';
import { isMorphing, isCombineMorphing } from 'zrender/src/tool/morphPath';

function finishAllAnimations(chart: ReturnType<typeof createChart>) {
    const zr = chart.getZr();
    const animation = zr.animation as any;
    // First update initializes clip startTime; second advances past duration so done() fires.
    animation.update();
    animation._pausedTime -= 10000;
    animation.update();
    zr.flush();
}

function getBarRects(chart: ReturnType<typeof createChart>) {
    const series = (chart as any).getModel().getSeriesByIndex(0);
    const data = series.getData();
    const rects: Array<{
        name: string;
        shape: Rect['shape'];
        boundingRect: ReturnType<Rect['getBoundingRect']>;
    }> = [];
    for (let i = 0; i < data.count(); i++) {
        const el = data.getItemGraphicEl(i) as Rect;
        rects.push({
            name: data.getName(i),
            shape: { ...el.shape },
            boundingRect: el.getBoundingRect().clone()
        });
    }
    return rects;
}

function expectBarRectsClose(
    actual: ReturnType<typeof getBarRects>,
    expected: ReturnType<typeof getBarRects>
) {
    expect(actual.length).toBe(expected.length);
    for (let i = 0; i < expected.length; i++) {
        expect(actual[i].name).toBe(expected[i].name);
        expect(actual[i].shape.x).toBeCloseTo(expected[i].shape.x, 3);
        expect(actual[i].shape.y).toBeCloseTo(expected[i].shape.y, 3);
        expect(actual[i].shape.width).toBeCloseTo(expected[i].shape.width, 3);
        expect(actual[i].shape.height).toBeCloseTo(expected[i].shape.height, 3);
        expect(actual[i].boundingRect.x).toBeCloseTo(expected[i].boundingRect.x, 3);
        expect(actual[i].boundingRect.y).toBeCloseTo(expected[i].boundingRect.y, 3);
        expect(actual[i].boundingRect.width).toBeCloseTo(expected[i].boundingRect.width, 3);
        expect(actual[i].boundingRect.height).toBeCloseTo(expected[i].boundingRect.height, 3);
    }
}

function createDrilldownOptions(
    divideShape: 'clone' | 'split',
    animation: boolean
) {
    const parentOption: EChartsOption = {
        animation,
        xAxis: { type: 'category' },
        yAxis: {},
        dataset: [{
            source: [
                ['value', 'groupId'],
                [5, 'animals'],
                [2, 'fruits'],
                [4, 'cars']
            ]
        }],
        animationDurationUpdate: 500,
        series: {
            type: 'bar',
            id: 'sales',
            encode: { x: 1, y: 0, itemGroupId: 'groupId' },
            colorBy: 'data',
            universalTransition: {
                enabled: true,
                divideShape
            }
        }
    };

    const drillDataset = [{
        source: [
            ['groupId', 'value', 'dataGroupId'],
            ['Cats', 4, 'animals'],
            ['Dogs', 2, 'animals'],
            ['Cows', 1, 'animals'],
            ['Sheep', 2, 'animals'],
            ['Pigs', 1, 'animals'],
            ['Apples', 4, 'fruits'],
            ['Oranges', 2, 'fruits'],
            ['Toyota', 4, 'cars'],
            ['Opel', 2, 'cars'],
            ['cars', 44, 'cars'],
            ['Volkswagen', 2, 'cars']
        ]
    }, {
        transform: {
            type: 'filter',
            config: { dimension: 'dataGroupId', '=': 'cars' }
        }
    }];

    const childOption: EChartsOption = {
        animation,
        xAxis: { type: 'category' },
        yAxis: {},
        dataset: drillDataset,
        animationDurationUpdate: 500,
        series: {
            type: 'bar',
            id: 'sales',
            datasetIndex: 1,
            encode: { x: 0, y: 1, itemGroupId: 'dataGroupId' },
            colorBy: 'data',
            universalTransition: {
                enabled: true,
                divideShape
            }
        }
    };

    return { parentOption, childOption };
}

describe('universalTransition', function () {

    it('should morph all children and restore parent bar position on dataset drilldown with duplicate name (clone)', function () {
        const { parentOption, childOption } = createDrilldownOptions('clone', true);
        const refParentChart = createChart({ width: 500, height: 400 });
        const refChildChart = createChart({ width: 500, height: 400 });
        const chart = createChart({ width: 500, height: 400 });

        try {
            refParentChart.setOption(parentOption);
            finishAllAnimations(refParentChart);
            const expectedParent = getBarRects(refParentChart);

            refChildChart.setOption(childOption);
            finishAllAnimations(refChildChart);
            const expectedChild = getBarRects(refChildChart);

            // Step 1: render parent level
            chart.setOption(parentOption);
            finishAllAnimations(chart);

            // Step 2: drill down to 'cars' (child row also named 'cars')
            chart.setOption(childOption);
            const drillData = (chart as any).getModel().getSeriesByIndex(0).getData();
            expect(drillData.count()).toBe(4);
            for (let i = 0; i < drillData.count(); i++) {
                const el = drillData.getItemGraphicEl(i) as Rect;
                expect(isMorphing(el)).toBe(true);
            }
            finishAllAnimations(chart);
            expectBarRectsClose(getBarRects(chart), expectedChild);

            // Step 3: return to parent level via setOption(parentOption, true)
            chart.setOption(parentOption, true);
            const backData = (chart as any).getModel().getSeriesByIndex(0).getData();
            const backCarsEl = backData.getItemGraphicEl(2) as any;
            expect(isCombineMorphing(backCarsEl)).toBe(true);
            // All 4 child bars (including child 'cars') should combine-morph into parent 'cars'
            expect(backCarsEl.childrenRef().length).toBe(4);

            finishAllAnimations(chart);
            expectBarRectsClose(getBarRects(chart), expectedParent);
        }
        finally {
            chart.dispose();
            refParentChart.dispose();
            refChildChart.dispose();
        }
    });

    it('should morph all children and restore parent bar position on dataset drilldown with duplicate name (split)', function () {
        const { parentOption, childOption } = createDrilldownOptions('split', true);
        const refParentChart = createChart({ width: 500, height: 400 });
        const refChildChart = createChart({ width: 500, height: 400 });
        const chart = createChart({ width: 500, height: 400 });

        try {
            refParentChart.setOption(parentOption);
            finishAllAnimations(refParentChart);
            const expectedParent = getBarRects(refParentChart);

            refChildChart.setOption(childOption);
            finishAllAnimations(refChildChart);
            const expectedChild = getBarRects(refChildChart);

            chart.setOption(parentOption);
            finishAllAnimations(chart);

            chart.setOption(childOption);
            const drillData = (chart as any).getModel().getSeriesByIndex(0).getData();
            for (let i = 0; i < drillData.count(); i++) {
                expect(isMorphing(drillData.getItemGraphicEl(i))).toBe(true);
            }
            finishAllAnimations(chart);
            expectBarRectsClose(getBarRects(chart), expectedChild);

            chart.setOption(parentOption, true);
            const backData = (chart as any).getModel().getSeriesByIndex(0).getData();
            const backCarsEl = backData.getItemGraphicEl(2) as any;
            expect(isCombineMorphing(backCarsEl)).toBe(true);
            expect(backCarsEl.childrenRef().length).toBe(4);

            finishAllAnimations(chart);
            expectBarRectsClose(getBarRects(chart), expectedParent);
        }
        finally {
            chart.dispose();
            refParentChart.dispose();
            refChildChart.dispose();
        }
    });

    it('should update bar positions correctly when animation is disabled', function () {
        const { parentOption, childOption } = createDrilldownOptions('clone', false);
        const refParentChart = createChart({ width: 500, height: 400 });
        const refChildChart = createChart({ width: 500, height: 400 });
        const chart = createChart({ width: 500, height: 400 });

        try {
            refParentChart.setOption(parentOption);
            refParentChart.getZr().flush();
            const expectedParent = getBarRects(refParentChart);

            refChildChart.setOption(childOption);
            refChildChart.getZr().flush();
            const expectedChild = getBarRects(refChildChart);

            chart.setOption(parentOption);
            chart.getZr().flush();

            chart.setOption(childOption);
            chart.getZr().flush();
            expectBarRectsClose(getBarRects(chart), expectedChild);

            chart.setOption(parentOption, true);
            chart.getZr().flush();
            expectBarRectsClose(getBarRects(chart), expectedParent);
        }
        finally {
            chart.dispose();
            refParentChart.dispose();
            refChildChart.dispose();
        }
    });

    it('should support multi-level drilldown with itemGroupId and itemChildGroupId', function () {
        const level0: EChartsOption = {
            xAxis: { type: 'category' },
            yAxis: {},
            animationDurationUpdate: 500,
            series: {
                type: 'bar',
                id: 'multi',
                data: [
                    { value: 10, name: 'Animals', groupId: 'creatures', childGroupId: 'animals' },
                    { value: 6, name: 'Plants', groupId: 'creatures', childGroupId: 'plants' }
                ],
                universalTransition: {
                    enabled: true,
                    divideShape: 'clone'
                }
            }
        };

        const level1: EChartsOption = {
            xAxis: { type: 'category' },
            yAxis: {},
            animationDurationUpdate: 500,
            series: {
                type: 'bar',
                id: 'multi',
                data: [
                    { value: 4, name: 'Cats', groupId: 'animals', childGroupId: 'cats' },
                    { value: 6, name: 'Dogs', groupId: 'animals', childGroupId: 'dogs' }
                ],
                universalTransition: {
                    enabled: true,
                    divideShape: 'clone'
                }
            }
        };

        const level2: EChartsOption = {
            xAxis: { type: 'category' },
            yAxis: {},
            animationDurationUpdate: 500,
            series: {
                type: 'bar',
                id: 'multi',
                data: [
                    { value: 2, name: 'Husky', groupId: 'dogs' },
                    { value: 4, name: 'Poodle', groupId: 'dogs' }
                ],
                universalTransition: {
                    enabled: true,
                    divideShape: 'clone'
                }
            }
        };

        const refLevel0 = createChart({ width: 500, height: 400 });
        const refLevel1 = createChart({ width: 500, height: 400 });
        const refLevel2 = createChart({ width: 500, height: 400 });
        const chart = createChart({ width: 500, height: 400 });

        try {
            refLevel0.setOption(level0);
            finishAllAnimations(refLevel0);
            refLevel1.setOption(level1);
            finishAllAnimations(refLevel1);
            refLevel2.setOption(level2);
            finishAllAnimations(refLevel2);

            chart.setOption(level0);
            finishAllAnimations(chart);

            // Level 0 -> Level 1 (P2C)
            chart.setOption(level1, true);
            const l1Data = (chart as any).getModel().getSeriesByIndex(0).getData();
            expect(isMorphing(l1Data.getItemGraphicEl(0))).toBe(true);
            expect(isMorphing(l1Data.getItemGraphicEl(1))).toBe(true);
            finishAllAnimations(chart);
            expectBarRectsClose(getBarRects(chart), getBarRects(refLevel1));

            // Level 1 -> Level 2 (P2C)
            chart.setOption(level2, true);
            const l2Data = (chart as any).getModel().getSeriesByIndex(0).getData();
            expect(isMorphing(l2Data.getItemGraphicEl(0))).toBe(true);
            expect(isMorphing(l2Data.getItemGraphicEl(1))).toBe(true);
            finishAllAnimations(chart);
            expectBarRectsClose(getBarRects(chart), getBarRects(refLevel2));

            // Level 2 -> Level 1 (C2P)
            chart.setOption(level1, true);
            const backL1Data = (chart as any).getModel().getSeriesByIndex(0).getData();
            expect(isCombineMorphing(backL1Data.getItemGraphicEl(1))).toBe(true);
            finishAllAnimations(chart);
            expectBarRectsClose(getBarRects(chart), getBarRects(refLevel1));

            // Level 1 -> Level 0 (C2P)
            chart.setOption(level0, true);
            const backL0Data = (chart as any).getModel().getSeriesByIndex(0).getData();
            expect(isCombineMorphing(backL0Data.getItemGraphicEl(0))).toBe(true);
            finishAllAnimations(chart);
            expectBarRectsClose(getBarRects(chart), getBarRects(refLevel0));
        }
        finally {
            chart.dispose();
            refLevel0.dispose();
            refLevel1.dispose();
            refLevel2.dispose();
        }
    });

});
