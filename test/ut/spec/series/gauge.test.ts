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
import { EChartsType } from '../../../../src/echarts.all';
import ZRText from 'zrender/src/graphic/Text';

function getDetailEl(chart: EChartsType, idx = 0): ZRText {
    const seriesModel = getECModel(chart).getSeriesByIndex(0);
    return (chart as any)._chartsMap[seriesModel.__viewId]._detailEls[idx];
}

describe('gauge', function () {

    it('should rotate detail label around its text position', function () {
        const chart = createChart({ width: 500, height: 400 });

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'gauge',
                    detail: {
                        offsetCenter: [0, 150],
                        formatter: 'detail label',
                        rotate: 90
                    },
                    data: [{ value: 50 }]
                }]
            });

            const detailEl = getDetailEl(chart, 0);
            expect(detailEl).toBeDefined();
            expect(detailEl.rotation).toBeCloseTo(Math.PI / 2);
            expect(detailEl.originX).toBe(detailEl.style.x);
            expect(detailEl.originY).toBe(detailEl.style.y);
        }
        finally {
            chart.dispose();
        }
    });

    it('should support per-item detail rotate option', function () {
        const chart = createChart({ width: 500, height: 400 });

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'gauge',
                    data: [{
                        value: 50,
                        detail: {
                            rotate: -45
                        }
                    }]
                }]
            });

            const detailEl = getDetailEl(chart, 0);
            expect(detailEl).toBeDefined();
            expect(detailEl.rotation).toBeCloseTo(-Math.PI / 4);
            expect(detailEl.originX).toBe(detailEl.style.x);
            expect(detailEl.originY).toBe(detailEl.style.y);
        }
        finally {
            chart.dispose();
        }
    });

    it('should default detail rotation to 0 and reset when updated back to 0', function () {
        const chart = createChart({ width: 500, height: 400 });

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'gauge',
                    data: [{ value: 50 }]
                }]
            });

            const detailEl = getDetailEl(chart, 0);
            expect(detailEl).toBeDefined();
            expect(detailEl.rotation).toBe(0);

            chart.setOption({
                series: [{
                    detail: {
                        rotate: 90
                    }
                }]
            });
            expect(getDetailEl(chart, 0).rotation).toBeCloseTo(Math.PI / 2);

            chart.setOption({
                series: [{
                    detail: {
                        rotate: 0
                    }
                }]
            });
            expect(getDetailEl(chart, 0).rotation).toBe(0);
        }
        finally {
            chart.dispose();
        }
    });

});
