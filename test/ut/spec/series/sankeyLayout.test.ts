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

import SankeySeriesModel from '../../../../src/chart/sankey/SankeySeries';
import { createChart, getECModel } from '../../core/utHelper';

describe('sankey layout', function () {
    for (const orient of ['horizontal', 'vertical'] as const) {
        for (const nodeAlign of ['justify', 'left', 'right'] as const) {
            it('should position unlinked nodes with ' + orient + ' orientation and ' + nodeAlign + ' alignment',
                function () {
                    const chart = createChart({ opts: { renderer: 'svg', ssr: true, width: 400, height: 300 } });
                    const nodeWidth = 20;

                    try {
                        chart.setOption({
                            animation: false,
                            series: [{
                                type: 'sankey',
                                orient,
                                nodeAlign,
                                nodeWidth,
                                data: [{ name: 'alpha', value: 1 }, { name: 'beta', value: 2 }],
                                links: []
                            }]
                        });

                        const series = getECModel(chart).getSeriesByIndex(0) as SankeySeriesModel;
                        const data = series.getData();
                        const vertical = orient === 'vertical';
                        const extent = vertical ? series.layoutInfo.height : series.layoutInfo.width;
                        const expectedPosition = nodeAlign === 'right' ? extent - nodeWidth : 0;

                        expect(data.count()).toBe(2);
                        for (let i = 0; i < data.count(); i++) {
                            const layout = data.getItemLayout(i);
                            expect(vertical ? layout.y : layout.x).toBe(expectedPosition);
                            expect(vertical ? layout.dx : layout.dy).toBeGreaterThan(0);
                        }

                        expect(chart.renderToSVGString()).not.toMatch(/NaN|Infinity/);
                    }
                    finally {
                        chart.dispose();
                    }
                });
        }
    }
});
