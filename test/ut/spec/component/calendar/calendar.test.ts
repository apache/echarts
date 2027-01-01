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

import { init, EChartsType } from '../../../../../src/echarts.all';
import CalendarModel, {
    CalendarMonthLabelFormatterCallbackParams,
    CalendarYearLabelFormatterCallbackParams
} from '../../../../../src/coord/calendar/CalendarModel';
import type Calendar from '../../../../../src/coord/calendar/Calendar';
import { createChart, removeChart, getECModel } from '../../../core/utHelper';

function getCalendarCoordSys(chart: EChartsType, index = 0): Calendar {
    const model = getECModel(chart).getComponent('calendar', index) as CalendarModel;
    return model.coordinateSystem;
}

function extractSvgTexts(svg: string): string[] {
    const texts: string[] = [];
    const reg = /<text[^>]*>([^<]+)<\/text>/g;
    let match: RegExpExecArray | null;
    while ((match = reg.exec(svg)) != null) {
        texts.push(match[1]);
    }
    return texts;
}

describe('component/calendar', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({ width: 800, height: 300 });
    });

    afterEach(function () {
        removeChart(chart);
    });

    it.each([
        ['0100', '00'],
        ['0789', '89'],
        ['0999', '99'],
        ['1000', '00'],
        ['1900', '00'],
        ['2000', '00'],
        ['2026', '26']
    ])('renders valid four-digit year %s without losing leading zeros', function (year, shortYear) {
        const ssrChart = init(null, null, { renderer: 'svg', ssr: true, width: 700, height: 250 });
        try {
            ssrChart.setOption({
                animation: false,
                calendar: {
                    range: [year + '-01-01', year + '-02-28'],
                    monthLabel: {
                        formatter: '{yyyy}/{yy}-{MM}'
                    }
                }
            });

            const coordSys = getCalendarCoordSys(ssrChart);
            const rangeInfo = coordSys.getRangeInfo();
            expect(rangeInfo.start.y).toEqual(year);
            expect(rangeInfo.end.y).toEqual(year);
            expect(rangeInfo.range).toEqual([year + '-01-01', year + '-02-28']);

            const texts = extractSvgTexts(ssrChart.renderToSVGString());
            expect(texts).toContain(year);
            expect(texts).toContain(year + '/' + shortYear + '-01');
            expect(texts).toContain(year + '/' + shortYear + '-02');
        }
        finally {
            ssrChart.dispose();
        }
    });

    it('renders cross-year range from 0999-12-31 to 1000-01-01', function () {
        const ssrChart = init(null, null, { renderer: 'svg', ssr: true, width: 700, height: 250 });
        try {
            ssrChart.setOption({
                animation: false,
                calendar: {
                    range: ['0999-12-31', '1000-01-01'],
                    monthLabel: {
                        formatter: '{yyyy}/{yy}-{MM}'
                    }
                },
                visualMap: {
                    show: false,
                    min: 0,
                    max: 10
                },
                series: {
                    type: 'heatmap',
                    coordinateSystem: 'calendar',
                    data: [
                        ['0999-12-31', 5],
                        ['1000-01-01', 10]
                    ]
                }
            });

            const coordSys = getCalendarCoordSys(ssrChart);
            const rangeInfo = coordSys.getRangeInfo();
            expect(rangeInfo.range).toEqual(['0999-12-31', '1000-01-01']);
            expect(rangeInfo.allDay).toEqual(2);

            const texts = extractSvgTexts(ssrChart.renderToSVGString());
            expect(texts).toContain('0999-1000');
            expect(texts).toContain('0999/99-12');
            expect(texts).toContain('1000/00-01');
        }
        finally {
            ssrChart.dispose();
        }
    });

    it('supports single year, month, day, month-pair, and reversed range formats for 0100-0999', function () {
        const cases: Array<{
            range: string | string[];
            expectedRange: [string, string];
            expectedDays: number;
        }> = [
            { range: '0999', expectedRange: ['0999-01-01', '0999-12-31'], expectedDays: 365 },
            { range: ['0999'], expectedRange: ['0999-01-01', '0999-12-31'], expectedDays: 365 },
            { range: '0999-02', expectedRange: ['0999-02-01', '0999-02-28'], expectedDays: 28 },
            { range: '0789/2', expectedRange: ['0789-02-01', '0789-02-28'], expectedDays: 28 },
            { range: '0999-02-15', expectedRange: ['0999-02-15', '0999-02-15'], expectedDays: 1 },
            { range: ['0999-01', '0999-02'], expectedRange: ['0999-01-01', '0999-02-01'], expectedDays: 32 },
            { range: ['0999-02-28', '0999-01-01'], expectedRange: ['0999-01-01', '0999-02-28'], expectedDays: 59 }
        ];

        for (let i = 0; i < cases.length; i++) {
            const item = cases[i];
            chart.setOption({
                animation: false,
                calendar: {
                    range: item.range
                }
            }, true);
            const rangeInfo = getCalendarCoordSys(chart).getRangeInfo();
            expect(rangeInfo.range).toEqual(item.expectedRange);
            expect(rangeInfo.allDay).toEqual(item.expectedDays);
        }
    });

    it('supports horizontal and vertical orientations and coordinate conversion for 0999', function () {
        const orients: Array<'horizontal' | 'vertical'> = ['horizontal', 'vertical'];
        for (let i = 0; i < orients.length; i++) {
            const orient = orients[i];
            chart.setOption({
                animation: false,
                calendar: {
                    orient: orient,
                    range: ['0999-01-01', '0999-02-28']
                }
            }, true);

            const coordSys = getCalendarCoordSys(chart);
            const pt = chart.convertToPixel('calendar', ['0999-01-15']);
            expect(Number.isFinite(pt[0])).toBe(true);
            expect(Number.isFinite(pt[1])).toBe(true);

            const timestamp = chart.convertFromPixel('calendar', pt) as unknown as number;
            expect(coordSys.getDateInfo(timestamp).formatedDate).toEqual('0999-01-15');
        }
    });

    it('passes zero-padded year values to monthLabel and yearLabel callbacks', function () {
        const monthParams: Array<{ yyyy: string; yy: string; MM: string; M: number }> = [];
        const yearParams: Array<{ start: string; end: string; nameMap: string }> = [];

        chart.setOption({
            animation: false,
            calendar: {
                range: ['0789-12-01', '0790-01-31'],
                monthLabel: {
                    formatter: function (params: CalendarMonthLabelFormatterCallbackParams) {
                        monthParams.push({
                            yyyy: params.yyyy,
                            yy: params.yy,
                            MM: params.MM,
                            M: params.M
                        });
                        return params.yyyy + '/' + params.yy + '-' + params.MM;
                    }
                },
                yearLabel: {
                    formatter: function (params: CalendarYearLabelFormatterCallbackParams) {
                        yearParams.push({
                            start: params.start,
                            end: params.end,
                            nameMap: params.nameMap
                        });
                        return params.nameMap;
                    }
                }
            }
        });

        expect(monthParams).toEqual([
            { yyyy: '0789', yy: '89', MM: '12', M: 12 },
            { yyyy: '0790', yy: '90', MM: '01', M: 1 }
        ]);
        expect(yearParams).toEqual([
            { start: '0789', end: '0790', nameMap: '0789-0790' }
        ]);
    });

    it('handles repeated setOption updates across historical and modern years', function () {
        const ranges: Array<{ input: string | string[]; expected: [string, string] }> = [
            { input: ['0999-01-01', '0999-02-28'], expected: ['0999-01-01', '0999-02-28'] },
            { input: ['0789-03-01', '0789-04-30'], expected: ['0789-03-01', '0789-04-30'] },
            { input: ['0999-12-31', '1000-01-01'], expected: ['0999-12-31', '1000-01-01'] },
            { input: ['2026-01-01', '2026-02-28'], expected: ['2026-01-01', '2026-02-28'] },
            { input: '0100-02', expected: ['0100-02-01', '0100-02-28'] }
        ];

        for (let i = 0; i < ranges.length; i++) {
            chart.setOption({
                animation: false,
                calendar: {
                    range: ranges[i].input
                }
            });
            expect(getCalendarCoordSys(chart).getRangeInfo().range).toEqual(ranges[i].expected);
        }
    });

    it('handles leap years (0400, 0800) and non-leap years (0100, 0789, 0999)', function () {
        const cases: Array<{ month: string; febEnd: string; year: string; days: number }> = [
            { month: '0400-02', febEnd: '0400-02-29', year: '0400', days: 366 },
            { month: '0800-02', febEnd: '0800-02-29', year: '0800', days: 366 },
            { month: '0100-02', febEnd: '0100-02-28', year: '0100', days: 365 },
            { month: '0789-02', febEnd: '0789-02-28', year: '0789', days: 365 },
            { month: '0999-02', febEnd: '0999-02-28', year: '0999', days: 365 }
        ];

        for (let i = 0; i < cases.length; i++) {
            const item = cases[i];
            chart.setOption({ animation: false, calendar: { range: item.month } }, true);
            expect(getCalendarCoordSys(chart).getRangeInfo().range[1]).toEqual(item.febEnd);

            chart.setOption({ animation: false, calendar: { range: item.year } }, true);
            expect(getCalendarCoordSys(chart).getRangeInfo().allDay).toEqual(item.days);
        }
    });

    it('preserves getDateInfo edge behavior for negative years, five-digit years, and invalid dates', function () {
        chart.setOption({ animation: false, calendar: { range: '2026-01' } });
        const coordSys = getCalendarCoordSys(chart);

        function makeYearDate(year: number, month: number, day: number): Date {
            const d = new Date(2000, month - 1, day);
            d.setFullYear(year);
            return d;
        }

        const neg5 = coordSys.getDateInfo(makeYearDate(-5, 3, 15));
        expect(neg5.y).toEqual('-5');
        expect(neg5.formatedDate).toEqual('-5-03-15');

        const neg50 = coordSys.getDateInfo(makeYearDate(-50, 3, 15));
        expect(neg50.y).toEqual('-50');
        expect(neg50.formatedDate).toEqual('-50-03-15');

        const fiveDigit = coordSys.getDateInfo(makeYearDate(10000, 1, 1));
        expect(fiveDigit.y).toEqual('10000');
        expect(fiveDigit.formatedDate).toEqual('10000-01-01');

        const year79Date = coordSys.getDateInfo(makeYearDate(79, 8, 24));
        expect(year79Date.y).toEqual('0079');
        expect(year79Date.formatedDate).toEqual('0079-08-24');

        const invalid = coordSys.getDateInfo(new Date(NaN));
        expect(invalid.y).toEqual('NaN');
        expect(invalid.formatedDate).toEqual('NaN-NaN-NaN');
        expect(Number.isNaN(invalid.time)).toBe(true);

        const threeDigit = coordSys.getDateInfo('999-01-01');
        expect(threeDigit.y).toEqual('NaN');
        expect(threeDigit.formatedDate).toEqual('NaN-NaN-NaN');
        expect(Number.isNaN(threeDigit.time)).toBe(true);
    });
});
