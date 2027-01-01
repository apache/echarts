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

import { EChartsType } from '../../../../../src/echarts';
import { createChart } from '../../../core/utHelper';
import type ZRText from 'zrender/src/graphic/Text';

function findAxisNameEl(chart: EChartsType): ZRText | undefined {
    let found: ZRText | undefined;
    // ZRText implements childrenRef(), so ZRender puts its internal TSpan children
    // in storage.getDisplayList() rather than the ZRText itself; traverse the tree.
    chart.getZr().storage.traverse((el) => {
        if (!found && (el as any).anid === 'name') {
            found = el as ZRText;
        }
    });
    return found;
}

describe('axis nameTextStyle', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should respect nameTextStyle width, overflow and ellipsis on axis name', function () {
        chart.setOption({
            xAxis: {
                type: 'category',
                data: ['A', 'B'],
                name: 'Long Axis Name',
                nameTextStyle: {
                    width: 120,
                    overflow: 'break',
                    ellipsis: '---'
                }
            },
            yAxis: {},
            series: [{
                type: 'bar',
                data: [1, 2]
            }]
        });

        const nameEl = findAxisNameEl(chart);
        expect(nameEl).toBeDefined();
        expect(nameEl.style.width).toBe(120);
        expect(nameEl.style.overflow).toBe('break');
        expect(nameEl.style.ellipsis).toBe('---');
    });

    it('should keep nameTruncate backward compatibility when nameTextStyle options are unset', function () {
        chart.setOption({
            xAxis: {
                type: 'category',
                data: ['A', 'B'],
                name: 'Long Axis Name',
                nameTruncate: {
                    maxWidth: 60,
                    ellipsis: '~~'
                }
            },
            yAxis: {},
            series: [{
                type: 'bar',
                data: [1, 2]
            }]
        });

        const nameEl = findAxisNameEl(chart);
        expect(nameEl).toBeDefined();
        expect(nameEl.style.width).toBe(60);
        expect(nameEl.style.overflow).toBe('truncate');
        expect(nameEl.style.ellipsis).toBe('~~');
    });

    it('should keep nameTruncate.maxWidth precedence for width and prefer nameTextStyle.ellipsis', function () {
        chart.setOption({
            xAxis: {
                type: 'category',
                data: ['A', 'B'],
                name: 'Long Axis Name',
                nameTruncate: {
                    maxWidth: 60,
                    ellipsis: '~~'
                },
                nameTextStyle: {
                    width: 120,
                    ellipsis: '---'
                }
            },
            yAxis: {},
            series: [{
                type: 'bar',
                data: [1, 2]
            }]
        });

        const nameEl = findAxisNameEl(chart);
        expect(nameEl).toBeDefined();
        expect(nameEl.style.width).toBe(60);
        expect(nameEl.style.overflow).toBe('truncate');
        expect(nameEl.style.ellipsis).toBe('---');
    });
});
