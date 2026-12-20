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
import { EChartsOption, SeriesOption } from '@/src/export/option';
import { createChart, removeChart, getECModel } from '../../core/utHelper';

describe('createDimensions omitUnusedDimensions visual-only encode', function () {

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({
            width: 500,
            height: 400
        });
    });

    afterEach(function () {
        removeChart(chart);
    });

    it('should complete visual-only encoded dimensions when dataset has >30 dimensions (#21243)', function () {
        const seriesCount = 15;
        const dimensions: string[] = ['year'];
        const series: SeriesOption[] = [];

        for (let i = 1; i <= seriesCount; i++) {
            dimensions.push('price-' + i);
            dimensions.push('priceFormatted-' + i);
            series.push({
                type: 'bar',
                name: 'Series ' + i,
                encode: {
                    x: 'year',
                    y: 'price-' + i,
                    tooltip: ['priceFormatted-' + i]
                }
            });
        }

        const row0: Record<string, string | number> = { year: '2015' };
        const row1: Record<string, string | number> = { year: '2016' };
        for (let i = 1; i <= seriesCount; i++) {
            const val0 = 43.3 + (i - 1);
            const val1 = 83.1 + (i - 1);
            row0['price-' + i] = val0;
            row0['priceFormatted-' + i] = '$ ' + val0;
            row1['price-' + i] = val1;
            row1['priceFormatted-' + i] = '$ ' + val1;
        }

        const option: EChartsOption = {
            tooltip: {},
            dataset: {
                dimensions: dimensions,
                source: [row0, row1]
            },
            xAxis: { type: 'category' },
            yAxis: {},
            series: series
        };

        chart.setOption(option);

        const allSeries = getECModel(chart).getSeries();
        expect(allSeries.length).toBe(seriesCount);

        const firstSeries = allSeries[0];
        const firstData = firstSeries.getData();
        const tooltipDimInfo = firstData.getDimensionInfo('priceFormatted-1');
        expect(tooltipDimInfo).toBeTruthy();
        expect(tooltipDimInfo.isExtraCoord).toBe(true);
        expect(tooltipDimInfo.type).toBe('ordinal');

        for (let i = 0; i < seriesCount; i++) {
            const data = allSeries[i].getData();
            expect(data.hasValue(0)).toBe(true);
            expect(data.getItemGraphicEl(0)).toBeTruthy();
        }

        expect(firstData.get('priceFormatted-1', 0)).toBe('$ 43.3');
        const tooltipRes = firstSeries.formatTooltip(0);
        const tooltipText = typeof tooltipRes === 'string'
            ? tooltipRes
            : JSON.stringify(tooltipRes);
        expect(tooltipText).toContain('$ 43.3');
    });

    it('should assign name, isExtraCoord and ordinal type to unnamed visual-only dim when >30 cols', function () {
        const colCount = 31;
        const row0: (string | number)[] = ['2015', 43.3, '$ 43.3'];
        const row1: (string | number)[] = ['2016', 83.1, '$ 83.1'];
        for (let i = 3; i < colCount; i++) {
            row0.push(i);
            row1.push(i + 10);
        }

        const option: EChartsOption = {
            tooltip: {},
            dataset: {
                sourceHeader: false,
                source: [row0, row1]
            },
            xAxis: { type: 'category' },
            yAxis: {},
            series: [{
                type: 'bar',
                encode: {
                    x: 0,
                    y: 1,
                    tooltip: [2]
                }
            }]
        };

        chart.setOption(option);

        const seriesModel = getECModel(chart).getSeries()[0];
        const data = seriesModel.getData();
        const tooltipDimInfo = data.getDimensionInfo(2);

        expect(tooltipDimInfo).toBeTruthy();
        expect(typeof tooltipDimInfo.name).toBe('string');
        expect(tooltipDimInfo.name.length).toBeGreaterThan(0);
        expect(tooltipDimInfo.isExtraCoord).toBe(true);
        expect(tooltipDimInfo.type).toBe('ordinal');
        expect(data.hasValue(0)).toBe(true);
        expect(data.getItemGraphicEl(0)).toBeTruthy();
        expect(data.get(tooltipDimInfo.name, 0)).toBe('$ 43.3');
    });
});
