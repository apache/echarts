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

describe('themeRiver', function () {
    it('should render zero-valued layers without invalid coordinates', function () {
        const chart = createChart({ opts: { renderer: 'svg', ssr: true, width: 400, height: 300 } });

        try {
            chart.setOption({
                animation: false,
                singleAxis: { type: 'time' },
                series: [{
                    type: 'themeRiver',
                    data: [
                        ['2020-01-01', 0, 'alpha'],
                        ['2020-01-02', 0, 'alpha'],
                        ['2020-01-01', 0, 'beta'],
                        ['2020-01-02', 0, 'beta']
                    ]
                }]
            });

            const data = getECModel(chart).getSeriesByIndex(0).getData();
            expect(data.count()).toBe(4);
            for (let i = 0; i < data.count(); i++) {
                const layout = data.getItemLayout(i);
                expect(Number.isFinite(layout.x)).toBe(true);
                expect(layout).toMatchObject({ y0: 0, y: 0 });
            }

            expect(chart.renderToSVGString()).not.toMatch(/NaN|Infinity/);
        }
        finally {
            chart.dispose();
        }
    });
});
