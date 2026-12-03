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
import { EChartsType } from '@/src/echarts';
import SeriesModel from '@/src/model/Series';


// The full scan of all the data, as `indicesOfNearest` did before it used a binary search on ascending data.
function indicesOfNearestByScan(
    series: SeriesModel, axisDim: string, dim: string, value: number, maxDistance?: number
): number[] {
    const data = series.getData();
    const axis = series.coordinateSystem.getAxis(axisDim);
    const targetCoord = axis.dataToCoord(value);
    if (maxDistance == null) {
        maxDistance = Infinity;
    }
    const nearestIndices: number[] = [];
    let minDist = Infinity;
    let minDiff = -1;
    for (let idx = 0; idx < data.count(); idx++) {
        const diff = targetCoord - axis.dataToCoord(data.get(dim, idx) as number);
        const dist = Math.abs(diff);
        if (dist <= maxDistance) {
            if (dist < minDist || (dist === minDist && diff >= 0 && minDiff < 0)) {
                minDist = dist;
                minDiff = diff;
                nearestIndices.length = 0;
            }
            if (diff === minDiff) {
                nearestIndices.push(idx);
            }
        }
    }
    return nearestIndices;
}

const T0 = Date.UTC(2024, 0, 1);

function timeData(points: [number, number][]): [number, number][] {
    return points.map(([second, y]) => [T0 + second * 1000, y]);
}

const DATA: Record<string, [number, number][]> = {
    ascending: timeData([[0, 1], [10, 2], [20, 3], [30, 4], [40, 5]]),
    equalValues: timeData([[0, 1], [10, 2], [10, 3], [10, 4], [20, 5], [30, 6], [30, 7], [40, 8]]),
    notInOrder: timeData([[0, 1], [30, 2], [10, 3], [40, 4], [20, 5]]),
    onePoint: timeData([[15, 1]]),
    noPoints: [],
    emptyValue: timeData([[0, 1], [10, null], [20, 3]])
};


describe('SeriesModel.indicesOfNearest', function () {

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({width: 800, height: 300});
    });

    afterEach(function () {
        chart.dispose();
    });

    function checkAll(inverse: boolean): void {
        chart.setOption({
            animation: false,
            xAxis: {type: 'time', inverse},
            yAxis: {type: 'value'},
            series: Object.keys(DATA).map(name => ({type: 'line', name, data: DATA[name]}))
        });
        const ecModel = (chart as any).getModel();
        ecModel.eachSeries(function (series: SeriesModel) {
            const dim = series.getData().mapDimension('x');
            for (let second = -20; second <= 60; second += 0.5) {
                const value = T0 + second * 1000;
                for (const maxDistance of [undefined, 15]) {
                    expect(series.indicesOfNearest('x', dim, value, maxDistance))
                        .toEqual(indicesOfNearestByScan(series, 'x', dim, value, maxDistance));
                }
            }
        });
    }

    it('should give the same indices as a scan of all the data', function () {
        checkAll(false);
    });

    it('should give the same indices as a scan of all the data on an inverse axis', function () {
        checkAll(true);
    });

    it('should give all the indices of equal values', function () {
        chart.setOption({
            animation: false,
            xAxis: {type: 'time'},
            yAxis: {type: 'value'},
            series: [{type: 'line', data: DATA.equalValues}]
        });
        const series = (chart as any).getModel().getSeriesByIndex(0) as SeriesModel;
        const dim = series.getData().mapDimension('x');
        expect(series.indicesOfNearest('x', dim, T0 + 11 * 1000)).toEqual([1, 2, 3]);
        expect(series.indicesOfNearest('x', dim, T0 + 30 * 1000)).toEqual([5, 6]);
    });

    it('should take the lower value when the value is in the middle of two values', function () {
        chart.setOption({
            animation: false,
            xAxis: {type: 'time'},
            yAxis: {type: 'value'},
            series: [{type: 'line', data: DATA.ascending}]
        });
        const series = (chart as any).getModel().getSeriesByIndex(0) as SeriesModel;
        const dim = series.getData().mapDimension('x');
        expect(series.indicesOfNearest('x', dim, T0 + 5 * 1000)).toEqual([0]);
    });

    it('should use the new data after appendData', function () {
        chart.setOption({
            animation: false,
            xAxis: {type: 'time'},
            yAxis: {type: 'value'},
            series: [{type: 'line', data: DATA.ascending}]
        });
        let series = (chart as any).getModel().getSeriesByIndex(0) as SeriesModel;
        let dim = series.getData().mapDimension('x');
        expect(series.indicesOfNearest('x', dim, T0 + 100 * 1000)).toEqual([4]);

        chart.appendData({seriesIndex: 0, data: timeData([[50, 6], [100, 7]])});
        chart.resize();
        series = (chart as any).getModel().getSeriesByIndex(0) as SeriesModel;
        dim = series.getData().mapDimension('x');
        expect(series.indicesOfNearest('x', dim, T0 + 100 * 1000))
            .toEqual(indicesOfNearestByScan(series, 'x', dim, T0 + 100 * 1000));
    });

});
