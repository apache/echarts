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
import { EChartsType } from '@/src/echarts.all';
import { SeriesOption } from '@/src/export/option';

describe('labelLine update', function () {

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    ['pie', 'funnel'].forEach(function (type) {

        function setSeries(seriesOption: object): void {
            chart.setOption({
                animation: false,
                series: [{
                    type,
                    data: [{ name: 'a', value: 1 }, { name: 'b', value: 3 }],
                    ...seriesOption
                } as SeriesOption]
            });
        }

        function isLabelLineShown(): boolean {
            const el = getECModel(chart).getSeriesByIndex(0).getData().getItemGraphicEl(0);
            const labelLine = el.getTextGuideLine();
            return !!labelLine && !labelLine.ignore;
        }

        it(`should show the label line when label.show is changed to true: ${type}`, function () {
            setSeries({ label: { show: false } });
            expect(isLabelLineShown()).toEqual(false);

            setSeries({ label: { show: true } });
            expect(isLabelLineShown()).toEqual(true);

            setSeries({ label: { show: false } });
            expect(isLabelLineShown()).toEqual(false);

            setSeries({ label: { show: true } });
            expect(isLabelLineShown()).toEqual(true);
        });

        it(`should keep the label line hidden if labelLine.show is false: ${type}`, function () {
            setSeries({ label: { show: false }, labelLine: { show: false } });
            setSeries({ label: { show: true } });
            expect(isLabelLineShown()).toEqual(false);

            setSeries({ labelLine: { show: true } });
            expect(isLabelLineShown()).toEqual(true);
        });

        it(`should not show the label line of a single label if label.show of series is false: ${type}`, function () {
            const data = [{ name: 'a', value: 1, label: { show: true } }, { name: 'b', value: 3 }];
            setSeries({ label: { show: false }, data });
            expect(isLabelLineShown()).toEqual(false);

            setSeries({ data });
            expect(isLabelLineShown()).toEqual(false);
        });
    });
});
