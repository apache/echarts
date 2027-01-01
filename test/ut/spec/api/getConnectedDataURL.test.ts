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

/* global jest */

import { createChart, getViewGroup } from '../../core/utHelper';
import { connect, disconnect, EChartsType } from '../../../../src/echarts';
import type { CanvasRenderingContext2DEvent } from 'jest-canvas-mock';

describe('api_getConnectedDataURL', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart({width: 200, height: 150});
        chart.setOption({
            animation: false,
            xAxis: {type: 'category', data: ['a', 'b']},
            yAxis: {type: 'value'},
            series: [{type: 'line', data: [1, 2]}]
        });
    });
    afterEach(function () {
        chart.dispose();
    });

    // `opts` is optional — `getDataURL` normalizes it and the reads further down
    // `getConnectedDataURL` are already written as `opts && opts.xxx`. Only the
    // very first read was unguarded, so calling the API with no argument threw.
    it('should accept being called with no argument', function () {
        expect(function () {
            chart.getConnectedDataURL();
        }).not.toThrow();
    });

    it('should accept being called with an explicit undefined', function () {
        expect(function () {
            chart.getConnectedDataURL(undefined);
        }).not.toThrow();
    });

    it('should still accept an options object', function () {
        expect(function () {
            chart.getConnectedDataURL({type: 'png'});
        }).not.toThrow();
    });

    describe('excludeComponents', function () {

        let charts: EChartsType[];
        let groupId: string;
        beforeEach(function () {
            charts = [chart, createChart({width: 200, height: 150})];
            charts.forEach(function (item, index) {
                item.setOption({
                    animation: false,
                    title: {text: 'title' + index},
                    xAxis: {type: 'category', data: ['a', 'b']},
                    yAxis: {type: 'value'},
                    series: [{type: 'line', data: [1, 2]}]
                });
            });
            groupId = connect(charts);
        });
        afterEach(function () {
            disconnect(groupId);
            charts[1].dispose();
        });

        // Texts painted on the canvas since it was last cleared.
        function getPaintedTexts(canvas: HTMLCanvasElement): string[] {
            const drawCalls = canvas.getContext('2d').__getDrawCalls();
            let start = drawCalls.length;
            while (start > 0 && drawCalls[start - 1].type !== 'clearRect') {
                start--;
            }
            return drawCalls.slice(start)
                .filter(function (drawCall: CanvasRenderingContext2DEvent) {
                    return drawCall.type === 'fillText';
                })
                .map(function (drawCall: CanvasRenderingContext2DEvent) {
                    return drawCall.props.text;
                });
        }

        it('should not paint the excluded components of any connected chart', function () {
            const spies = charts.map(function (item) {
                return jest.spyOn(item, 'renderToCanvas');
            });

            // With a pixel ratio above the device one, every chart is painted
            // straight onto the canvas it returns, so the texts can be checked.
            chart.getConnectedDataURL({pixelRatio: 2, excludeComponents: ['title']});

            spies.forEach(function (spy, index) {
                const texts = getPaintedTexts(spy.mock.results[0].value);
                expect(texts).toContain('a');
                expect(texts).not.toContain('title' + index);
            });
        });

        it('should hide the excluded components on the charts only while exporting', function () {
            const textsWhileExporting: string[][] = [];
            charts.forEach(function (item) {
                const renderToCanvas = item.renderToCanvas;
                jest.spyOn(item, 'renderToCanvas').mockImplementation(function (opts) {
                    const canvas = renderToCanvas.call(item, opts);
                    // By default the export is copied from the canvas on the page.
                    textsWhileExporting.push(getPaintedTexts(item.getDom().querySelector('canvas')));
                    return canvas;
                });
            });

            chart.getConnectedDataURL({excludeComponents: ['title']});

            charts.forEach(function (item, index) {
                expect(textsWhileExporting[index]).toContain('a');
                expect(textsWhileExporting[index]).not.toContain('title' + index);
                expect(getViewGroup(item, 'title').ignore).toBe(false);
                expect(getPaintedTexts(item.getDom().querySelector('canvas'))).toContain('title' + index);
            });
        });

        it('should restore the excluded components if a chart fails to render', function () {
            jest.spyOn(charts[1], 'renderToCanvas').mockImplementation(function () {
                throw new Error('render failed');
            });

            expect(function () {
                chart.getConnectedDataURL({excludeComponents: ['title']});
            }).toThrow('render failed');

            charts.forEach(function (item) {
                expect(getViewGroup(item, 'title').ignore).toBe(false);
            });
        });

        it('should export when a connected chart has no option yet', function () {
            const emptyChart = createChart({width: 200, height: 150});
            emptyChart.group = groupId;

            // The save as image button of the toolbox always passes a background color.
            expect(function () {
                chart.getConnectedDataURL({backgroundColor: '#fff', excludeComponents: ['title']});
            }).not.toThrow();

            emptyChart.dispose();
        });

    });

});
