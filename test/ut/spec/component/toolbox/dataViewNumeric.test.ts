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
import { EChartsOption } from '../../../../../src/export/option';
import Element from 'zrender/src/Element';

describe('toolbox dataView numeric values', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    function refresh(data: any[], edit?: (text: string) => string, extra?: EChartsOption) {
        chart.setOption({
            animation: false,
            toolbox: {feature: {dataView: {
                title: 'Data View', lang: ['Data View', 'Close', 'Refresh']
            }}},
            xAxis: {type: 'category', data: ['001', '2026', 'C']},
            yAxis: {},
            series: [{name: 'Values', type: 'bar', data}],
            ...extra
        });
        let icon: Element;
        chart.getZr().storage.traverse(function (el) {
            if ((el as Element & {__title?: string}).__title === 'Data View') {
                icon = el;
            }
        });
        icon.trigger('click', null);
        const dom = chart.getDom();
        const textarea = dom.querySelector('textarea');
        if (edit) {
            textarea.value = edit(textarea.value);
        }
        const button = Array.from(dom.querySelectorAll('div')).filter(el => el.textContent === 'Refresh')[0];
        button.click();
        return (chart.getOption().series as any)[0].data;
    }

    it('keeps numeric values on an unchanged refresh', function () {
        expect(refresh([1.25, 0, -2.5])).toEqual([1.25, 0, -2.5]);
    });

    it('parses edits to existing numeric values', function () {
        expect(refresh([1.25, 0, -2.5], text => text.replace('1.25', '2e3'))).toEqual([2000, 0, -2.5]);
    });

    it('keeps numeric item options', function () {
        expect(refresh([{value: 1.25, itemStyle: {color: 'red'}}, 0, -2.5])).toEqual([
            {value: 1.25, itemStyle: {color: 'red'}}, 0, -2.5
        ]);
    });

    it('preserves numeric strings and category names', function () {
        expect(refresh(['1.25', '0', '-2.5'])).toEqual(['1.25', '0', '-2.5']);
        expect((chart.getOption().xAxis as any)[0].data).toEqual(['001', '2026', 'C']);
    });

    it('keeps a missing-value marker entered over a number', function () {
        expect(refresh([1.25, 0, -2.5], text => text.replace('1.25', '-'))).toEqual(['-', 0, -2.5]);
    });

    it('keeps nonnumeric text entered over a number', function () {
        expect(refresh([1.25, 0, -2.5], text => text.replace('1.25', '2026-01-01'))).toEqual([
            '2026-01-01', 0, -2.5
        ]);
    });

    it('leaves newly appended rows as strings', function () {
        expect(refresh([1.25, 0, -2.5], text => text + '\nD\t3.5')).toEqual([1.25, 0, -2.5, '3.5']);
    });

    it('uses the original type of each series', function () {
        refresh([], undefined, {series: [
            {name: 'Numbers', type: 'bar', data: [1.25, 0, -2.5]},
            {name: 'Strings', type: 'line', data: ['1.25', '0', '-2.5']}
        ]});
        const series = chart.getOption().series as any;
        expect(series[0].data).toEqual([1.25, 0, -2.5]);
        expect(series[1].data).toEqual(['1.25', '0', '-2.5']);
    });

    it('does not coerce a string on a time axis', function () {
        const result = refresh(['2026-01-01', '2026-01-02', '2026-01-03'],
            text => text.replace(/\n001\t[^\n]*/, '\n001\t2027'), {yAxis: {type: 'time'}});
        expect(result[0]).toBe('2027');
    });

    it('keeps numeric timestamps on a time axis', function () {
        const values = [1767225600000, 1767312000000, 1767398400000];
        expect(refresh(values, undefined, {yAxis: {type: 'time'}})).toEqual(values);
    });

    it('leaves custom contentToOption results unchanged', function () {
        expect(refresh([1.25, 0, -2.5], undefined, {toolbox: {feature: {dataView: {
            optionToContent: () => document.createElement('div'),
            contentToOption: () => ({series: [{name: 'Values', data: ['2.5', '0', '-2.5']}]})
        }}}})).toEqual(['2.5', '0', '-2.5']);
    });

    it('leaves the non-TSV list parser unchanged', function () {
        expect(refresh([], undefined, {series: [{name: 'Values', type: 'pie', data: [1, 2, 3]}]}))
            .toEqual([1, 2, 3]);
    });
});
