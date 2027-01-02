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

import { EChartsType } from '../../../../src/echarts';
import { createChart } from '../../core/utHelper';
import Element from 'zrender/src/Element';

describe('series/pie-selectedOffset', function () {

    let chart: EChartsType;

    afterEach(function () {
        chart && chart.dispose();
    });

    const fullData = [
        { name: 'A', value: 120 },
        { name: 'B', value: 80 },
        { name: 'C', value: 60 },
        { name: 'D', value: 40 },
        { name: 'E', value: 20 }
    ];

    function getSectors(): Element[] {
        const sectors: Element[] = [];
        chart.getZr().storage.getRoots().forEach(function (root) {
            root.traverse(function (el) {
                if (el.type === 'sector') {
                    sectors.push(el);
                }
            });
        });
        return sectors;
    }

    function getOffsets(): number[] {
        return getSectors().map(function (el) {
            return Math.round(Math.sqrt(el.x * el.x + el.y * el.y));
        });
    }

    function pieOption(data: typeof fullData) {
        return {
            series: [{
                type: 'pie',
                selectedMode: 'multiple',
                selectedOffset: 10,
                radius: ['0%', '70%'],
                data
            }]
        };
    }

    function waitForAnimation(): Promise<void> {
        return new Promise(function (resolve) {
            setTimeout(resolve, 300);
        });
    }

    it('clears the selected offset after setOption and resize', async function () {
        chart = createChart();
        chart.setOption(pieOption(fullData));

        chart.dispatchAction({ type: 'select', seriesIndex: 0, dataIndex: 0 });
        chart.dispatchAction({ type: 'select', seriesIndex: 0, dataIndex: 1 });
        await waitForAnimation();
        expect(getOffsets()).toContain(10);

        chart.setOption(pieOption([fullData[0], fullData[2]]), { notMerge: true });
        chart.resize({ width: 500, height: 400 });
        await waitForAnimation();

        expect(getOffsets()).toEqual([0, 0]);
    });

    it('clears the selected offset without a resize', async function () {
        chart = createChart();
        chart.setOption(pieOption(fullData));

        chart.dispatchAction({ type: 'select', seriesIndex: 0, dataIndex: 0 });
        await waitForAnimation();
        expect(getOffsets()[0]).toBe(10);

        chart.setOption(pieOption([fullData[0], fullData[2]]), { notMerge: true });
        await waitForAnimation();

        expect(getOffsets()).toEqual([0, 0]);
    });
});
