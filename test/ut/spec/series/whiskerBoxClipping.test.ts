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
import { createChart, getECModel, removeChart } from '../../core/utHelper';

describe('whisker box clipping', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({width: 400, height: 300});
    });

    afterEach(function () {
        removeChart(chart);
    });

    function getElement() {
        return getECModel(chart).getSeriesByIndex(0).getData().getItemGraphicEl(0);
    }

    it('keeps the visible part of a boxplot when zooming between quartiles', function () {
        chart.setOption({
            animation: false,
            xAxis: {type: 'category', data: ['A']},
            yAxis: {min: 0, max: 100},
            series: [{type: 'boxplot', data: [[10, 30, 50, 70, 90]]}]
        });
        expect(getElement().getClipPath()).toBeFalsy();

        chart.setOption({yAxis: {min: 35, max: 45}});
        expect(getElement()).toBeTruthy();
        expect(getElement().getClipPath()).toBeTruthy();

        chart.setOption({yAxis: {min: 91, max: 95}});
        expect(getElement()).toBeFalsy();
    });

    it('clips a horizontal whisker that spans the visible range', function () {
        chart.setOption({
            animation: false,
            xAxis: {min: 15, max: 25},
            yAxis: {type: 'category', data: ['A']},
            series: [{type: 'boxplot', data: [[10, 30, 50, 70, 90]]}]
        });
        expect(getElement()).toBeTruthy();
        expect(getElement().getClipPath()).toBeTruthy();
    });

    it('clips a candlestick wick that spans the visible range', function () {
        chart.setOption({
            animation: false,
            xAxis: {type: 'category', data: ['A']},
            yAxis: {min: 75, max: 85},
            series: [{type: 'candlestick', data: [[30, 70, 10, 90]]}]
        });
        expect(getElement()).toBeTruthy();
        expect(getElement().getClipPath()).toBeTruthy();
    });
});
