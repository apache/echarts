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

describe('pie_expansion_resize', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should not leave old slices in group when resizing with animationTypeUpdate expansion', function () {
        chart.setOption({
            series: [{
                type: 'pie',
                animationTypeUpdate: 'expansion',
                data: [
                    { name: 'A', value: 10 },
                    { name: 'B', value: 20 },
                    { name: 'C', value: 30 }
                ]
            }]
        });

        const getPieGroupCount = () => {
            const seriesModel = (chart as any).getModel().getSeriesByIndex(0);
            const view = (chart as any).getViewOfSeriesModel(seriesModel);
            return view.group.childCount();
        };

        expect(getPieGroupCount()).toBe(3);

        chart.resize({ width: 500, height: 400 });
        expect(getPieGroupCount()).toBe(3);

        chart.setOption({
            series: [{
                data: [
                    { name: 'A', value: 15 },
                    { name: 'B', value: 25 }
                ]
            }]
        });
        expect(getPieGroupCount()).toBe(2);
    });

    it('should clear old slices when switching from transition to expansion', function () {
        chart.setOption({
            series: [{
                type: 'pie',
                animationTypeUpdate: 'transition',
                data: [
                    { name: 'A', value: 10 },
                    { name: 'B', value: 20 }
                ]
            }]
        });

        const getPieGroupCount = () => {
            const seriesModel = (chart as any).getModel().getSeriesByIndex(0);
            const view = (chart as any).getViewOfSeriesModel(seriesModel);
            return view.group.childCount();
        };

        expect(getPieGroupCount()).toBe(2);

        chart.setOption({
            series: [{
                animationTypeUpdate: 'expansion'
            }]
        });
        chart.resize({ width: 600, height: 450 });
        expect(getPieGroupCount()).toBe(2);
    });
});
