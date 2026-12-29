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

import { createChart, getViewGroup } from '../../../core/utHelper';
import { EChartsType } from '../../../../../src/echarts';

describe('toolbox.dataView', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
        chart.setOption({
            toolbox: {feature: {dataView: {}}},
            xAxis: {type: 'category', data: ['Mon']},
            yAxis: {},
            series: [{name: 'Sales', type: 'bar', data: [10]}]
        });
    });

    afterEach(function () {
        chart.dispose();
    });

    function openDataView() {
        getViewGroup(chart, 'toolbox').childAt(0).trigger('click', null);
        return chart.getDom().querySelector('textarea');
    }

    it('refreshes the open data view in place after setOption', function () {
        const textarea = openDataView();
        expect(textarea.value).toContain('Mon\t10');

        chart.setOption({series: [{data: [20]}]});
        expect(chart.getDom().querySelector('textarea')).toBe(textarea);
        expect(textarea.value).toContain('Mon\t20');

        chart.setOption({xAxis: {data: ['Tue']}, series: [{data: [30]}]});
        expect(textarea.value).toContain('Tue\t30');
    });

    it('preserves unsaved edits on setOption', function () {
        const textarea = openDataView();
        textarea.value = textarea.value.replace('10', '15');
        chart.setOption({series: [{data: [20]}]});
        expect(textarea.value).toContain('Mon\t15');
    });

    it('updates a read-only view until it is closed', function () {
        chart.setOption({toolbox: {feature: {dataView: {readOnly: true}}}});
        const textarea = openDataView();
        chart.setOption({series: [{data: [20]}]}, {lazyUpdate: true});
        chart.resize();
        expect(textarea.value).toContain('Mon\t20');

        const buttons = textarea.parentElement.nextElementSibling;
        (buttons.lastElementChild as HTMLElement).click();
        chart.setOption({series: [{data: [30]}]});
        expect(chart.getDom().querySelector('textarea')).toBeNull();
        expect(openDataView().value).toContain('Mon\t30');
    });

    it('applies edits to the current category axis even if the text did not change', function () {
        const textarea = openDataView();
        chart.setOption({
            xAxis: [{}, {type: 'category', data: ['Mon']}],
            series: [{xAxisIndex: 1}]
        });
        textarea.value = textarea.value.replace('Mon', 'Tue');
        const buttons = textarea.parentElement.nextElementSibling;
        (buttons.firstElementChild as HTMLElement).click();

        expect(chart.getOption().xAxis).toMatchObject([{data: ['Mon']}, {data: ['Tue']}]);
        expect(chart.getDom().querySelector('textarea')).toBeNull();
    });
});
