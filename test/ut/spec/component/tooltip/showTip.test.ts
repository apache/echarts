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

describe('tooltip_showTip', function () {

    let chart: EChartsType;

    afterEach(function () {
        chart.dispose();
    });

    type FormatterParam = {seriesName: string, dataIndex: number, value: unknown};

    function showTipAndCollect(
        option: {xAxis: unknown, yAxis: unknown, series: unknown[]},
        payload: {seriesIndex: number, dataIndex: number}
    ): [string, number, unknown][] {
        let result: [string, number, unknown][] = null;
        chart = createChart({width: 400, height: 300});
        chart.setOption({
            animation: false,
            tooltip: {
                trigger: 'axis',
                showDelay: 0,
                formatter: function (params: FormatterParam[]) {
                    result = params.map(function (param) {
                        return [param.seriesName, param.dataIndex, param.value];
                    });
                    return '';
                }
            },
            xAxis: option.xAxis,
            yAxis: option.yAxis,
            series: option.series
        });
        chart.dispatchAction({
            type: 'showTip',
            seriesIndex: payload.seriesIndex,
            dataIndex: payload.dataIndex
        });
        return result;
    }

    // `showTip` by `seriesIndex` and `dataIndex` used to show nothing if the value of
    // that data item is empty, because the item has no position on the value axis.
    // See #20773.
    [null, undefined, NaN, '-'].forEach(function (emptyValue) {
        it('should show axis tooltip on a data item whose value is ' + emptyValue, function () {
            const result = showTipAndCollect({
                xAxis: {type: 'category', data: ['a', 'b', 'c']},
                yAxis: {type: 'value'},
                series: [
                    {type: 'line', name: 'first', data: [emptyValue, 5, 6]},
                    {type: 'line', name: 'second', data: [1, 2, 3]}
                ]
            }, {seriesIndex: 0, dataIndex: 0});

            expect(result).not.toEqual(null);
            expect(result.map(item => [item[0], item[1]])).toEqual([['first', 0], ['second', 0]]);
        });
    });

    it('should show axis tooltip on an empty value when the category axis is vertical', function () {
        const result = showTipAndCollect({
            xAxis: {type: 'value'},
            yAxis: {type: 'category', data: ['a', 'b', 'c']},
            series: [
                {type: 'bar', name: 'first', data: [1, null, 3]},
                {type: 'bar', name: 'second', data: [1, 2, 3]}
            ]
        }, {seriesIndex: 0, dataIndex: 1});

        expect(result).not.toEqual(null);
        expect(result.map(item => [item[0], item[1]])).toEqual([['first', 1], ['second', 1]]);
    });

    it('should show axis tooltip on an empty value on a value axis', function () {
        const result = showTipAndCollect({
            xAxis: {type: 'value'},
            yAxis: {type: 'value'},
            series: [
                {type: 'line', name: 'first', data: [[1, null], [2, 5]]},
                {type: 'line', name: 'second', data: [[1, 0], [2, 1]]}
            ]
        }, {seriesIndex: 0, dataIndex: 0});

        expect(result).toEqual([['first', 0, [1, null]], ['second', 0, [1, 0]]]);
    });

    it('should not show axis tooltip if the data item has no position on any axis', function () {
        const result = showTipAndCollect({
            xAxis: {type: 'value'},
            yAxis: {type: 'value'},
            series: [
                {type: 'line', name: 'first', data: [[null, null], [2, 5]]},
                {type: 'line', name: 'second', data: [[1, 0], [2, 1]]}
            ]
        }, {seriesIndex: 0, dataIndex: 0});

        expect(result).toEqual(null);
    });

    it('should keep showing axis tooltip on a non-empty value', function () {
        const result = showTipAndCollect({
            xAxis: {type: 'category', data: ['a', 'b', 'c']},
            yAxis: {type: 'value'},
            series: [
                {type: 'line', name: 'first', data: [null, 5, 6]},
                {type: 'line', name: 'second', data: [1, 2, 3]}
            ]
        }, {seriesIndex: 0, dataIndex: 1});

        expect(result).toEqual([['first', 1, 5], ['second', 1, 2]]);
    });

});
