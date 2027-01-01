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

import VisualMapping, { VisualMappingOption } from '../../../../../src/visual/VisualMapping';

type PieceList = VisualMappingOption['pieceList'];

function createMapping(pieceList: PieceList) {
    return new VisualMapping({type: 'color', mappingMethod: 'piecewise', pieceList, visual: ['red', 'blue']});
}

const find = VisualMapping.findPieceIndex;

function checkAgainstLinear(pieces: PieceList, values: number[]) {
    // Only the mapping's private copy is prepared for binary search. The caller's
    // mutable array always uses the original two-pass scan.
    const prepared = createMapping(pieces).option.pieceList;
    for (const closest of [false, true]) {
        expect(values.map(value => find(value, prepared, closest)))
            .toEqual(values.map(value => find(value, pieces, closest)));
    }
}

describe('VisualMapping.findPieceIndex', function () {
    it('matches the linear scan at random interval boundaries, in gaps and outside', function () {
        const random: () => number = require('seedrandom')('findPieceIndex');
        for (let run = 0; run < 20; run++) {
            const pieces: PieceList = [];
            const values = [-Infinity, Infinity, NaN, -1000, 1000, Number.MAX_VALUE];
            let end = -100;
            for (let i = 0; i < 100; i++) {
                const start = end + Math.floor(random() * 4);
                const openStart = (i > 0 && start === end && pieces[i - 1].close[1]) || random() < 0.5;
                values.push((end + start) / 2);
                end = start + 1 + Math.floor(random() * 5);
                pieces.push({interval: [start, end], close: [openStart ? 0 : 1, random() < 0.5 ? 0 : 1]});
                values.push(start, end, start - 0.25, end + 0.25, start + random() * (end - start));
            }
            checkAgainstLinear(pieces, values);
        }
    });

    it('respects open and closed bounds, including unbounded intervals', function () {
        const values = [-Infinity, -10, 0, 1, 2, 3, 4, 5, 6, 10, Infinity, NaN];
        checkAgainstLinear([
            {interval: [-Infinity, 0], close: [0, 1]},
            {interval: [0, 2], close: [0, 0]},
            {interval: [2, 4], close: [0, 0]},
            {interval: [4, 6], close: [1, 1]},
            {interval: [6, Infinity], close: [0, 0]}
        ], values);
        checkAgainstLinear([{interval: [-Infinity, Infinity], close: [0, 0]}], values);
        checkAgainstLinear([], values);
    });

    it('chooses the first nearest endpoint, including ties caused by rounding', function () {
        const pieces = createMapping([
            {interval: [0, 2], close: [1, 0]},
            {interval: [4, 6], close: [0, 1]},
            {interval: [6, 8], close: [0, 0]}
        ]).option.pieceList;
        expect(find(3, pieces)).toBeUndefined();
        expect(find(3, pieces, true)).toBe(0);
        expect(find(3.5, pieces, true)).toBe(1);
        expect(find(6, pieces, true)).toBe(1);
        expect(find(9, pieces, true)).toBe(2);
        expect(find(Number.MAX_VALUE, pieces, true)).toBe(0);
        expect(find(Infinity, pieces, true)).toBe(2);
        expect(find(NaN, pieces, true)).toBeUndefined();

        // No distance beats the initial Infinity when subtraction overflows.
        checkAgainstLinear([{interval: [-Infinity, -1e308], close: [0, 1]}], [1e308]);
    });

    it('keeps original order for overlaps, shared closed bounds and unsorted pieces', function () {
        const first: PieceList[number] = {interval: [0, 4], close: [1, 1]};
        const values = [-1, 0, 2, 3, 4, 5, 6, 7];
        checkAgainstLinear([first, {interval: [2, 6], close: [1, 1]}], values);
        checkAgainstLinear([first, {interval: [4, 6], close: [1, 1]}], values);
        checkAgainstLinear([{interval: [5, 6], close: [1, 1]}, first], values);
        checkAgainstLinear([first, {interval: [NaN, 6], close: [1, 1]}], values);
    });

    it('gives exact values priority, including numeric strings and closest ties', function () {
        const pieces = createMapping([
            {interval: [0, 4], close: [1, 1]},
            {value: '2'},
            {value: 2},
            {value: 6}
        ]).option.pieceList;
        expect(find(2, pieces)).toBe(1);
        expect(find(5, pieces, true)).toBe(3);
        expect(find(3, pieces, true)).toBe(0);

        checkAgainstLinear([
            {interval: [0, 4], close: [1, 0]},
            {interval: [4, 6], close: [1, 0], value: 2}
        ], [2, 3, 4, 5]);
    });

    it('observes in-place edits to caller-owned arrays', function () {
        const pieces: PieceList = [
            {interval: [0, 1], close: [1, 0]},
            {interval: [1, 2], close: [1, 0]}
        ];
        expect(find(1, pieces)).toBe(1);
        pieces[0].close[1] = 1;
        expect(find(1, pieces)).toBe(0);
        pieces[1] = {value: 0};
        expect(find(0, pieces)).toBe(1);
    });

    it('uses logarithmically many piece reads per lookup after setup (#22179)', function () {
        const pieces: PieceList = [];
        for (let i = 0; i < 2000; i++) {
            pieces.push({interval: [i, i + 1], close: [1, 0]});
        }
        const mapping = createMapping(pieces);
        const normalize = mapping.getNormalizer();
        normalize(0);
        let reads = 0;
        mapping.option.pieceList.forEach((piece, index, list) => {
            Object.defineProperty(list, index, {
                get() {
                    reads++;
                    return piece;
                }
            });
        });
        expect(normalize(1999)).toBe(1);
        expect(reads).toBeLessThan(32);
        reads = 0;
        expect(normalize(2001)).toBe(1);
        expect(reads).toBeLessThan(32);
    });
});
