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
import { createChart } from '../../core/utHelper';
import { Polyline } from '@/src/util/graphic';
import { removeElementWithFadeOut } from '@/src/animation/basicTransition';
import Element from 'zrender/src/Element';
import { getECData } from '@/src/util/innerStore';
import {
    CustomSeriesRenderItemAPI,
    CustomSeriesRenderItemParams,
    CustomSeriesRenderItemReturn
} from '@/src/chart/custom/CustomSeries';
import type ChartView from '@/src/view/Chart';
import type ZRText from 'zrender/src/graphic/Text';

function getSeriesView(chart: EChartsType, seriesIndex = 0): ChartView {
    const model = (chart as any).getModel().getSeriesByIndex(seriesIndex);
    return (chart as any).getViewOfSeriesModel(model);
}

function getLabelEntries(chart: EChartsType, seriesIndex = 0): Array<{
    dataIndex: number;
    hostEl: Element;
    label: ZRText;
}> {
    const view = getSeriesView(chart, seriesIndex);
    const entries: Array<{
        dataIndex: number;
        hostEl: Element;
        label: ZRText;
    }> = [];
    view.group.traverse((child: Element) => {
        const label = child.getTextContent();
        if (label) {
            entries.push({
                dataIndex: getECData(child).dataIndex,
                hostEl: child,
                label
            });
        }
    });
    entries.sort((a, b) => a.dataIndex - b.dataIndex);
    return entries;
}

function zoomX(chart: EChartsType, start: number, end: number): void {
    chart.dispatchAction({
        type: 'dataZoom',
        start,
        end
    });
}

function createBaseOption(
    renderItem: (
        params: CustomSeriesRenderItemParams,
        api: CustomSeriesRenderItemAPI
    ) => CustomSeriesRenderItemReturn,
    extraSeriesOption?: Record<string, any>
) {
    return {
        animation: false,
        grid: {
            left: 50,
            right: 50,
            top: 50,
            bottom: 50
        },
        xAxis: {
            type: 'value',
            min: 0,
            max: 100
        },
        yAxis: {
            type: 'value',
            min: 0,
            max: 100
        },
        dataZoom: [{
            type: 'inside',
            xAxisIndex: 0
        }],
        series: [{
            type: 'custom',
            renderItem,
            labelLayout: {
                hideOverlap: true
            },
            data: [
                [2, 50],
                [7, 50],
                [12, 50]
            ],
            ...extraSeriesOption
        }]
    };
}

