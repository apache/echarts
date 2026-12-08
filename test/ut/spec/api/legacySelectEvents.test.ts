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

import { EChartsType, registerMap } from '../../../../src/echarts';
import { GeoJSON } from '../../../../src/coord/geo/geoTypes';
import { createChart } from '../../core/utHelper';

describe('api/legacySelectEvents', function () {

    const testGeoJson: GeoJSON = {
        'type': 'FeatureCollection',
        'features': [
            {
                'type': 'Feature',
                'geometry': {
                    'type': 'Polygon',
                    'coordinates': [[[0, 0], [10, 0], [10, 10], [0, 10]]]
                },
                'properties': {
                    'name': 'A'
                }
            }
        ]
    };
    registerMap('legacy_select_test', testGeoJson);

    let chart: EChartsType;
    afterEach(function () {
        chart.dispose();
    });

    function collect(eventName: string): {name: string, seriesId: string}[] {
        const events: {name: string, seriesId: string}[] = [];
        chart.on(eventName, function (params: any) {
            events.push({name: params.name, seriesId: params.seriesId});
        });
        return events;
    }

    it('should trigger legacy map select events for map series', function () {
        chart = createChart();
        chart.setOption({
            animation: false,
            series: [{
                id: 'mapSeries',
                type: 'map',
                map: 'legacy_select_test',
                selectedMode: 'multiple',
                data: [{name: 'A', value: 1}]
            }]
        });
        const mapSelected = collect('mapselected');

        chart.dispatchAction({type: 'select', seriesIndex: 0, name: 'A'});

        expect(mapSelected).toEqual([{name: 'A', seriesId: 'mapSeries'}]);
    });

    it('should not trigger legacy map select events for pie series', function () {
        chart = createChart();
        chart.setOption({
            animation: false,
            series: [{
                id: 'pieSeries',
                type: 'pie',
                selectedMode: 'multiple',
                data: [{name: 'a', value: 1}, {name: 'b', value: 2}]
            }]
        });
        const mapSelected = collect('mapselected');
        const pieSelected = collect('pieselected');

        chart.dispatchAction({type: 'select', seriesIndex: 0, dataIndex: 1});

        expect(mapSelected).toEqual([]);
        expect(pieSelected).toEqual([{name: 'b', seriesId: 'pieSeries'}]);
    });

    function createPieChart(selectedMode: 'single' | 'multiple') {
        chart = createChart();
        chart.setOption({
            animation: false,
            series: [{
                id: 'pieSeries',
                type: 'pie',
                selectedMode: selectedMode,
                data: [{name: 'a', value: 1}, {name: 'b', value: 2}]
            }]
        });
    }

    it('should trigger legacy unselected event when the last selected item is unselected', function () {
        createPieChart('multiple');
        const pieUnselected = collect('pieunselected');

        chart.dispatchAction({type: 'select', seriesIndex: 0, dataIndex: 1});
        chart.dispatchAction({type: 'unselect', seriesIndex: 0, dataIndex: 1});

        expect(pieUnselected).toEqual([{name: 'b', seriesId: 'pieSeries'}]);
    });

    it('should trigger legacy selectchanged event when a click unselects the only selected item', function () {
        createPieChart('single');
        const pieSelectChanged = collect('pieselectchanged');

        // The same payloads as a click on a sector, see `isFromClick` in `echarts.ts`.
        chart.dispatchAction({type: 'select', seriesIndex: 0, dataIndexInside: 0, isFromClick: true});
        chart.dispatchAction({type: 'unselect', seriesIndex: 0, dataIndexInside: 0, isFromClick: true});

        expect(pieSelectChanged).toEqual([
            {name: 'a', seriesId: 'pieSeries'},
            {name: 'a', seriesId: 'pieSeries'}
        ]);
    });

});
