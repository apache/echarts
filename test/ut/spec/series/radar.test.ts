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
import Radar from '@/src/coord/radar/Radar';


describe('radar', function () {
    it('selects the radar by id or index and defaults to the first radar', function () {
        const chart = createChart();
        const indicator = [{name: 'A'}, {name: 'B'}, {name: 'C'}];

        try {
            chart.setOption({
                animation: false,
                radar: [
                    {id: 'left', center: [100, 200], indicator},
                    {id: 'right', center: [400, 200], indicator}
                ],
                series: [
                    {type: 'radar', data: [[1, 2, 3]]},
                    {type: 'radar', radarIndex: 1, data: [[1, 2, 3]]},
                    {type: 'radar', radarId: 'right', data: [[1, 2, 3]]},
                    {type: 'radar', radarIndex: 0, radarId: 'right', data: [[1, 2, 3]]}
                ]
            });

            const centers = getECModel(chart).getSeries().map(series => (series.coordinateSystem as Radar).cx);
            expect(centers).toEqual([100, 400, 400, 100]);
        }
        finally {
            chart.dispose();
        }
    });
});
