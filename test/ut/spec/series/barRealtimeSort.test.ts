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

import { createChart, getECModel } from '../../core/utHelper';
import { EChartsType } from '@/src/echarts.all';
import CartesianAxisModel from '@/src/coord/cartesian/AxisModel';
import OrdinalScale from '@/src/scale/Ordinal';
import { BarSeriesOption } from '@/src/chart/bar/BarSeries';

describe('bar realtimeSort', function () {

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    function setSource(source: { key: string, value: number }[]): void {
        chart.setOption({
            animation: false,
            dataset: { source },
            xAxis: { type: 'value' },
            yAxis: { type: 'category' },
            series: [{ type: 'bar', realtimeSort: true } as BarSeriesOption]
        });
        chart.getZr().flush();
    }

    function getLabels(): string[] {
        const axisModel = getECModel(chart).getComponent('yAxis') as CartesianAxisModel;
        const scale = axisModel.axis.scale as OrdinalScale;
        return scale.getTicks().map(tick => scale.getLabel(tick));
    }

    function getBarPositions(): number[] {
        const data = getECModel(chart).getSeriesByIndex(0).getData();
        return data.mapArray(idx => (data.getItemLayout(idx) as { y: number }).y);
    }

    it('should show the only category left after the categories are reduced', function () {
        setSource([{ key: 'a', value: 10 }, { key: 'b', value: 20 }]);
        expect(getLabels()).toEqual(['b', 'a']);

        setSource([{ key: 'c', value: 30 }]);
        expect(getLabels()).toEqual(['c']);
        getBarPositions().forEach(y => expect(isFinite(y)).toEqual(true));
    });

    it('should show each category once after the categories are reduced', function () {
        setSource([{ key: 'a', value: 30 }, { key: 'b', value: 10 }, { key: 'c', value: 20 }]);
        expect(getLabels()).toEqual(['a', 'c', 'b']);

        setSource([{ key: 'd', value: 30 }, { key: 'e', value: 10 }]);
        expect(getLabels()).toEqual(['d', 'e']);
        getBarPositions().forEach(y => expect(isFinite(y)).toEqual(true));
    });

    it('should show all categories after the categories are increased', function () {
        setSource([{ key: 'a', value: 10 }, { key: 'b', value: 20 }]);
        setSource([{ key: 'a', value: 10 }, { key: 'b', value: 20 }, { key: 'c', value: 5 }]);
        expect(getLabels()).toEqual(['b', 'a', 'c']);
    });
});
