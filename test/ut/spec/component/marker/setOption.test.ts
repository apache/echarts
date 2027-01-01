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
import { EChartsOption } from '../../../../../src/export/option';

describe('marker_setOption', function () {

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({width: 400, height: 300});
    });

    afterEach(function () {
        chart.dispose();
    });

    const seriesData = [[10, 10], [20, 20], [30, 15], [40, 10]];

    const markers = {
        markLine: {data: [{xAxis: 15}, {xAxis: 25}]},
        markPoint: {data: [{coord: [20, 20]}, {coord: [30, 15]}]},
        markArea: {data: [[{xAxis: 15}, {xAxis: 25}], [{xAxis: 30}, {xAxis: 35}]]}
    };
    type MarkerType = keyof typeof markers;
    const markerTypes: MarkerType[] = ['markLine', 'markPoint', 'markArea'];

    function makeBaseOption(): EChartsOption {
        return {
            animation: false,
            xAxis: {type: 'value'},
            yAxis: {type: 'value'},
            series: [{type: 'line', data: seriesData}]
        };
    }

    function makeSeriesWithMarker(markerType: MarkerType): EChartsOption['series'] {
        return [{type: 'line', data: seriesData, [markerType]: markers[markerType]}];
    }

    function countMarkerComponents(markerType: MarkerType): number {
        return getECModel(chart).queryComponents({mainType: markerType}).length;
    }

    markerTypes.forEach(function (markerType) {

        it(`${markerType} added to a series by plain setOption`, function () {
            chart.setOption(makeBaseOption());
            expect(countMarkerComponents(markerType)).toEqual(0);

            chart.setOption({series: makeSeriesWithMarker(markerType)});
            expect(countMarkerComponents(markerType)).toEqual(1);
        });

        // `getOption()` returns `markLine: []` if no markLine has been used yet. Passing it
        // back used to prevent the marker component from being created. See #21060.
        [false, true].forEach(function (notMerge) {
            it(`${markerType} added to a series based on getOption, notMerge: ${notMerge}`, function () {
                chart.setOption(makeBaseOption());
                const prevOption = chart.getOption() as EChartsOption;
                expect(prevOption[markerType]).toEqual([]);

                chart.setOption({
                    ...prevOption,
                    series: makeSeriesWithMarker(markerType)
                }, notMerge);
                expect(countMarkerComponents(markerType)).toEqual(1);
            });
        });

        it(`${markerType} is not created if no series uses it`, function () {
            chart.setOption(makeBaseOption());
            chart.setOption(chart.getOption(), true);
            expect(countMarkerComponents(markerType)).toEqual(0);
        });

    });

});
