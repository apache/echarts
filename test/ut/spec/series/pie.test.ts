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

import { createChart } from '../../core/utHelper';
import { EChartsType } from '../../../../src/echarts';

describe('series/pie', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart({width: 400, height: 300});
    });
    afterEach(function () {
        chart.dispose();
    });

    function getPercentsAndAngles(values: number[]) {
        chart.setOption({
            animation: false,
            series: [{
                type: 'pie',
                data: values
            }]
        });
        const seriesModel = (chart as any).getModel().getSeriesByIndex(0);
        const data = seriesModel.getData();
        const percents = [];
        const angles = [];
        for (let i = 0; i < data.count(); i++) {
            percents.push(seriesModel.getDataParams(i).percent);
            angles.push(data.getItemLayout(i).angle);
        }
        return {percents, angles};
    }

    it('should split equal values evenly', function () {
        const {percents, angles} = getPercentsAndAngles([1, 1]);
        expect(percents).toEqual([50, 50]);
        expect(angles[0]).toBeCloseTo(Math.PI);
        expect(angles[1]).toBeCloseTo(Math.PI);
    });

    // Each value is finite, but their sum overflows to Infinity.
    it('should split equal values evenly when the sum overflows', function () {
        const {percents, angles} = getPercentsAndAngles([1e308, 1e308]);
        expect(percents).toEqual([50, 50]);
        expect(angles[0]).toBeCloseTo(Math.PI);
        expect(angles[1]).toBeCloseTo(Math.PI);
    });

    it('should keep the ratios of values when the sum overflows', function () {
        const {percents, angles} = getPercentsAndAngles([1.5e308, 1e308, 0.5e308, NaN]);
        expect(percents).toEqual([50, 33.33, 16.67, 0]);
        expect(angles[0]).toBeCloseTo(Math.PI);
        expect(angles[1]).toBeCloseTo(Math.PI * 2 / 3);
        expect(angles[2]).toBeCloseTo(Math.PI / 3);
    });

});
