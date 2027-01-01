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

import Rect from 'zrender/src/graphic/shape/Rect';
import Path from 'zrender/src/graphic/Path';
import { EChartsType, registerMap } from '../../../../src/echarts';
import { createChart, getECModel, getGraphicElements } from '../../core/utHelper';

describe('series map SVG highlight and downplay', function () {

    const TEST_SVG = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" width="200" height="100">',
        '    <rect name="Item 1" x="10" y="10" width="20" height="20" fill="#ccc" />',
        '    <rect name="Item 1" x="40" y="10" width="20" height="20" fill="#ccc" />',
        '    <rect name="Item 2" x="70" y="10" width="20" height="20" fill="#ccc" />',
        '    <rect name="Item 3" x="100" y="10" width="20" height="20" fill="#ccc" />',
        '    <rect name="Item 3" x="130" y="10" width="20" height="20" fill="#ccc" />',
        '    <path name="svgOnlyA" d="M10 50 L30 50 L30 70 L10 70 Z" fill="#aaa" />',
        '    <path name="svgOnlyB" d="M40 50 L60 50 L60 70 L40 70 Z" fill="#bbb" />',
        '    <path name="dupPath" d="M70 50 L90 50 L90 70 L70 70 Z" fill="#ccc" />',
        '    <path name="dupPath" d="M100 50 L120 50 L120 70 L100 70 Z" fill="#ddd" />',
        '</svg>'
    ].join('\n');

    let mapIndex = 0;
    let chart: EChartsType;

    beforeEach(function () {
        const mapName = 'simpleMap18417_' + (mapIndex++);
        registerMap(mapName, { svg: TEST_SVG });

        chart = createChart({ width: 400, height: 300 });
        chart.setOption({
            animation: false,
            series: [{
                name: 'Simple SVG Map',
                type: 'map',
                map: mapName,
                roam: true,
                selectedMode: false,
                data: [
                    { name: 'Item 1', value: 15, itemStyle: { areaColor: 'red' } },
                    { name: 'Item 2', value: 11, itemStyle: { areaColor: 'blue' } }
                ]
            }]
        });
    });

    afterEach(function () {
        chart.dispose();
    });

    function flushStates(): void {
        chart.getZr().animation.update();
    }

    function getRectsByX(xs: number[]): Rect[] {
        const els = getGraphicElements(chart, 'series', 0);
        const result: Rect[] = [];
        for (let i = 0; i < els.length; i++) {
            const el = els[i];
            if (el.type === 'rect') {
                const rect = el as Rect;
                if (rect.shape && xs.indexOf(rect.shape.x) >= 0) {
                    result.push(rect);
                }
            }
        }
        return result;
    }

    function getPathElements(): Path[] {
        const els = getGraphicElements(chart, 'series', 0);
        const result: Path[] = [];
        for (let i = 0; i < els.length; i++) {
            const el = els[i];
            if (el.type === 'path') {
                result.push(el as Path);
            }
        }
        return result;
    }

    function getMapDraw(seriesIndex?: number): any {
        const series = getECModel(chart).getSeriesByIndex(seriesIndex || 0) as any;
        const chartsMap = (chart as any)._chartsMap;
        const view = chartsMap[series.__viewId];
        if (view && view._mapDraw) {
            return view._mapDraw;
        }
        const seriesGroup = series.seriesGroup;
        if (seriesGroup && seriesGroup.f && seriesGroup.f.length) {
            const mainSeries = seriesGroup.f[0];
            return chartsMap[mainSeries.__viewId]._mapDraw;
        }
        return null;
    }

    function simulateMissingSvgNames(names: string[]): void {
        const data = getECModel(chart).getSeriesByIndex(0).getData();
        const originalIndexOfName = data.indexOfName;
        (data as any).indexOfName = function (name: string) {
            if (names.indexOf(name) >= 0) {
                return -1;
            }
            return originalIndexOfName.call(data, name);
        };
    }

    function recordFindHighDownCalls(mapDraw: any): string[] {
        const calls: string[] = [];
        const originalFind = mapDraw.findHighDownDispatchers;
        mapDraw.findHighDownDispatchers = function (name: string, model: any) {
            calls.push(name);
            return originalFind.call(mapDraw, name, model);
        };
        return calls;
    }

    it('should highlight all SVG elements sharing the same name via name payload', function () {
        const item1Els = getRectsByX([10, 40]);
        const item2Els = getRectsByX([70]);
        expect(item1Els.length).toBe(2);
        expect(item2Els.length).toBe(1);

        chart.dispatchAction({ type: 'highlight', name: 'Item 1' });
        flushStates();

        expect(item1Els[0].currentStates).toContain('emphasis');
        expect(item1Els[1].currentStates).toContain('emphasis');
        expect(item2Els[0].currentStates).not.toContain('emphasis');
    });

    it('should downplay all SVG elements sharing the same name via name payload', function () {
        const item1Els = getRectsByX([10, 40]);
        expect(item1Els.length).toBe(2);

        chart.dispatchAction({ type: 'highlight', name: 'Item 1' });
        flushStates();
        expect(item1Els[0].currentStates).toContain('emphasis');
        expect(item1Els[1].currentStates).toContain('emphasis');

        chart.dispatchAction({ type: 'downplay', name: 'Item 1' });
        flushStates();

        expect(item1Els[0].currentStates).not.toContain('emphasis');
        expect(item1Els[1].currentStates).not.toContain('emphasis');
    });

    it('should highlight and downplay all SVG elements sharing the same name via dataIndex payload', function () {
        const item1Els = getRectsByX([10, 40]);
        const item2Els = getRectsByX([70]);
        expect(item1Els.length).toBe(2);
        expect(item2Els.length).toBe(1);

        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 0 });
        flushStates();

        expect(item1Els[0].currentStates).toContain('emphasis');
        expect(item1Els[1].currentStates).toContain('emphasis');
        expect(item2Els[0].currentStates).not.toContain('emphasis');

        chart.dispatchAction({ type: 'downplay', seriesIndex: 0, dataIndex: 0 });
        flushStates();

        expect(item1Els[0].currentStates).not.toContain('emphasis');
        expect(item1Els[1].currentStates).not.toContain('emphasis');
    });

    it('should highlight and downplay all SVG elements for data items when targeting whole series', function () {
        const item1Els = getRectsByX([10, 40]);
        const item2Els = getRectsByX([70]);
        expect(item1Els.length).toBe(2);
        expect(item2Els.length).toBe(1);

        chart.dispatchAction({ type: 'highlight', seriesIndex: 0 });
        flushStates();

        expect(item1Els[0].currentStates).toContain('emphasis');
        expect(item1Els[1].currentStates).toContain('emphasis');
        expect(item2Els[0].currentStates).toContain('emphasis');

        chart.dispatchAction({ type: 'downplay', seriesIndex: 0 });
        flushStates();

        expect(item1Els[0].currentStates).not.toContain('emphasis');
        expect(item1Els[1].currentStates).not.toContain('emphasis');
        expect(item2Els[0].currentStates).not.toContain('emphasis');
    });

    it('should highlight and downplay SVG elements not listed in series.data by name', function () {
        const item3Els = getRectsByX([100, 130]);
        const item1Els = getRectsByX([10, 40]);
        expect(item3Els.length).toBe(2);
        expect(item1Els.length).toBe(2);

        chart.dispatchAction({ type: 'highlight', name: 'Item 3' });
        flushStates();

        expect(item3Els[0].currentStates).toContain('emphasis');
        expect(item3Els[1].currentStates).toContain('emphasis');
        expect(item1Els[0].currentStates).not.toContain('emphasis');
        expect(item1Els[1].currentStates).not.toContain('emphasis');

        chart.dispatchAction({ type: 'downplay', name: 'Item 3' });
        flushStates();

        expect(item3Els[0].currentStates).not.toContain('emphasis');
        expect(item3Els[1].currentStates).not.toContain('emphasis');
    });

    it('should highlight and downplay an SVG-only path region name not listed in option data', function () {
        const paths = getPathElements();
        expect(paths.length).toBe(4);
        const svgOnlyA = paths[0];
        const svgOnlyB = paths[1];

        chart.dispatchAction({ type: 'highlight', name: 'svgOnlyA' });
        flushStates();

        expect(svgOnlyA.currentStates).toContain('emphasis');
        expect(svgOnlyB.currentStates).not.toContain('emphasis');

        chart.dispatchAction({ type: 'downplay', name: 'svgOnlyA' });
        flushStates();

        expect(svgOnlyA.currentStates).not.toContain('emphasis');
    });

    it('should highlight and downplay an array of SVG-only path region names not listed in option data', function () {
        const paths = getPathElements();
        expect(paths.length).toBe(4);
        const svgOnlyA = paths[0];
        const svgOnlyB = paths[1];

        chart.dispatchAction({ type: 'highlight', name: ['svgOnlyA', 'svgOnlyB'] });
        flushStates();

        expect(svgOnlyA.currentStates).toContain('emphasis');
        expect(svgOnlyB.currentStates).toContain('emphasis');

        chart.dispatchAction({ type: 'downplay', name: ['svgOnlyA', 'svgOnlyB'] });
        flushStates();

        expect(svgOnlyA.currentStates).not.toContain('emphasis');
        expect(svgOnlyB.currentStates).not.toContain('emphasis');
    });

    it('should highlight and downplay mixed data-backed and SVG-only region names', function () {
        const item1Els = getRectsByX([10, 40]);
        const paths = getPathElements();
        expect(item1Els.length).toBe(2);
        expect(paths.length).toBe(4);
        const svgOnlyB = paths[1];

        chart.dispatchAction({ type: 'highlight', name: ['Item 1', 'svgOnlyB'] });
        flushStates();

        expect(item1Els[0].currentStates).toContain('emphasis');
        expect(item1Els[1].currentStates).toContain('emphasis');
        expect(svgOnlyB.currentStates).toContain('emphasis');

        chart.dispatchAction({ type: 'downplay', name: ['Item 1', 'svgOnlyB'] });
        flushStates();

        expect(item1Els[0].currentStates).not.toContain('emphasis');
        expect(item1Els[1].currentStates).not.toContain('emphasis');
        expect(svgOnlyB.currentStates).not.toContain('emphasis');
    });

    it('should highlight and downplay duplicate SVG paths sharing a non-data region name', function () {
        const paths = getPathElements();
        expect(paths.length).toBe(4);
        const dupPath0 = paths[2];
        const dupPath1 = paths[3];

        chart.dispatchAction({ type: 'highlight', name: 'dupPath' });
        flushStates();

        expect(dupPath0.currentStates).toContain('emphasis');
        expect(dupPath1.currentStates).toContain('emphasis');
        expect(paths[0].currentStates).not.toContain('emphasis');
        expect(paths[1].currentStates).not.toContain('emphasis');

        chart.dispatchAction({ type: 'downplay', name: 'dupPath' });
        flushStates();

        expect(dupPath0.currentStates).not.toContain('emphasis');
        expect(dupPath1.currentStates).not.toContain('emphasis');
    });

    // Defensive unit test: MapSeries normally completes data with every named SVG region,
    // so payload.name lookup returns -1 only if the data model is partial or inconsistent.
    it('should resolve SVG dispatchers when data name lookup returns -1', function () {
        const paths = getPathElements();
        expect(paths.length).toBe(4);
        const svgOnlyA = paths[0];
        const svgOnlyB = paths[1];

        simulateMissingSvgNames(['svgOnlyA']);

        chart.dispatchAction({ type: 'highlight', name: 'svgOnlyA' });
        flushStates();

        expect(svgOnlyA.currentStates).toContain('emphasis');
        expect(svgOnlyB.currentStates).not.toContain('emphasis');

        chart.dispatchAction({ type: 'downplay', name: 'svgOnlyA' });
        flushStates();

        expect(svgOnlyA.currentStates).not.toContain('emphasis');
    });

    it('should treat empty dataIndex or name payloads and empty names as no-ops', function () {
        const rects = getRectsByX([10, 40, 70, 100, 130]);
        const paths = getPathElements();
        const mapDraw = getMapDraw();
        const findCalls = recordFindHighDownCalls(mapDraw);

        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: [] });
        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, name: [] });
        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, name: '' });
        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, name: [null] });
        flushStates();

        expect(findCalls.length).toBe(0);
        for (let i = 0; i < rects.length; i++) {
            expect(rects[i].currentStates).not.toContain('emphasis');
        }
        for (let i = 0; i < paths.length; i++) {
            expect(paths[i].currentStates).not.toContain('emphasis');
        }
    });

    it('should prefer dataIndex over name when both are provided', function () {
        const item1Els = getRectsByX([10, 40]);
        const item2Els = getRectsByX([70]);

        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 0, name: 'Item 2' });
        flushStates();

        expect(item1Els[0].currentStates).toContain('emphasis');
        expect(item1Els[1].currentStates).toContain('emphasis');
        expect(item2Els[0].currentStates).not.toContain('emphasis');

        chart.dispatchAction({ type: 'downplay', seriesIndex: 0, dataIndex: 0, name: 'Item 2' });
        flushStates();

        expect(item1Els[0].currentStates).not.toContain('emphasis');
        expect(item1Els[1].currentStates).not.toContain('emphasis');
        expect(item2Els[0].currentStates).not.toContain('emphasis');
    });

    it('should ignore invalid dataIndex payloads without spurious lookups or highlighting all regions', function () {
        const item1Els = getRectsByX([10, 40]);
        const item2Els = getRectsByX([70]);
        const mapDraw = getMapDraw();
        const findCalls = recordFindHighDownCalls(mapDraw);

        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: -1 });
        flushStates();

        expect(findCalls.length).toBe(0);
        expect(item1Els[0].currentStates).not.toContain('emphasis');
        expect(item1Els[1].currentStates).not.toContain('emphasis');
        expect(item2Els[0].currentStates).not.toContain('emphasis');

        chart.dispatchAction({ type: 'downplay', seriesIndex: 0, dataIndex: -1 });
        flushStates();
        expect(findCalls.length).toBe(0);

        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: [-1, 1] });
        flushStates();

        expect(findCalls.length).toBe(1);
        expect(findCalls[0]).toBe('Item 2');
        expect(item1Els[0].currentStates).not.toContain('emphasis');
        expect(item1Els[1].currentStates).not.toContain('emphasis');
        expect(item2Els[0].currentStates).toContain('emphasis');
    });

    it('should handle nonexistent region names as a no-op without spurious lookups', function () {
        const item1Els = getRectsByX([10, 40]);
        const paths = getPathElements();
        const mapDraw = getMapDraw();
        const findCalls = recordFindHighDownCalls(mapDraw);

        chart.dispatchAction({ type: 'highlight', name: 'MissingRegion' });
        flushStates();

        expect(findCalls.length).toBe(1);
        expect(findCalls[0]).toBe('MissingRegion');
        expect(item1Els[0].currentStates).not.toContain('emphasis');
        expect(item1Els[1].currentStates).not.toContain('emphasis');
        for (let i = 0; i < paths.length; i++) {
            expect(paths[i].currentStates).not.toContain('emphasis');
        }

        chart.dispatchAction({ type: 'downplay', name: 'MissingRegion' });
        flushStates();
        expect(findCalls.length).toBe(2);
        expect(findCalls[1]).toBe('MissingRegion');
    });

    it('should support dataIndexInside for highlight and downplay', function () {
        const item1Els = getRectsByX([10, 40]);
        const item2Els = getRectsByX([70]);

        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndexInside: 0 });
        flushStates();

        expect(item1Els[0].currentStates).toContain('emphasis');
        expect(item1Els[1].currentStates).toContain('emphasis');
        expect(item2Els[0].currentStates).not.toContain('emphasis');

        chart.dispatchAction({ type: 'downplay', seriesIndex: 0, dataIndexInside: 0 });
        flushStates();

        expect(item1Els[0].currentStates).not.toContain('emphasis');
        expect(item1Els[1].currentStates).not.toContain('emphasis');
    });

    it('should support highlighting a secondary map series in the same seriesGroup', function () {
        const mapName = 'simpleMap18417_secondary_' + (mapIndex++);
        registerMap(mapName, { svg: TEST_SVG });
        const localChart = createChart({ width: 400, height: 300 });
        localChart.setOption({
            animation: false,
            series: [{
                name: 'Main Map',
                type: 'map',
                map: mapName,
                data: [{ name: 'Item 1', value: 15 }]
            }, {
                name: 'Secondary Map',
                type: 'map',
                map: mapName,
                data: [{ name: 'Item 2', value: 11 }]
            }]
        });

        const getLocalRectsByX = function (xs: number[]): Rect[] {
            const els = getGraphicElements(localChart, 'series', 0);
            const result: Rect[] = [];
            for (let i = 0; i < els.length; i++) {
                const el = els[i];
                if (el.type === 'rect') {
                    const rect = el as Rect;
                    if (rect.shape && xs.indexOf(rect.shape.x) >= 0) {
                        result.push(rect);
                    }
                }
            }
            return result;
        };

        const item2Els = getLocalRectsByX([70]);
        expect(item2Els.length).toBe(1);

        localChart.dispatchAction({ type: 'highlight', seriesIndex: 1, name: 'Item 2' });
        localChart.getZr().animation.update();
        expect(item2Els[0].currentStates).toContain('emphasis');

        localChart.dispatchAction({ type: 'downplay', seriesIndex: 1, name: 'Item 2' });
        localChart.getZr().animation.update();
        expect(item2Els[0].currentStates).not.toContain('emphasis');

        localChart.dispose();
    });

    it('should preserve highlightKey state when downplaying a different key', function () {
        const item1Els = getRectsByX([10, 40]);
        expect(item1Els.length).toBe(2);

        chart.dispatchAction({ type: 'highlight', name: 'Item 1', highlightKey: 501 });
        chart.dispatchAction({ type: 'highlight', name: 'Item 1', highlightKey: 502 });
        flushStates();
        expect(item1Els[0].currentStates).toContain('emphasis');
        expect(item1Els[1].currentStates).toContain('emphasis');

        chart.dispatchAction({ type: 'downplay', name: 'Item 1', highlightKey: 501 });
        flushStates();
        expect(item1Els[0].currentStates).toContain('emphasis');
        expect(item1Els[1].currentStates).toContain('emphasis');

        chart.dispatchAction({ type: 'downplay', name: 'Item 1', highlightKey: 502 });
        flushStates();
        expect(item1Els[0].currentStates).not.toContain('emphasis');
        expect(item1Els[1].currentStates).not.toContain('emphasis');
    });

    it('should highlight and downplay all data items and SVG regions for an empty payload', function () {
        const rects = getRectsByX([10, 40, 70, 100, 130]);
        const paths = getPathElements();
        expect(rects.length).toBe(5);
        expect(paths.length).toBe(4);

        chart.dispatchAction({ type: 'highlight', seriesIndex: 0 });
        flushStates();

        for (let i = 0; i < rects.length; i++) {
            expect(rects[i].currentStates).toContain('emphasis');
        }
        for (let i = 0; i < paths.length; i++) {
            expect(paths[i].currentStates).toContain('emphasis');
        }

        chart.dispatchAction({ type: 'downplay', seriesIndex: 0 });
        flushStates();

        for (let i = 0; i < rects.length; i++) {
            expect(rects[i].currentStates).not.toContain('emphasis');
        }
        for (let i = 0; i < paths.length; i++) {
            expect(paths[i].currentStates).not.toContain('emphasis');
        }
    });

});
