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

import { createChart, getECModel } from '../../../core/utHelper';
import { EChartsType } from '../../../../../src/echarts';
import { EChartsOption } from '../../../../../src/export/option';
import PiecewiseModel from '../../../../../src/component/visualMap/PiecewiseModel';

describe('visualMap_categories', function () {

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({width: 400, height: 300});
    });

    afterEach(function () {
        chart.dispose();
    });

    const IN_RANGE_COLOR = '#ff0000';
    const OUT_OF_RANGE_COLOR = '#00ff00';

    function makeVisualMap(categories: (string | number)[], dimension: number): EChartsOption['visualMap'] {
        return {
            type: 'piecewise',
            categories: categories as string[],
            dimension: dimension,
            inRange: {color: IN_RANGE_COLOR},
            outOfRange: {color: OUT_OF_RANGE_COLOR}
        };
    }

    function getItemColors(): string[] {
        const data = getECModel(chart).getSeriesByIndex(0).getData();
        const colors: string[] = [];
        for (let i = 0; i < data.count(); i++) {
            colors.push(data.getItemVisual(i, 'style').fill as string);
        }
        return colors;
    }

    function expectInRange(expected: boolean[]): void {
        expect(getItemColors()).toEqual(expected.map(function (isInRange) {
            return isInRange ? IN_RANGE_COLOR : OUT_OF_RANGE_COLOR;
        }));
    }

    // See #17267.
    it('string categories on the dimension that is encoded to a category axis', function () {
        chart.setOption({
            animation: false,
            dataset: {
                source: [
                    ['score', 'amount', 'product'],
                    [89.3, 58212, 'Matcha Latte'],
                    [57.1, 78254, 'Milk Tea'],
                    [74.4, 41032, 'Cheese Cocoa']
                ]
            },
            xAxis: {},
            yAxis: {type: 'category'},
            visualMap: makeVisualMap(['Milk Tea'], 2),
            series: [{type: 'bar', encode: {x: 'amount', y: 'product'}}]
        });
        expectInRange([false, true, false]);

        // Used by the hover link between a piece of visualMap and the data items.
        const visualMapModel = getECModel(chart).getComponent('visualMap') as PiecewiseModel;
        expect(visualMapModel.findTargetDataIndices(0)[0].dataIndex).toEqual([1]);
    });

    // See #19935 and #21206.
    it('string categories on a heatmap', function () {
        chart.setOption({
            animation: false,
            xAxis: {type: 'category', data: ['a', 'b', 'c']},
            yAxis: {type: 'category', data: ['x']},
            visualMap: makeVisualMap(['low', 'high'], 2),
            series: [{type: 'heatmap', data: [[0, 0, 'low'], [1, 0, 'middle'], [2, 0, 'high']]}]
        });
        expectInRange([true, false, true]);
    });

    // The type of a dimension is guessed from the first data items. See #17267 and #20936.
    it('string categories on a dimension whose first values look like numbers or are empty', function () {
        chart.setOption({
            animation: false,
            xAxis: {},
            yAxis: {},
            visualMap: makeVisualMap(['drift', '1.0'], 2),
            series: [{
                type: 'scatter',
                data: [[1, 1, '1.0'], [2, 2, null], [3, 3, 'drift'], [4, 4, 'other'], [5, 5, 'drift']]
            }]
        });
        expectInRange([true, false, true, false, true]);
    });

    it('string categories on a dimension detected as ordinal', function () {
        chart.setOption({
            animation: false,
            xAxis: {},
            yAxis: {},
            visualMap: makeVisualMap(['b'], 2),
            series: [{type: 'scatter', data: [[1, 1, 'a'], [2, 2, 'b'], [3, 3, 'c']]}]
        });
        expectInRange([false, true, false]);
    });

    it('numeric categories', function () {
        chart.setOption({
            animation: false,
            xAxis: {},
            yAxis: {},
            visualMap: makeVisualMap([2, '3'], 2),
            series: [{type: 'scatter', data: [[1, 1, 1], [2, 2, 2], [3, 3, 3], [4, 4, '2']]}]
        });
        expectInRange([false, true, true, true]);
    });

});
