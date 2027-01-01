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


import { each, filter, map } from 'zrender/src/core/util';
import Displayable from 'zrender/src/graphic/Displayable';
import { createChart } from '../../../core/utHelper';
import { EChartsType } from '../../../../../src/echarts';

type MarkerType = 'markPoint' | 'markLine' | 'markArea';

const MARKER_IN_WINDOW_A_TO_C = {
    markPoint: [{coord: ['b', 2]}],
    markLine: [[{coord: ['a', 1]}, {coord: ['c', 3]}]],
    markArea: [[{coord: ['a', 1]}, {coord: ['c', 3]}]]
};

describe('marker_series_visibility', function () {

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({width: 600, height: 400});
    });

    afterEach(function () {
        chart.dispose();
    });

    function setOption(markerType: MarkerType, animation: boolean): void {
        chart.setOption({
            animation,
            legend: {},
            xAxis: {type: 'category', data: ['a', 'b', 'c', 'd', 'e', 'f']},
            yAxis: {type: 'value'},
            dataZoom: {type: 'inside', startValue: 0, endValue: 5},
            series: [{
                id: 's',
                name: 's',
                type: 'line',
                data: [1, 2, 3, 4, 5, 6],
                [markerType]: {data: MARKER_IN_WINDOW_A_TO_C[markerType]}
            }]
        });
    }

    function zoom(startValue: number, endValue: number): void {
        chart.dispatchAction({type: 'dataZoom', startValue, endValue}, {flush: true});
    }

    function toggleSeries(show: boolean): void {
        chart.dispatchAction({type: show ? 'legendSelect' : 'legendUnSelect', name: 's'}, {flush: true});
    }

    // The elements that are really on the canvas and belong to a marker.
    function getRenderedMarkers(markerType: MarkerType): Displayable[] {
        // @ts-ignore
        const markerView = filter(chart._componentsViews, view => view.type === markerType)[0];
        return filter(chart.getZr().storage.getDisplayList(true, true), function (el) {
            let parent = el.parent;
            while (parent && parent !== markerView.group) {
                parent = parent.parent;
            }
            return !!parent;
        });
    }

    each(['markPoint', 'markLine', 'markArea'] as MarkerType[], function (markerType) {
        each([true, false], function (animation) {
            const caseName = ` (${markerType}, animation: ${animation})`;

            it('should not leave a ghost when zoomed away while the series is hidden' + caseName, function () {
                setOption(markerType, animation);
                const originalCount = getRenderedMarkers(markerType).length;
                expect(originalCount).toBeGreaterThan(0);

                toggleSeries(false);
                expect(getRenderedMarkers(markerType).length).toEqual(0);
                zoom(4, 5);
                toggleSeries(true);
                expect(getRenderedMarkers(markerType).length).toEqual(0);

                zoom(0, 5);
                expect(getRenderedMarkers(markerType).length).toEqual(originalCount);
            });

            it('should not leave a ghost when removed by setOption while the series is hidden' + caseName, function () {
                setOption(markerType, animation);

                toggleSeries(false);
                chart.setOption({series: [{id: 's', [markerType]: {data: []}}]});
                toggleSeries(true);
                expect(getRenderedMarkers(markerType).length).toEqual(0);
            });

            it('should reuse the elements when the series is hidden and shown again' + caseName, function () {
                setOption(markerType, animation);
                const originalIds = map(getRenderedMarkers(markerType), el => el.id);

                toggleSeries(false);
                toggleSeries(true);
                expect(map(getRenderedMarkers(markerType), el => el.id)).toEqual(originalIds);
            });
        });
    });

    it('should not resume the leave animation when the series is shown again', function () {
        setOption('markPoint', true);

        zoom(4, 5);
        // It is still fading out.
        expect(getRenderedMarkers('markPoint').length).toBeGreaterThan(0);

        toggleSeries(false);
        toggleSeries(true);
        expect(getRenderedMarkers('markPoint').length).toEqual(0);
    });
});
