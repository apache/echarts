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

import { connect, disconnect, EChartsType } from '../../../../../src/echarts.all';
import { createChart, getECModel } from '../../../core/utHelper';
import DataZoomModel from '../../../../../src/component/dataZoom/DataZoomModel';
import * as history from '../../../../../src/component/dataZoom/history';

function getToolboxFeature(chart: EChartsType, name: string): any {
    const ecModel = getECModel(chart);
    const toolboxModel = ecModel.getComponent('toolbox', 0);
    if (!toolboxModel) {
        return null;
    }
    const toolboxView = (chart as any)._api.getViewOfComponentModel(toolboxModel);
    return toolboxView && toolboxView._features && toolboxView._features.get(name);
}

function getBackIconStatus(chart: EChartsType): string {
    const feature = getToolboxFeature(chart, 'dataZoom');
    return feature && feature.model.get(['iconStatus', 'back']);
}

function getZoomIconStatus(chart: EChartsType): string {
    const feature = getToolboxFeature(chart, 'dataZoom');
    return feature && feature.model.get(['iconStatus', 'zoom']);
}

function clickToolboxDataZoomIcon(chart: EChartsType, iconType: 'zoom' | 'back') {
    const feature = getToolboxFeature(chart, 'dataZoom');
    const ecModel = getECModel(chart);
    feature.onclick(ecModel, (chart as any)._api, iconType);
}

function clickToolboxRestoreIcon(chart: EChartsType) {
    const feature = getToolboxFeature(chart, 'restore');
    const ecModel = getECModel(chart);
    feature.onclick(ecModel, (chart as any)._api);
}

function brushZoomX(chart: EChartsType, startPixel: number, endPixel: number) {
    const feature = getToolboxFeature(chart, 'dataZoom');
    const panels = feature._brushController._panels;
    const panelId = panels.keys()[0];
    feature._brushController.trigger('brush', {
        isEnd: true,
        areas: [{
            panelId: panelId,
            brushType: 'lineX',
            range: [startPixel, endPixel]
        }]
    });
}

function brushZoomRect(
    chart: EChartsType,
    xRange: [number, number],
    yRange: [number, number]
) {
    const feature = getToolboxFeature(chart, 'dataZoom');
    const panels = feature._brushController._panels;
    const panelId = panels.keys()[0];
    feature._brushController.trigger('brush', {
        isEnd: true,
        areas: [{
            panelId: panelId,
            brushType: 'rect',
            range: [xRange, yRange]
        }]
    });
}

function getSelectDataZoomRange(chart: EChartsType, dim: 'x' | 'y' = 'x'): [number, number] {
    const ecModel = getECModel(chart);
    let range: [number, number] = null;
    ecModel.eachComponent({ mainType: 'dataZoom', subType: 'select' }, function (dzModel: DataZoomModel) {
        if (dzModel.getAxisModel(dim, 0)) {
            const percent = dzModel.getPercentRange();
            range = [percent[0], percent[1]];
        }
    });
    return range;
}

function makeBaseOption(toolboxOpt?: any, extraOpt?: any) {
    return Object.assign({
        animation: false,
        xAxis: {
            type: 'category',
            data: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J']
        },
        yAxis: {
            type: 'value'
        },
        toolbox: toolboxOpt !== undefined ? toolboxOpt : {
            feature: {
                dataZoom: {
                    yAxisIndex: false
                },
                restore: {}
            }
        },
        series: [{
            type: 'line',
            data: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100]
        }]
    }, extraOpt);
}

