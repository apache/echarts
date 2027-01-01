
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

import { createChart } from '../../../core/utHelper';
import { EChartsType } from '../../../../../src/echarts';

describe('slider drags in a draggable container', function () {
    let chart: EChartsType;
    let outer: HTMLDivElement;
    let onPress: jest.Mock;
    let onDrag: jest.Mock;

    beforeEach(function () {
        chart = createChart();
        outer = document.createElement('div');
        outer.appendChild(chart.getDom());
        onPress = jest.fn();
        onDrag = jest.fn();
        outer.addEventListener('mousedown', onPress);
        chart.getZr().on('dragstart', onDrag);
        chart.setOption({
            animation: false,
            xAxis: {},
            yAxis: {},
            series: [{type: 'scatter', data: [[0, 0], [50, 50], [100, 100]]}],
            dataZoom: {type: 'slider', start: 20, end: 80},
            visualMap: {type: 'continuous', calculable: true, min: 0, max: 100, range: [20, 80]}
        });
    });

    afterEach(function () {
        chart.dispose();
    });

    function press(x: number, y: number) {
        const event = new MouseEvent('mousedown', {bubbles: true});
        Object.assign(event, {zrX: x, zrY: y});
        chart.getDom().firstElementChild.dispatchEvent(event);
    }

    function handlePoint(cursor: string) {
        const handle = chart.getZr().storage.getDisplayList().find(
            el => el.draggable && el.cursor === cursor
        );
        const rect = handle.getBoundingRect();
        return handle.transformCoordToGlobal(rect.x + rect.width / 2, rect.y + rect.height / 2);
    }

    function pressHandle(cursor: string) {
        const point = handlePoint(cursor);
        press(point[0], point[1]);
        expect(onDrag).toHaveBeenCalledTimes(1);
        expect(onPress).not.toHaveBeenCalled();
    }

    it('starts only the dataZoom drag', function () {
        pressHandle('ew-resize');
    });

    it('starts only the continuous visualMap drag', function () {
        pressHandle('ns-resize');
    });

    function syntheticPress(cursor: string) {
        const point = handlePoint(cursor);
        chart.getZr().handler.dispatch('mousedown', {zrX: point[0], zrY: point[1]});
        expect(onDrag).toHaveBeenCalledTimes(1);
    }

    it('supports coordinate-only dataZoom presses', function () {
        syntheticPress('ew-resize');
    });

    it('supports coordinate-only visualMap presses', function () {
        syntheticPress('ns-resize');
    });

    it('lets a press outside the sliders reach the parent', function () {
        press(5, 5);
        expect(onDrag).not.toHaveBeenCalled();
        expect(onPress).toHaveBeenCalledTimes(1);
    });
});
