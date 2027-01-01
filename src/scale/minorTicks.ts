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

import { getPrecision, round } from '../util/number';
import { ParsedAxisBreakList } from '../util/types';
import { getScaleBreakHelper } from './break';
import { getIntervalPrecision } from './helper';
import Scale from './Scale';


/**
 * Whether splitting `[0, next]` rather than `[prev, next]` puts the minor ticks of a log axis on
 * rounder values. For example, for major ticks `1` and `10`:
 *  - With `splitNumber: 5`, `[0, 10]` gives `2, 4, 6, 8`, but `[1, 10]` gives `2.8, 4.6, 6.4, 8.2`.
 *  - With `splitNumber: 9`, `[1, 10]` gives `2, 3, ..., 9`, but `[0, 10]` gives `1.11, 2.22, ...`.
 */
function shouldSplitFromZero(prevVal: number, nextVal: number, splitNumber: number): boolean {
    const ratio = round(nextVal / prevVal, 10);
    return ratio >= splitNumber
        && getPrecision(round(ratio / splitNumber, 10)) < getPrecision(round((ratio - 1) / splitNumber, 10));
}

export function getMinorTicks(
    scale: Scale,
    splitNumber: number,
    breaks: ParsedAxisBreakList,
    scaleInterval: number,
    isLog?: boolean
): number[][] {
    const ticks = scale.getTicks({
        expandToNicedExtent: true,
    });
    // NOTE: In log-scale, do not support minor ticks when breaks exist.
    //  because currently log-scale minor ticks is calculated based on raw values
    //  rather than log-transformed value, due to an odd effect when breaks exist.
    const minorTicks = [];
    const extent = scale.getExtent();

    for (let i = 1; i < ticks.length; i++) {
        const nextTick = ticks[i];
        const prevTick = ticks[i - 1];

        if (prevTick.break || nextTick.break) {
            // Do not build minor ticks to the adjacent ticks to breaks ticks,
            // since the interval might be irregular.
            continue;
        }

        let count = 0;
        const minorTicksGroup = [];
        const splitStart = isLog && shouldSplitFromZero(prevTick.value, nextTick.value, splitNumber)
            ? 0 : prevTick.value;
        const interval = nextTick.value - splitStart;
        const minorInterval = interval / splitNumber;
        const minorIntervalPrecision = getIntervalPrecision(minorInterval);

        while (count < splitNumber - 1) {
            const minorTick = round(splitStart + (count + 1) * minorInterval, minorIntervalPrecision);

            // For the first and last interval. The count may be less than splitNumber.
            if (minorTick > extent[0] && minorTick < extent[1]
                // The first one may coincide with `prevTick` when splitting from zero.
                && minorTick > round(prevTick.value, minorIntervalPrecision)
            ) {
                minorTicksGroup.push(minorTick);
            }
            count++;
        }

        const scaleBreakHelper = getScaleBreakHelper();
        scaleBreakHelper && scaleBreakHelper.pruneTicksByBreak(
            'auto',
            minorTicksGroup,
            breaks,
            value => value,
            scaleInterval,
            extent
        );
        minorTicks.push(minorTicksGroup);
    }

    return minorTicks;
}
