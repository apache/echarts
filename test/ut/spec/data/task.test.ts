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

import { createTask, TaskProgressParams } from '@/src/core/task';

function collectIndices(count: number, step: number, modDataCount = count) {
    const indices: number[] = [];
    const task = createTask({
        count: () => count,
        reset: () => (params: TaskProgressParams) => {
            let index;
            while ((index = params.next()) != null) {
                indices.push(index);
            }
        }
    });
    const args = {step, modBy: Math.ceil(modDataCount / step), modDataCount};
    while (task.perform(args)) {
        // Run the remaining progressive chunks.
    }
    return indices;
}

describe('task progressive iteration', function () {
    it('visits each index once in modulo order', function () {
        expect(collectIndices(8, 4)).toEqual([0, 2, 4, 6, 1, 3, 5, 7]);
    });

    it('skips empty slots in the shorter groups', function () {
        expect(collectIndices(10, 4)).toEqual([0, 3, 6, 9, 1, 4, 7, 2, 5, 8]);
    });

    it('visits appended data sequentially after the original groups', function () {
        expect(collectIndices(11, 4, 8)).toEqual([0, 2, 4, 6, 1, 3, 5, 7, 8, 9, 10]);
    });
});
