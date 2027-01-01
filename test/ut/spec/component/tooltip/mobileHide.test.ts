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

import { each } from 'zrender/src/core/util';
import { createChart } from '../../../core/utHelper';
import { EChartsType } from '../../../../../src/echarts';

describe('tooltip_mobile_hide', function () {

    function createChartWithTooltip(trigger: 'axis' | 'item'): EChartsType {
        const chart = createChart({width: 400, height: 300});
        chart.setOption({
            animation: false,
            tooltip: {
                show: true,
                hideDelay: 30,
                trigger,
                renderMode: 'richText'
            },
            xAxis: {type: 'category', data: ['Mon', 'Tue', 'Wed']},
            yAxis: {type: 'value'},
            series: [{type: 'line', data: [150, 230, 224]}]
        });
        return chart;
    }

    each(['axis', 'item'] as const, function (trigger) {
        it(`should dispatch hideTip on touch mouseup (zrByTouch) for trigger=${trigger}`, function () {
            const chart = createChartWithTooltip(trigger);
            const zr = chart.getZr();
            let hideTipCount = 0;
            chart.on('hideTip', function () {
                hideTipCount++;
            });

            zr.trigger('mousemove', {
                offsetX: 200,
                offsetY: 150,
                zrX: 200,
                zrY: 150,
                zrByTouch: true,
                event: { zrX: 200, zrY: 150 }
            });
            hideTipCount = 0;

            // Desktop mouseup should not hide the tooltip
            zr.trigger('mouseup', {
                offsetX: 200,
                offsetY: 150,
                zrX: 200,
                zrY: 150,
                event: { zrX: 200, zrY: 150 }
            });
            expect(hideTipCount).toBe(0);

            // Touch release (mouseup with zrByTouch) should trigger hideTip
            zr.trigger('mouseup', {
                offsetX: 200,
                offsetY: 150,
                zrX: 200,
                zrY: 150,
                zrByTouch: true,
                event: { zrX: 200, zrY: 150 }
            });
            expect(hideTipCount).toBe(1);

            chart.dispose();
        });
    });
});
