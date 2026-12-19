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

import ZRText from 'zrender/src/graphic/Text';
import {
    DEFAULT_FONT,
    DEFAULT_FONT_SIZE,
    DEFAULT_TEXT_WIDTH_MAP,
    platformApi,
    setPlatformAPI
} from 'zrender/src/core/platform';
import { hideOverlap, LabelLayoutData } from '../../../../../src/label/labelLayoutHelper';
import { createChart, getGraphicElements, removeChart } from '../../../core/utHelper';

function measureTextWithDefaultMap(text: string, font?: string): { width: number } {
    text = text || '';
    font = font || DEFAULT_FONT;
    const res = /((?:\d+)?\.?\d*)px/.exec(font);
    const fontSize = (res && +res[1]) || DEFAULT_FONT_SIZE;
    let width = 0;
    for (let i = 0; i < text.length; i++) {
        const preCalcWidth = DEFAULT_TEXT_WIDTH_MAP[text[i]];
        width += preCalcWidth == null ? fontSize : (preCalcWidth * fontSize);
    }
    return { width };
}

describe('axis_hideOverlap', function () {

    it('should sort suggestIgnore labels last and preserve priority order in hideOverlap', function () {
        const labelA = new ZRText({
            x: 100,
            y: 100,
            style: {
                text: 'Label A',
                fontSize: 12
            }
        });
        const labelB = new ZRText({
            x: 100,
            y: 100,
            style: {
                text: 'Label B',
                fontSize: 12
            }
        });

        const list1: LabelLayoutData[] = [
            {
                label: labelA,
                priority: 100,
                defaultAttr: {},
                suggestIgnore: true
            },
            {
                label: labelB,
                priority: 1,
                defaultAttr: {},
                suggestIgnore: false
            }
        ];

        hideOverlap(list1);

        expect(labelB.ignore).toBeFalsy();
        expect(labelA.ignore).toBe(true);

        const labelHigh = new ZRText({
            x: 100,
            y: 100,
            style: {
                text: 'High Priority',
                fontSize: 12
            }
        });
        const labelLow = new ZRText({
            x: 100,
            y: 100,
            style: {
                text: 'Low Priority',
                fontSize: 12
            }
        });

        const list2: LabelLayoutData[] = [
            {
                label: labelLow,
                priority: 1,
                defaultAttr: {},
                suggestIgnore: false
            },
            {
                label: labelHigh,
                priority: 100,
                defaultAttr: {},
                suggestIgnore: false
            }
        ];

        hideOverlap(list2);

        expect(labelHigh.ignore).toBeFalsy();
        expect(labelLow.ignore).toBe(true);
    });

    it('should not hide higher-priority time axis month-start labels in favor of suggestIgnore labels', function () {
        const origMeasureText = platformApi.measureText;
        setPlatformAPI({ measureText: measureTextWithDefaultMap });

        const chart = createChart({ width: 800, height: 400 });
        try {
            const start = Date.UTC(2026, 8, 13);
            const step = 7 * 24 * 3600 * 1000;
            const data: [number, number][] = [];
            for (let i = 0; i < 14; i++) {
                data.push([start + i * step, 100 + i]);
            }

            chart.setOption({
                useUTC: true,
                animation: false,
                grid: {
                    left: 8,
                    width: 720,
                    top: 8,
                    bottom: 57,
                    outerBoundsMode: 'same',
                    outerBoundsContain: 'axisLabel'
                },
                xAxis: {
                    type: 'time',
                    axisLabel: {
                        hideOverlap: true,
                        fontFamily: 'echarts-ut-21913'
                    }
                },
                yAxis: {
                    type: 'value'
                },
                series: [{
                    type: 'bar',
                    data
                }]
            });

            const textEls = getGraphicElements(chart, 'xAxis', 0)
                .filter(el => el.type === 'text') as ZRText[];

            const visibleTexts = textEls.filter(el => !el.ignore).map(el => el.style.text);
            expect(visibleTexts).toContain('{primary|Oct}');
            expect(visibleTexts).toContain('{primary|Nov}');
            expect(visibleTexts).toContain('{primary|Dec}');
        }
        finally {
            removeChart(chart);
            setPlatformAPI({ measureText: origMeasureText });
        }
    });
});
