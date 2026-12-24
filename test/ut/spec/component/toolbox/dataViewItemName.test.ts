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

const DATA_VIEW_TITLE = 'dataViewTitle';

describe('toolbox_dataView_itemName', function () {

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

    /**
     * Open the data view, edit its content and click "Refresh".
     * @return The data of the first series.
     */
    function refreshDataView(series: EChartsOption['series'], edit?: (content: string) => string) {
        chart.setOption({
            toolbox: {
                feature: {
                    dataView: { title: DATA_VIEW_TITLE, lang: ['Data View', 'Close', 'Refresh'] }
                }
            },
            xAxis: {},
            yAxis: {},
            series
        });

        let icon: Element;
        chart.getZr().storage.traverse(function (el) {
            if ((el as Element & { __title?: string }).__title === DATA_VIEW_TITLE) {
                icon = el;
            }
        });
        icon.trigger('click', null);

        const dom = chart.getDom();
        const textarea = dom.querySelector('textarea');
        if (edit) {
            textarea.value = edit(textarea.value);
        }
        Array.from(dom.querySelectorAll('div')).filter(el => el.innerHTML === 'Refresh')[0].click();
        return (chart.getOption().series as any)[0].data;
    }

    it('should keep numeric names', function () {
        expect(refreshDataView({
            type: 'pie',
            name: 'Sales',
            data: [
                { name: '2023', value: 10, itemStyle: { color: 'red' } },
                { name: '2024', value: 30 }
            ]
        })).toEqual([
            { name: '2023', value: 10, itemStyle: { color: 'red' } },
            { name: '2024', value: 30 }
        ]);
    });

    it('should apply edited lines with numeric names', function () {
        expect(refreshDataView({
            type: 'pie',
            name: 'Sales',
            data: [{ name: '2023', value: 10 }, { name: '2024', value: 30 }]
        }, content => content.replace('2024\t30', '2025\t50') + '\n2026\t60')).toEqual([
            { name: '2023', value: 10 },
            { name: '2025', value: 50 },
            { name: '2026', value: 60 }
        ]);
    });

    it('should not take values as names', function () {
        expect(refreshDataView({
            type: 'scatter',
            name: 'Points',
            data: [[1, 2], [3, 4]]
        })).toEqual([[1, 2], [3, 4]]);
        expect(refreshDataView({
            type: 'pie',
            name: 'Values',
            data: [10, 30]
        })).toEqual([10, 30]);
    });

});
