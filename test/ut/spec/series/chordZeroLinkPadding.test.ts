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
import ChordSeriesModel from '@/src/chart/chord/ChordSeries';

const RADIAN = Math.PI / 180;

describe('chord padding for all-zero links', function () {
    ([true, false] as const).forEach(function (clockwise) {
        it('counts each of 12 sectors once for 66 equal links, clockwise=' + clockwise, function () {
            const chart = createChart({width: 400, height: 400});
            const names = 'ABCDEFGHIJKL'.split('');
            const links: {source: string; target: string}[] = [];
            for (let i = 0; i < names.length; i++) {
                for (let j = i + 1; j < names.length; j++) {
                    links.push({source: names[i], target: names[j]});
                }
            }
            try {
                chart.setOption({
                    animation: false,
                    series: [{
                        type: 'chord',
                        clockwise,
                        padAngle: 3,
                        data: names.map(name => ({name})),
                        links
                    }]
                });
                const series = getECModel(chart).getSeriesByIndex(0) as ChordSeriesModel;
                const nodes = series.getData();
                const edges = series.getEdgeData();
                expect(nodes.count()).toBe(12);
                expect(edges.count()).toBe(66);
                for (let i = 0; i < nodes.count(); i++) {
                    const layout = nodes.getItemLayout(i);
                    expect(Math.abs(layout.endAngle - layout.startAngle) / RADIAN)
                        .toBeCloseTo((360 - 12 * 3) / 12);
                }
                for (let i = 0; i < edges.count(); i++) {
                    const layout = edges.getItemLayout(i);
                    expect(Math.abs(layout.sEndAngle - layout.sStartAngle) / RADIAN)
                        .toBeCloseTo(27 / 11);
                    expect(Math.abs(layout.tEndAngle - layout.tStartAngle) / RADIAN)
                        .toBeCloseTo(27 / 11);
                }
            }
            finally {
                chart.dispose();
            }
        });
    });
});
