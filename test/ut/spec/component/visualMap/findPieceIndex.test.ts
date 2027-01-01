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

import VisualMapping from '@/src/visual/VisualMapping';
import { reformIntervals } from '@/src/util/number';


describe('visualMap_findPieceIndex', function () {

    type Piece = {
        value?: number | string,
        interval: [number, number],
        close: [0 | 1, 0 | 1]
    };

    const PIECE_COUNT = 60;
    // Pieces visited for one value, if there are many pieces.
    const MAX_VISITED = 5;

    // Includes adjacent pieces, gaps and single value pieces.
    function createPieces(close: Piece['close']): Piece[] {
        const list: Piece[] = [];
        for (let i = 0; i < PIECE_COUNT; i++) {
            const min = i * 2;
            if (i % 5 === 0) {
                list.push({value: min, interval: [min, min], close: [1, 1]});
            }
            list.push({interval: [min, min + (i % 3 === 0 ? 1 : 2)], close: [close[0], close[1]]});
        }
        return reformIntervals(list as Required<Piece>[]) as Piece[];
    }

    function contains(piece: Piece, value: number): boolean {
        const interval = piece.interval;
        const close = piece.close;
        return piece.value === value
            || (interval[0] < value || (!!close[0] && interval[0] === value))
                && (value < interval[1] || (!!close[1] && interval[1] === value));
    }

    function distance(piece: Piece, value: number): number {
        return Math.min(Math.abs(piece.interval[0] - value), Math.abs(piece.interval[1] - value));
    }

    const closeList: Piece['close'][] = [[0, 0], [0, 1], [1, 0], [1, 1]];

    // The same rule without any shortcut: a `value` has the higher priority, then the first piece in the list.
    function findByVisitingAll(value: number, list: Piece[], findClosestWhenOutside: boolean): number {
        let found = list.findIndex(piece => piece.value === value);
        found < 0 && (found = list.findIndex(piece => contains(piece, value)));
        if (found >= 0 || !findClosestWhenOutside) {
            return found >= 0 ? found : undefined;
        }
        const min = Math.min(...list.map(piece => distance(piece, value)));
        found = list.findIndex(piece => piece.value != null && Math.abs(piece.value as number - value) === min);
        return found >= 0 ? found : list.findIndex(piece => distance(piece, value) === min);
    }

    function expectSameAsVisitingAll(list: Piece[]): void {
        for (let value = -3; value < PIECE_COUNT * 2 + 3; value += 0.25) {
            [false, true].forEach(function (findClosestWhenOutside) {
                expect([value, VisualMapping.findPieceIndex(value, list, findClosestWhenOutside)])
                    .toEqual([value, findByVisitingAll(value, list, findClosestWhenOutside)]);
            });
        }
    }

    function countVisited(list: Piece[]): number {
        let visited = 0;
        const countedList = list.map(function (piece) {
            return {
                close: piece.close,
                interval: piece.interval,
                get value() {
                    visited++;
                    return piece.value;
                }
            };
        });
        // Check the order of the pieces only once.
        VisualMapping.findPieceIndex(1, countedList, true);
        visited = 0;
        for (let value = 0; value < PIECE_COUNT * 2; value++) {
            VisualMapping.findPieceIndex(value, countedList, true);
        }
        return visited;
    }

    it('should find the same piece as visiting all of the pieces', function () {
        closeList.forEach(close => expectSameAsVisitingAll(createPieces(close)));
    });

    it('should support empty, repeated and overlapped pieces', function () {
        closeList.forEach(function (close) {
            const list: Piece[] = [];
            for (let i = 0; i < PIECE_COUNT; i++) {
                const min = i * 2;
                const max = min + (i % 2 ? 2 : 1);
                list.push({interval: [min, max], close: [close[0], close[1]]});
                // Repeated.
                i % 3 === 0 && list.push({interval: [min, max], close: [close[0], close[1]]});
                // Empty.
                i % 4 === 0 && list.push({interval: [max, max], close: [close[0], close[1]]});
                // Inside another piece.
                i % 5 === 0 && list.push({interval: [min + 0.25, min + 0.5], close: [close[0], close[1]]});
            }
            reformIntervals(list as Required<Piece>[]);
            expectSameAsVisitingAll(list);
            expect(countVisited(list)).toBeLessThanOrEqual(PIECE_COUNT * 2 * MAX_VISITED);
        });
        // `reformIntervals` keeps an empty piece after a piece with an open end.
        const list = reformIntervals([
            {interval: [0, 1], close: [1, 0]}, {interval: [1, 1], close: [1, 0]}
        ]);
        expect(list).toEqual([{interval: [0, 1], close: [1, 0]}, {interval: [1, 1], close: [1, 1]}]);
    });

    it('should support a value inside another piece', function () {
        const list = createPieces([1, 0]);
        // `reformIntervals` moves the interval of the value to the end of the last one of these pieces.
        for (let i = 0; i < 5; i++) {
            list.push({interval: [200 + i, 210 + i * 10], close: [1, 0]});
        }
        list.push({value: 205, interval: [205, 205], close: [1, 1]});
        reformIntervals(list as Required<Piece>[]);
        expectSameAsVisitingAll(list);
        expect(list[VisualMapping.findPieceIndex(205, list)].value).toEqual(205);
    });

    it('should support pieces that are overlapped or not in order', function () {
        const overlapped: Piece[] = [];
        for (let i = 0; i < PIECE_COUNT; i++) {
            overlapped.push({interval: [i * 2, i * 2 + (i % 10 ? 1 : 19)], close: [1, 0]});
        }
        expectSameAsVisitingAll(overlapped);

        const repeated: Piece[] = [];
        for (let i = 0; i < PIECE_COUNT; i++) {
            const min = Math.floor(i / 6) * 12;
            repeated.push({interval: [min, min], close: [1, 1]});
        }
        expectSameAsVisitingAll(repeated);

        expectSameAsVisitingAll(createPieces([1, 0]).reverse());
    });

    it('should support values that are not finite', function () {
        const list = createPieces([1, 0]);
        expect(VisualMapping.findPieceIndex(NaN, list)).toEqual(undefined);
        expect(VisualMapping.findPieceIndex(NaN, list, true)).toEqual(undefined);
        expect(VisualMapping.findPieceIndex(-Infinity, list)).toEqual(undefined);
        expect(VisualMapping.findPieceIndex(-Infinity, list, true)).toEqual(0);
        expect(VisualMapping.findPieceIndex(Infinity, list, true)).toEqual(list.length - 1);

        list.unshift({interval: [-Infinity, 0], close: [0, 0]});
        const last = list[list.length - 1].interval[1];
        const openList = list.concat({interval: [last, Infinity], close: [1, 0]});
        expect(VisualMapping.findPieceIndex(-1e10, openList)).toEqual(0);
        expect(VisualMapping.findPieceIndex(1e10, openList)).toEqual(openList.length - 1);
    });

    it('should support string values', function () {
        const list = createPieces([1, 0]);
        const withString = list.concat({value: '3.5', interval: ['3.5', '3.5'] as any, close: [1, 1]});
        expect(VisualMapping.findPieceIndex(3.5, withString)).toEqual(withString.length - 1);

        // Sorted as strings: '0', '1', '10', '11', ...
        const numericStrings: Piece[] = [];
        for (let i = 0; i < PIECE_COUNT; i++) {
            numericStrings.push({value: i + '', interval: [i + '', i + ''] as any, close: [1, 1]});
        }
        reformIntervals(numericStrings as any);
        for (let i = 0; i < PIECE_COUNT; i++) {
            expect(numericStrings[VisualMapping.findPieceIndex(i, numericStrings)].value).toEqual(i + '');
        }

        const categories: Piece[] = [];
        for (let i = 0; i < PIECE_COUNT; i++) {
            categories.push({value: 'c' + i} as Piece);
        }
        expect(VisualMapping.findPieceIndex('c55' as any, categories)).toEqual(55);
    });

    it('should not visit all of the pieces for each value', function () {
        expect(countVisited(createPieces([1, 0]))).toBeLessThanOrEqual(PIECE_COUNT * 2 * MAX_VISITED);
    });
});
