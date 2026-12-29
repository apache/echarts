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

describe('large scatter hover', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('keeps visible points interactive after dataZoom empties other points', function () {
        chart.setOption({
            animation: false,
            xAxis: {min: 0, max: 100},
            yAxis: {min: 0, max: 100},
            dataZoom: [
                {type: 'inside', xAxisIndex: 0, filterMode: 'empty'},
                {type: 'inside', yAxisIndex: 0, filterMode: 'empty'}
            ],
            series: {
                type: 'scatter',
                large: true,
                largeThreshold: 1,
                progressive: 0,
                symbolSize: 10,
                data: [[10, 50], [45, 55], [50, 90]]
            }
        });

        const onMouseMove = jest.fn();
        chart.on('mousemove', onMouseMove);
        const hoverVisiblePoint = () => {
            const [zrX, zrY] = chart.convertToPixel({seriesIndex: 0}, [45, 55]) as number[];
            chart.getZr().handler.dispatch('mousemove', {zrX, zrY});
        };

        hoverVisiblePoint();
        expect(onMouseMove).toHaveBeenCalledWith(expect.objectContaining({dataIndex: 1}));
        onMouseMove.mockClear();

        chart.dispatchAction({
            type: 'dataZoom',
            batch: [
                {dataZoomIndex: 0, start: 30, end: 70},
                {dataZoomIndex: 1, start: 30, end: 70}
            ]
        }, {flush: true});

        hoverVisiblePoint();
        expect(onMouseMove).toHaveBeenCalledWith(expect.objectContaining({dataIndex: 1}));
    });
});
