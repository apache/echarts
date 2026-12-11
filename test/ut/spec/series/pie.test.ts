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


import { createChart, getViewGroup } from '../../core/utHelper';
import { EChartsType } from '../../../../src/echarts';


describe('pie', function () {

    const data = [
        { name: 'a', value: 10 },
        { name: 'b', value: 20 },
        { name: 'c', value: 30 },
        { name: 'd', value: 40 }
    ];

    function cloneData(items: typeof data) {
        return items.map(item => ({ ...item }));
    }

    function getPieceCount(chart: EChartsType) {
        return getViewGroup(chart, 'series', 0).children().length;
    }

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({ width: 400, height: 300 });
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should not keep the pieces of the previous render with animationTypeUpdate expansion', function () {
        chart.setOption({
            animation: false,
            series: [{
                type: 'pie',
                animationTypeUpdate: 'expansion',
                label: { show: false },
                data: cloneData(data)
            }]
        });
        expect(getPieceCount(chart)).toBe(4);

        chart.resize({ width: 300, height: 200 });
        expect(getPieceCount(chart)).toBe(4);

        chart.setOption({
            series: [{ data: cloneData(data).reverse() }]
        });
        expect(getPieceCount(chart)).toBe(4);

        chart.setOption({
            series: [{ data: cloneData(data).slice(0, 2) }]
        });
        expect(getPieceCount(chart)).toBe(2);
    });

    it('should update after switching animationTypeUpdate from expansion to transition', function () {
        const option = (animationTypeUpdate: 'transition' | 'expansion', items: typeof data) => ({
            animation: false,
            series: [{
                type: 'pie',
                animationTypeUpdate,
                label: { show: false },
                data: cloneData(items)
            }]
        });

        chart.setOption(option('transition', data));
        chart.setOption(option('expansion', data));
        chart.setOption(option('expansion', data.slice(0, 2)));
        expect(() => chart.setOption(option('transition', data))).not.toThrow();
        expect(getPieceCount(chart)).toBe(4);
    });

});
