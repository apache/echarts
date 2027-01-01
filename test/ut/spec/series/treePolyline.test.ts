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

import { createChart } from '../../core/utHelper';
import Path from 'zrender/src/graphic/Path';

describe('tree polyline edges', function () {
    function edgePath(chart: ReturnType<typeof createChart>) {
        const edge = chart.getZr().storage.getDisplayList(true).find(
            el => el instanceof Path && el.shape.childPoints
        ) as Path;
        return Array.from(edge.getUpdatedPathProxy().data);
    }

    const series = {
        type: 'tree' as const,
        id: 'tree',
        edgeShape: 'polyline' as const,
        orient: 'LR' as const,
        edgeForkPosition: '25%',
        data: [{name: 'root', children: [{name: 'A'}, {name: 'B'}]}]
    };

    [{orient: 'TB' as const}, {edgeForkPosition: '75%'}].forEach(function (change) {
        it('updates the path when changing ' + Object.keys(change)[0], function () {
            const chart = createChart();
            const fresh = createChart();
            try {
                chart.setOption({animation: false, series: [series]});
                const before = edgePath(chart);
                chart.setOption({series: [{id: series.id, ...change}]});
                fresh.setOption({animation: false, series: [{...series, ...change}]});

                expect(edgePath(chart)).not.toEqual(before);
                expect(edgePath(chart)).toEqual(edgePath(fresh));
            }
            finally {
                chart.dispose();
                fresh.dispose();
            }
        });
    });
});