describe('custom_series_label_hideOverlap', function () {

    let chart: EChartsType;
    let origMeasureText: typeof CanvasRenderingContext2D.prototype.measureText;

    beforeEach(function () {
        // jest-canvas-mock returns width = text.length (1px/char); use a realistic
        // per-character width so closely spaced labels overlap at [0, 100] and
        // separate cleanly at [0, 20].
        origMeasureText = CanvasRenderingContext2D.prototype.measureText;
        CanvasRenderingContext2D.prototype.measureText = function (text: string) {
            return { width: String(text == null ? '' : text).length * 7 } as TextMetrics;
        };
        chart = createChart({ width: 600, height: 400 });
    });

    afterEach(function () {
        chart.dispose();
        CanvasRenderingContext2D.prototype.measureText = origMeasureText;
    });

    it('restores EC5 textContent labels across repeated zoom out/in cycles (#15989)', function () {
        chart.setOption(createBaseOption(function (params, api) {
            const point = api.coord([api.value(0), api.value(1)]);
            return {
                type: 'circle',
                shape: {
                    cx: point[0],
                    cy: point[1],
                    r: 4
                },
                textConfig: {
                    position: 'top'
                },
                textContent: {
                    type: 'text',
                    style: {
                        text: 'Label ' + params.dataIndex,
                        fontSize: 12
                    }
                }
            };
        }));

        const initial = getLabelEntries(chart);
        expect(initial.length).toBe(3);
        expect(initial.some(item => item.label.ignore)).toBe(true);
        const initialX = initial.map(item => item.label.getComputedTransform()[4]);

        // Zoom in: points spread apart, previously hidden labels should reappear at updated positions.
        zoomX(chart, 0, 20);
        const zoomedIn1 = getLabelEntries(chart);
        expect(zoomedIn1.length).toBe(3);
        expect(zoomedIn1.every(item => !item.label.ignore)).toBe(true);
        const zoomedIn1X = zoomedIn1.map(item => item.label.getComputedTransform()[4]);
        expect(zoomedIn1X[1]).toBeGreaterThan(initialX[1]);
        expect(zoomedIn1X[2]).toBeGreaterThan(initialX[2]);

        // Zoom back out: labels overlap and should hide again.
        zoomX(chart, 0, 100);
        const zoomedOut2 = getLabelEntries(chart);
        expect(zoomedOut2.some(item => item.label.ignore)).toBe(true);

        // Zoom in a second time: all labels should reappear again.
        zoomX(chart, 0, 20);
        const zoomedIn2 = getLabelEntries(chart);
        expect(zoomedIn2.every(item => !item.label.ignore)).toBe(true);
    });

    it('restores EC4 legacy style.text labels after zoom in', function () {
        chart.setOption(createBaseOption(function (params, api) {
            const point = api.coord([api.value(0), api.value(1)]);
            return {
                type: 'circle',
                shape: {
                    cx: point[0],
                    cy: point[1],
                    r: 4
                },
                style: {
                    text: 'Label ' + params.dataIndex,
                    textPosition: 'top',
                    fontSize: 12,
                    fill: '#333'
                }
            };
        }));

        const initial = getLabelEntries(chart);
        expect(initial.length).toBe(3);
        expect(initial.some(item => item.label.ignore)).toBe(true);

        zoomX(chart, 0, 20);
        const zoomedIn = getLabelEntries(chart);
        expect(zoomedIn.length).toBe(3);
        expect(zoomedIn.every(item => !item.label.ignore)).toBe(true);
    });

    it('restores child labels inside type: group elements after zoom in', function () {
        chart.setOption(createBaseOption(function (params, api) {
            const point = api.coord([api.value(0), api.value(1)]);
            return {
                type: 'group',
                children: [{
                    type: 'rect',
                    shape: {
                        x: point[0] - 4,
                        y: point[1] - 4,
                        width: 8,
                        height: 8
                    },
                    textConfig: {
                        position: 'top'
                    },
                    textContent: {
                        type: 'text',
                        style: {
                            text: 'Group ' + params.dataIndex,
                            fontSize: 12
                        }
                    }
                }]
            };
        }));

        const initial = getLabelEntries(chart);
        expect(initial.length).toBe(3);
        expect(initial.some(item => item.label.ignore)).toBe(true);

        zoomX(chart, 0, 20);
        const zoomedIn = getLabelEntries(chart);
        expect(zoomedIn.length).toBe(3);
        expect(zoomedIn.every(item => !item.label.ignore)).toBe(true);
    });

    it('restores labels when hideOverlap is returned from a labelLayout callback', function () {
        chart.setOption(createBaseOption(function (params, api) {
            const point = api.coord([api.value(0), api.value(1)]);
            return {
                type: 'circle',
                shape: {
                    cx: point[0],
                    cy: point[1],
                    r: 4
                },
                textConfig: {
                    position: 'top'
                },
                textContent: {
                    type: 'text',
                    style: {
                        text: 'Label ' + params.dataIndex,
                        fontSize: 12
                    }
                }
            };
        }, {
            labelLayout: () => ({ hideOverlap: true })
        }));

        const initial = getLabelEntries(chart);
        expect(initial.length).toBe(3);
        expect(initial.some(item => item.label.ignore)).toBe(true);

        zoomX(chart, 0, 20);
        const zoomedIn = getLabelEntries(chart);
        expect(zoomedIn.every(item => !item.label.ignore)).toBe(true);

        zoomX(chart, 0, 100);
        const zoomedOut = getLabelEntries(chart);
        expect(zoomedOut.some(item => item.label.ignore)).toBe(true);

        zoomX(chart, 0, 20);
        const zoomedIn2 = getLabelEntries(chart);
        expect(zoomedIn2.every(item => !item.label.ignore)).toBe(true);
    });

    it('preserves user-explicit textContent ignore: true across updates and zoom', function () {
        let hideIndex1Explicitly = false;
        let omitIgnore = false;

        chart.setOption(createBaseOption(function (params, api) {
            const point = api.coord([api.value(0), api.value(1)]);
            const textContent: any = {
                type: 'text',
                style: {
                    text: 'Label ' + params.dataIndex,
                    fontSize: 12
                }
            };
            // Index 2 is created explicitly with ignore: true on pass 1, omitted afterwards.
            if (!omitIgnore && params.dataIndex === 2) {
                textContent.ignore = true;
            }
            // Index 1 starts visible (hidden by hideOverlap on pass 1), then user sets ignore: true.
            if (hideIndex1Explicitly && params.dataIndex === 1) {
                textContent.ignore = true;
            }
            return {
                type: 'circle',
                shape: {
                    cx: point[0],
                    cy: point[1],
                    r: 4
                },
                textConfig: {
                    position: 'top'
                },
                textContent
            };
        }));

        const pass1 = getLabelEntries(chart);
        expect(pass1[0].label.ignore).toBe(false);
        expect(pass1[1].label.ignore).toBe(true);
        expect(pass1[2].label.ignore).toBe(true);

        // Pass 2: omit ignore for index 2, explicitly set ignore: true for index 1.
        omitIgnore = true;
        hideIndex1Explicitly = true;
        chart.setOption({
            series: [{
                data: [
                    [2, 50],
                    [7, 50],
                    [12, 50]
                ]
            }]
        });

        // Pass 3: zoom in while omitting ignore on both index 1 and index 2.
        hideIndex1Explicitly = false;
        zoomX(chart, 0, 20);

        const zoomedIn = getLabelEntries(chart);
        expect(zoomedIn[0].label.ignore).toBe(false);
        expect(zoomedIn[1].label.ignore).toBe(true);
        expect(zoomedIn[2].label.ignore).toBe(true);
    });

    it('restores hidden labels when hideOverlap is disabled or labelLayout is removed', function () {
        const option = createBaseOption(function (params, api) {
            const point = api.coord([api.value(0), api.value(1)]);
            return {
                type: 'circle',
                shape: {
                    cx: point[0],
                    cy: point[1],
                    r: 4
                },
                textConfig: {
                    position: 'top'
                },
                textContent: {
                    type: 'text',
                    style: {
                        text: 'Label ' + params.dataIndex,
                        fontSize: 12
                    }
                }
            };
        });

        chart.setOption(option);
        expect(getLabelEntries(chart).some(item => item.label.ignore)).toBe(true);

        // Case A: disable hideOverlap explicitly.
        chart.setOption({
            series: [{
                labelLayout: {
                    hideOverlap: false
                }
            }]
        });
        expect(getLabelEntries(chart).every(item => !item.label.ignore)).toBe(true);

        // Re-enable hideOverlap to verify removal via null.
        chart.setOption({
            series: [{
                labelLayout: {
                    hideOverlap: true
                }
            }]
        });
        expect(getLabelEntries(chart).some(item => item.label.ignore)).toBe(true);

        // Case B: remove labelLayout.
        chart.setOption({
            series: [{
                labelLayout: null
            }]
        });
        expect(getLabelEntries(chart).every(item => !item.label.ignore)).toBe(true);
    });

    it('keeps label visible after zooming in while hovered and then downplaying', function () {
        chart.setOption(createBaseOption(function (params, api) {
            const point = api.coord([api.value(0), api.value(1)]);
            return {
                type: 'circle',
                shape: {
                    cx: point[0],
                    cy: point[1],
                    r: 4
                },
                textConfig: {
                    position: 'top'
                },
                textContent: {
                    type: 'text',
                    style: {
                        text: 'Label ' + params.dataIndex,
                        fontSize: 12
                    }
                }
            };
        }));

        const initial = getLabelEntries(chart);
        const hiddenEntry = initial.find(item => item.label.ignore);
        expect(Boolean(hiddenEntry)).toBe(true);
        const hiddenIdx = hiddenEntry.dataIndex;

        chart.dispatchAction({
            type: 'highlight',
            seriesIndex: 0,
            dataIndex: hiddenIdx
        });
        // States queued by highlight are applied on the next frame.
        (chart as any)._onframe();
        expect(getLabelEntries(chart)[hiddenIdx].label.ignore).toBe(false);

        zoomX(chart, 0, 20);
        (chart as any)._onframe();

        chart.dispatchAction({
            type: 'downplay',
            seriesIndex: 0,
            dataIndex: hiddenIdx
        });
        (chart as any)._onframe();

        const afterDownplay = getLabelEntries(chart);
        expect(afterDownplay[hiddenIdx].label.ignore).toBe(false);
        expect(afterDownplay.every(item => !item.label.ignore)).toBe(true);
    });

    it('restores labelLine (textGuideLine) ignore state along with label', function () {
        chart.setOption(createBaseOption(function (params, api) {
            const point = api.coord([api.value(0), api.value(1)]);
            return {
                type: 'circle',
                shape: {
                    cx: point[0],
                    cy: point[1],
                    r: 4
                },
                textConfig: {
                    position: 'top'
                },
                textContent: {
                    type: 'text',
                    style: {
                        text: 'Label ' + params.dataIndex,
                        fontSize: 12
                    }
                }
            };
        }, {
            labelLayout: {
                hideOverlap: false
            }
        }));

        // Custom series does not create textGuideLine natively; attach Polyline guide lines
        // directly and skip _updateLabelLine so only hideOverlap / clearLabels drive ignore.
        getSeriesView(chart).ignoreLabelLineUpdate = true;
        const initialEntries = getLabelEntries(chart);
        const attachedLines = initialEntries.map(entry => {
            const line = new Polyline({
                shape: {
                    points: [[0, 0], [0, -10]]
                },
                ignore: false
            });
            entry.hostEl.setTextGuideLine(line);
            return line;
        });

        // Enable hideOverlap: overlapping labels and their guide lines should both be hidden.
        chart.setOption({
            series: [{
                labelLayout: {
                    hideOverlap: true
                }
            }]
        });

        const afterHide = getLabelEntries(chart);
        const visibleEntry = afterHide.find(item => !item.label.ignore);
        const hiddenEntry = afterHide.find(item => item.label.ignore);
        expect(Boolean(visibleEntry)).toBe(true);
        expect(Boolean(hiddenEntry)).toBe(true);
        const hiddenIdx = hiddenEntry.dataIndex;
        expect(attachedLines[visibleEntry.dataIndex].ignore).toBe(false);
        expect(hiddenEntry.hostEl.getTextGuideLine() === attachedLines[hiddenIdx]).toBe(true);
        expect(attachedLines[hiddenIdx].ignore).toBe(true);

        // Zoom in so labels no longer overlap: both label and guide line should recover.
        zoomX(chart, 0, 20);
        const afterZoom = getLabelEntries(chart);
        expect(afterZoom.every(item => !item.label.ignore)).toBe(true);
        expect(attachedLines.every(line => !line.ignore)).toBe(true);

        // Re-hide by zooming out, then verify disabling hideOverlap also restores guide lines.
        zoomX(chart, 0, 100);
        expect(attachedLines[hiddenIdx].ignore).toBe(true);
        chart.setOption({
            series: [{
                labelLayout: {
                    hideOverlap: false
                }
            }]
        });
        expect(getLabelEntries(chart).every(item => !item.label.ignore)).toBe(true);
        expect(attachedLines.every(line => !line.ignore)).toBe(true);
    });

    it('restores labels after legendToggleSelect hide/show and zoom in', function () {
        const option = {
            ...createBaseOption(function (params, api) {
                const point = api.coord([api.value(0), api.value(1)]);
                return {
                    type: 'circle',
                    shape: {
                        cx: point[0],
                        cy: point[1],
                        r: 4
                    },
                    textConfig: {
                        position: 'top'
                    },
                    textContent: {
                        type: 'text',
                        style: {
                            text: 'Label ' + params.dataIndex,
                            fontSize: 12
                        }
                    }
                };
            }, {
                name: 's'
            }),
            legend: {
                data: ['s']
            }
        };

        chart.setOption(option);
        expect(getLabelEntries(chart).some(item => item.label.ignore)).toBe(true);

        // Hide series via legendToggleSelect (ChartView.remove clears hostEl.__zr = null),
        // then show again (CustomChartView._data retains and reuses hostEl + textContent).
        chart.dispatchAction({ type: 'legendToggleSelect', name: 's' });
        chart.dispatchAction({ type: 'legendToggleSelect', name: 's' });

        // Zoom in: previously hidden labels must recover instead of staying frozen at ignore: true.
        zoomX(chart, 0, 20);
        const zoomedIn = getLabelEntries(chart);
        expect(zoomedIn.length).toBe(3);
        expect(zoomedIn.every(item => !item.label.ignore)).toBe(true);

        // Repeat zoom out -> hide -> show -> zoom in cycle.
        zoomX(chart, 0, 100);
        expect(getLabelEntries(chart).some(item => item.label.ignore)).toBe(true);
        chart.dispatchAction({ type: 'legendToggleSelect', name: 's' });
        chart.dispatchAction({ type: 'legendToggleSelect', name: 's' });
        zoomX(chart, 0, 20);
        const zoomedIn2 = getLabelEntries(chart);
        expect(zoomedIn2.length).toBe(3);
        expect(zoomedIn2.every(item => !item.label.ignore)).toBe(true);
    });

    it('does not mutate detached textContent or textGuideLine after removeElementWithFadeOut', function () {
        chart.setOption(createBaseOption(function (params, api) {
            const point = api.coord([api.value(0), api.value(1)]);
            return {
                type: 'circle',
                shape: {
                    cx: point[0],
                    cy: point[1],
                    r: 4
                },
                textConfig: {
                    position: 'top'
                },
                textContent: {
                    type: 'text',
                    style: {
                        text: 'Label ' + params.dataIndex,
                        fontSize: 12
                    }
                }
            };
        }, {
            labelLayout: {
                hideOverlap: false
            }
        }));

        getSeriesView(chart).ignoreLabelLineUpdate = true;
        const initialEntries = getLabelEntries(chart);
        const attachedLines = initialEntries.map(entry => {
            const line = new Polyline({
                shape: {
                    points: [[0, 0], [0, -10]]
                },
                ignore: false
            });
            entry.hostEl.setTextGuideLine(line);
            return line;
        });

        chart.setOption({
            series: [{
                labelLayout: {
                    hideOverlap: true
                }
            }]
        });

        const hiddenEntry = getLabelEntries(chart).find(item => item.label.ignore);
        expect(Boolean(hiddenEntry)).toBe(true);
        const detachedLabel = hiddenEntry.label;
        const detachedLine = attachedLines[hiddenEntry.dataIndex];
        expect(detachedLabel.ignore).toBe(true);
        expect(detachedLine.ignore).toBe(true);

        const seriesModel = (chart as any).getModel().getSeriesByIndex(0);
        removeElementWithFadeOut(hiddenEntry.hostEl, seriesModel, hiddenEntry.dataIndex);
        expect(detachedLabel.__hostTarget).toBeNull();
        expect(detachedLine.__hostTarget).toBeNull();

        // Trigger clearLabels() via dataZoom: detached elements must keep ignore: true.
        zoomX(chart, 0, 20);
        expect(detachedLabel.ignore).toBe(true);
        expect(detachedLine.ignore).toBe(true);
    });
});
