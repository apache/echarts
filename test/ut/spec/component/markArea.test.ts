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
import { EChartsType } from '../../../../src/echarts';
import MarkerModel from '../../../../src/component/marker/MarkerModel';
import { createChart, removeChart } from '../../core/utHelper';

describe('markArea on the category axis of a bar chart', function () {

    let chart: EChartsType;

    function disposeChart() {
        if (chart) {
            removeChart(chart);
            chart = null;
        }
    }

    afterEach(disposeChart);

    // Long names, so that most ticks and labels are hidden.
    const categories: string[] = [];
    for (let i = 0; i < 60; i++) {
        categories.push('category' + i);
    }

    function render(params: {
        width: number,
        data?: string[],
        axis?: object,
        from: number | string,
        to: number,
        horizontal?: boolean,
        dataZoom?: object
    }) {
        disposeChart();
        const data = params.data || categories;
        const categoryAxis = Object.assign({ type: 'category', data: data }, params.axis);
        chart = createChart({ width: params.width, height: params.width });
        chart.setOption({
            animation: false,
            xAxis: params.horizontal ? {} : categoryAxis,
            yAxis: params.horizontal ? categoryAxis : {},
            dataZoom: params.dataZoom,
            series: [{
                type: 'bar',
                data: data.map(() => 1),
                markArea: {
                    data: [params.horizontal
                        ? [{ yAxis: params.from }, { yAxis: params.to }]
                        : [{ xAxis: params.from }, { xAxis: params.to }]]
                }
            }]
        });
    }

    // The area and the bars, both in pixels along the category axis.
    function measure(dim: 0 | 1 = 0) {
        const series = (chart as any).getModel().getSeriesByIndex(0);
        const areaData = MarkerModel.getMarkerModelFromSeries(series, 'markArea').getData();
        const coords: number[] = areaData.getItemLayout(0).points.map((point: number[]) => point[dim]);
        const barCenter = function (index: number): number {
            const layout = series.getData().getItemLayout(index);
            return dim === 0 ? layout.x + layout.width / 2 : layout.y + layout.height / 2;
        };
        const axis = (chart as any).getModel().getComponent(dim === 0 ? 'xAxis' : 'yAxis').axis;
        return {
            area: [Math.min.apply(null, coords), Math.max.apply(null, coords)],
            barCenter: barCenter,
            // Distance between two neighbouring bars. Negative if the axis goes backwards.
            step: barCenter(1) - barCenter(0),
            axisExtent: axis.getGlobalExtent(true) as number[],
            tickCount: axis.getTicksCoords().length as number
        };
    }

    // `from` and `to` are positions in categories, counted from the center of the first bar.
    function expectArea(from: number, to: number, dim: 0 | 1 = 0) {
        const m = measure(dim);
        const expected = [m.barCenter(0) + from * m.step, m.barCenter(0) + to * m.step].sort((a, b) => a - b);
        expect(m.area[0]).toBeCloseTo(expected[0], 6);
        expect(m.area[1]).toBeCloseTo(expected[1], 6);
    }

    it('should cover its bars when ticks are hidden', function () {
        [2000, 400, 250].forEach(function (width) {
            render({ width: width, from: 5, to: 6 });
            expect(measure().tickCount < 61).toEqual(width < 2000);
            expectArea(4.5, 6.5);

            render({ width: width, from: 30, to: 33 });
            expectArea(29.5, 33.5);
        });
        render({ width: 250, from: 57, to: 59 });
        expectArea(56.5, 59.5);
    });

    it('should cover its bars on an inverse axis and on a y axis', function () {
        render({ width: 250, from: 5, to: 6, axis: { inverse: true } });
        expectArea(4.5, 6.5);

        render({ width: 250, from: 5, to: 6, horizontal: true });
        expectArea(4.5, 6.5, 1);
    });

    it('should cover its bars when axisTick.interval is set', function () {
        [6, (index: number) => index % 7 === 0].forEach(function (interval) {
            render({ width: 600, from: 5, to: 8, axis: { axisTick: { interval: interval } } });
            expectArea(4.5, 8.5);
        });
    });

    it('should go from center to center with alignWithLabel', function () {
        render({ width: 250, from: 5, to: 6, axis: { axisTick: { alignWithLabel: true } } });
        expectArea(5, 6);
    });

    it('should keep its placement with boundaryGap: false when ticks are hidden', function () {
        // Without boundaryGap the end of the area is one category after `to`.
        render({ width: 250, from: 5, to: 6, axis: { boundaryGap: false } });
        expectArea(5, 7);

        // There is no category after the last one.
        render({ width: 250, from: 57, to: 59, axis: { boundaryGap: false } });
        expectArea(57, 59);
    });

    it('should stop at the ends of a zoomed axis', function () {
        const dataZoom = { type: 'inside', startValue: 10, endValue: 49, filterMode: 'none' };
        render({ width: 250, from: 2, to: 20, dataZoom: dataZoom });
        let m = measure();
        expect(m.area[0]).toBeCloseTo(m.axisExtent[0], 6);
        expect(m.area[1]).toBeCloseTo(m.barCenter(20) + m.step / 2, 6);

        render({ width: 250, from: 40, to: 55, dataZoom: dataZoom });
        m = measure();
        expect(m.area[0]).toBeCloseTo(m.barCenter(40) - m.step / 2, 6);
        expect(m.area[1]).toBeCloseTo(m.axisExtent[1], 6);
    });

    it('should accept the two ends in reverse order', function () {
        render({ width: 250, from: 33, to: 30 });
        expectArea(29.5, 33.5);
    });

    it('should start at the first tick, if any, when a category does not exist', function () {
        render({ width: 250, from: 'missing', to: 6 });
        expectArea(-0.5, 6.5);

        const noTicks = { axisTick: { customValues: [] as number[] } };
        expect(() => render({ width: 250, from: 'missing', to: 6, axis: noTicks })).not.toThrow();
    });

    it('should cover the whole axis with two categories and alignWithLabel', function () {
        render({ width: 400, data: ['a', 'b'], from: 0, to: 1, axis: { axisTick: { alignWithLabel: true } } });
        const m = measure();
        expect(m.area).toEqual(m.axisExtent);
    });
});
