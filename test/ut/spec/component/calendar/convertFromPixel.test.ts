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
import { format } from '../../../../../src/util/time';

describe('calendar_convertFromPixel', function () {

    const LEFT = 100;
    const TOP = 50;
    const CELL_SIZE = 20;

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    /**
     * @param week The week index in the calendar, from 0.
     * @param day The day index in the week, from 0.
     */
    function getDate(orient: 'horizontal' | 'vertical', week: number, day: number): string {
        const [x, y] = orient === 'vertical' ? [day, week] : [week, day];
        const time = chart.convertFromPixel('calendar', [
            LEFT + (x + 0.5) * CELL_SIZE,
            TOP + (y + 0.5) * CELL_SIZE
        ]) as unknown as number;
        return time == null ? null : format(time, '{yyyy}-{MM}-{dd}', false);
    }

    (['horizontal', 'vertical'] as const).forEach(function (orient) {
        it('should return dates only for the cells in range when ' + orient, function () {
            chart.setOption({
                calendar: {
                    left: LEFT,
                    top: TOP,
                    cellSize: CELL_SIZE,
                    orient,
                    // From Thursday to Thursday, five weeks.
                    range: '2024-02',
                    dayLabel: { firstDay: 0 }
                }
            });

            const dates: string[] = [];
            for (let week = -1; week <= 5; week++) {
                for (let day = -1; day <= 7; day++) {
                    const date = getDate(orient, week, day);
                    date && dates.push(date);
                }
            }

            const expected: string[] = [];
            for (let i = 1; i <= 29; i++) {
                expected.push('2024-02-' + (i < 10 ? '0' + i : i));
            }
            expect(dates).toEqual(expected);
            expect(getDate(orient, 0, 3)).toEqual(null);
            expect(getDate(orient, 0, 4)).toEqual('2024-02-01');
            expect(getDate(orient, 4, 4)).toEqual('2024-02-29');
            expect(getDate(orient, 4, 5)).toEqual(null);
        });
    });

});
