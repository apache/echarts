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
import Rect from 'zrender/src/graphic/shape/Rect';
import { createChart, getECModel } from '../../core/utHelper';
import { ZRColor } from '@/src/util/types';
import {
    CustomPathOption,
    CustomSeriesRenderItemAPI,
    CustomSeriesRenderItemParams
} from '@/src/chart/custom/CustomSeries';


describe('custom_series', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });


    function renderPath(item: CustomPathOption, universalTransition = false) {
        chart.setOption({
            animation: false,
            series: [{
                type: 'custom',
                coordinateSystem: 'none',
                universalTransition,
                data: [1],
                renderItem: () => item
            }]
        });
        return getECModel(chart).getSeriesByIndex(0).getData().getItemGraphicEl(0);
    }

    it('does not use a circle radius as the corner radius of a replacement rect', () => {
        renderPath({type: 'circle', shape: {cx: 20, cy: 20, r: 10}});
        const rect = renderPath({type: 'rect', shape: {x: 0, y: 0, width: 40, height: 40}}) as Rect;

        expect(rect.type).toBe('rect');
        expect(rect.shape.r).toBeUndefined();
    });

    it('preserves shape properties when universal transition recreates the same type', () => {
        const first = renderPath({type: 'rect', shape: {width: 40, height: 40, r: 5}}, true);
        const next = renderPath({type: 'rect', shape: {width: 60}}, true) as Rect;

        expect(next).not.toBe(first);
        expect(next.shape).toMatchObject({width: 60, height: 40, r: 5});
    });

    it('visual_palette', function () {
        const colors = ['#111111', '#222222', '#333333'];
        const resultPaletteColors: ZRColor[] = [];

        function renderItem(params: CustomSeriesRenderItemParams, api: CustomSeriesRenderItemAPI) {
            const color = api.visual('color');
            resultPaletteColors.push(color);
            return {
                type: 'circle'
            };
        }

        chart.setOption({
            color: colors,
            xAxis: { data: ['a'] },
            yAxis: {},
            series: [{
                type: 'custom',
                renderItem: renderItem,
                data: [11]
            }, {
                type: 'custom',
                renderItem: renderItem,
                data: [22]
            }, {
                type: 'custom',
                renderItem: renderItem,
                data: [33]
            }]
        }, true);

        expect(resultPaletteColors).toEqual(colors);
    });

    it('should pass user defined data to event handlers', async () => {
        const data = [
            [10, 16],
            [20, 18],
            [30, 26],
            [40, 32],
            [50, 56],
          ];
        const option = {
            xAxis: { scale: true },
            yAxis: {},
            grid: {
                containLabel: false,
                left: '10%',
                right: '10%',
                top: 60,
                bottom: 70
            },
            series: [
                {
                    type: 'custom',
                    renderItem: function (params: any, api:any) {
                        const yValue = api.value(1);
                        const start = api.coord([api.value(0), yValue]);
                        const size = api.size([0, yValue]);
                        return {
                            type: 'rect',
                            info: { foo: 'bar' },
                            shape: {
                                x: start[0],
                                y: start[1],
                                width: 50,
                                height: size[1]
                            }
                        };
                    },
                    data: data
                }
            ]
        };
        chart.setOption(option);
        let customInfo: any;
        chart.on('mousemove', param => customInfo = param.info);
        const el = chart.getDom().children.item(0);
        const e = new MouseEvent('mousemove');
        Object.assign(e, { zrX: 100, zrY: 270 });
        el.dispatchEvent(e)
        expect(customInfo).toEqual({ foo: 'bar' });
    })
});
