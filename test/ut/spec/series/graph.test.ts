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
import { EChartsOption } from '@/src/export/option';
import { createChart } from '../../core/utHelper';
import Element from 'zrender/src/Element';
import SeriesModel from '@/src/model/Series';
import GlobalModel from '@/src/model/Global';


describe('graph_series', function () {

    let chart: EChartsType;
    let now: number;

    beforeEach(function () {
        // zrender animation reads time by `new Date().getTime()`.
        jest.useFakeTimers('modern');
        now = 100000;
        jest.setSystemTime(now);
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
        jest.useRealTimers();
    });

    function makeOption(nodeScaleRatio: number, animation: boolean): EChartsOption {
        return {
            animation,
            animationDurationUpdate: 1000,
            animationEasingUpdate: 'linear',
            series: [{
                type: 'graph',
                layout: 'none',
                roam: true,
                nodeScaleRatio,
                symbolSize: 20,
                label: {show: true},
                data: [
                    {name: 'a', x: 0, y: 0},
                    {name: 'b', x: 100, y: 0},
                    {name: 'c', x: 50, y: 80}
                ],
                links: [
                    {source: 'a', target: 'b'},
                    {source: 'b', target: 'c'}
                ]
            }]
        };
    }

    function getNodeEl(): Element {
        const ecModel = (chart as any).getModel() as GlobalModel;
        const seriesModel = ecModel.getSeriesByIndex(0) as SeriesModel;
        return seriesModel.getData().getItemGraphicEl(0);
    }

    /**
     * The scale of a node relative to the canvas, i.e., the original symbol size is 1.
     */
    function getNodeScaleOnCanvas(): number {
        let el = getNodeEl();
        let scale = 1;
        while (el) {
            scale *= el.scaleX;
            el = el.parent;
        }
        return scale;
    }

    // Advance the zrender animation to `time` (ms after the start of the update animation).
    function stepAnimation(startTime: number, time: number): void {
        jest.setSystemTime(startTime + time);
        chart.getZr().animation.update();
    }

    function zoomWithAnimation(
        nodeScaleRatio: number,
        zoom: number,
        expectedOnCanvas: (percent: number) => number
    ) {
        chart.setOption(makeOption(nodeScaleRatio, true));
        // No animation in the first render.
        expect(getNodeScaleOnCanvas()).toBeCloseTo(1, 5);

        chart.setOption({series: [{zoom}]});
        const startTime = Date.now();
        // Nodes must not jump in size before the animation is stepped.
        expect(getNodeScaleOnCanvas()).toBeCloseTo(expectedOnCanvas(0), 5);

        for (const time of [0, 1, 250, 500, 750, 1000]) {
            stepAnimation(startTime, time);
            expect(getNodeScaleOnCanvas()).toBeCloseTo(expectedOnCanvas(time / 1000), 5);
        }
        // After the animation, the node scale is the same as the one without animation.
        expect(getNodeScaleOnCanvas()).toBeCloseTo((zoom - 1) * nodeScaleRatio + 1, 5);
    }

    it('node_scale_follows_zoom_animation_keep_size', function () {
        // `nodeScaleRatio` near 0 should keep the node size during the zoom animation.
        zoomWithAnimation(1e-9, 4, () => 1);
    });

    it('node_scale_follows_zoom_animation_keep_size_out', function () {
        zoomWithAnimation(1e-9, 0.25, () => 1);
    });

    it('node_scale_follows_zoom_animation_gradually', function () {
        // (zoom - 1) * nodeScaleRatio + 1 = 2.8 after zooming in to 4,
        // and changes linearly with the (linear eased) animation.
        zoomWithAnimation(0.6, 4, percent => 1 + (2.8 - 1) * percent);
    });

    it('node_scale_follows_zoom_animation_out', function () {
        // (zoom - 1) * nodeScaleRatio + 1 = 0.55 after zooming out to 0.25.
        zoomWithAnimation(0.6, 0.25, percent => 1 + (0.55 - 1) * percent);
    });

    it('node_scale_without_animation', function () {
        chart.setOption(makeOption(0.6, false));
        chart.setOption({series: [{zoom: 4}]});
        expect(getNodeScaleOnCanvas()).toBeCloseTo(2.8, 5);
        chart.setOption({series: [{zoom: 0.25}]});
        expect(getNodeScaleOnCanvas()).toBeCloseTo(0.55, 5);
    });

    it('node_scale_on_roam_action', function () {
        chart.setOption(makeOption(0.6, true));
        chart.dispatchAction({
            type: 'graphRoam',
            seriesIndex: 0,
            zoom: 4,
            originX: 250,
            originY: 200
        });
        // No animation on roam action.
        expect(getNodeScaleOnCanvas()).toBeCloseTo(2.8, 5);
    });

});