describe('dataZoom/connectedToolbox (#18735)', function () {
    let charts: EChartsType[] = [];

    function createConnectedCharts(count: number, options?: any[]): EChartsType[] {
        const created: EChartsType[] = [];
        for (let i = 0; i < count; i++) {
            const chart = createChart({ width: 500, height: 300 });
            chart.setOption(options && options[i] ? options[i] : makeBaseOption());
            created.push(chart);
            charts.push(chart);
        }
        return created;
    }

    afterEach(function () {
        charts.forEach(function (chart) {
            if (chart.group) {
                disconnect(chart.group);
            }
            if (!chart.isDisposed()) {
                chart.dispose();
            }
        });
        charts = [];
    });

    it('should sync back button status and allow zoom reset from any connected chart', function () {
        const [chart1, chart2] = createConnectedCharts(2);
        connect([chart1, chart2]);

        expect(getBackIconStatus(chart1)).toBe('normal');
        expect(getBackIconStatus(chart2)).toBe('normal');

        // Enable zoom on chart1 -> both charts enter zoom mode
        clickToolboxDataZoomIcon(chart1, 'zoom');
        expect(getZoomIconStatus(chart1)).toBe('emphasis');
        expect(getZoomIconStatus(chart2)).toBe('emphasis');

        // Drag to zoom on chart2
        brushZoomX(chart2, 150, 350);

        const zoomedRange1 = getSelectDataZoomRange(chart1, 'x');
        const zoomedRange2 = getSelectDataZoomRange(chart2, 'x');
        expect(zoomedRange1[0]).toBeGreaterThan(0);
        expect(zoomedRange1[1]).toBeLessThan(100);
        expect(zoomedRange2).toEqual(zoomedRange1);

        // Both charts must have back icon enabled ('emphasis')
        expect(getBackIconStatus(chart1)).toBe('emphasis');
        expect(getBackIconStatus(chart2)).toBe('emphasis');

        // Click back on chart1 (the chart that did NOT initiate the drag)
        clickToolboxDataZoomIcon(chart1, 'back');

        // Both charts should reset to [0, 100] and back icon should return to 'normal'
        expect(getSelectDataZoomRange(chart1, 'x')).toEqual([0, 100]);
        expect(getSelectDataZoomRange(chart2, 'x')).toEqual([0, 100]);
        expect(getBackIconStatus(chart1)).toBe('normal');
        expect(getBackIconStatus(chart2)).toBe('normal');
        expect(history.count(getECModel(chart1))).toBe(1);
        expect(history.count(getECModel(chart2))).toBe(1);
    });

    it('should step back in sync across multiple sequential zooms on different connected charts', function () {
        const [chart1, chart2] = createConnectedCharts(2);
        connect([chart1, chart2]);

        clickToolboxDataZoomIcon(chart1, 'zoom');

        // Zoom #1 on chart1
        brushZoomX(chart1, 120, 400);
        const rangeAfterZoom1 = getSelectDataZoomRange(chart1, 'x');
        expect(rangeAfterZoom1[0]).toBeGreaterThan(0);
        expect(rangeAfterZoom1[1]).toBeLessThan(100);
        expect(getSelectDataZoomRange(chart2, 'x')).toEqual(rangeAfterZoom1);
        expect(history.count(getECModel(chart1))).toBe(2);
        expect(history.count(getECModel(chart2))).toBe(2);
        expect(getBackIconStatus(chart1)).toBe('emphasis');
        expect(getBackIconStatus(chart2)).toBe('emphasis');

        // Zoom #2 on chart2
        brushZoomX(chart2, 180, 320);
        const rangeAfterZoom2 = getSelectDataZoomRange(chart2, 'x');
        expect(rangeAfterZoom2[0]).toBeGreaterThanOrEqual(rangeAfterZoom1[0]);
        expect(rangeAfterZoom2[1]).toBeLessThanOrEqual(rangeAfterZoom1[1]);
        expect(getSelectDataZoomRange(chart1, 'x')).toEqual(rangeAfterZoom2);
        expect(history.count(getECModel(chart1))).toBe(3);
        expect(history.count(getECModel(chart2))).toBe(3);

        // Back #1 on chart1 -> both return to rangeAfterZoom1
        clickToolboxDataZoomIcon(chart1, 'back');
        expect(getSelectDataZoomRange(chart1, 'x')).toEqual(rangeAfterZoom1);
        expect(getSelectDataZoomRange(chart2, 'x')).toEqual(rangeAfterZoom1);
        expect(history.count(getECModel(chart1))).toBe(2);
        expect(history.count(getECModel(chart2))).toBe(2);
        expect(getBackIconStatus(chart1)).toBe('emphasis');
        expect(getBackIconStatus(chart2)).toBe('emphasis');

        // Back #2 on chart2 -> both return to [0, 100]
        clickToolboxDataZoomIcon(chart2, 'back');
        expect(getSelectDataZoomRange(chart1, 'x')).toEqual([0, 100]);
        expect(getSelectDataZoomRange(chart2, 'x')).toEqual([0, 100]);
        expect(history.count(getECModel(chart1))).toBe(1);
        expect(history.count(getECModel(chart2))).toBe(1);
        expect(getBackIconStatus(chart1)).toBe('normal');
        expect(getBackIconStatus(chart2)).toBe('normal');
    });

    it('should push and pop a single combined snapshot for rect (x + y) brush zoom', function () {
        const rectToolbox = { feature: { dataZoom: {} } };
        const [chart1, chart2] = createConnectedCharts(2, [
            makeBaseOption(rectToolbox),
            makeBaseOption(rectToolbox)
        ]);
        connect([chart1, chart2]);

        clickToolboxDataZoomIcon(chart1, 'zoom');
        brushZoomRect(chart2, [150, 350], [80, 200]);

        expect(history.count(getECModel(chart1))).toBe(2);
        expect(history.count(getECModel(chart2))).toBe(2);
        expect(getBackIconStatus(chart1)).toBe('emphasis');
        expect(getBackIconStatus(chart2)).toBe('emphasis');
        expect(getSelectDataZoomRange(chart1, 'x')[0]).toBeGreaterThan(0);
        expect(getSelectDataZoomRange(chart1, 'y')[0]).toBeGreaterThan(0);

        // One back click on chart1 restores both X and Y on both charts
        clickToolboxDataZoomIcon(chart1, 'back');
        expect(getSelectDataZoomRange(chart1, 'x')).toEqual([0, 100]);
        expect(getSelectDataZoomRange(chart1, 'y')).toEqual([0, 100]);
        expect(getSelectDataZoomRange(chart2, 'x')).toEqual([0, 100]);
        expect(getSelectDataZoomRange(chart2, 'y')).toEqual([0, 100]);
        expect(history.count(getECModel(chart1))).toBe(1);
        expect(history.count(getECModel(chart2))).toBe(1);
        expect(getBackIconStatus(chart1)).toBe('normal');
        expect(getBackIconStatus(chart2)).toBe('normal');
    });

    it('should preserve pre-zoom range when slider dataZoom is used before toolbox zoom', function () {
        const sliderOpt = { dataZoom: [{ type: 'slider', xAxisIndex: 0 }] };
        const [chart1, chart2] = createConnectedCharts(2, [
            makeBaseOption(undefined, sliderOpt),
            makeBaseOption(undefined, sliderOpt)
        ]);
        connect([chart1, chart2]);

        // Zoom via non-toolbox dataZoom action first
        chart2.dispatchAction({ type: 'dataZoom', start: 20, end: 80 });
        expect(history.count(getECModel(chart1))).toBe(1);
        expect(history.count(getECModel(chart2))).toBe(1);
        expect(getBackIconStatus(chart1)).toBe('normal');
        expect(getBackIconStatus(chart2)).toBe('normal');

        const preToolboxRange1 = getSelectDataZoomRange(chart1, 'x');
        const preToolboxRange2 = getSelectDataZoomRange(chart2, 'x');
        expect(preToolboxRange1).toEqual(preToolboxRange2);
        expect(preToolboxRange1[0]).toBeGreaterThan(0);

        // Now zoom further via toolbox brush on chart2
        clickToolboxDataZoomIcon(chart1, 'zoom');
        brushZoomX(chart2, 180, 320);

        expect(history.count(getECModel(chart1))).toBe(2);
        expect(history.count(getECModel(chart2))).toBe(2);
        expect(getBackIconStatus(chart1)).toBe('emphasis');
        expect(getBackIconStatus(chart2)).toBe('emphasis');

        // Back on chart1 should return both charts to the pre-toolbox slider range
        clickToolboxDataZoomIcon(chart1, 'back');
        expect(getSelectDataZoomRange(chart1, 'x')).toEqual(preToolboxRange1);
        expect(getSelectDataZoomRange(chart2, 'x')).toEqual(preToolboxRange2);
        expect(getBackIconStatus(chart1)).toBe('normal');
        expect(getBackIconStatus(chart2)).toBe('normal');
    });

    it('should sync 3 connected charts and handle chart without toolbox', function () {
        const [chart1, chart2, chart3] = createConnectedCharts(3, [
            makeBaseOption(),
            makeBaseOption(),
            makeBaseOption(null)
        ]);
        connect([chart1, chart2, chart3]);

        clickToolboxDataZoomIcon(chart1, 'zoom');
        brushZoomX(chart2, 150, 350);

        expect(getBackIconStatus(chart1)).toBe('emphasis');
        expect(getBackIconStatus(chart2)).toBe('emphasis');

        clickToolboxDataZoomIcon(chart1, 'back');
        expect(getSelectDataZoomRange(chart1, 'x')).toEqual([0, 100]);
        expect(getSelectDataZoomRange(chart2, 'x')).toEqual([0, 100]);
        expect(getBackIconStatus(chart1)).toBe('normal');
        expect(getBackIconStatus(chart2)).toBe('normal');
    });

    it('should clear history and reset back button on all connected charts on restore', function () {
        const [chart1, chart2] = createConnectedCharts(2);
        connect([chart1, chart2]);

        clickToolboxDataZoomIcon(chart1, 'zoom');
        brushZoomX(chart2, 150, 350);

        expect(history.count(getECModel(chart1))).toBe(2);
        expect(history.count(getECModel(chart2))).toBe(2);
        expect(getBackIconStatus(chart1)).toBe('emphasis');
        expect(getBackIconStatus(chart2)).toBe('emphasis');

        clickToolboxRestoreIcon(chart1);

        expect(history.count(getECModel(chart1))).toBe(1);
        expect(history.count(getECModel(chart2))).toBe(1);
        expect(getBackIconStatus(chart1)).toBe('normal');
        expect(getBackIconStatus(chart2)).toBe('normal');
    });

    it('should handle disconnect and dispose cleanly after connected zoom', function () {
        const [chart1, chart2] = createConnectedCharts(2);
        const groupId = connect([chart1, chart2]);

        clickToolboxDataZoomIcon(chart1, 'zoom');
        brushZoomX(chart2, 150, 350);

        expect(getBackIconStatus(chart1)).toBe('emphasis');
        expect(getBackIconStatus(chart2)).toBe('emphasis');

        disconnect(groupId);
        chart2.dispose();

        // Clicking back on chart1 still resets chart1 cleanly
        clickToolboxDataZoomIcon(chart1, 'back');
        expect(getSelectDataZoomRange(chart1, 'x')).toEqual([0, 100]);
        expect(getBackIconStatus(chart1)).toBe('normal');
        expect(history.count(getECModel(chart1))).toBe(1);
    });

    it('should not affect standalone (unconnected) charts', function () {
        const [chart1, chart2] = createConnectedCharts(2);

        clickToolboxDataZoomIcon(chart1, 'zoom');
        brushZoomX(chart1, 150, 350);

        expect(getBackIconStatus(chart1)).toBe('emphasis');
        expect(getBackIconStatus(chart2)).toBe('normal');
        expect(getSelectDataZoomRange(chart2, 'x')).toEqual([0, 100]);

        clickToolboxDataZoomIcon(chart1, 'back');
        expect(getSelectDataZoomRange(chart1, 'x')).toEqual([0, 100]);
        expect(getBackIconStatus(chart1)).toBe('normal');
    });
});
