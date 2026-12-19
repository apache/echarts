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

import {
    formatTpl,
    formatTplSimple,
    encodeHTML,
    addCommas,
    toCamelCase,
    capitalFirst,
    convertToColorString,
    makeValueReadable
} from '@/src/util/format';

describe('template values', function () {
    const values = ['Price $&', 'Price $$', 'Price $\'', 'Price $`', '<b>$&</b>'];

    it('preserves replacement characters in series values', function () {
        for (const value of values) {
            for (const encode of [false, true]) {
                const text = encode ? encodeHTML(value) : value;
                expect(formatTpl('before {a} after', {
                    $vars: ['seriesName'], seriesName: value
                }, encode)).toBe('before ' + text + ' after');
            }
        }
    });

    it('preserves replacement characters in simple values', function () {
        for (const value of values) {
            for (const encode of [false, true]) {
                const text = encode ? encodeHTML(value) : value;
                expect(formatTplSimple('before {name} after', {name: value}, encode))
                    .toBe('before ' + text + ' after');
            }
        }
    });

    it('keeps indexed series and numeric values', function () {
        expect(formatTpl('{a0}: {c0}; {a1}: {c1}', [
            {$vars: ['seriesName', 'name', 'value'], seriesName: '$$', value: 12},
            {$vars: ['seriesName', 'name', 'value'], seriesName: '$&', value: 34}
        ])).toBe('$$: 12; $&: 34');
        expect(formatTplSimple('{value}', {value: 12})).toBe('12');
    });
});

describe('addCommas', function () {
    it('formats integers, decimals, and negative numbers', function () {
        expect(addCommas(1234567)).toBe('1,234,567');
        expect(addCommas(1234567.89)).toBe('1,234,567.89');
        expect(addCommas(-1234567)).toBe('-1,234,567');
        expect(addCommas('9876543')).toBe('9,876,543');
    });

    it('returns non-numeric strings as-is and non-strings as hyphen', function () {
        expect(addCommas('abc')).toBe('abc');
        expect(addCommas(NaN)).toBe('-');
        expect(addCommas(Infinity)).toBe('Infinity');
    });
});

describe('toCamelCase and capitalFirst', function () {
    it('converts kebab-case strings to camelCase or PascalCase', function () {
        expect(toCamelCase('border-color')).toBe('borderColor');
        expect(toCamelCase('border-color', true)).toBe('BorderColor');
        expect(toCamelCase('')).toBe('');
    });

    it('capitalizes only the first character', function () {
        expect(capitalFirst('echarts')).toBe('Echarts');
        expect(capitalFirst('')).toBe('');
    });
});

describe('convertToColorString', function () {
    it('extracts string colors and first gradient stop or falls back to default', function () {
        expect(convertToColorString('#ff0000')).toBe('#ff0000');
        expect(convertToColorString({
            type: 'linear',
            x: 0,
            y: 0,
            x2: 1,
            y2: 0,
            colorStops: [{ offset: 0, color: '#112233' }, { offset: 1, color: '#445566' }]
        })).toBe('#112233');
        expect(convertToColorString(null as any)).toBe('transparent');
        expect(convertToColorString(null as any, '#000')).toBe('#000');
    });
});

describe('makeValueReadable', function () {
    it('formats time, ordinal, and numeric values cleanly', function () {
        expect(makeValueReadable(Date.UTC(2025, 0, 2, 3, 4, 5), 'time', true)).toBe('2025-01-02 03:04:05');
        expect(makeValueReadable('  ', 'ordinal', false)).toBe('-');
        expect(makeValueReadable('category', 'ordinal', false)).toBe('category');
        expect(makeValueReadable(NaN, 'float', false)).toBe('-');
        expect(makeValueReadable(1234.5, 'float', false)).toBe('1,234.5');
    });
});
