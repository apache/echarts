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
import { EChartsType } from '../../../../src/echarts';
import { HOVER_STATE_BLUR, HOVER_STATE_EMPHASIS, HOVER_STATE_NORMAL } from '../../../../src/util/states';
import { ECElement } from '../../../../src/util/types';
import { each } from 'zrender/src/core/util';

const NORMAL = HOVER_STATE_NORMAL;
const BLUR = HOVER_STATE_BLUR;
const EMPHASIS = HOVER_STATE_EMPHASIS;

describe('api/highlightFocus', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
        const createSeries = (name: string, data: number[]) => ({
            type: 'custom' as const,
            name,
            data,
            renderItem: (params: { dataIndex: number }) => ({
                type: 'circle' as const,
                // Focus on the items with the same dataIndex in all series.
                focus: [params.dataIndex],
                shape: { r: 8 }
            })
        });
        chart.setOption({
            legend: {},
            xAxis: { type: 'category', data: ['x', 'y', 'z'] },
            yAxis: {},
            series: [
                createSeries('A', [1, 2, 3]),
                createSeries('B', [4, 5, 6])
            ]
        });
    });

    afterEach(function () {
        chart.dispose();
    });

    function getHoverStates(seriesIndex: number) {
        // @ts-ignore
        const data = chart.getModel().getSeriesByIndex(seriesIndex).getData();
        return data.mapArray((idx: number) => (data.getItemGraphicEl(idx) as ECElement).hoverState || NORMAL);
    }

    each([
        // This is the payload dispatched when hovering on a legend item.
        { seriesName: 'A', name: null as string },
        { seriesName: 'A' }
    ], function (payload) {
        it(`should blur all items of other series when highlighting ${JSON.stringify(payload)}. #20926`, function () {
            chart.dispatchAction({ type: 'highlight', ...payload });
            expect(getHoverStates(0)).toEqual([EMPHASIS, EMPHASIS, EMPHASIS]);
            expect(getHoverStates(1)).toEqual([BLUR, BLUR, BLUR]);

            chart.dispatchAction({ type: 'downplay', ...payload });
            expect(getHoverStates(0)).toEqual([NORMAL, NORMAL, NORMAL]);
            expect(getHoverStates(1)).toEqual([NORMAL, NORMAL, NORMAL]);
        });
    });

    it('should focus on the given indices of all series when highlighting a data item', function () {
        chart.dispatchAction({ type: 'highlight', seriesName: 'A', dataIndex: 1 });
        expect(getHoverStates(0)).toEqual([BLUR, EMPHASIS, BLUR]);
        expect(getHoverStates(1)).toEqual([BLUR, NORMAL, BLUR]);
    });
});
