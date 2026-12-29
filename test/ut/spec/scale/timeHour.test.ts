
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

import TimeScale, { calcNiceForTimeScale } from '@/src/scale/Time';
import { getDefaultLocaleModel } from '@/src/core/locale';
import { installScaleBreakHelper } from '@/src/scale/breakImpl';
import { AxisBreakOption } from '@/src/util/types';

// Run with TZ=Australia/Lord_Howe to exercise the 30-minute gap on 4 October 2026.
describe('local hour ticks', function () {
    function at(hour: number, minute = 0) {
        return +new Date(2026, 9, 4, hour, minute);
    }

    function ticks(end: number, splitNumber: number, breakOption?: AxisBreakOption[]) {
        const scale = new TimeScale({locale: getDefaultLocaleModel(), useUTC: false, breakOption});
        scale.setExtent(at(0), end);
        calcNiceForTimeScale(scale, {splitNumber});
        return scale.getTicks().map(tick => tick.value);
    }

    it('resumes whole hours after a partial-hour gap and stays aligned past midnight', function () {
        const expected: number[] = [];
        for (let hour = 0; hour <= 29; hour++) {
            // A full-hour gap can map two consecutive hours to the same instant.
            if (at(hour) !== expected[expected.length - 1]) {
                expected.push(at(hour));
            }
        }
        expect(ticks(at(29), 29)).toEqual(expected);
    });

    it('resumes whole hours when an axis break includes the transition', function () {
        installScaleBreakHelper();
        const start = at(1, 45);
        const end = at(5, 15);
        expect(ticks(at(11), 8, [{start, end}])).toEqual([
            at(0), at(1), start, end, at(6), at(7), at(8), at(9), at(10), at(11)
        ]);
    });

    it('keeps half-hour ticks when the minute level is selected', function () {
        const end = at(0) + 5.5 * 60 * 60 * 1000;
        expect(ticks(end, 9)).toContain(at(4, 30));
    });
});
