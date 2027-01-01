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


import { EChartsType } from '@/src/echarts';
import { EChartsOption } from '@/src/export/option';
import Element from 'zrender/src/Element';
import { createChart, getViewGroup } from '../../core/utHelper';


describe('label.rotate', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart({ width: 600, height: 400 });
    });
    afterEach(function () {
        chart.dispose();
    });

    // Rotations of the labels in series 0, in degrees.
    function getLabelRotations(): number[] {
        const rotations: number[] = [];
        getViewGroup(chart, 'series', 0).traverse(function (el: Element) {
            const label = el.getTextContent();
            if (label && !label.ignore) {
                el.updateInnerText();
                rotations.push(Math.round((label.innerTransformable.rotation || 0) * 180 / Math.PI));
            }
        });
        return rotations;
    }

    ['bar', 'line', 'scatter'].forEach(function (type) {
        function makeOption(data: object[], label?: object): EChartsOption {
            return {
                animation: false,
                xAxis: {},
                yAxis: {},
                series: { type, data, label: { show: true, ...label } }
            } as EChartsOption;
        }

        it(`should be reset when removed from the series: ${type}`, function () {
            const data = [[1, 1], [2, 2]];
            chart.setOption(makeOption(data, { rotate: 45 }));
            expect(getLabelRotations()).toEqual([45, 45]);
            chart.resize();
            expect(getLabelRotations()).toEqual([45, 45]);
            chart.setOption(makeOption(data), true);
            expect(getLabelRotations()).toEqual([0, 0]);
        });

        it(`should be reset when removed from the data: ${type}`, function () {
            chart.setOption(makeOption([{ value: [1, 1], label: { rotate: 45 } }, { value: [2, 2] }]));
            expect(getLabelRotations()).toEqual([45, 0]);
            chart.setOption(makeOption([{ value: [1, 1] }, { value: [2, 2] }]));
            expect(getLabelRotations()).toEqual([0, 0]);
        });
    });

    it('should not keep the rotation of the radial layout in an orthogonal tree', function () {
        function makeOption(layout: 'radial' | 'orthogonal'): EChartsOption {
            return {
                animation: false,
                series: {
                    type: 'tree',
                    layout,
                    data: [{ name: 'a', children: [{ name: 'b' }, { name: 'c' }, { name: 'd' }] }]
                }
            };
        }
        chart.setOption(makeOption('radial'));
        expect(getLabelRotations().some(rotation => rotation !== 0)).toEqual(true);
        chart.setOption(makeOption('orthogonal'));
        expect(getLabelRotations()).toEqual([0, 0, 0, 0]);
    });

});
