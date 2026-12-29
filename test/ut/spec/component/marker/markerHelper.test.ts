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

import { createChart, removeChart, getECModel } from '../../../core/utHelper';
import { dataTransform } from '@/src/component/marker/markerHelper';
import MarkerModel, { MarkerPositionOption } from '@/src/component/marker/MarkerModel';


describe('markerHelper', function () {

    ['line', 'bar'].forEach(seriesType => {
        [{
            type: 'max',
            expectedCoordY: 2.45,
            expectedValue: 2
        }, {
            type: 'min',
            expectedCoordY: 1.4,
            expectedValue: 1
        }].forEach(({type, expectedCoordY, expectedValue}) => {
            it(`keeps the stacked total as markPoint coordinate for ${seriesType} ${type}`, function () {
                const chart = createChart({
                    width: 600,
                    height: 400
                });

                try {
                    chart.setOption({
                        animation: false,
                        xAxis: {
                            type: 'category',
                            data: ['Mon', 'Tue', 'Wed']
                        },
                        yAxis: {},
                        series: [{
                            type: seriesType,
                            stack: 'total',
                            data: [0.4, 0.45, 0.4]
                        }, {
                            type: seriesType,
                            stack: 'total',
                            data: [1, 2, 1],
                            markPoint: {
                                data: [{type}]
                            }
                        }]
                    });

                    const ecModel = getECModel(chart);
                    const seriesModel = ecModel.getSeriesByIndex(1);
                    const transformed = dataTransform(seriesModel, {
                        type
                    } as MarkerPositionOption);

                    expect(transformed.coord[1]).toBeCloseTo(expectedCoordY, 12);
                    expect(transformed.value).toBe(expectedValue);

                    const markPointModel = MarkerModel.getMarkerModelFromSeries(
                        seriesModel,
                        'markPoint'
                    );
                    const markPointData = markPointModel.getData();
                    const yDim = markPointData.mapDimension('y');
                    expect(markPointData.get(yDim, 0)).toBeCloseTo(expectedCoordY, 12);
                }
                finally {
                    removeChart(chart);
                }
            });
        });
    });

});
