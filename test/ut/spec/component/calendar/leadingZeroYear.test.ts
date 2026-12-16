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
import Calendar from '../../../../../src/coord/calendar/Calendar';

describe('calendar_leading_zero_year', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should render calendar for four-digit years with leading zeros and preserve year formatting', function () {
        const formatters: string[] = [];
        chart.setOption({
            visualMap: {
                show: false,
                min: 0,
                max: 20
            },
            calendar: {
                range: ['0999-01-01', '0999-02-28'],
                monthLabel: {
                    formatter: function (params: { yyyy: string; yy: string; MM: string }) {
                        const label = `${params.yyyy}-${params.yy}-${params.MM}`;
                        formatters.push(label);
                        return label;
                    }
                }
            },
            series: [{
                type: 'heatmap',
                coordinateSystem: 'calendar',
                data: [['0999-01-15', 10]]
            }]
        });

        const calendarModel = (chart as any).getModel().getComponent('calendar', 0);
        const coordSys: Calendar = calendarModel.coordinateSystem;
        const info = coordSys.getDateInfo('0999-01-01');
        expect(info.y).toBe('0999');
        expect(info.formatedDate).toBe('0999-01-01');
        expect(formatters).toContain('0999-99-01');
        expect(formatters).toContain('0999-99-02');
    });

    it('should support other leading-zero four-digit years such as 0100 and 0789', function () {
        chart.setOption({
            calendar: [
                { range: ['0100-03-01', '0100-03-15'] },
                { range: '0789' }
            ],
            series: []
        });

        const coordSys0: Calendar = (chart as any).getModel().getComponent('calendar', 0).coordinateSystem;
        const coordSys1: Calendar = (chart as any).getModel().getComponent('calendar', 1).coordinateSystem;
        expect(coordSys0.getDateInfo('0100-03-01').formatedDate).toBe('0100-03-01');
        expect(coordSys1.getDateInfo('0789-01-01').y).toBe('0789');
    });
});
