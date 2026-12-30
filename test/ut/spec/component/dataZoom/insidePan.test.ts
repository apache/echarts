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
import GridModel from '../../../../../src/coord/cartesian/GridModel';


describe('dataZoom/inside/pan', function () {

    const categories = Array.from({ length: 30 }, (_, i) => 'c' + i);

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    function setCategoryChart(dim: 'x' | 'y', startValue: number, endValue: number, boundaryGap?: boolean) {
        const categoryAxis = boundaryGap == null
            ? { type: 'category', data: categories }
            : { type: 'category', data: categories, boundaryGap: boundaryGap };
        const valueAxis = { type: 'value' };
        chart.setOption({
            animation: false,
            xAxis: dim === 'x' ? categoryAxis : valueAxis,
            yAxis: dim === 'y' ? categoryAxis : valueAxis,
            dataZoom: [{
                type: 'inside',
                [dim + 'AxisIndex']: 0,
                startValue: startValue,
                endValue: endValue
            }],
            series: [{ type: 'bar', data: categories.map((_, i) => i + 1) }]
        });
    }

    // Drag across the whole plot in the direction that moves the window forward.
    function dragFullPlot(dim: 'x' | 'y') {
        const rect = (getECModel(chart).getComponent('grid', 0) as GridModel).coordinateSystem.getRect();
        const handler = chart.getZr().handler;
        const point = (x: number, y: number) => ({
            zrX: x, zrY: y, which: 1, preventDefault() {}, stopPropagation() {}
        });
        const from = dim === 'x'
            ? point(rect.x + rect.width, rect.y + rect.height / 2)
            : point(rect.x + rect.width / 2, rect.y);
        const to = dim === 'x'
            ? point(rect.x, rect.y + rect.height / 2)
            : point(rect.x + rect.width / 2, rect.y + rect.height);
        handler.dispatch('mousedown', from);
        handler.dispatch('mousemove', to);
        handler.dispatch('mouseup', to);
    }

    function getWindow() {
        const dataZoom = (chart.getOption() as any).dataZoom[0];
        return [dataZoom.startValue, dataZoom.endValue];
    }

    it('moves when only one category is shown', function () {
        setCategoryChart('x', 0, 0);
        dragFullPlot('x');
        expect(getWindow()).toEqual([1, 1]);
    });

    it('moves when only one category is shown on a vertical axis', function () {
        setCategoryChart('y', 0, 0);
        dragFullPlot('y');
        expect(getWindow()).toEqual([1, 1]);
    });

    it('moves when only one category is shown and boundaryGap is false', function () {
        setCategoryChart('x', 0, 0, false);
        dragFullPlot('x');
        expect(getWindow()).toEqual([1, 1]);
    });

    it('keeps the pan distance when more than one category is shown', function () {
        setCategoryChart('x', 0, 1);
        dragFullPlot('x');
        expect(getWindow()).toEqual([1, 2]);
    });

});
