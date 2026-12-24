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

describe('axisPointer with line sampling', function () {
    it('locates a sampled-out raw index but not one filtered out by dataZoom', function () {
        const chart = createChart({width: 250, height: 200});
        const values = Array.from({length: 2000}, (_, i) => [i, i % 17]);
        chart.setOption({
            animation: false,
            tooltip: {trigger: 'axis'},
            xAxis: {type: 'value', axisPointer: {show: true, snap: false}},
            yAxis: {type: 'value'},
            dataZoom: [{type: 'inside', startValue: 500, endValue: 1499}],
            series: [{type: 'line', data: values, sampling: 'lttb'}]
        });
        const data = getECModel(chart).getSeriesByIndex(0).getData();
        let missing = 600;
        while (missing < 700 && data.indexOfRawIndex(missing) >= 0) {
            missing++;
        }
        expect(missing).toBeLessThan(700);
        let axes: {axisDim: string, value: number}[];
        chart.on('updateAxisPointer', (event: {axesInfo: typeof axes}) => {
            axes = event.axesInfo;
        });
        chart.dispatchAction({type: 'updateAxisPointer', seriesIndex: 0, dataIndex: missing});
        expect(axes.filter(axis => axis.axisDim === 'x')[0].value).toBeCloseTo(missing);
        chart.dispatchAction({type: 'updateAxisPointer', seriesIndex: 0, dataIndex: 10});
        expect(axes).toEqual([]);
        chart.dispose();
    });
});
