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

import { createChart, getECModel } from '../../core/utHelper';
import { EChartsType } from '../../../../src/echarts';
import SunburstSeriesModel, { SunburstSeriesNodeItemOption } from '../../../../src/chart/sunburst/SunburstSeries';

describe('sunburst drilldown', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    function setData(data: SunburstSeriesNodeItemOption[], notMerge = false) {
        chart.setOption({animation: false, series: {type: 'sunburst', data}}, {notMerge});
    }

    function getSeries(): SunburstSeriesModel {
        return getECModel(chart).getSeriesByIndex(0) as SunburstSeriesModel;
    }

    function drillDown(targetNodeId: string) {
        chart.dispatchAction({type: 'sunburstRootToNode', targetNodeId});
    }

    it('keeps a uniquely named node across a merge and resets when notMerge is true', function () {
        setData([{name: 'Family', children: [{name: 'Leo', value: 2}]}]);
        drillDown('Leo');
        expect(getSeries().getViewRoot().name).toBe('Leo');

        const data = [{name: 'Family', children: [{name: 'Leo', value: 4}]}];
        setData(data);

        const series = getSeries();
        const leo = series.getRawData().tree.root.children[0].children[0];
        expect(series.getViewRoot()).toBe(leo);
        expect(leo.getValue()).toBe(4);

        setData(data, true);
        expect(getSeries().getViewRoot()).toBe(getSeries().getRawData().tree.root);
    });

    it('keeps an explicitly identified node after a rename and rolls up to its current parent', function () {
        setData([
            {name: 'Old parent', children: [{id: 'target', name: 'Shared name', value: 2}]},
            {name: 'New parent', children: [{id: 'other', name: 'Shared name', value: 3}]}
        ]);
        drillDown('target');

        setData([
            {name: 'New parent', children: [
                {id: 'other', name: 'Renamed', value: 3},
                {id: 'target', name: 'Renamed', value: 4}
            ]},
            {name: 'Old parent', value: 2}
        ]);

        const series = getSeries();
        const root = series.getRawData().tree.root;
        const target = root.getNodeById('target');
        expect(series.getViewRoot()).toBe(target);
        expect(target.name).toBe('Renamed');

        const onRootToNode = jest.fn();
        chart.on('sunburstRootToNode', onRootToNode);
        const {cx, cy, r} = root.getLayout();
        const position = {zrX: cx + r / 2, zrY: cy};
        const handler = chart.getZr().handler;
        handler.dispatch('mousedown', position);
        handler.dispatch('mouseup', position);
        handler.dispatch('click', position);

        expect(series.getViewRoot()).toBe(target.parentNode);
        expect(onRootToNode).toHaveBeenCalledTimes(1);
    });

    it('rolls back to the root after removing the selected ID', function () {
        setData([{id: 'target', name: 'Same name', value: 2}]);
        drillDown('target');

        setData([{id: 'other', name: 'Same name', value: 3}]);

        expect(getSeries().getViewRoot()).toBe(getSeries().getRawData().tree.root);
    });

    it.each([
        [{name: 'Duplicate', value: 1}, {name: 'Duplicate', value: 2}],
        [{value: 1}, {value: 2}]
    ])('rolls back when the selected node has no unique name or explicit ID', function (first, second) {
        setData([first, second]);
        const target = getSeries().getRawData().tree.root.children[1];
        drillDown(target.getId());
        expect(getSeries().getViewRoot()).toBe(target);

        setData([second, first]);

        expect(getSeries().getViewRoot()).toBe(getSeries().getRawData().tree.root);
    });
});
