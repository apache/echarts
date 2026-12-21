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

import { EChartsType } from '@/src/echarts';
import { EChartsOption } from '@/src/export/option';
import Path from 'zrender/src/graphic/Path';
import { createChart, removeChart } from '../../../core/utHelper';

type AngleAxisOption = EChartsOption['angleAxis'];
type RadiusAxisOption = EChartsOption['radiusAxis'];

describe('polar/endAngle', function () {

    const CX = 100;
    const CY = 100;
    const R = 80;
    // For axis ticks and the line width included in bounding rects.
    const TOLERANCE = 10;

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({ width: 200, height: 200 });
    });

    afterEach(function () {
        removeChart(chart);
    });

    /**
     * Vertical range of all the shapes (texts are not included).
     */
    function render(
        radius: number | number[], angleAxis: AngleAxisOption, radiusAxis: RadiusAxisOption = {}
    ): { top: number, bottom: number } {
        chart.setOption({
            animation: false,
            polar: { center: [CX, CY], radius },
            angleAxis: { type: 'category', ...angleAxis as object },
            radiusAxis,
            series: { type: 'bar', coordinateSystem: 'polar', data: [1, 2, 3] }
        } as EChartsOption, true);

        const range = { top: Infinity, bottom: -Infinity };
        chart.getZr().storage.getDisplayList(true).forEach(function (el) {
            if (el instanceof Path) {
                const rect = el.getBoundingRect().clone();
                el.transform && rect.applyTransform(el.transform);
                range.top = Math.min(range.top, rect.y);
                range.bottom = Math.max(range.bottom, rect.y + rect.height);
            }
        });
        return range;
    }

    function expectTopHalf(range: { top: number, bottom: number }): void {
        expect(range.top).toBeLessThanOrEqual(CY - R + 1);
        expect(range.bottom).toBeLessThanOrEqual(CY + TOLERANCE);
    }

    function expectFull(range: { top: number, bottom: number }): void {
        expect(range.top).toBeLessThanOrEqual(CY - R + 1);
        expect(range.bottom).toBeGreaterThanOrEqual(CY + R - 1);
    }

    // See #20867
    it('inner_radius', function () {
        expectTopHalf(render([30, R], { startAngle: 180, endAngle: 0 }));
        expectTopHalf(render([30, R], { startAngle: 0, endAngle: 180, clockwise: false }));
        expectTopHalf(render([30, R], { startAngle: 180, endAngle: 0 }, { inverse: true }));
    });

    it('direction_follows_clockwise', function () {
        expectTopHalf(render([30, R], { startAngle: 180, endAngle: 360 }));
        expectTopHalf(render(R, { startAngle: 180, endAngle: 360 }));
        expectTopHalf(render([30, R], { startAngle: 0, endAngle: -180, clockwise: false }));
    });

    it('minorSplitLine_and_splitArea', function () {
        const angleAxis: AngleAxisOption = { startAngle: 180, endAngle: 0 };
        expectTopHalf(render([30, R], angleAxis, { minorSplitLine: { show: true } }));
        expectTopHalf(render([30, R], angleAxis, { splitArea: { show: true } }));
    });

    it('full_circle', function () {
        const radiusAxis: RadiusAxisOption = { minorSplitLine: { show: true }, splitArea: { show: true } };
        expectFull(render([30, R], {}, radiusAxis));
        expectFull(render([30, R], { clockwise: false }, radiusAxis));
        expectFull(render([30, R], { startAngle: 0, endAngle: 360 }, radiusAxis));
    });

});
