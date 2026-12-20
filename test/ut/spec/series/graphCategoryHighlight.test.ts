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
import { createChart, getECModel } from '../../core/utHelper';
import GraphSeriesModel from '@/src/chart/graph/GraphSeries';
import {
    HOVER_STATE_NORMAL,
    HOVER_STATE_BLUR,
    HOVER_STATE_EMPHASIS
} from '@/src/util/states';
import { ECElement } from '@/src/util/types';

describe('graph category highlight with emphasis.focus adjacency', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    function createBaseOption(extraSeriesOption?: Record<string, any>) {
        return {
            animation: false,
            legend: [{
                data: ['A', 'B', 'C']
            }],
            series: [{
                type: 'graph',
                layout: 'none',
                categories: [
                    { name: 'A' },
                    { name: 'B' },
                    { name: 'C' }
                ],
                data: [
                    { name: 'nA', x: 0, y: 0, category: 0 },
                    { name: 'nB', x: 100, y: 0, category: 1 },
                    { name: 'nC1', x: 200, y: 0, category: 2 },
                    { name: 'nC2', x: 300, y: 0, category: 2 }
                ],
                links: [
                    { source: 'nA', target: 'nB' },
                    { source: 'nB', target: 'nC1' }
                ],
                emphasis: {
                    focus: 'adjacency'
                },
                ...extraSeriesOption
            }]
        };
    }

    function getNodeHoverState(name: string): number {
        const seriesModel = getECModel(chart).getSeriesByIndex(0) as GraphSeriesModel;
        const data = seriesModel.getData();
        const idx = data.indexOfName(name);
        const el = data.getItemGraphicEl(idx) as ECElement;
        return el.hoverState || HOVER_STATE_NORMAL;
    }

    function getEdgeHoverState(edgeIndex: number): number {
        const seriesModel = getECModel(chart).getSeriesByIndex(0) as GraphSeriesModel;
        const el = seriesModel.getEdgeData().getItemGraphicEl(edgeIndex) as ECElement;
        return el.hoverState || HOVER_STATE_NORMAL;
    }

    it('should highlight only target category nodes and blur others including neighbors on legend hover', function () {
        // https://github.com/apache/echarts/issues/17472
        chart.setOption(createBaseOption());

        chart.dispatchAction({
            type: 'highlight',
            seriesName: null,
            name: 'C'
        });

        expect(getNodeHoverState('nC1')).toBe(HOVER_STATE_EMPHASIS);
        expect(getNodeHoverState('nC2')).toBe(HOVER_STATE_EMPHASIS);
        expect(getNodeHoverState('nA')).toBe(HOVER_STATE_BLUR);
        expect(getNodeHoverState('nB')).toBe(HOVER_STATE_BLUR);
        expect(getEdgeHoverState(0)).toBe(HOVER_STATE_BLUR);
        expect(getEdgeHoverState(1)).toBe(HOVER_STATE_BLUR);

        chart.dispatchAction({
            type: 'downplay',
            seriesName: null,
            name: 'C'
        });

        expect(getNodeHoverState('nA')).toBe(HOVER_STATE_NORMAL);
        expect(getNodeHoverState('nB')).toBe(HOVER_STATE_NORMAL);
        expect(getNodeHoverState('nC1')).toBe(HOVER_STATE_NORMAL);
        expect(getNodeHoverState('nC2')).toBe(HOVER_STATE_NORMAL);
        expect(getEdgeHoverState(0)).toBe(HOVER_STATE_NORMAL);
        expect(getEdgeHoverState(1)).toBe(HOVER_STATE_NORMAL);
    });

    it('should still use adjacency focus when highlighting a node directly', function () {
        chart.setOption(createBaseOption());

        chart.dispatchAction({
            type: 'highlight',
            seriesIndex: 0,
            dataIndex: 2
        });

        expect(getNodeHoverState('nC1')).toBe(HOVER_STATE_EMPHASIS);
        expect(getNodeHoverState('nB')).toBe(HOVER_STATE_NORMAL);
        expect(getEdgeHoverState(1)).toBe(HOVER_STATE_NORMAL);
        expect(getNodeHoverState('nA')).toBe(HOVER_STATE_BLUR);
        expect(getNodeHoverState('nC2')).toBe(HOVER_STATE_BLUR);
        expect(getEdgeHoverState(0)).toBe(HOVER_STATE_BLUR);

        chart.dispatchAction({
            type: 'downplay',
            seriesIndex: 0,
            dataIndex: 2
        });

        chart.dispatchAction({
            type: 'highlight',
            name: 'nC1'
        });

        expect(getNodeHoverState('nC1')).toBe(HOVER_STATE_EMPHASIS);
        expect(getNodeHoverState('nB')).toBe(HOVER_STATE_NORMAL);
        expect(getEdgeHoverState(1)).toBe(HOVER_STATE_NORMAL);
        expect(getNodeHoverState('nA')).toBe(HOVER_STATE_BLUR);
        expect(getNodeHoverState('nC2')).toBe(HOVER_STATE_BLUR);
        expect(getEdgeHoverState(0)).toBe(HOVER_STATE_BLUR);
    });

    it('should highlight category nodes when category is specified as a string', function () {
        chart.setOption(createBaseOption({
            data: [
                { name: 'nA', x: 0, y: 0, category: 'A' },
                { name: 'nB', x: 100, y: 0, category: 'B' },
                { name: 'nC1', x: 200, y: 0, category: 'C' },
                { name: 'nC2', x: 300, y: 0, category: 2 }
            ]
        }));

        chart.dispatchAction({
            type: 'highlight',
            seriesName: null,
            name: 'C'
        });

        expect(getNodeHoverState('nC1')).toBe(HOVER_STATE_EMPHASIS);
        expect(getNodeHoverState('nC2')).toBe(HOVER_STATE_EMPHASIS);
        expect(getNodeHoverState('nA')).toBe(HOVER_STATE_BLUR);
        expect(getNodeHoverState('nB')).toBe(HOVER_STATE_BLUR);
        expect(getEdgeHoverState(0)).toBe(HOVER_STATE_BLUR);
        expect(getEdgeHoverState(1)).toBe(HOVER_STATE_BLUR);
    });

    it('should not blur remaining visible nodes when hovering a hidden category', function () {
        chart.setOption(createBaseOption());

        chart.dispatchAction({
            type: 'legendUnSelect',
            name: 'C'
        });

        chart.dispatchAction({
            type: 'highlight',
            seriesName: null,
            name: 'C'
        });

        expect(getNodeHoverState('nA')).toBe(HOVER_STATE_NORMAL);
        expect(getNodeHoverState('nB')).toBe(HOVER_STATE_NORMAL);
        expect(getEdgeHoverState(0)).toBe(HOVER_STATE_NORMAL);
    });

    it('should not blur other nodes when emphasis.focus is none', function () {
        chart.setOption(createBaseOption({
            emphasis: {
                focus: 'none'
            }
        }));

        chart.dispatchAction({
            type: 'highlight',
            seriesName: null,
            name: 'C'
        });

        expect(getNodeHoverState('nC1')).toBe(HOVER_STATE_EMPHASIS);
        expect(getNodeHoverState('nC2')).toBe(HOVER_STATE_EMPHASIS);
        expect(getNodeHoverState('nA')).toBe(HOVER_STATE_NORMAL);
        expect(getNodeHoverState('nB')).toBe(HOVER_STATE_NORMAL);
        expect(getEdgeHoverState(0)).toBe(HOVER_STATE_NORMAL);
        expect(getEdgeHoverState(1)).toBe(HOVER_STATE_NORMAL);
    });
});
