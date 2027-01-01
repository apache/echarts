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
import { EChartsOption } from '@/src/export/option';
import { LegendOption } from '@/src/component/legend/LegendModel';
import Element from 'zrender/src/Element';
import ZRText from 'zrender/src/graphic/Text';
import { createChart, getViewGroup } from '../../../core/utHelper';


describe('legend.selector', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart({ width: 600, height: 400 });
    });
    afterEach(function () {
        chart.dispose();
    });

    function makeOption(selector: LegendOption['selector']): EChartsOption {
        return {
            legend: { selector },
            xAxis: { data: ['a'] },
            yAxis: {},
            series: [
                { type: 'bar', name: 'S1', data: [1] },
                { type: 'bar', name: 'S2', data: [2] }
            ]
        };
    }

    // Texts in the legend except the names of the series.
    function getButtonTexts(): string[] {
        const texts: string[] = [];
        getViewGroup(chart, 'legend').traverse(function (el: Element) {
            if (el instanceof ZRText && ['S1', 'S2'].indexOf(el.style.text) < 0) {
                texts.push(el.style.text);
            }
        });
        return texts;
    }

    it('should keep the buttons when the same option is set again', function () {
        chart.setOption(makeOption(true));
        expect(getButtonTexts()).toEqual(['All', 'Inv']);
        chart.setOption(makeOption(true));
        expect(getButtonTexts()).toEqual(['All', 'Inv']);
    });

    it('should show the buttons when `selector: true` is set in an update', function () {
        chart.setOption(makeOption(false));
        expect(getButtonTexts()).toEqual([]);
        chart.setOption({ legend: { selector: true } });
        expect(getButtonTexts()).toEqual(['All', 'Inv']);
        chart.setOption({ legend: { selector: false } });
        expect(getButtonTexts()).toEqual([]);
    });

    it('should support button types and custom titles in an update', function () {
        chart.setOption(makeOption(true));
        chart.setOption({ legend: { selector: ['inverse'] } });
        expect(getButtonTexts()).toEqual(['Inv']);
        chart.setOption({ legend: { selector: [{ type: 'all', title: 'Everything' }, { type: 'inverse' }] } });
        expect(getButtonTexts()).toEqual(['Everything', 'Inv']);
    });

    it('should keep the buttons when other options are updated', function () {
        chart.setOption(makeOption([{ type: 'all', title: 'Everything' }]));
        chart.setOption({ legend: { left: 0 } });
        expect(getButtonTexts()).toEqual(['Everything']);
    });

});
