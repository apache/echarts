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

import { createChart, removeChart, getECModel } from '../../core/utHelper';
import { EChartsType } from '@/src/echarts';

describe('boxplotTransform_header', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart({width: 400, height: 300});
    });
    afterEach(function () {
        removeChart(chart);
    });

    function boxCount(source: number[][], sourceHeader: boolean): number {
        chart.setOption({
            animation: false,
            dataset: [
                {source: source, sourceHeader: sourceHeader},
                {transform: {type: 'boxplot'}}
            ],
            xAxis: {type: 'category'},
            yAxis: {type: 'value'},
            series: [{type: 'boxplot', datasetIndex: 1}]
        });
        return getECModel(chart).getSeriesByIndex(0).getData().count();
    }

    // A source that declares `sourceHeader: true` names its columns in the first row; that row
    // is a header, not a sample, so the transform must not turn it into an extra box.
    it('should not treat the header row as a sample', function () {
        expect(boxCount([[10, 11, 12, 13, 14], [1, 2, 3, 4, 5], [2, 3, 4, 5, 6]], true)).toBe(2);
    });

    it('should not treat a text header row as a sample', function () {
        // The reported case also happens when the header cells are strings rather than numbers.
        const source = [
            ['a', 'b', 'c', 'd', 'e'],
            [1, 2, 3, 4, 5],
            [2, 3, 4, 5, 6]
        ];
        expect(boxCount(source as unknown as number[][], true)).toBe(2);
    });

    it('should still use every row when there is no header', function () {
        expect(boxCount([[1, 2, 3, 4, 5], [2, 3, 4, 5, 6]], false)).toBe(2);
    });
});
