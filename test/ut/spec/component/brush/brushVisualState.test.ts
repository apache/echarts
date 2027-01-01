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
import Path from 'zrender/src/graphic/Path';
import SeriesModel from '../../../../../src/model/Series';
import { liftColor, parse as parseColor } from 'zrender/src/tool/color';

function flushFrame(chart: EChartsType): void {
    const zr = chart.getZr();
    zr.animation.update();
    zr.flush();
}

function getSeriesItemEl(chart: EChartsType, seriesIndex: number, dataIndex: number): Path {
    const seriesModel = getECModel(chart).getSeriesByIndex(seriesIndex) as SeriesModel;
    return seriesModel.getData().getItemGraphicEl(dataIndex) as Path;
}

function getFillAlpha(el: Path): number {
    const rgba = parseColor(el.style.fill as string);
    return rgba ? rgba[3] : NaN;
}

describe('component/brush visual state with hover emphasis', function () {

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({ width: 600, height: 400 });
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should restore normal colorAlpha when clearing brush while hovering an outOfBrush bar (#14645)', function () {
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis'
            },
            brush: {
                toolbox: ['rect', 'polygon', 'lineX', 'lineY', 'keep', 'clear'],
                xAxisIndex: 0,
                outOfBrush: {
                    colorAlpha: 0.1
                }
            },
            xAxis: {
                type: 'category',
                data: ['Class0', 'Class1', 'Class2', 'Class3', 'Class4', 'Class5']
            },
            yAxis: {
                type: 'value'
            },
            series: [
                {
                    name: 'bar1',
                    type: 'bar',
                    stack: 'one',
                    data: [10, 20, 30, 40, 50, 60]
                },
                {
                    name: 'bar2',
                    type: 'bar',
                    stack: 'one',
                    data: [5, 10, 15, 20, 25, 30]
                }
            ]
        });

        const bar1Cat5 = getSeriesItemEl(chart, 0, 5);
        const bar2Cat5 = getSeriesItemEl(chart, 1, 5);
        expect(getFillAlpha(bar1Cat5)).toBeCloseTo(1);
        expect(getFillAlpha(bar2Cat5)).toBeCloseTo(1);

        // 1. Brush categories 0..2 so category 5 is outOfBrush (colorAlpha: 0.1).
        chart.dispatchAction({
            type: 'brush',
            areas: [
                {
                    brushType: 'lineX',
                    coordRange: [0, 2],
                    xAxisIndex: 0
                }
            ]
        });
        flushFrame(chart);

        expect(getFillAlpha(bar1Cat5)).toBeCloseTo(0.1);
        expect(getFillAlpha(bar2Cat5)).toBeCloseTo(0.1);

        // 2. Hover category 5 via axisPointer (same mechanism as tooltip trigger: 'axis').
        const pt = chart.convertToPixel({ seriesIndex: 0 }, [5, 30]);
        chart.dispatchAction({
            type: 'updateAxisPointer',
            currTrigger: 'mousemove',
            x: pt[0],
            y: pt[1]
        });
        flushFrame(chart);

        expect(bar1Cat5.currentStates).toContain('emphasis');
        expect(bar2Cat5.currentStates).toContain('emphasis');

        // 3. Clear the brush while category 5 is still highlighted (removeOnClick).
        chart.dispatchAction({
            type: 'brush',
            areas: []
        });
        flushFrame(chart);

        // Emphasis state is preserved while hovered, with updated alpha.
        expect(bar1Cat5.currentStates).toContain('emphasis');
        expect(bar2Cat5.currentStates).toContain('emphasis');
        expect(getFillAlpha(bar1Cat5)).toBeCloseTo(1);
        expect(getFillAlpha(bar2Cat5)).toBeCloseTo(1);

        // 4. Move pointer away so category 5 leaves emphasis.
        chart.dispatchAction({
            type: 'updateAxisPointer',
            currTrigger: 'leave'
        });
        flushFrame(chart);

        expect(bar1Cat5.currentStates).toEqual([]);
        expect(bar2Cat5.currentStates).toEqual([]);
        // Bars must return to normal alpha (1), NOT stay stuck at outOfBrush (0.1).
        expect(getFillAlpha(bar1Cat5)).toBeCloseTo(1);
        expect(getFillAlpha(bar2Cat5)).toBeCloseTo(1);
    });

    it('should not revert newly inBrush bar back to outOfBrush after hover ends (#14646)', function () {
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis'
            },
            brush: {
                toolbox: ['rect', 'polygon', 'lineX', 'lineY', 'keep', 'clear'],
                xAxisIndex: 0,
                outOfBrush: {
                    colorAlpha: 0.1
                }
            },
            xAxis: {
                type: 'category',
                data: ['Class0', 'Class1', 'Class2', 'Class3', 'Class4', 'Class5']
            },
            yAxis: {
                type: 'value'
            },
            series: [
                {
                    name: 'bar1',
                    type: 'bar',
                    data: [10, 20, 30, 40, 50, 60]
                }
            ]
        });

        // 1. Brush categories 0..2 so category 4 is outOfBrush (colorAlpha: 0.1).
        chart.dispatchAction({
            type: 'brush',
            areas: [
                {
                    brushType: 'lineX',
                    coordRange: [0, 2],
                    xAxisIndex: 0
                }
            ]
        });
        flushFrame(chart);

        const barCat4 = getSeriesItemEl(chart, 0, 4);
        expect(getFillAlpha(barCat4)).toBeCloseTo(0.1);

        // 2. Hover category 4 while it is outOfBrush.
        const pt = chart.convertToPixel({ seriesIndex: 0 }, [4, 25]);
        chart.dispatchAction({
            type: 'updateAxisPointer',
            currTrigger: 'mousemove',
            x: pt[0],
            y: pt[1]
        });
        flushFrame(chart);
        expect(barCat4.currentStates).toContain('emphasis');

        // 3. Expand brush to include category 4 (0..4) while category 4 is hovered.
        chart.dispatchAction({
            type: 'brush',
            areas: [
                {
                    brushType: 'lineX',
                    coordRange: [0, 4],
                    xAxisIndex: 0
                }
            ]
        });
        flushFrame(chart);
        expect(barCat4.currentStates).toContain('emphasis');

        // 4. Hover ends (pointer leaves category 4).
        chart.dispatchAction({
            type: 'updateAxisPointer',
            currTrigger: 'leave'
        });
        flushFrame(chart);

        // Category 4 is inBrush, so it must stay at normal alpha (1), not revert to 0.1.
        expect(barCat4.currentStates).toEqual([]);
        expect(getFillAlpha(barCat4)).toBeCloseTo(1);
    });

    it('should update normal and emphasis fill for inBrush / outOfBrush color overrides and re-selection', function () {
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis'
            },
            brush: {
                xAxisIndex: 0,
                inBrush: {
                    color: '#ff0000'
                },
                outOfBrush: {
                    color: '#cccccc'
                }
            },
            xAxis: {
                type: 'category',
                data: ['A', 'B', 'C', 'D']
            },
            yAxis: {
                type: 'value'
            },
            series: [
                {
                    name: 'bar1',
                    type: 'bar',
                    itemStyle: {
                        color: '#5470c6'
                    },
                    data: [10, 20, 30, 40]
                }
            ]
        });

        const barCat0 = getSeriesItemEl(chart, 0, 0);
        const barCat3 = getSeriesItemEl(chart, 0, 3);
        expect(barCat3.style.fill).toBe('#5470c6');

        // Brush 0..1 -> category 0 is inBrush (#ff0000), category 3 is outOfBrush (#cccccc)
        chart.dispatchAction({
            type: 'brush',
            areas: [
                {
                    brushType: 'lineX',
                    coordRange: [0, 1],
                    xAxisIndex: 0
                }
            ]
        });
        flushFrame(chart);
        expect(barCat0.style.fill).toBe('#ff0000');
        expect(barCat3.style.fill).toBe('#cccccc');

        // Hover category 3
        const pt = chart.convertToPixel({ seriesIndex: 0 }, [3, 20]);
        chart.dispatchAction({
            type: 'updateAxisPointer',
            currTrigger: 'mousemove',
            x: pt[0],
            y: pt[1]
        });
        flushFrame(chart);
        expect(barCat3.currentStates).toContain('emphasis');
        expect(barCat3.style.fill).toBe(liftColor('#cccccc'));

        // Re-select brush 2..3 while hovering category 3 -> category 3 becomes inBrush (#ff0000)
        chart.dispatchAction({
            type: 'brush',
            areas: [
                {
                    brushType: 'lineX',
                    coordRange: [2, 3],
                    xAxisIndex: 0
                }
            ]
        });
        flushFrame(chart);
        expect(barCat3.currentStates).toContain('emphasis');
        expect(barCat3.style.fill).toBe(liftColor('#ff0000'));

        // Leave hover -> category 3 stays inBrush (#ff0000), category 0 is outOfBrush (#cccccc)
        chart.dispatchAction({
            type: 'updateAxisPointer',
            currTrigger: 'leave'
        });
        flushFrame(chart);
        expect(barCat3.currentStates).toEqual([]);
        expect(barCat3.style.fill).toBe('#ff0000');
        expect(barCat0.style.fill).toBe('#cccccc');

        // Hover category 3 again, then clear brush -> returns to original normal color (#5470c6)
        chart.dispatchAction({
            type: 'updateAxisPointer',
            currTrigger: 'mousemove',
            x: pt[0],
            y: pt[1]
        });
        flushFrame(chart);
        expect(barCat3.currentStates).toContain('emphasis');

        chart.dispatchAction({
            type: 'brush',
            areas: []
        });
        flushFrame(chart);
        expect(barCat3.currentStates).toContain('emphasis');
        expect(barCat3.style.fill).toBe(liftColor('#5470c6'));

        chart.dispatchAction({
            type: 'updateAxisPointer',
            currTrigger: 'leave'
        });
        flushFrame(chart);
        expect(barCat3.currentStates).toEqual([]);
        expect(barCat3.style.fill).toBe('#5470c6');
        expect(barCat0.style.fill).toBe('#5470c6');
    });

    it('should restore normal visual for blurred elements when emphasis.focus is series', function () {
        chart.setOption({
            animation: false,
            brush: {
                xAxisIndex: 0,
                outOfBrush: {
                    color: '#cccccc'
                }
            },
            xAxis: {
                type: 'category',
                data: ['A', 'B', 'C', 'D']
            },
            yAxis: {
                type: 'value'
            },
            series: [
                {
                    name: 'bar1',
                    type: 'bar',
                    itemStyle: { color: '#5470c6' },
                    emphasis: { focus: 'series' },
                    data: [10, 20, 30, 40]
                },
                {
                    name: 'bar2',
                    type: 'bar',
                    itemStyle: { color: '#91cc75' },
                    emphasis: { focus: 'series' },
                    data: [15, 25, 35, 45]
                }
            ]
        });

        chart.dispatchAction({
            type: 'brush',
            areas: [
                {
                    brushType: 'lineX',
                    coordRange: [0, 1],
                    xAxisIndex: 0
                }
            ]
        });
        flushFrame(chart);

        const bar2Cat3 = getSeriesItemEl(chart, 1, 3);
        expect(bar2Cat3.style.fill).toBe('#cccccc');

        // Highlight series 0 -> series 1 enters blur state
        chart.dispatchAction({
            type: 'highlight',
            seriesIndex: 0,
            dataIndex: 3
        });
        flushFrame(chart);
        expect(bar2Cat3.currentStates).toContain('blur');

        // Clear brush while series 1 is blurred
        chart.dispatchAction({
            type: 'brush',
            areas: []
        });
        flushFrame(chart);

        // Downplay -> series 1 must return to original color #91cc75, not #cccccc
        chart.dispatchAction({
            type: 'downplay',
            seriesIndex: 0,
            dataIndex: 3
        });
        flushFrame(chart);

        expect(bar2Cat3.currentStates).toEqual([]);
        expect(bar2Cat3.style.fill).toBe('#91cc75');
    });

    it('should also restore normal visual for scatter series when clearing brush while highlighted', function () {
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis'
            },
            brush: {
                xAxisIndex: 0,
                outOfBrush: {
                    colorAlpha: 0.1
                }
            },
            xAxis: {
                type: 'category',
                data: ['A', 'B', 'C', 'D']
            },
            yAxis: {
                type: 'value'
            },
            series: [
                {
                    name: 'scatter1',
                    type: 'scatter',
                    data: [10, 20, 30, 40]
                }
            ]
        });

        chart.dispatchAction({
            type: 'brush',
            areas: [
                {
                    brushType: 'lineX',
                    coordRange: [0, 1],
                    xAxisIndex: 0
                }
            ]
        });
        flushFrame(chart);

        const symbol3 = getSeriesItemEl(chart, 0, 3) as any;
        const symbolPath3 = symbol3.getSymbolPath() as Path;
        expect(getFillAlpha(symbolPath3)).toBeCloseTo(0.1);

        const pt = chart.convertToPixel({ seriesIndex: 0 }, [3, 40]);
        chart.dispatchAction({
            type: 'updateAxisPointer',
            currTrigger: 'mousemove',
            x: pt[0],
            y: pt[1]
        });
        flushFrame(chart);
        expect(symbolPath3.currentStates).toContain('emphasis');

        chart.dispatchAction({
            type: 'brush',
            areas: []
        });
        flushFrame(chart);

        chart.dispatchAction({
            type: 'updateAxisPointer',
            currTrigger: 'leave'
        });
        flushFrame(chart);

        expect(symbolPath3.currentStates).toEqual([]);
        expect(getFillAlpha(symbolPath3)).toBeCloseTo(1);
    });
});
