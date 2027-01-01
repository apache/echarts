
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

import { EChartsType } from '@/src/echarts.all';
import CartesianAxisModel from '@/src/coord/cartesian/AxisModel';
import { createChart, getECModel } from '../../core/utHelper';

describe('log axis boundaryGap', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    function getExtent() {
        const axisModel = getECModel(chart).getComponent('yAxis') as CartesianAxisModel;
        return axisModel.axis.scale.rawExtentInfo.makeNoZoom();
    }

    it('pads both ends by the same fraction of the log span (#21058)', function () {
        chart.setOption({
            xAxis: {type: 'category'},
            yAxis: {type: 'log', boundaryGap: ['5%', '5%']},
            series: [{type: 'line', data: [1, 10000]}]
        });

        const extent = getExtent();
        expect(extent[0]).toBeCloseTo(Math.pow(10, -0.2), 10);
        expect(extent[1]).toBeCloseTo(Math.pow(10, 4.2), 8);
    });

    it('respects fixed bounds and leaves an unpadded endpoint unchanged', function () {
        chart.setOption({
            xAxis: {type: 'category'},
            yAxis: {type: 'log', logBase: 2, boundaryGap: [0.25, 0.5], min: 'dataMin'},
            series: [{type: 'line', data: [3, 48]}]
        });

        const extent = getExtent();
        expect(extent[0]).toBe(3);
        expect(extent[1]).toBeCloseTo(192, 10);

        chart.setOption({yAxis: {min: null, max: 50, boundaryGap: [0, 0.5]}});
        expect(getExtent()).toEqual([3, 50]);
    });

    it('keeps the data extent when logarithmic padding exceeds the numeric range', function () {
        chart.setOption({
            xAxis: {type: 'category'},
            yAxis: {type: 'log', boundaryGap: [0.5, 0.5]},
            series: [{type: 'line', data: [1e-200, 1e200]}]
        });

        expect(getExtent()).toEqual([1e-200, 1e200]);
    });
});
