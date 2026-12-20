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
import { EChartsType, registerMap } from '../../../../src/echarts';
import { createChart, getGraphicElements } from '../../core/utHelper';

describe('series map SVG highlight and downplay', function () {

    const TEST_SVG = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100" width="200" height="100">',
        '    <rect name="Item 1" x="10" y="10" width="20" height="20" fill="#ccc" />',
        '    <rect name="Item 1" x="40" y="10" width="20" height="20" fill="#ccc" />',
        '    <rect name="Item 2" x="70" y="10" width="20" height="20" fill="#ccc" />',
        '    <rect name="Item 3" x="100" y="10" width="20" height="20" fill="#ccc" />',
        '    <rect name="Item 3" x="130" y="10" width="20" height="20" fill="#ccc" />',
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

});
