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

import { EChartsType } from '@/src/echarts';
import { createChart, getECModel, getViewGroup } from '../../core/utHelper';
import { ZRColor } from '@/src/util/types';
import { CustomSeriesRenderItemAPI, CustomSeriesRenderItemParams } from '@/src/chart/custom/CustomSeries';
import { Path, extendPath, extendShape, registerShape } from '@/src/util/graphic';
import { applyLeaveTransition } from '@/src/animation/customGraphicTransition';


describe('custom_series', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });


    it('visual_palette', function () {
        const colors = ['#111111', '#222222', '#333333'];
        const resultPaletteColors: ZRColor[] = [];

        function renderItem(params: CustomSeriesRenderItemParams, api: CustomSeriesRenderItemAPI) {
            const color = api.visual('color');
            resultPaletteColors.push(color);
            return {
                type: 'circle'
            };
        }

        chart.setOption({
            color: colors,
            xAxis: { data: ['a'] },
            yAxis: {},
            series: [{
                type: 'custom',
                renderItem: renderItem,
                data: [11]
            }, {
                type: 'custom',
                renderItem: renderItem,
                data: [22]
            }, {
                type: 'custom',
                renderItem: renderItem,
                data: [33]
            }]
        }, true);

        expect(resultPaletteColors).toEqual(colors);
    });

    it('should pass user defined data to event handlers', async () => {
        const data = [
            [10, 16],
            [20, 18],
            [30, 26],
            [40, 32],
            [50, 56],
          ];
        const option = {
            xAxis: { scale: true },
            yAxis: {},
            grid: {
                containLabel: false,
                left: '10%',
                right: '10%',
                top: 60,
                bottom: 70
            },
            series: [
                {
                    type: 'custom',
                    renderItem: function (params: any, api:any) {
                        const yValue = api.value(1);
                        const start = api.coord([api.value(0), yValue]);
                        const size = api.size([0, yValue]);
                        return {
                            type: 'rect',
                            info: { foo: 'bar' },
                            shape: {
                                x: start[0],
                                y: start[1],
                                width: 50,
                                height: size[1]
                            }
                        };
                    },
                    data: data
                }
            ]
        };
        chart.setOption(option);
        let customInfo: any;
        chart.on('mousemove', param => customInfo = param.info);
        const el = chart.getDom().children.item(0);
        const e = new MouseEvent('mousemove');
        Object.assign(e, { zrX: 100, zrY: 270 });
        el.dispatchEvent(e);
        expect(customInfo).toEqual({ foo: 'bar' });
    });
});

interface SimpleRect {
    x: number;
    y: number;
    width: number;
    height: number;
}

function getCustomItemEl(chart: EChartsType, seriesIndex?: number, itemIndex?: number): Path {
    return getViewGroup(chart, 'series', seriesIndex || 0).childAt(itemIndex || 0) as Path;
}

function expectRectCloseTo(rect: SimpleRect, expected: SimpleRect): void {
    expect(isFinite(rect.x)).toBe(true);
    expect(isFinite(rect.y)).toBe(true);
    expect(isFinite(rect.width)).toBe(true);
    expect(isFinite(rect.height)).toBe(true);
    expect(rect.x).toBeCloseTo(expected.x, 4);
    expect(rect.y).toBeCloseTo(expected.y, 4);
    expect(rect.width).toBeCloseTo(expected.width, 4);
    expect(rect.height).toBeCloseTo(expected.height, 4);
}

