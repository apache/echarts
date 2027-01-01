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

import { createChart, getECModel } from '../../../core/utHelper';
import { EChartsType } from '../../../../../src/echarts';
import * as graphic from '../../../../../src/util/graphic';

function getSliderZoomView(chart: EChartsType) {
    const model = getECModel(chart).getComponent('dataZoom', 0);
    return (chart as any)._componentsMap[model.__viewId];
}

describe('dataZoom/sliderBorderRadius', function () {

    it('should clip background, filler and data shadow by numeric borderRadius while preserving stacking order', function () {
        const chart = createChart({ width: 500, height: 400 });

        try {
            chart.setOption({
                animation: false,
                xAxis: {
                    type: 'category',
                    data: ['A', 'B', 'C', 'D', 'E']
                },
                yAxis: {
                    type: 'value'
                },
                dataZoom: [{
                    type: 'slider',
                    borderRadius: 10,
                    backgroundColor: 'blue',
                    fillerColor: 'red',
                    showDataShadow: true
                }],
                series: [{
                    type: 'line',
                    data: [10, 20, 30, 40, 50]
                }]
            });

            const view = getSliderZoomView(chart);
            const displayables = view._displayables;
            const size: number[] = view._size;
            const sliderGroup: graphic.Group = displayables.sliderGroup;
            const contentGroup: graphic.Group = displayables.contentGroup;

            expect(contentGroup).toBeDefined();

            const clipPath = contentGroup.getClipPath() as graphic.Rect;
            expect(clipPath).toBeInstanceOf(graphic.Rect);
            expect(clipPath.shape).toMatchObject({
                x: 0,
                y: 0,
                width: size[0],
                height: size[1],
                r: 10
            });

            const contentChildren = contentGroup.children();
            const sliderChildren = sliderGroup.children();

            const background = contentChildren.find(
                el => el instanceof graphic.Rect && el.z2 === -40
            );
            expect(background).toBeDefined();
            expect(contentChildren).toContain(displayables.filler);
            expect(displayables.dataShadowSegs.length).toBe(3);
            displayables.dataShadowSegs.forEach((seg: graphic.Group) => {
                expect(contentChildren).toContain(seg);
            });

            const frameBorder = sliderChildren.find(
                el => el instanceof graphic.Rect && el.shape.r === 10
            );
            expect(frameBorder).toBeDefined();
            expect(contentChildren).not.toContain(frameBorder);

            expect(sliderChildren).toContain(displayables.handles[0]);
            expect(sliderChildren).toContain(displayables.handles[1]);
            expect(sliderChildren).toContain(displayables.moveHandle);
            expect(contentChildren).not.toContain(displayables.handles[0]);
            expect(contentChildren).not.toContain(displayables.handles[1]);
            expect(contentChildren).not.toContain(displayables.moveHandle);

            const clickPanel = sliderChildren.find(
                el => el instanceof graphic.Rect && el.style.fill === 'transparent' && el.z2 === 0
            );
            expect(clickPanel).toBeDefined();

            const clickPanelIdx = sliderChildren.indexOf(clickPanel);
            const contentGroupIdx = sliderChildren.indexOf(contentGroup);
            const frameBorderIdx = sliderChildren.indexOf(frameBorder);
            expect(clickPanelIdx).toBeLessThan(contentGroupIdx);
            expect(contentGroupIdx).toBeLessThan(frameBorderIdx);
        }
        finally {
            chart.dispose();
        }
    });

    it('should support array borderRadius for clipPath', function () {
        const chart = createChart({ width: 500, height: 400 });

        try {
            chart.setOption({
                animation: false,
                xAxis: {
                    type: 'category',
                    data: ['A', 'B', 'C', 'D', 'E']
                },
                yAxis: {
                    type: 'value'
                },
                dataZoom: [{
                    type: 'slider',
                    borderRadius: [10, 4, 10, 4]
                }],
                series: [{
                    type: 'bar',
                    data: [10, 20, 30, 40, 50]
                }]
            });

            const view = getSliderZoomView(chart);
            const clipPath = view._displayables.contentGroup.getClipPath() as graphic.Rect;
            expect(clipPath).toBeInstanceOf(graphic.Rect);
            expect(clipPath.shape.r).toEqual([10, 4, 10, 4]);
        }
        finally {
            chart.dispose();
        }
    });

    it('should not set clipPath when borderRadius is 0 or all zeros', function () {
        const cases: (number | number[])[] = [0, [0, 0, 0, 0]];

        cases.forEach(borderRadius => {
            const chart = createChart({ width: 500, height: 400 });

            try {
                chart.setOption({
                    animation: false,
                    xAxis: {
                        type: 'category',
                        data: ['A', 'B', 'C', 'D', 'E']
                    },
                    yAxis: {
                        type: 'value'
                    },
                    dataZoom: [{
                        type: 'slider',
                        borderRadius
                    }],
                    series: [{
                        type: 'line',
                        data: [10, 20, 30, 40, 50]
                    }]
                });

                const view = getSliderZoomView(chart);
                expect(view._displayables.contentGroup.getClipPath()).toBeFalsy();
            }
            finally {
                chart.dispose();
            }
        });
    });

    it('should emit rounded clipPath in SVG output only when borderRadius is positive', function () {
        let svgWithRadius: string;
        const chartWithRadius = createChart({
            width: 500,
            height: 400,
            opts: { renderer: 'svg' }
        });

        try {
            chartWithRadius.setOption({
                animation: false,
                xAxis: {
                    type: 'category',
                    data: ['A', 'B', 'C', 'D', 'E']
                },
                yAxis: {
                    type: 'value'
                },
                dataZoom: [{
                    type: 'slider',
                    borderRadius: 10,
                    backgroundColor: 'blue',
                    fillerColor: 'red',
                    showDataShadow: false
                }],
                series: [{
                    type: 'line',
                    data: [10, 20, 30, 40, 50]
                }]
            });

            svgWithRadius = chartWithRadius.renderToSVGString();
            expect(svgWithRadius).toContain('<clipPath');
            expect(svgWithRadius).toMatch(/<clipPath[^>]*>[\s\S]*A10 10[\s\S]*<\/clipPath>/);
        }
        finally {
            chartWithRadius.dispose();
        }

        const chartWithoutRadius = createChart({
            width: 500,
            height: 400,
            opts: { renderer: 'svg' }
        });

        try {
            chartWithoutRadius.setOption({
                animation: false,
                xAxis: {
                    type: 'category',
                    data: ['A', 'B', 'C', 'D', 'E']
                },
                yAxis: {
                    type: 'value'
                },
                dataZoom: [{
                    type: 'slider',
                    borderRadius: 0,
                    backgroundColor: 'blue',
                    fillerColor: 'red',
                    showDataShadow: false
                }],
                series: [{
                    type: 'line',
                    data: [10, 20, 30, 40, 50]
                }]
            });

            const svgWithoutRadius = chartWithoutRadius.renderToSVGString();
            const withRadiusClipCount = (svgWithRadius.match(/<clipPath\b/g) || []).length;
            const withoutRadiusClipCount = (svgWithoutRadius.match(/<clipPath\b/g) || []).length;
            expect(withRadiusClipCount).toBe(withoutRadiusClipCount + 1);
            expect(svgWithoutRadius).not.toMatch(/<clipPath[^>]*>[\s\S]*A10 10[\s\S]*<\/clipPath>/);
        }
        finally {
            chartWithoutRadius.dispose();
        }
    });

});
