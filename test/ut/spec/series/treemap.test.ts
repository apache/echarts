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

import { createChart, getECModel } from '../../core/utHelper';
import Displayable from 'zrender/src/graphic/Displayable';
import ZRText from 'zrender/src/graphic/Text';
import TreemapSeriesModel from '@/src/chart/treemap/TreemapSeries';
import { EChartsType } from '@/src/echarts.all';

function findRectByLabel(chart: EChartsType, text: string): Displayable {
    const list = chart.getZr().storage.getDisplayList();
    for (let i = 0; i < list.length; i++) {
        const el = list[i] as Displayable;
        const textEl = el.getTextContent && el.getTextContent();
        if (textEl && textEl.style.text === text) {
            return el;
        }
    }
    return null;
}

describe('treemap leaving label opacity', function () {
    let now = 1000;
    let timeSpy: jest.SpyInstance;

    beforeEach(function () {
        now = 1000;
        timeSpy = jest.spyOn(Date.prototype, 'getTime').mockImplementation(() => now);
    });

    afterEach(function () {
        timeSpy.mockRestore();
    });

    it('fades out labels of leaving leaf and parent nodes on drillDown', function () {
        const chart = createChart({width: 500, height: 400});
        try {
            chart.setOption({
                series: [{
                    type: 'treemap',
                    animationDurationUpdate: 1000,
                    animationEasing: 'linear',
                    upperLabel: { show: true, height: 20 },
                    data: [
                        {
                            name: 'Fruits',
                            children: [
                                { name: 'Apple', value: 6 },
                                { name: 'Banana', value: 4 }
                            ]
                        },
                        {
                            name: 'Vegetables',
                            children: [
                                { name: 'Carrot', value: 5 },
                                { name: 'Potato', value: 4 }
                            ]
                        }
                    ]
                }]
            });

            const zr = chart.getZr();
            zr.animation.update();
            now += 1000;
            zr.animation.update();
            zr.flush();

            const carrotRect = findRectByLabel(chart, 'Carrot');
            const vegetablesRect = findRectByLabel(chart, 'Vegetables');
            expect(carrotRect).toBeTruthy();
            expect(vegetablesRect).toBeTruthy();

            const carrotLabel = carrotRect.getTextContent() as ZRText;
            const vegetablesLabel = vegetablesRect.getTextContent() as ZRText;

            chart.dispatchAction({
                type: 'treemapRootToNode',
                targetNode: 'Fruits'
            });

            zr.animation.update();
            now += 500;
            zr.animation.update();

            expect(carrotRect.style.opacity).toBeCloseTo(0.5, 2);
            expect(carrotLabel.style.opacity).toBeCloseTo(0.5, 2);
            expect((carrotLabel.childrenRef()[0] as Displayable).style.opacity).toBeCloseTo(0.5, 2);

            expect(vegetablesRect.style.opacity).toBeCloseTo(0.5, 2);
            expect(vegetablesLabel.style.opacity).toBeCloseTo(0.5, 2);
            expect((vegetablesLabel.childrenRef()[0] as Displayable).style.opacity).toBeCloseTo(0.5, 2);

            now += 500;
            zr.animation.update();

            expect(carrotLabel.style.opacity).toBe(0);
            expect(carrotRect.parent).toBeFalsy();
            expect(vegetablesLabel.style.opacity).toBe(0);
            expect(vegetablesRect.parent).toBeFalsy();
        }
        finally {
            chart.dispose();
        }
    });

    it('fades out labels of leaving nodes on rollUp', function () {
        const chart = createChart({width: 500, height: 400});
        try {
            chart.setOption({
                series: [{
                    type: 'treemap',
                    leafDepth: 1,
                    animationDurationUpdate: 1000,
                    animationEasing: 'linear',
                    data: [
                        {
                            name: 'Fruits',
                            children: [
                                { name: 'Apple', value: 6 },
                                { name: 'Banana', value: 4 }
                            ]
                        },
                        {
                            name: 'Vegetables',
                            children: [
                                { name: 'Carrot', value: 5 },
                                { name: 'Potato', value: 4 }
                            ]
                        }
                    ]
                }]
            });

            const zr = chart.getZr();
            zr.animation.update();
            now += 1000;
            zr.animation.update();
            zr.flush();

            chart.dispatchAction({
                type: 'treemapRootToNode',
                targetNode: 'Fruits'
            });
            zr.animation.update();
            now += 1000;
            zr.animation.update();
            zr.flush();

            const appleRect = findRectByLabel(chart, 'Apple');
            expect(appleRect).toBeTruthy();
            const appleLabel = appleRect.getTextContent() as ZRText;

            const seriesModel = getECModel(chart).getSeriesByIndex(0) as TreemapSeriesModel;
            const rootNode = seriesModel.getData().tree.root;

            chart.dispatchAction({
                type: 'treemapRootToNode',
                targetNode: rootNode
            });

            zr.animation.update();
            now += 500;
            zr.animation.update();

            expect(appleRect.style.opacity).toBeCloseTo(0.5, 2);
            expect(appleLabel.style.opacity).toBeCloseTo(0.5, 2);
            expect((appleLabel.childrenRef()[0] as Displayable).style.opacity).toBeCloseTo(0.5, 2);

            now += 500;
            zr.animation.update();

            expect(appleLabel.style.opacity).toBe(0);
            expect(appleRect.parent).toBeFalsy();
        }
        finally {
            chart.dispose();
        }
    });
});
