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
import Element from 'zrender/src/Element';

const DATA_VIEW_TITLE = 'dataViewTitle';

function openDataView(chart: EChartsType): HTMLTextAreaElement {
    let icon: Element;
    chart.getZr().storage.traverse(function (el) {
        if ((el as Element & { __title?: string }).__title === DATA_VIEW_TITLE) {
            icon = el;
        }
    });
    icon.trigger('click', null);
    return chart.getDom().querySelector('textarea');
}

function clickButton(chart: EChartsType, text: string): void {
    const buttons = chart.getDom().querySelectorAll('div');
    for (let i = 0; i < buttons.length; i++) {
        if (buttons[i].innerHTML === text) {
            buttons[i].click();
            return;
        }
    }
}

describe('toolbox_dataView', function () {

    let chart: EChartsType;
    beforeEach(function () {
        jest.useFakeTimers();
        chart = createChart();
    });

    afterEach(function () {
        jest.runOnlyPendingTimers();
        jest.useRealTimers();
        chart.dispose();
    });

    function setBarOption(xAxisData: any[]): void {
        chart.setOption({
            toolbox: {
                feature: {
                    dataView: {
                        title: DATA_VIEW_TITLE,
                        lang: ['Data View', 'Close', 'Refresh']
                    }
                }
            },
            xAxis: {
                type: 'category',
                data: xAxisData
            },
            yAxis: {},
            series: [{
                name: 'Value',
                type: 'bar',
                data: [7, 3]
            }]
        });
    }

    it('should keep category item options when refreshing an unchanged table', function () {
        const styledItem = {
            value: 'Actual',
            textStyle: { color: '#cc2244', fontWeight: 'bold' as const }
        };
        setBarOption([styledItem, 'Plan']);

        openDataView(chart);
        clickButton(chart, 'Refresh');

        const xAxisData = (chart.getOption().xAxis as any)[0].data;
        expect(xAxisData).toEqual([styledItem, 'Plan']);
    });

    it('should apply edited categories and values', function () {
        setBarOption([{
            value: 'Actual',
            textStyle: { color: '#cc2244' }
        }, 'Plan']);

        const textarea = openDataView(chart);
        textarea.value = textarea.value
            .replace('Actual\t7', 'Real\t8')
            .replace('Plan\t3', 'Target\t4');
        clickButton(chart, 'Refresh');

        const xAxisData = (chart.getOption().xAxis as any)[0].data;
        expect(xAxisData).toEqual([{
            value: 'Real',
            textStyle: { color: '#cc2244' }
        }, 'Target']);
        expect((chart.getOption().series as any)[0].data.map(Number)).toEqual([8, 4]);
    });

});
