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

import { createChart, removeChart, getECModel } from '../../core/utHelper';
import { EChartsType } from '../../../../src/echarts.all';
import { EChartsOption } from '../../../../src/export/option';

function getGraphOption(selectedBefore?: boolean): EChartsOption {
    return {
        animation: false,
        series: [{
            type: 'graph',
            roam: true,
            selectedMode: 'single',
            layout: 'circular',
            // From the graph-label-overlap example in #18320.
            labelLayout: { hideOverlap: true },
            data: [
                { name: 'A', selected: !!selectedBefore },
                { name: 'B' },
                { name: 'C' }
            ] as any,
            edges: [
                { source: 'A', target: 'B' },
                { source: 'B', target: 'C' }
            ],
            label: { show: true, position: 'right' },
            select: { label: { position: 'inside' } },
            emphasis: { label: { position: 'top' } }
        }]
    };
}

function getSymbolEl(chart: EChartsType, dataIndex = 0) {
    const seriesModel = getECModel(chart).getSeriesByIndex(0);
    // The Symbol group; the inner symbolPath hosts the label and textConfig.
    return (seriesModel.getData().getItemGraphicEl(dataIndex) as any).childAt(0);
}

function zoom(chart: EChartsType) {
    chart.dispatchAction({
        type: 'graphRoam',
        seriesIndex: 0,
        zoom: 1.5,
        originX: 100,
        originY: 100
    });
}

// State actions only mark the status; the states are applied on the zr
// animation 'frame' event (see `_onframe` / `applyChangedStates`).
function flush(chart: EChartsType) {
    (chart.getZr().animation as any).trigger('frame', 16);
}

describe('graph label select state on roam', function () {

    let chart: EChartsType;

    afterEach(function () {
        chart && removeChart(chart);
        chart = null;
    });

    it('should keep selected label position inside on zoom', function () {
        chart = createChart({ width: 500, height: 400 });
        chart.setOption(getGraphOption());

        chart.dispatchAction({ type: 'select', seriesIndex: 0, dataIndex: 0 });
        flush(chart);

        const symbolEl = getSymbolEl(chart, 0);
        expect(symbolEl.textConfig.position).toBe('inside');

        zoom(chart);

        expect(symbolEl.textConfig.position).toBe('inside');

        // Unselect: label position should return to normal.
        chart.dispatchAction({ type: 'unselect', seriesIndex: 0, dataIndex: 0 });
        flush(chart);
        expect(symbolEl.textConfig.position).toBe('right');
    });

    it('should keep selected label position inside on zoom when selected before render', function () {
        chart = createChart({ width: 500, height: 400 });
        chart.setOption(getGraphOption(true));
        flush(chart);

        const symbolEl = getSymbolEl(chart, 0);
        expect(symbolEl.textConfig.position).toBe('inside');

        zoom(chart);
        expect(symbolEl.textConfig.position).toBe('inside');

        chart.dispatchAction({ type: 'unselect', seriesIndex: 0, dataIndex: 0 });
        flush(chart);
        expect(symbolEl.textConfig.position).toBe('right');
    });

    it('should keep emphasis label position on zoom while hovered and after unhover', function () {
        chart = createChart({ width: 500, height: 400 });
        chart.setOption(getGraphOption());

        chart.dispatchAction({ type: 'select', seriesIndex: 0, dataIndex: 0 });
        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 0 });
        flush(chart);

        const symbolEl = getSymbolEl(chart, 0);
        expect(symbolEl.textConfig.position).toBe('top');

        zoom(chart);
        expect(symbolEl.textConfig.position).toBe('top');

        chart.dispatchAction({ type: 'downplay', seriesIndex: 0, dataIndex: 0 });
        flush(chart);
        // Back to select state.
        expect(symbolEl.textConfig.position).toBe('inside');

        chart.dispatchAction({ type: 'select', seriesIndex: 0, dataIndex: 0 });
        flush(chart);
        zoom(chart);
        chart.dispatchAction({ type: 'unselect', seriesIndex: 0, dataIndex: 0 });
        flush(chart);
        expect(symbolEl.textConfig.position).toBe('right');
    });

    it('should keep state position when labelLayout specifies dx/dy/rotate', function () {
        chart = createChart({ width: 500, height: 400 });
        chart.setOption(getGraphOption());

        chart.dispatchAction({ type: 'select', seriesIndex: 0, dataIndex: 0 });
        flush(chart);
        const symbolEl = getSymbolEl(chart, 0);

        chart.setOption({
            series: [{
                type: 'graph',
                labelLayout: { dx: 10, dy: 5 }
            }]
        });
        expect(symbolEl.textConfig.position).toBe('inside');
        expect(symbolEl.textConfig.offset).toEqual([10, 5]);

        chart.setOption({
            series: [{
                type: 'graph',
                labelLayout: { rotate: 30 }
            }]
        });
        expect(symbolEl.textConfig.position).toBe('inside');
        expect(symbolEl.textConfig.rotation).toBe(Math.PI / 6);

        chart.setOption({
            series: [{
                type: 'graph',
                labelLayout: { x: 100, y: 100 }
            }]
        });
        // x/y layout ignores position on the host el. On an unselected node
        // the position stays null. On the selected node the select state is
        // re-applied after the layout update (pre-existing behavior on
        // master too), so the state position wins again.
        const normalEl = getSymbolEl(chart, 1);
        expect(normalEl.textConfig.position).toBe(null);
        expect(symbolEl.textConfig.position).toBe('inside');
    });

    it('should not clobber position on unselected nodes during zoom', function () {
        chart = createChart({ width: 500, height: 400 });
        chart.setOption(getGraphOption());

        chart.dispatchAction({ type: 'select', seriesIndex: 0, dataIndex: 0 });
        flush(chart);

        const selectedEl = getSymbolEl(chart, 0);
        const normalEl = getSymbolEl(chart, 1);

        zoom(chart);

        expect(selectedEl.textConfig.position).toBe('inside');
        expect(normalEl.textConfig.position).toBe('right');
    });

});
