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
import DataZoomModel from '../../../../../src/component/dataZoom/DataZoomModel';

function dispatchPan(chart: EChartsType, startX: number, endX: number, y: number) {
    const zr = chart.getZr();
    const noop = () => {};
    zr.handler.dispatch('mousedown', { zrX: startX, zrY: y, offsetX: startX, offsetY: y, which: 1, buttons: 1, preventDefault: noop, stopPropagation: noop });
    zr.handler.dispatch('mousemove', { zrX: endX, zrY: y, offsetX: endX, offsetY: y, which: 1, buttons: 1, preventDefault: noop, stopPropagation: noop });
    zr.handler.dispatch('mouseup', { zrX: endX, zrY: y, offsetX: endX, offsetY: y, which: 1, buttons: 0, preventDefault: noop, stopPropagation: noop });
}

describe('dataZoom/InsideZoomView', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({ width: 400, height: 300 });
    });

    afterEach(function () {
        chart.dispose();
    });

    it('pans category axis with boundaryGap when only a single category is shown', async function () {
        const categories = Array.from({ length: 10 }, (_, i) => `Cat ${i}`);
        chart.setOption({
            xAxis: { type: 'category', data: categories },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'inside', throttle: 0, startValue: 0, endValue: 0 }],
            series: [{ type: 'bar', data: categories.map((_, i) => i + 1) }]
        });

        dispatchPan(chart, 350, 50, 150);
        await new Promise(resolve => setTimeout(resolve, 150));

        const dzModel = getECModel(chart).getComponent('dataZoom', 0) as DataZoomModel;
        const [startPct, endPct] = dzModel.getPercentRange();
        expect(startPct).toBeGreaterThan(0);
        expect(endPct).toEqual(startPct);
        const [startValue, endValue] = dzModel.getValueRange('x', 0);
        expect(startValue).toBeGreaterThan(0);
        expect(endValue).toEqual(startValue);
    });

    it('pans inverse category axis with a single visible category', async function () {
        const categories = Array.from({ length: 10 }, (_, i) => `Cat ${i}`);
        chart.setOption({
            xAxis: { type: 'category', inverse: true, data: categories },
            yAxis: { type: 'value' },
            dataZoom: [{ type: 'inside', throttle: 0, startValue: 0, endValue: 0 }],
            series: [{ type: 'bar', data: categories.map((_, i) => i + 1) }]
        });

        dispatchPan(chart, 80, 340, 150);
        await new Promise(resolve => setTimeout(resolve, 150));

        const dzModel = getECModel(chart).getComponent('dataZoom', 0) as DataZoomModel;
        const [startPct, endPct] = dzModel.getPercentRange();
        expect(startPct).toBeGreaterThan(0);
        expect(endPct).toEqual(startPct);
        const [startValue, endValue] = dzModel.getValueRange('x', 0);
        expect(startValue).toBeGreaterThan(0);
        expect(endValue).toEqual(startValue);
    });
});
