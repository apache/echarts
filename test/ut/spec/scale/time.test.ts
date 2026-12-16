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
import { ONE_MINUTE } from '@/src/util/time';

describe('TimeScale minor ticks', function () {
    it('uses the full hour to space minor ticks at both ends of a partial range', function () {
        const scale = new TimeScale({useUTC: true, locale: null, breakOption: null});
        scale.setExtent(20 * ONE_MINUTE, 160 * ONE_MINUTE);
        calcNiceForTimeScale(scale, {splitNumber: 2});

        const majorTicks = [20, 60, 120, 160].map(value => value * ONE_MINUTE);
        expect(scale.getTicks().map(tick => tick.value)).toEqual(majorTicks);
        expect(scale.getMinorTicks(4)).toEqual([
            [30, 45], [75, 90, 105], [135, 150]
        ].map(group => group.map(value => value * ONE_MINUTE)));
        expect(scale.getTicks().map(tick => tick.value)).toEqual(majorTicks);
    });

    it('uses the actual length of each month, including leap February', function () {
        const scale = new TimeScale({useUTC: true, locale: null, breakOption: null});
        scale.setExtent(Date.UTC(2024, 0, 20), Date.UTC(2024, 3, 20));
        calcNiceForTimeScale(scale, {splitNumber: 2});

        expect(scale.getMinorTicks(2)).toEqual([
            [],
            [Date.UTC(2024, 1, 15, 12)],
            [Date.UTC(2024, 2, 16, 12)],
            [Date.UTC(2024, 3, 16)]
        ]);
    });
});
