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

import { createChart } from '../../core/utHelper';


describe('chord', function () {

    it('throws a clear error for duplicate node names', function () {
        const chart = createChart({width: 400, height: 300});

        expect(function () {
            chart.setOption({
                series: [{
                    type: 'chord',
                    data: [{ name: 'a' }, { name: 'a' }],
                    links: [{ source: 'a', target: 'a', value: 1 }]
                }]
            });
        }).toThrow('Chord series: duplicate node name or id "a" is not supported.');

        chart.dispose();
    });

    it('throws a clear error for empty node names', function () {
        const chart = createChart({width: 400, height: 300});

        expect(function () {
            chart.setOption({
                series: [{
                    type: 'chord',
                    data: [{ name: '' }, { name: '' }],
                    links: [{ source: '', target: '', value: 1 }]
                }]
            });
        }).toThrow('Chord series: node name or id must not be empty.');

        chart.dispose();
    });
});
