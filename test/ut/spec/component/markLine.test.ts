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
import MarkerModel from '@/src/component/marker/MarkerModel';
import Group from 'zrender/src/graphic/Group';

describe('markLine with dataZoom', function () {
    let chart: ReturnType<typeof createChart>;

    function lines() {
        const series = getECModel(chart).getSeriesByIndex(0);
        return MarkerModel.getMarkerModelFromSeries(series, 'markLine').getData();
    }

    function zoom(filterMode: 'filter' | 'empty' | 'weakFilter' | 'none') {
        chart.setOption({
            animation: false,
            grid: {left: 40, right: 40, top: 20, bottom: 20},
            xAxis: {type: 'value', min: 0, max: 10},
            yAxis: {type: 'value', min: 0, max: 10},
            dataZoom: {type: 'inside', xAxisIndex: 0, start: 20, end: 80, filterMode},
            series: [{
                type: 'line',
                data: [[0, 0], [5, 5], [10, 10]],
                markLine: {
                    data: [
                        [{coord: [0, 1]}, {coord: [10, 9]}],
                        [{coord: [5, 5]}, {coord: [10, 9]}],
                        [{coord: [0, 3]}, {coord: [1, 4]}],
                        {yAxis: 7}
                    ]
                }
            }]
        });
    }

    beforeEach(function () {
        chart = createChart({width: 480, height: 340});
    });

    afterEach(function () {
        chart.dispose();
    });

    (['filter', 'empty', 'weakFilter'] as const).forEach(function (mode) {
        it('keeps the single-axis line under ' + mode, function () {
            zoom(mode);
            expect(lines().count()).toBe(1);
            expect(lines().getItemLayout(0)).toEqual([[40, 110], [440, 110]]);
        });
    });

    it('clips crossing lines and restores their symbols after zooming out with none', function () {
        zoom('none');
        expect(lines().count()).toBe(3);
        const points = lines().getItemLayout(0);
        expect(points[0][0]).toBeCloseTo(40);
        expect(points[0][1]).toBeCloseTo(242);
        expect(points[1][0]).toBeCloseTo(440);
        expect(points[1][1]).toBeCloseTo(98);
        const crossing = lines().getItemGraphicEl(0) as Group;
        const partial = lines().getItemGraphicEl(1) as Group;
        expect(crossing.childOfName('fromSymbol')).toBeFalsy();
        expect(crossing.childOfName('toSymbol')).toBeFalsy();
        expect(partial.childOfName('fromSymbol')).toBeTruthy();
        expect(partial.childOfName('toSymbol')).toBeFalsy();

        chart.dispatchAction({type: 'dataZoom', start: 0, end: 100});
        expect(lines().count()).toBe(4);
        const restored = lines().getItemGraphicEl(0) as Group;
        expect(restored.childOfName('fromSymbol')).toBeTruthy();
        expect(restored.childOfName('toSymbol')).toBeTruthy();
    });
});
