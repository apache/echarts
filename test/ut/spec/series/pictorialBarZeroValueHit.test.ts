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

import { EChartsType } from '@/src/echarts.all';
import { EChartsOption, PictorialBarSeriesOption } from '@/src/export/option';
import { createChart, getECModel } from '../../core/utHelper';
import SeriesModel from '@/src/model/Series';
import { getECData } from '@/src/util/innerStore';

describe('pictorialBar zero value hit testing', function () {

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({
            width: 800,
            height: 400,
            opts: { renderer: 'canvas' }
        });
    });

    afterEach(function () {
        chart.dispose();
    });

    function createOption(
        pictorialData?: number[],
        extraPictorialSeriesOpt?: Partial<PictorialBarSeriesOption>
    ): EChartsOption {
        const pictorialSeries: PictorialBarSeriesOption = {
            type: 'pictorialBar',
            symbol: 'path://M0,320 L140,320 Q82,240 82,12 A12,12 0 1 0 58,12 Q58,240 0,320 z',
            tooltip: {
                show: true,
                position: 'top',
                trigger: 'item'
            },
            data: pictorialData || [8, 34, 19, 29, 26, 10, 7, 7, 5, 10, 31, 1, 0, 0, 2],
            ...extraPictorialSeriesOpt
        };
        return {
            animation: false,
            tooltip: {
                trigger: 'axis',
                show: true
            },
            xAxis: {
                data: new Array(15).fill(0).map(function (_, i) {
                    return i;
                })
            },
            yAxis: [{
                type: 'value',
                name: '个'
            }],
            series: [
                {
                    type: 'bar',
                    data: [120, 298, 180, 196, 228, 62, 70, 63, 72, 110, 192, 75, 9, 6, 21]
                },
                pictorialSeries
            ]
        };
    }

    function getPictorialBarElement(dataIndex: number): any {
        const seriesModel = getECModel(chart).getSeriesByIndex(1) as SeriesModel;
        return seriesModel.getData().getItemGraphicEl(dataIndex);
    }

    function assertNoPictorialBarHitAlongYAxis() {
        const zr = chart.getZr();
        const xs = [20, 40, 60];
        const ys = [50, 100, 150];
        for (let i = 0; i < xs.length; i++) {
            for (let j = 0; j < ys.length; j++) {
                const hovered = zr.handler.findHover(xs[i], ys[j]);
                const target = hovered && hovered.target;
                const hitSeriesIndex = target ? getECData(target).seriesIndex : undefined;
                expect(hitSeriesIndex).not.toBe(1);
            }
        }
    }

    it('should not hit zero-value pictorialBar path when hovering along y-axis ticks', function () {
        // https://github.com/apache/echarts/issues/18799
        chart.setOption(createOption());
        chart.getZr().flush();

        assertNoPictorialBarHitAlongYAxis();
    });

    it('should restore hit testing when updating pictorialBar value from 0 to non-zero', function () {
        const data = [8, 34, 19, 29, 26, 10, 7, 7, 5, 10, 31, 1, 0, 0, 2];
        chart.setOption(createOption(data.slice()));
        chart.getZr().flush();

        data[12] = 200;
        chart.setOption(createOption(data.slice()));
        chart.getZr().flush();

        const barEl = getPictorialBarElement(12);
        expect(barEl.__pictorialMainPath.ignore).toBe(false);

        const point = chart.convertToPixel({ seriesIndex: 1 }, [12, 100]);
        const hovered = chart.getZr().handler.findHover(point[0], point[1]);
        expect(hovered && hovered.target).toBeTruthy();
        const ecData = getECData(hovered.target);
        expect(ecData.seriesIndex).toBe(1);
        expect(ecData.dataIndex).toBe(12);
    });

    it('should ignore pictorialBar path again when updating value from non-zero back to 0', function () {
        const data = [8, 34, 19, 29, 26, 10, 7, 7, 5, 10, 31, 1, 0, 0, 2];
        chart.setOption(createOption(data.slice()));
        chart.getZr().flush();

        data[12] = 200;
        chart.setOption(createOption(data.slice()));
        chart.getZr().flush();

        data[12] = 0;
        chart.setOption(createOption(data.slice()));
        chart.getZr().flush();

        const barEl = getPictorialBarElement(12);
        expect(barEl.__pictorialMainPath.ignore).toBe(true);

        assertNoPictorialBarHitAlongYAxis();
    });

    it('should still render label for zero-value pictorialBar', function () {
        chart.setOption(createOption(undefined, {
            label: {
                show: true
            }
        }));
        chart.getZr().flush();

        const barEl = getPictorialBarElement(12);
        const barRect = barEl.__pictorialBarRect;
        expect(barRect.ignore).toBe(false);
        const textContent = barRect.getTextContent();
        expect(textContent).toBeTruthy();
        expect(textContent.ignore).toBe(false);
        expect(textContent.style.text).toBe('0');
    });

});
