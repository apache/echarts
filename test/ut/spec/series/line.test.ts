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
import { createChart } from '../../core/utHelper';
import Element from 'zrender/src/Element';
import Group from 'zrender/src/graphic/Group';

type LineEl = Element & { shape: { points: ArrayLike<number>, stackedOnPoints?: ArrayLike<number> } };

describe('line step', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });
    afterEach(function () {
        chart.dispose();
    });

    function findEl(type: string): LineEl {
        let found: LineEl;
        chart.getZr().storage.getRoots().forEach(root => {
            root.type === 'group' && (root as Group).traverse(el => {
                el.type === type && (found = el as LineEl);
            });
        });
        return found;
    }

    function getX(points: ArrayLike<number>): number[] {
        return Array.from(points).filter((val, idx) => idx % 2 === 0);
    }

    function createOption(data: (number | string)[], step: string | boolean, connectNulls?: boolean) {
        return {
            animationDurationUpdate: 1000,
            xAxis: { type: 'category', data: ['a', 'b', 'c', 'd', 'e'] },
            yAxis: { max: 10 },
            series: [{ type: 'line', step, connectNulls, areaStyle: {}, data }]
        } as any;
    }

    it.each(['start', 'middle', 'end'])('area baseline is below the line in the first update, step: %s', step => {
        chart.setOption(createOption([1, 2, 3, 4, 5], step));
        chart.setOption(createOption([5, 4, 3, 2, 1], step));

        const shape = findEl('ec-polygon').shape;
        expect(getX(shape.stackedOnPoints)).toEqual(getX(shape.points));
    });

    it('updates when only `connectNulls` is changed', function () {
        chart.setOption(createOption([1, 2, '-', 4, 5], 'end', false));
        const count = findEl('ec-polyline').shape.points.length;
        chart.setOption(createOption([1, 2, '-', 4, 5], 'end', true));
        expect(findEl('ec-polyline').shape.points.length).toBeLessThan(count);
    });
});
