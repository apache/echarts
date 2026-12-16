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
import { CandlestickSeriesOption } from '../../../../src/chart/candlestick/CandlestickSeries';
import { CandlestickItemLayout } from '../../../../src/chart/candlestick/candlestickLayout';

const SAMPLE_CATEGORIES = ['d1', 'd2', 'd3', 'd4'];
const SAMPLE_DATA = [
    [20, 34, 10, 38],
    [40, 35, 30, 50],
    [31, 38, 33, 44],
    [38, 15, 5, 42]
];

describe('candlestick', function () {

    let chart: EChartsType;

    beforeEach(function () {
        // 400px grid width across 4 categories gives an exact bandWidth of 100px.
        chart = createChart({width: 400, height: 300});
    });

    afterEach(function () {
        chart.dispose();
    });

    function getCandleLayout(seriesOpt: Partial<CandlestickSeriesOption>) {
        chart.setOption({
            animation: false,
            grid: {left: 0, right: 0, top: 0, bottom: 0, outerBoundsMode: 'none'},
            xAxis: {type: 'category', data: SAMPLE_CATEGORIES},
            yAxis: {type: 'value'},
            series: [{
                type: 'candlestick',
                data: SAMPLE_DATA,
                ...seriesOpt
            }]
        }, true);

        const data = (chart as any).getModel().getSeriesByIndex(0).getData();
        return {
            candleWidth: data.getLayout('candleWidth') as number,
            isSimpleBox: data.getLayout('isSimpleBox') as boolean,
            firstItem: data.getItemLayout(0) as CandlestickItemLayout
        };
    }

    it('should clamp percentage barWidth with barMaxWidth', function () {
        const clamped = getCandleLayout({
            barWidth: '80%',
            barMaxWidth: 20
        });
        expect(clamped.candleWidth).toBe(20);
        expect(clamped.firstItem.brushRect.width).toBe(20);

        const unclamped = getCandleLayout({
            barWidth: '10%',
            barMaxWidth: 20
        });
        expect(unclamped.candleWidth).toBe(10);
    });

    it('should clamp percentage barWidth with barMinWidth', function () {
        const clamped = getCandleLayout({
            barWidth: '1%',
            barMinWidth: 10
        });
        expect(clamped.candleWidth).toBe(10);
        expect(clamped.isSimpleBox).toBe(false);
        expect(clamped.firstItem.brushRect.width).toBe(10);

        const unclamped = getCandleLayout({
            barWidth: '40%',
            barMinWidth: 10
        });
        expect(unclamped.candleWidth).toBe(40);
    });

    it('should clamp numeric and percentage barWidth with numeric and percentage bounds', function () {
        expect(getCandleLayout({
            barWidth: 60,
            barMaxWidth: 30
        }).candleWidth).toBe(30);

        expect(getCandleLayout({
            barWidth: 5,
            barMinWidth: 12
        }).candleWidth).toBe(12);

        expect(getCandleLayout({
            barWidth: '80%',
            barMaxWidth: '50%',
            barMinWidth: '10%'
        }).candleWidth).toBe(50);

        expect(getCandleLayout({
            barWidth: '5%',
            barMaxWidth: '50%',
            barMinWidth: '10%'
        }).candleWidth).toBe(10);
    });

    it('should give barMinWidth precedence over barMaxWidth when barMinWidth > barMaxWidth', function () {
        expect(getCandleLayout({
            barWidth: 20,
            barMaxWidth: 10,
            barMinWidth: 30
        }).candleWidth).toBe(30);

        expect(getCandleLayout({
            barWidth: '80%',
            barMaxWidth: 10,
            barMinWidth: 30
        }).candleWidth).toBe(30);
    });

    it('should not clamp barWidth against default bounds when barMaxWidth/barMinWidth are not set', function () {
        expect(getCandleLayout({
            barWidth: 150
        }).candleWidth).toBe(150);

        const thin = getCandleLayout({
            barWidth: 0.5
        });
        expect(thin.candleWidth).toBe(0.5);
        expect(thin.isSimpleBox).toBe(true);

        expect(getCandleLayout({
            barWidth: 150,
            barMaxWidth: null,
            barMinWidth: undefined
        }).candleWidth).toBe(150);
    });

    it('should handle 0 for barWidth, barMaxWidth, and barMinWidth', function () {
        expect(getCandleLayout({
            barWidth: 0
        }).candleWidth).toBe(0);

        expect(getCandleLayout({
            barWidth: 0,
            barMinWidth: 8
        }).candleWidth).toBe(8);

        expect(getCandleLayout({
            barWidth: 20,
            barMaxWidth: 0
        }).candleWidth).toBe(0);

        expect(getCandleLayout({
            barWidth: 20,
            barMaxWidth: 0,
            barMinWidth: 8
        }).candleWidth).toBe(8);

        expect(getCandleLayout({
            barWidth: 20,
            barMaxWidth: 0,
            barMinWidth: 0
        }).candleWidth).toBe(0);

        expect(getCandleLayout({
            barMaxWidth: 0,
            barMinWidth: 0
        }).candleWidth).toBe(0);

        // barMinWidth: 0 should override default min width of 1 when bandWidth is tiny.
        const categories: string[] = [];
        const data: number[][] = [];
        for (let i = 0; i < 400; i++) {
            categories.push('d' + i);
            data.push([20, 30, 10, 35]);
        }
        chart.setOption({
            animation: false,
            grid: {left: 0, right: 0, top: 0, bottom: 0, outerBoundsMode: 'none'},
            xAxis: {type: 'category', data: categories},
            yAxis: {type: 'value'},
            series: [{
                type: 'candlestick',
                large: false,
                barMinWidth: 0,
                data
            }]
        }, true);
        const seriesData = (chart as any).getModel().getSeriesByIndex(0).getData();
        expect(seriesData.getLayout('candleWidth')).toBe(0.5);
    });

    it('should ignore NaN, empty string, and auto width options', function () {
        expect(getCandleLayout({
            barWidth: '80%',
            barMaxWidth: NaN
        }).candleWidth).toBe(80);

        expect(getCandleLayout({
            barWidth: '80%',
            barMaxWidth: ''
        }).candleWidth).toBe(80);

        expect(getCandleLayout({
            barWidth: '80%',
            barMinWidth: NaN
        }).candleWidth).toBe(80);

        expect(getCandleLayout({
            barWidth: '80%',
            barMinWidth: ''
        }).candleWidth).toBe(80);

        expect(getCandleLayout({
            barWidth: NaN,
            barMaxWidth: 20
        }).candleWidth).toBe(20);

        expect(getCandleLayout({
            barWidth: '',
            barMaxWidth: 20
        }).candleWidth).toBe(20);

        expect(getCandleLayout({
            barWidth: 'auto',
            barMaxWidth: 20
        }).candleWidth).toBe(20);

        expect(getCandleLayout({
            barMaxWidth: NaN,
            barMinWidth: NaN
        }).candleWidth).toBe(50);

        expect(getCandleLayout({
            barMaxWidth: '',
            barMinWidth: ''
        }).candleWidth).toBe(50);
    });

    it('should clamp negative widths to 0', function () {
        const negWidth = getCandleLayout({
            barWidth: -10
        });
        expect(negWidth.candleWidth).toBe(0);
        expect(negWidth.firstItem.brushRect.width).toBe(0);

        const negMax = getCandleLayout({
            barWidth: '80%',
            barMaxWidth: -10
        });
        expect(negMax.candleWidth).toBe(0);
        expect(negMax.firstItem.brushRect.width).toBe(0);

        expect(getCandleLayout({
            barWidth: '80%',
            barMaxWidth: -10,
            barMinWidth: 5
        }).candleWidth).toBe(5);

        expect(getCandleLayout({
            barMaxWidth: -10,
            barMinWidth: -5
        }).candleWidth).toBe(0);
    });

    it('should preserve existing auto-width behavior when barWidth is not set', function () {
        expect(getCandleLayout({}).candleWidth).toBe(50);

        expect(getCandleLayout({
            barMaxWidth: 20
        }).candleWidth).toBe(20);

        expect(getCandleLayout({
            barMinWidth: 60
        }).candleWidth).toBe(60);

        expect(getCandleLayout({
            barMaxWidth: 10,
            barMinWidth: 30
        }).candleWidth).toBe(30);

        // When bandWidth is tiny, default min width of 1 should still apply.
        const categories: string[] = [];
        const data: number[][] = [];
        for (let i = 0; i < 400; i++) {
            categories.push('d' + i);
            data.push([20, 30, 10, 35]);
        }
        chart.setOption({
            animation: false,
            grid: {left: 0, right: 0, top: 0, bottom: 0, outerBoundsMode: 'none'},
            xAxis: {type: 'category', data: categories},
            yAxis: {type: 'value'},
            series: [{
                type: 'candlestick',
                large: false,
                data
            }]
        }, true);
        const seriesData = (chart as any).getModel().getSeriesByIndex(0).getData();
        expect(seriesData.getLayout('candleWidth')).toBe(1);
    });

    it('should respect barMaxWidth and barMinWidth with barWidth across dataZoom levels', function () {
        const categories: string[] = [];
        const data: number[][] = [];
        for (let i = 0; i < 100; i++) {
            categories.push('d' + i);
            data.push([20, 30, 10, 35]);
        }

        const setZoom = (startValue: number, endValue: number) => {
            chart.setOption({
                animation: false,
                grid: {left: 0, right: 0, top: 0, bottom: 0, outerBoundsMode: 'none'},
                xAxis: {type: 'category', data: categories},
                yAxis: {type: 'value'},
                dataZoom: [{
                    type: 'inside',
                    startValue,
                    endValue
                }],
                series: [{
                    type: 'candlestick',
                    barWidth: '80%',
                    barMinWidth: 6,
                    barMaxWidth: 20,
                    data
                }]
            }, true);
            return (chart as any).getModel().getSeriesByIndex(0).getData().getLayout('candleWidth') as number;
        };

        // 100 visible categories -> bandWidth = 4 -> 80% = 3.2 -> clamped up to barMinWidth 6
        expect(setZoom(0, 99)).toBe(6);

        // 25 visible categories -> bandWidth = 16 -> 80% = 12.8 (between 6 and 20)
        expect(setZoom(0, 24)).toBeCloseTo(12.8, 5);

        // 4 visible categories -> bandWidth = 100 -> 80% = 80 -> clamped down to barMaxWidth 20
        expect(setZoom(0, 3)).toBe(20);
    });

    it('should compute clamped candleWidth in large mode as well', function () {
        const res = getCandleLayout({
            large: true,
            largeThreshold: 2,
            barWidth: '80%',
            barMaxWidth: 20
        });
        expect(res.candleWidth).toBe(20);
    });

    it('should clamp barWidth in vertical candlestick layout', function () {
        // 300px height across 4 categories on yAxis gives bandWidth = 75px.
        chart.setOption({
            animation: false,
            grid: {left: 0, right: 0, top: 0, bottom: 0, outerBoundsMode: 'none'},
            xAxis: {type: 'value'},
            yAxis: {type: 'category', data: SAMPLE_CATEGORIES},
            series: [{
                type: 'candlestick',
                data: SAMPLE_DATA,
                barWidth: '80%',
                barMaxWidth: 20
            }]
        }, true);
        let data = (chart as any).getModel().getSeriesByIndex(0).getData();
        expect(data.getLayout('candleWidth')).toBe(20);
        expect((data.getItemLayout(0) as CandlestickItemLayout).brushRect.height).toBe(20);

        chart.setOption({
            animation: false,
            grid: {left: 0, right: 0, top: 0, bottom: 0, outerBoundsMode: 'none'},
            xAxis: {type: 'value'},
            yAxis: {type: 'category', data: SAMPLE_CATEGORIES},
            series: [{
                type: 'candlestick',
                data: SAMPLE_DATA,
                barWidth: '10%',
                barMinWidth: 12
            }]
        }, true);
        data = (chart as any).getModel().getSeriesByIndex(0).getData();
        expect(data.getLayout('candleWidth')).toBe(12);
        expect((data.getItemLayout(0) as CandlestickItemLayout).brushRect.height).toBe(12);
    });

});
