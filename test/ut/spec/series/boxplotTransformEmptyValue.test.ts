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

import { each } from 'zrender/src/core/util';
import prepareBoxplotData from '../../../../src/chart/boxplot/prepareBoxplotData';

describe('boxplotTransform_emptyValue', function () {

    const expected = prepareBoxplotData([[10, 11, 12, 13, 14, 40]], null);

    it('should have a box and an outlier without empty values', function () {
        expect(expected).toEqual({
            boxData: [['0', 10, 11.25, 12.5, 13.75, 17.5]],
            outliers: [['0', 40]]
        });
    });

    each([
        {name: 'null', empty: null as unknown},
        {name: 'undefined', empty: undefined as unknown},
        {name: 'dash', empty: '-' as unknown},
        {name: 'empty string', empty: '' as unknown},
        {name: 'NaN', empty: NaN as unknown}
    ], function (emptyCase) {
        it(`should ignore ${emptyCase.name}`, function () {
            const empty = emptyCase.empty as number;
            expect(prepareBoxplotData([[10, 11, 12, 13, 14, 40, empty]], null)).toEqual(expected);
            expect(prepareBoxplotData([[10, empty, 11, 12, 13, empty, 14, 40]], null)).toEqual(expected);
        });
    });

    it('should keep the row of a box that only has empty values', function () {
        const result = prepareBoxplotData([[null, '-' as unknown as number], [1, 2, 3, 4, 5]], null);
        expect(result.boxData).toEqual([
            ['0', NaN, NaN, NaN, NaN, NaN],
            ['1', 1, 2, 3, 4, 5]
        ]);
        expect(result.outliers).toEqual([]);
    });

    it('should not change the source data', function () {
        const row = [3, null, 1, 2];
        prepareBoxplotData([row], null);
        expect(row).toEqual([3, null, 1, 2]);
    });
});