describe('svg_path_update', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should update SVGPath rect on second setOption with same pathData (#21215)', function () {
        const pathData = 'M0,0 L10,0 L10,10 L0,10 Z';
        let rect = { x: 10, y: 20, width: 50, height: 50 };

        const makeOption = () => ({
            animation: false,
            series: [{
                type: 'custom' as const,
                coordinateSystem: 'none',
                data: [1],
                renderItem: () => ({
                    type: 'path' as const,
                    shape: {
                        pathData,
                        x: rect.x,
                        y: rect.y,
                        width: rect.width,
                        height: rect.height
                    },
                    style: { fill: '#f00' }
                })
            }]
        });

        chart.setOption(makeOption());
        const el1 = getCustomItemEl(chart);
        expectRectCloseTo(el1.getBoundingRect(), { x: 10, y: 20, width: 50, height: 50 });

        rect = { x: 60, y: 80, width: 120, height: 120 };
        chart.setOption(makeOption());
        const el2 = getCustomItemEl(chart);
        expect(el2 === el1).toBe(true);
        expectRectCloseTo(el2.getBoundingRect(), { x: 60, y: 80, width: 120, height: 120 });
    });

    it('should preserve original aspect ratio when switching layout between cover and center', function () {
        const pathData = 'M0,0 L20,0 L20,10 L0,10 Z';
        let shapeOpt = {
            pathData,
            x: 0,
            y: 0,
            width: 100,
            height: 100,
            layout: 'cover' as 'cover' | 'center'
        };

        const makeOption = () => ({
            animation: false,
            series: [{
                type: 'custom' as const,
                coordinateSystem: 'none',
                data: [1],
                renderItem: () => ({
                    type: 'path' as const,
                    shape: shapeOpt,
                    style: { fill: '#0a0' }
                })
            }]
        });

        chart.setOption(makeOption());
        const el1 = getCustomItemEl(chart);
        expectRectCloseTo(el1.getBoundingRect(), { x: 0, y: 0, width: 100, height: 100 });

        shapeOpt = { pathData, x: 0, y: 0, width: 100, height: 100, layout: 'center' };
        chart.setOption(makeOption());
        const el2 = getCustomItemEl(chart);
        expect(el2 === el1).toBe(true);
        expectRectCloseTo(el2.getBoundingRect(), { x: 0, y: 25, width: 100, height: 50 });

        shapeOpt = { pathData, x: 0, y: 0, width: 40, height: 100, layout: 'cover' };
        chart.setOption(makeOption());
        const el3 = getCustomItemEl(chart);
        expect(el3 === el1).toBe(true);
        expectRectCloseTo(el3.getBoundingRect(), { x: 0, y: 0, width: 40, height: 100 });

        shapeOpt = { pathData, x: 0, y: 0, width: 100, height: 100, layout: 'center' };
        chart.setOption(makeOption());
        const el4 = getCustomItemEl(chart);
        expect(el4 === el1).toBe(true);
        expectRectCloseTo(el4.getBoundingRect(), { x: 0, y: 25, width: 100, height: 50 });
    });

    it('should recover cleanly from zero width or height', function () {
        const pathData = 'M0,0 L10,0 L10,10 L0,10 Z';
        let shapeOpt = { pathData, x: 10, y: 20, width: 0, height: 50, layout: 'cover' as const };

        const makeOption = () => ({
            animation: false,
            series: [{
                type: 'custom' as const,
                coordinateSystem: 'none',
                data: [1],
                renderItem: () => ({
                    type: 'path' as const,
                    shape: shapeOpt,
                    style: { fill: '#00f' }
                })
            }]
        });

        chart.setOption(makeOption());
        const el1 = getCustomItemEl(chart);

        shapeOpt = { pathData, x: 10, y: 20, width: 80, height: 50, layout: 'cover' };
        chart.setOption(makeOption());
        const el2 = getCustomItemEl(chart);
        expect(el2 === el1).toBe(true);
        expectRectCloseTo(el2.getBoundingRect(), { x: 10, y: 20, width: 80, height: 50 });

        shapeOpt = { pathData, x: 10, y: 20, width: 80, height: 0, layout: 'cover' };
        chart.setOption(makeOption());

        shapeOpt = { pathData, x: 10, y: 20, width: 80, height: 60, layout: 'cover' };
        chart.setOption(makeOption());
        const el4 = getCustomItemEl(chart);
        expect(el4 === el1).toBe(true);
        expectRectCloseTo(el4.getBoundingRect(), { x: 10, y: 20, width: 80, height: 60 });
    });

    it('should not shrink geometry when stroked across repeated setOption calls', function () {
        const pathData = 'M0,0 L10,0 L10,10 L0,10 Z';
        let rect = { x: 20, y: 30, width: 100, height: 100 };

        const makeOption = () => ({
            animation: false,
            series: [{
                type: 'custom' as const,
                coordinateSystem: 'none',
                data: [1],
                renderItem: () => ({
                    type: 'path' as const,
                    shape: {
                        pathData,
                        x: rect.x,
                        y: rect.y,
                        width: rect.width,
                        height: rect.height,
                        layout: 'cover' as const
                    },
                    style: {
                        fill: '#f00',
                        stroke: '#000',
                        lineWidth: 10
                    }
                })
            }]
        });

        chart.setOption(makeOption());
        const el1 = getCustomItemEl(chart);
        const rect1 = el1.getBoundingRect().clone();
        expectRectCloseTo(el1.path.getBoundingRect(), { x: 20, y: 30, width: 100, height: 100 });
        expectRectCloseTo(rect1, { x: 15, y: 25, width: 110, height: 110 });

        rect = { x: 30, y: 40, width: 120, height: 80 };
        chart.setOption(makeOption());
        const el2 = getCustomItemEl(chart);
        expect(el2 === el1).toBe(true);
        el2.getBoundingRect();
        expectRectCloseTo(el2.path.getBoundingRect(), { x: 30, y: 40, width: 120, height: 80 });

        rect = { x: 20, y: 30, width: 100, height: 100 };
        chart.setOption(makeOption());
        const el3 = getCustomItemEl(chart);
        expect(el3 === el1).toBe(true);
        const rect3 = el3.getBoundingRect();
        expectRectCloseTo(el3.path.getBoundingRect(), { x: 20, y: 30, width: 100, height: 100 });
        expectRectCloseTo(rect3, rect1);
    });

    it('should follow merge and null strategies for partial SVGPath shape updates', function () {
        let renderOption: any = {
            type: 'path',
            shape: {
                pathData: 'M0,0 L10,0 L10,10 L0,10 Z',
                x: 10,
                y: 20,
                width: 40,
                height: 40,
                layout: 'cover'
            },
            style: { fill: '#f00' }
        };

        const makeOption = () => ({
            animation: false,
            series: [{
                type: 'custom' as const,
                coordinateSystem: 'none',
                data: [1],
                renderItem: () => renderOption
            }]
        });

        chart.setOption(makeOption());
        const el1 = getCustomItemEl(chart);
        expectRectCloseTo(el1.getBoundingRect(), { x: 10, y: 20, width: 40, height: 40 });

        // Omit type and pathData, update only x.
        renderOption = { shape: { x: 50 } };
        chart.setOption(makeOption());
        expect(getCustomItemEl(chart) === el1).toBe(true);
        expectRectCloseTo(el1.getBoundingRect(), { x: 50, y: 20, width: 40, height: 40 });

        // Set x to 0 explicitly with undefined pathData.
        renderOption = { type: 'path', shape: { pathData: undefined, x: 0 } };
        chart.setOption(makeOption());
        expect(getCustomItemEl(chart) === el1).toBe(true);
        expectRectCloseTo(el1.getBoundingRect(), { x: 0, y: 20, width: 40, height: 40 });

        // Set y to null (preserve previous) and update width.
        renderOption = { type: 'path', shape: { y: null, width: 60 } };
        chart.setOption(makeOption());
        expect(getCustomItemEl(chart) === el1).toBe(true);
        expectRectCloseTo(el1.getBoundingRect(), { x: 0, y: 20, width: 60, height: 40 });

        // Separate chart: add width/height to an initially unscaled path.
        const unscaledChart = createChart();
        try {
            let unscaledOpt: any = {
                type: 'path',
                shape: { pathData: 'M0,0 L10,0 L10,10 L0,10 Z' },
                style: { fill: '#00f' }
            };
            const makeUnscaledOption = () => ({
                animation: false,
                series: [{
                    type: 'custom' as const,
                    coordinateSystem: 'none',
                    data: [1],
                    renderItem: () => unscaledOpt
                }]
            });
            unscaledChart.setOption(makeUnscaledOption());
            const uEl1 = getCustomItemEl(unscaledChart);
            expectRectCloseTo(uEl1.getBoundingRect(), { x: 0, y: 0, width: 10, height: 10 });

            unscaledOpt = {
                type: 'path',
                shape: { x: 15, y: 25, width: 80, height: 80 }
            };
            unscaledChart.setOption(makeUnscaledOption());
            expect(getCustomItemEl(unscaledChart) === uEl1).toBe(true);
            expectRectCloseTo(uEl1.getBoundingRect(), { x: 15, y: 25, width: 80, height: 80 });
        }
        finally {
            unscaledChart.dispose();
        }
    });

    it('should update pathData/d/empty string in place unless universalTransition is enabled', function () {
        let shapeOpt: any = { pathData: 'M0,0 L10,0 L10,10 L0,10 Z' };
        const makeOption = (universalTransition: boolean) => ({
            animation: false,
            series: [{
                type: 'custom' as const,
                coordinateSystem: 'none',
                universalTransition,
                data: [1],
                renderItem: () => ({
                    type: 'path' as const,
                    shape: shapeOpt,
                    style: { fill: '#f00' }
                })
            }]
        });

        chart.setOption(makeOption(false));
        const el1 = getCustomItemEl(chart);
        expectRectCloseTo(el1.getBoundingRect(), { x: 0, y: 0, width: 10, height: 10 });

        shapeOpt = { pathData: 'M0,0 L30,0 L30,20 L0,20 Z' };
        chart.setOption(makeOption(false));
        expect(getCustomItemEl(chart) === el1).toBe(true);
        expectRectCloseTo(el1.getBoundingRect(), { x: 0, y: 0, width: 30, height: 20 });

        shapeOpt = { d: 'M5,5 L25,5 L25,15 L5,15 Z' };
        chart.setOption(makeOption(false));
        expect(getCustomItemEl(chart) === el1).toBe(true);
        expectRectCloseTo(el1.getBoundingRect(), { x: 5, y: 5, width: 20, height: 10 });

        shapeOpt = { pathData: '' };
        chart.setOption(makeOption(false));
        expect(getCustomItemEl(chart) === el1).toBe(true);
        expectRectCloseTo(el1.getBoundingRect(), { x: 0, y: 0, width: 0, height: 0 });

        shapeOpt = { d: 'M0,0 L12,0 L12,8 L0,8 Z' };
        chart.setOption(makeOption(false));
        expect(getCustomItemEl(chart) === el1).toBe(true);
        expectRectCloseTo(el1.getBoundingRect(), { x: 0, y: 0, width: 12, height: 8 });

        // With universalTransition enabled, changing pathData should recreate element.
        const utChart = createChart();
        try {
            shapeOpt = { pathData: 'M0,0 L10,0 L10,10 L0,10 Z' };
            utChart.setOption(makeOption(true));
            const utEl1 = getCustomItemEl(utChart);
            expectRectCloseTo(utEl1.getBoundingRect(), { x: 0, y: 0, width: 10, height: 10 });

            shapeOpt = { pathData: 'M0,0 L40,0 L40,40 L0,40 Z' };
            utChart.setOption(makeOption(true));
            const utEl2 = getCustomItemEl(utChart);
            expect(utEl2 !== utEl1).toBe(true);
            expectRectCloseTo(utEl2.getBoundingRect(), { x: 0, y: 0, width: 40, height: 40 });
        }
        finally {
            utChart.dispose();
        }
    });

    it('should skip shape transitions on SVGPath but keep them on user extendShape classes', function () {
        const pathData = 'M0,0 L10,0 L10,10 L0,10 Z';
        let svgOption: any = {
            type: 'path',
            x: 10,
            y: 20,
            transition: 'all',
            enterFrom: { x: 0 },
            leaveTo: { x: 100 },
            shape: {
                pathData,
                x: 0,
                y: 0,
                width: 20,
                height: 20,
                layout: 'cover',
                transition: 'all',
                enterFrom: { width: 0 },
                leaveTo: { width: 50 }
            },
            style: {
                fill: '#f00',
                opacity: 1,
                transition: 'all',
                enterFrom: { opacity: 0 },
                leaveTo: { opacity: 0 }
            },
            extra: {
                foo: 1,
                transition: 'all',
                enterFrom: { foo: 0 },
                leaveTo: { foo: 2 }
            }
        };

        const makeSvgOption = (data: number[]) => ({
            animation: true,
            animationDuration: 300,
            animationDurationUpdate: 300,
            series: [{
                type: 'custom' as const,
                coordinateSystem: 'none',
                data,
                renderItem: () => svgOption
            }]
        });

        chart.setOption(makeSvgOption([1]));
        const el1 = getCustomItemEl(chart);
        expect(el1.shape && (el1.shape as any).pathData).toBeUndefined();
        expect(el1.shape && (el1.shape as any).width).toBeUndefined();
        expect(el1.shape && (el1.shape as any).height).toBeUndefined();
        expect(el1.animators.some(a => a.targetName === 'shape')).toBe(false);
        expect(el1.animators.some(a => !a.targetName)).toBe(true);
        expect(el1.animators.some(a => a.targetName === 'style')).toBe(true);
        expect(el1.animators.some(a => a.targetName === 'extra')).toBe(true);

        el1.stopAnimation(null, true);
        svgOption = {
            type: 'path',
            x: 50,
            y: 20,
            transition: 'all',
            shape: {
                width: 80,
                height: 80,
                transition: 'all'
            },
            style: {
                fill: '#0f0',
                opacity: 0.5,
                transition: 'all'
            },
            extra: {
                foo: 10,
                transition: 'all'
            }
        };

        chart.setOption(makeSvgOption([1]));
        const el2 = getCustomItemEl(chart);
        expect(el2 === el1).toBe(true);
        expect(el2.shape && (el2.shape as any).pathData).toBeUndefined();
        expect(el2.shape && (el2.shape as any).width).toBeUndefined();
        expectRectCloseTo(el2.getBoundingRect(), { x: 0, y: 0, width: 80, height: 80 });
        expect(el2.animators.some(a => a.targetName === 'shape')).toBe(false);
        expect(el2.animators.some(a => !a.targetName)).toBe(true);
        expect(el2.animators.some(a => a.targetName === 'style')).toBe(true);
        expect(el2.animators.some(a => a.targetName === 'extra')).toBe(true);

        el2.stopAnimation(null, true);
        // Invoke applyLeaveTransition directly because CustomView.ts does not assign
        // customInnerStore(el).option (pre-existing issue outside #21215).
        applyLeaveTransition(el2, svgOption, getECModel(chart).getSeriesByIndex(0));
        expect(el2.animators.some(a => a.targetName === 'shape')).toBe(false);
        expect(el2.animators.some(a => !a.targetName)).toBe(true);
        expect(el2.animators.some(a => a.targetName === 'style')).toBe(true);
        expect(el2.animators.some(a => a.targetName === 'extra')).toBe(true);

        // User-registered extendShape without explicit `type` inherits el.type === 'path'.
        const shapeName = '__test_custom_non_svg_path';
        const CustomRectShape = extendShape({
            shape: {
                x: 0,
                y: 0,
                width: 0,
                height: 0
            },
            buildPath(ctx, shape) {
                ctx.rect(shape.x, shape.y, shape.width, shape.height);
            }
        });
        registerShape(shapeName, CustomRectShape);

        const shapeChart = createChart();
        try {
            let customShape = { x: 0, y: 0, width: 20, height: 30 };
            const makeCustomShapeOption = () => ({
                animation: true,
                animationDuration: 300,
                animationDurationUpdate: 300,
                series: [{
                    type: 'custom' as const,
                    coordinateSystem: 'none',
                    data: [1],
                    renderItem: () => ({
                        type: shapeName as any,
                        shape: {
                            x: customShape.x,
                            y: customShape.y,
                            width: customShape.width,
                            height: customShape.height,
                            transition: 'all'
                        },
                        style: { fill: '#333' }
                    })
                }]
            });

            shapeChart.setOption(makeCustomShapeOption());
            const cEl1 = getCustomItemEl(shapeChart);
            expect(cEl1.type).toBe('path');
            expect((cEl1.shape as any).width).toBe(20);

            cEl1.stopAnimation(null, true);
            customShape = { x: 10, y: 15, width: 60, height: 90 };
            shapeChart.setOption(makeCustomShapeOption());
            const cEl2 = getCustomItemEl(shapeChart);
            expect(cEl2 === cEl1).toBe(true);
            expect(cEl2.animators.some(a => a.targetName === 'shape')).toBe(true);

            cEl2.stopAnimation(null, true);
            expect((cEl2.shape as any).x).toBe(10);
            expect((cEl2.shape as any).y).toBe(15);
            expect((cEl2.shape as any).width).toBe(60);
            expect((cEl2.shape as any).height).toBe(90);
            expectRectCloseTo(cEl2.getBoundingRect(), { x: 10, y: 15, width: 60, height: 90 });
        }
        finally {
            shapeChart.dispose();
        }
    });

    it('should update SVGPath clipPath shape on second setOption', function () {
        const pathData = 'M0,0 L10,0 L10,10 L0,10 Z';
        let clipRect = { x: 5, y: 10, width: 40, height: 40 };

        const makeOption = () => ({
            animation: false,
            series: [{
                type: 'custom' as const,
                coordinateSystem: 'none',
                data: [1],
                renderItem: () => ({
                    type: 'rect' as const,
                    shape: { x: 0, y: 0, width: 200, height: 200 },
                    style: { fill: '#f00' },
                    clipPath: {
                        type: 'path' as const,
                        shape: {
                            pathData,
                            x: clipRect.x,
                            y: clipRect.y,
                            width: clipRect.width,
                            height: clipRect.height,
                            layout: 'cover'
                        }
                    }
                })
            }]
        });

        chart.setOption(makeOption());
        const el1 = getCustomItemEl(chart);
        const clip1 = el1.getClipPath() as Path;
        expectRectCloseTo(clip1.getBoundingRect(), { x: 5, y: 10, width: 40, height: 40 });

        clipRect = { x: 25, y: 35, width: 100, height: 80 };
        chart.setOption(makeOption());
        const el2 = getCustomItemEl(chart);
        const clip2 = el2.getClipPath() as Path;
        expect(el2 === el1).toBe(true);
        expect(clip2 === clip1).toBe(true);
        expectRectCloseTo(clip2.getBoundingRect(), { x: 25, y: 35, width: 100, height: 80 });
    });

    it('should not wipe user-registered extendPath shapes on second setOption', function () {
        const shapeName = '__test_custom_extend_path';
        const ExtPath = extendPath('M0,0 L10,0 L10,10 L0,10 Z', {});
        registerShape(shapeName, ExtPath);

        const makeOption = () => ({
            animation: false,
            series: [{
                type: 'custom' as const,
                coordinateSystem: 'none',
                data: [1],
                renderItem: () => ({
                    type: shapeName as any,
                    shape: { width: 50, height: 50 },
                    style: { fill: '#f00' }
                })
            }]
        });

        chart.setOption(makeOption());
        const el1 = getCustomItemEl(chart);
        expectRectCloseTo(el1.getBoundingRect(), { x: 0, y: 0, width: 10, height: 10 });

        chart.setOption(makeOption());
        const el2 = getCustomItemEl(chart);
        expect(el2 === el1).toBe(true);
        expectRectCloseTo(el2.getBoundingRect(), { x: 0, y: 0, width: 10, height: 10 });
    });

    it('should ignore root-level enterFrom.shape and leaveTo.shape on SVGPath', function () {
        const pathData = 'M0,0 L10,0 L10,10 L0,10 Z';

        // Sub-case A: fresh SVGPath with root leaveTo containing only shape.
        const leaveOnlyOpt: any = {
            type: 'path',
            leaveTo: { shape: { width: 50 } },
            shape: { pathData, x: 0, y: 0, width: 20, height: 20, layout: 'cover' },
            style: { fill: '#f00' }
        };
        chart.setOption({
            animation: true,
            animationDuration: 300,
            animationDurationUpdate: 300,
            series: [{
                type: 'custom',
                coordinateSystem: 'none',
                data: [1],
                renderItem: () => leaveOnlyOpt
            }]
        });
        const elA = getCustomItemEl(chart);
        expect(elA.parent != null).toBe(true);
        applyLeaveTransition(elA, leaveOnlyOpt, getECModel(chart).getSeriesByIndex(0));
        expect(elA.shape).toEqual({});
        expect(elA.animators.some(a => a.targetName === 'shape')).toBe(false);
        expect(elA.animators.length).toBe(0);
        expect(elA.parent).toBeNull();
        expect(leaveOnlyOpt.leaveTo.shape).toEqual({ width: 50 });

        // Sub-case B: fresh SVGPath with root leaveTo containing x and shape.
        const mixedLeaveChart = createChart();
        try {
            const mixedLeaveOpt: any = {
                type: 'path',
                leaveTo: { x: 100, shape: { width: 50 } },
                shape: { pathData, x: 0, y: 0, width: 20, height: 20, layout: 'cover' },
                style: { fill: '#0f0' }
            };
            mixedLeaveChart.setOption({
                animation: true,
                animationDuration: 300,
                animationDurationUpdate: 300,
                series: [{
                    type: 'custom',
                    coordinateSystem: 'none',
                    data: [1],
                    renderItem: () => mixedLeaveOpt
                }]
            });
            const elB = getCustomItemEl(mixedLeaveChart);
            applyLeaveTransition(elB, mixedLeaveOpt, getECModel(mixedLeaveChart).getSeriesByIndex(0));
            expect(elB.animators.some(a => !a.targetName)).toBe(true);
            expect(elB.animators.some(a => a.targetName === 'shape')).toBe(false);
            expect(elB.shape).toEqual({});
            expect(mixedLeaveOpt.leaveTo.shape).toEqual({ width: 50 });
        }
        finally {
            mixedLeaveChart.dispose();
        }

        // Sub-case C: rect -> path type switch with root enterFrom.shape and leaveTo.shape.
        const switchChart = createChart();
        try {
            let switchOpt: any = {
                type: 'rect',
                shape: { x: 0, y: 0, width: 20, height: 20 },
                style: { fill: '#00f' }
            };
            const makeSwitchOption = () => ({
                animation: true,
                animationDuration: 300,
                animationDurationUpdate: 300,
                series: [{
                    type: 'custom' as const,
                    coordinateSystem: 'none',
                    data: [1],
                    renderItem: () => switchOpt
                }]
            });
            switchChart.setOption(makeSwitchOption());

            switchOpt = {
                type: 'path',
                enterFrom: { shape: { width: 0 } },
                leaveTo: { shape: { width: 50 } },
                shape: { pathData, x: 0, y: 0, width: 30, height: 30, layout: 'cover' },
                style: { fill: '#00f' }
            };
            switchChart.setOption(makeSwitchOption());
            const elC = getCustomItemEl(switchChart);
            expect(elC.animators.some(a => a.targetName === 'shape')).toBe(false);
            expect(elC.parent != null).toBe(true);

            applyLeaveTransition(elC, switchOpt, getECModel(switchChart).getSeriesByIndex(0));
            expect(elC.animators.some(a => a.targetName === 'shape')).toBe(false);
            expect((elC.shape as any).width).toBe(20);
            expect(elC.parent).toBeNull();
        }
        finally {
            switchChart.dispose();
        }

        // Sub-case D: fresh SVGPath with root enterFrom containing x and shape.
        const mixedEnterChart = createChart();
        try {
            const enterOpt: any = {
                type: 'path',
                enterFrom: { x: 5, shape: { width: 0 } },
                shape: { pathData, x: 20, y: 0, width: 20, height: 20, layout: 'cover' },
                style: { fill: '#333' }
            };
            mixedEnterChart.setOption({
                animation: true,
                animationDuration: 300,
                animationDurationUpdate: 300,
                series: [{
                    type: 'custom',
                    coordinateSystem: 'none',
                    data: [1],
                    renderItem: () => enterOpt
                }]
            });
            const elD = getCustomItemEl(mixedEnterChart);
            expect(elD.animators.some(a => !a.targetName)).toBe(true);
            expect(elD.animators.some(a => a.targetName === 'shape')).toBe(false);
            expect(enterOpt.enterFrom.shape).toEqual({ width: 0 });
        }
        finally {
            mixedEnterChart.dispose();
        }
    });

    it('should not rebuild SVGPath buildPath on identical second setOption including empty pathData/d', function () {
        const cases: any[] = [
            { pathData: 'M0,0 L10,0 L10,10 Z', width: 40, height: 40 },
            { pathData: '' },
            { d: '' }
        ];

        for (let i = 0; i < cases.length; i++) {
            const cChart = createChart();
            try {
                const shapeOpt = cases[i];
                const makeOption = () => ({
                    animation: false,
                    series: [{
                        type: 'custom' as const,
                        coordinateSystem: 'none',
                        data: [1],
                        renderItem: () => ({
                            type: 'path' as const,
                            shape: shapeOpt,
                            style: { fill: '#f00' }
                        })
                    }]
                });

                cChart.setOption(makeOption());
                const el1 = getCustomItemEl(cChart);
                const bp1 = el1.buildPath;

                cChart.setOption(makeOption());
                const el2 = getCustomItemEl(cChart);
                expect(el2 === el1).toBe(true);
                expect(el2.buildPath === bp1).toBe(true);
            }
            finally {
                cChart.dispose();
            }
        }
    });
});
