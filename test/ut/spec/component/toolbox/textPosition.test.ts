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

import { createChart, getViewGroup } from '../../../core/utHelper';
import { EChartsType } from '../../../../../src/echarts';
import Element from 'zrender/src/Element';

const LONG_SAVE_TITLE = 'Save as Image with a long enough title to overflow the right edge';

function getToolboxIconByTitle(chart: EChartsType, title: string): Element {
    const group = getViewGroup(chart, 'toolbox', 0);
    expect(group).toBeTruthy();
    const icon = group.children().find(child => (child as any).__title === title);
    expect(icon).toBeTruthy();
    return icon;
}

describe('toolbox textPosition horizontal edge clamping', function () {

    it('should keep title above icon when emphasis.iconStyle.textPosition is "top"', function () {
        const chart = createChart({ width: 200, height: 200 });
        try {
            chart.setOption({
                animation: false,
                toolbox: {
                    top: 16,
                    right: 0,
                    itemSize: 15,
                    emphasis: {
                        iconStyle: {
                            textPosition: 'top'
                        }
                    },
                    feature: {
                        restore: {},
                        saveAsImage: {
                            title: LONG_SAVE_TITLE
                        }
                    }
                }
            });

            const icon = getToolboxIconByTitle(chart, LONG_SAVE_TITLE);
            const emphasisTextConfig = icon.states.emphasis && icon.states.emphasis.textConfig;
            expect(emphasisTextConfig).toBeTruthy();
            expect(Array.isArray(emphasisTextConfig.position)).toBe(true);
            const pos = emphasisTextConfig.position as [string, number];
            expect(pos[0]).toBe('100%');
            expect(pos[1]).toBeLessThan(0);
        }
        finally {
            chart.dispose();
        }
    });

    it('should keep title above icon for bottom-anchored horizontal toolbox', function () {
        const chart = createChart({ width: 200, height: 200 });
        try {
            chart.setOption({
                animation: false,
                toolbox: {
                    bottom: 40,
                    right: 0,
                    itemSize: 15,
                    feature: {
                        restore: {},
                        saveAsImage: {
                            title: LONG_SAVE_TITLE
                        }
                    }
                }
            });

            const icon = getToolboxIconByTitle(chart, LONG_SAVE_TITLE);
            const emphasisTextConfig = icon.states.emphasis && icon.states.emphasis.textConfig;
            expect(emphasisTextConfig).toBeTruthy();
            expect(Array.isArray(emphasisTextConfig.position)).toBe(true);
            const pos = emphasisTextConfig.position as [string, number];
            expect(pos[0]).toBe('100%');
            expect(pos[1]).toBeLessThan(0);
        }
        finally {
            chart.dispose();
        }
    });

    it('should place clamped title below icon by default for top-anchored horizontal toolbox', function () {
        const chart = createChart({ width: 200, height: 200 });
        try {
            const itemSize = 15;
            chart.setOption({
                animation: false,
                toolbox: {
                    top: 16,
                    right: 0,
                    itemSize: itemSize,
                    feature: {
                        restore: {},
                        saveAsImage: {
                            title: LONG_SAVE_TITLE
                        }
                    }
                }
            });

            const icon = getToolboxIconByTitle(chart, LONG_SAVE_TITLE);
            const emphasisTextConfig = icon.states.emphasis && icon.states.emphasis.textConfig;
            expect(emphasisTextConfig).toBeTruthy();
            expect(emphasisTextConfig.position).toEqual(['100%', itemSize + 10]);
        }
        finally {
            chart.dispose();
        }
    });

    it('should not overwrite emphasis.textConfig.position when textPosition is "left"', function () {
        const chart = createChart({ width: 200, height: 200 });
        try {
            chart.setOption({
                animation: false,
                toolbox: {
                    top: 16,
                    right: 0,
                    itemSize: 15,
                    emphasis: {
                        iconStyle: {
                            textPosition: 'left'
                        }
                    },
                    feature: {
                        restore: {},
                        saveAsImage: {
                            title: LONG_SAVE_TITLE
                        }
                    }
                }
            });

            const icon = getToolboxIconByTitle(chart, LONG_SAVE_TITLE);
            const emphasisTextConfig = icon.states.emphasis && icon.states.emphasis.textConfig;
            expect(emphasisTextConfig && emphasisTextConfig.position).toBeUndefined();
        }
        finally {
            chart.dispose();
        }
    });

});
