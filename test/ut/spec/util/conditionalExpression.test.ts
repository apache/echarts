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

import { parseConditionalExpression } from '@/src/util/conditionalExpression';
import { createHashMap } from 'zrender/src/core/util';


describe('util/conditionalExpression', function () {

    it('reg only matches string and number values', function () {
        let currentValue: unknown;
        const condition = parseConditionalExpression(
            { dimension: 'product', reg: /^null$/ },
            {
                valueGetterAttrMap: createHashMap<boolean, string>({ dimension: true }),
                prepareGetValue: function () {
                    return {};
                },
                getValue: function () {
                    return currentValue as string;
                }
            }
        );

        currentValue = 'null';
        expect(condition.evaluate()).toBe(true);
        currentValue = null;
        expect(condition.evaluate()).toBe(false);
        currentValue = undefined;
        expect(condition.evaluate()).toBe(false);
        currentValue = true;
        expect(condition.evaluate()).toBe(false);
    });

    it('reg with global flag gives the same result on repeated rows', function () {
        let currentValue: unknown = 'AAA';
        const condition = parseConditionalExpression(
            { dimension: 'product', reg: /^AAA$/g },
            {
                valueGetterAttrMap: createHashMap<boolean, string>({ dimension: true }),
                prepareGetValue: function () {
                    return {};
                },
                getValue: function () {
                    return currentValue as string;
                }
            }
        );

        expect(condition.evaluate()).toBe(true);
        expect(condition.evaluate()).toBe(true);
        expect(condition.evaluate()).toBe(true);
    });

});
