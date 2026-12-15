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

import * as fs from 'fs';
import * as path from 'path';

const i18nDir = path.resolve(__dirname, '../../../../src/i18n');

function collectPlaceholders(value: unknown, key = '', result: Record<string, string[]> = {}) {
    if (typeof value === 'string') {
        result[key] = (value.match(/\{\w+\}/g) || []).sort();
    }
    else {
        Object.entries(value).forEach(([subKey, subValue]) => {
            collectPlaceholders(subValue, key ? key + '.' + subKey : subKey, result);
        });
    }
    return result;
}

describe('locale placeholders', function () {
    const load = (file: string) => collectPlaceholders(require(path.join(i18nDir, file)).default.aria);
    const expected = load('langEN.ts');

    it.each(fs.readdirSync(i18nDir))('%s uses the same aria placeholders as langEN.ts', function (file) {
        expect(load(file)).toEqual(expected);
    });
});
