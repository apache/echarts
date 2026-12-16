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

describe('graph_zoom_animation_scale', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should animate node scale compensation smoothly instead of jumping on setOption zoom', function () {
        chart.setOption({
            animationDurationUpdate: 1000,
            series: [{
                id: 'graph',
                type: 'graph',
                layout: 'none',
                roam: true,
                nodeScaleRatio: 0.0001,
                symbolSize: 20,
                data: [
                    { name: 'A', x: 0, y: 0 },
                    { name: 'B', x: 100, y: 50 }
                ],
                links: [
                    { source: 'A', target: 'B' }
                ]
            }]
        });

        const getFirstNodeEl = () => {
            const seriesModel = (chart as any).getModel().getSeriesByIndex(0);
            return seriesModel.getData().getItemGraphicEl(0);
        };

        let nodeEl = getFirstNodeEl();
        const initialScale = nodeEl.scaleX;
        expect(initialScale).toBeGreaterThan(0);

        // Zoom in from 1 -> 3: scale should start at initialScale (not jump immediately) and animate down
        chart.setOption({
            series: [{
                id: 'graph',
                zoom: 3
            }]
        });

        nodeEl = getFirstNodeEl();
        expect(nodeEl.scaleX).toBeCloseTo(initialScale, 5);
        expect(nodeEl.animators.length).toBeGreaterThan(0);

        // Finish animations to reach zoom=3 compensation scale (~initialScale / 3)
        nodeEl.stopAnimation(null, true);
        expect(nodeEl.scaleX).toBeLessThan(initialScale * 0.5);
        const zoomedInScale = nodeEl.scaleX;

        // Zoom out from 3 -> 1: scale should start from zoomedInScale (not jump to initialScale)
        chart.setOption({
            series: [{
                id: 'graph',
                zoom: 1
            }]
        });

        nodeEl = getFirstNodeEl();
        expect(nodeEl.scaleX).toBeCloseTo(zoomedInScale, 5);
        expect(nodeEl.animators.length).toBeGreaterThan(0);

        nodeEl.stopAnimation(null, true);
        expect(nodeEl.scaleX).toBeCloseTo(initialScale, 5);
    });
});
