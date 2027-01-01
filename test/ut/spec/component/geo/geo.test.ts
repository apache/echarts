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

import { EChartsType, registerMap } from '../../../../../src/echarts';
import { GeoJSONResource } from '../../../../../src/coord/geo/GeoJSONResource';
import { GeoJSON } from '../../../../../src/coord/geo/geoTypes';
import { createChart } from '../../../core/utHelper';

describe('geo', function () {

    const testGeoJson: GeoJSON = {
        'type': 'FeatureCollection',
        'features': [
            {
                'type': 'Feature',
                'geometry': {
                    'type': 'Polygon',
                    'coordinates': [
                        [
                            [0, 0],
                            [10, 0],
                            [10, 10],
                            [0, 10]
                        ]
                    ]
                },
                'properties': {
                    'name': 'A',
                    'childNum': 1
                }
            }
        ]
    };
    registerMap('geo_test_zero_size', testGeoJson);

    let chart: EChartsType;
    afterEach(function () {
        chart.dispose();
    });

    it('should not throw when the chart size is zero', function () {
        // A hidden (display:none) container makes the chart 0x0. The geo view
        // transform is singular then and must not crash. See #21706.
        chart = createChart({ opts: { width: 0, height: 0 } });
        expect(function () {
            chart.setOption({
                geo: {
                    map: 'geo_test_zero_size'
                },
                series: [
                    {
                        type: 'scatter',
                        coordinateSystem: 'geo',
                        data: [{ name: 'x', value: [5, 5, 1] }]
                    }
                ]
            });
        }).not.toThrow();
    });
});

describe('geo special areas', function () {
    it('keeps the original map coordinates when a second map moves a region', function () {
        const source: GeoJSON = {
            type: 'FeatureCollection',
            features: [{
                type: 'Feature',
                properties: { name: 'island' },
                geometry: {
                    type: 'Polygon',
                    coordinates: [
                        [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]],
                        [[2, 2], [2, 4], [4, 4], [4, 2], [2, 2]]
                    ]
                }
            }, {
                type: 'Feature',
                properties: { name: 'road' },
                geometry: { type: 'LineString', coordinates: [[0, 0], [10, 10]] }
            }]
        };
        const original = JSON.parse(JSON.stringify(source));
        const plain = new GeoJSONResource('plain', source, {}).load(null, null);
        const target = { left: 20, top: 30, width: 20, height: 20 };
        const inset = new GeoJSONResource('inset', source, {
            island: target, road: target
        }).load(null, null);

        expect(inset.regions[0].contain([30, 40])).toBe(true);
        expect(inset.regions[0].contain([26, 36])).toBe(false);
        expect(inset.regions[1].geometries[0]).toMatchObject({ points: [[[20, 30], [40, 50]]] });
        expect(plain.regions[0].contain([5, 5])).toBe(true);
        expect(source).toEqual(original);
    });
});
