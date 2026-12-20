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

import { init, EChartsType } from '@/src/echarts.all';
import env from 'zrender/src/core/env';
import { createChart } from '../../core/utHelper';

function createLargeScatterOption() {
    const data: number[][] = [];
    for (let i = 0; i < 10500; i++) {
        data.push([i, i % 100]);
    }
    return {
        animation: false,
        xAxis: {
            type: 'value'
        },
        yAxis: {
            type: 'value'
        },
        series: [{
            type: 'scatter',
            large: true,
            data: data
        }]
    };
}

describe('ssrProgressiveDisable', function () {

    it('should disable progressive rendering when ssr is true with canvas renderer', function () {
        const chart = createChart({
            width: 400,
            height: 300,
            opts: {
                renderer: 'canvas',
                ssr: true
            }
        });

        try {
            chart.setOption(createLargeScatterOption());

            const seriesModel = (chart as any)._model.getSeriesByIndex(0);
            expect(seriesModel.pipelineContext.progressiveRender).toBe(false);
            expect((chart as any)._scheduler.unfinished).toBeFalsy();

            const displayList = chart.getZr().storage.getDisplayList();
            expect(displayList.length).toBeGreaterThan(0);
            for (let i = 0; i < displayList.length; i++) {
                expect(displayList[i].incremental).toBeFalsy();
            }
        }
        finally {
            chart.dispose();
        }
    });

    it('should disable progressive rendering in node environment even without ssr option', function () {
        // https://github.com/apache/echarts/issues/18788
        const origNode = env.node;
        let chart: EChartsType | null = null;

        try {
            env.node = true;
            const canvas = document.createElement('canvas');
            chart = init(canvas as any, null, {
                renderer: 'canvas',
                width: 400,
                height: 300
            });
            chart.setOption(createLargeScatterOption());

            const seriesModel = (chart as any)._model.getSeriesByIndex(0);
            expect(seriesModel.pipelineContext.progressiveRender).toBe(false);
            expect((chart as any)._scheduler.unfinished).toBeFalsy();

            const displayList = chart.getZr().storage.getDisplayList();
            expect(displayList.length).toBeGreaterThan(0);
            for (let i = 0; i < displayList.length; i++) {
                expect(displayList[i].incremental).toBeFalsy();
            }
            expect((chart.getZr().painter as any)._needsManuallyCompositing).toBeFalsy();
        }
        finally {
            if (chart) {
                chart.dispose();
            }
            env.node = origNode;
        }
    });

    it('should keep progressive rendering enabled in normal browser canvas mode', function () {
        expect(env.node).toBeFalsy();
        const chart = createChart({
            width: 400,
            height: 300,
            opts: {
                renderer: 'canvas'
            }
        });

        try {
            chart.setOption(createLargeScatterOption());

            const seriesModel = (chart as any)._model.getSeriesByIndex(0);
            expect(seriesModel.pipelineContext.progressiveRender).toBe(true);
            expect(seriesModel.getZLevelKey()).toBe(seriesModel.id);
        }
        finally {
            chart.dispose();
        }
    });

    it('should not allocate separate zlevel for lines series in node environment without effect', function () {
        const origNode = env.node;
        let chart: EChartsType | null = null;
        const data: { coords: number[][] }[] = [];
        for (let i = 0; i < 10; i++) {
            data.push({ coords: [[i, 0], [i + 1, 10]] });
        }

        try {
            env.node = true;
            const canvas = document.createElement('canvas');
            chart = init(canvas as any, null, {
                renderer: 'canvas',
                width: 400,
                height: 300
            });
            chart.setOption({
                animation: false,
                xAxis: { type: 'value' },
                yAxis: { type: 'value' },
                series: [{
                    type: 'lines',
                    coordinateSystem: 'cartesian2d',
                    progressiveThreshold: 5,
                    data: data
                }]
            });

            const seriesModel = (chart as any)._model.getSeriesByIndex(0);
            expect(seriesModel.pipelineContext.progressiveRender).toBe(false);
            expect(seriesModel.getZLevelKey()).toBe('');
            expect((chart.getZr().painter as any)._needsManuallyCompositing).toBeFalsy();
        }
        finally {
            if (chart) {
                chart.dispose();
            }
            env.node = origNode;
        }
    });

});
