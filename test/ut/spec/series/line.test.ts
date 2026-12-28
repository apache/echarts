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


describe('line', function () {

    function getSeriesData(chart: ReturnType<typeof createChart>) {
        return (chart as any).getModel().getSeriesByIndex(0).getData();
    }

    it('should show labels when symbol is none', function () {
        const chart = createChart({width: 400, height: 300});

        try {
            chart.setOption({
                animation: false,
                xAxis: {type: 'category', data: ['Mon', 'Tue']},
                yAxis: {type: 'value'},
                series: [{
                    type: 'line',
                    symbol: 'none',
                    label: {show: true},
                    data: [120, 200]
                }]
            });

            const el = getSeriesData(chart).getItemGraphicEl(0);
            expect(el).toBeTruthy();
            const text = el.getSymbolPath().getTextContent();
            expect(text).toBeTruthy();
            expect(String(text.style.text)).toContain('120');
        }
        finally {
            chart.dispose();
        }
    });

    it('should show a per-item label when symbol is none', function () {
        const chart = createChart({width: 400, height: 300});

        try {
            chart.setOption({
                animation: false,
                xAxis: {type: 'category', data: ['Mon', 'Tue']},
                yAxis: {type: 'value'},
                series: [{
                    type: 'line',
                    symbol: 'none',
                    data: [
                        {value: 120, label: {show: true}},
                        200
                    ]
                }]
            });

            const data = getSeriesData(chart);
            expect(data.getItemGraphicEl(0)).toBeTruthy();
            expect(data.getItemGraphicEl(1)).toBeFalsy();
        }
        finally {
            chart.dispose();
        }
    });

    it('should not create a symbol element for symbol none without a label', function () {
        const chart = createChart({width: 400, height: 300});

        try {
            chart.setOption({
                animation: false,
                xAxis: {type: 'category', data: ['Mon', 'Tue']},
                yAxis: {type: 'value'},
                series: [{
                    type: 'line',
                    symbol: 'none',
                    data: [120, 200]
                }]
            });

            expect(getSeriesData(chart).getItemGraphicEl(0)).toBeFalsy();
        }
        finally {
            chart.dispose();
        }
    });

});
