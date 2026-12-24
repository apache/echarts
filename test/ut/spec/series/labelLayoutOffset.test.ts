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
import Element from 'zrender/src/Element';
import ZRText from 'zrender/src/graphic/Text';
import { createChart, getViewGroup } from '../../core/utHelper';


describe('labelLayout.dx/dy', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart({ width: 600, height: 400 });
    });
    afterEach(function () {
        chart.dispose();
    });

    // Global positions of the labels in series 0.
    function getLabelPositions(): number[][] {
        const positions: number[][] = [];
        getViewGroup(chart, 'series', 0).traverse(function (el: Element) {
            const label = el.getTextContent() as ZRText;
            if (label && !label.ignore) {
                el.updateInnerText();
                label.updateTransform();
                positions.push(label.transformCoordToGlobal(label.style.x || 0, label.style.y || 0));
            }
        });
        return positions;
    }

    function moved(positions: number[][], dx: number, dy: number): number[][] {
        return positions.map(pos => [pos[0] + dx, pos[1] + dy]);
    }

    function expectPositions(expected: number[][]): void {
        const positions = getLabelPositions();
        expect(positions.length).toEqual(expected.length);
        positions.forEach(function (pos, i) {
            expect(pos[0]).toBeCloseTo(expected[i][0], 5);
            expect(pos[1]).toBeCloseTo(expected[i][1], 5);
        });
    }

    const pie = {
        type: 'pie',
        data: [{ name: 'a', value: 3 }, { name: 'b', value: 5 }]
    };
    const funnel = { ...pie, type: 'funnel' };
    const themeRiver = {
        type: 'themeRiver',
        data: [[1, 1, 'a'], [2, 4, 'a'], [1, 2, 'b'], [2, 1, 'b']]
    };
    const scatter = {
        type: 'scatter',
        data: [1, 2],
        label: { show: true }
    };
    const cases: { name: string, series: object, others?: object }[] = [
        { name: 'pie', series: pie },
        { name: 'pie with inside labels', series: { ...pie, label: { position: 'inside' } } },
        { name: 'funnel', series: funnel },
        { name: 'themeRiver', series: themeRiver, others: { singleAxis: {} } },
        { name: 'scatter', series: scatter, others: { xAxis: { data: ['a', 'b'] }, yAxis: {} } }
    ];

    cases.forEach(function ({ name, series, others }) {
        function makeOption(seriesExtra?: object): EChartsOption {
            return {
                animation: false,
                ...others,
                series: { ...series, ...seriesExtra }
            } as EChartsOption;
        }

        it(`should move labels only once after updates: ${name}`, function () {
            chart.setOption(makeOption());
            const origin = getLabelPositions();
            expect(origin.length).toEqual(2);

            const option = makeOption({ labelLayout: { dx: 10, dy: 30 } });
            chart.setOption(option, true);
            expectPositions(moved(origin, 10, 30));
            chart.resize();
            expectPositions(moved(origin, 10, 30));
            chart.setOption(option);
            expectPositions(moved(origin, 10, 30));
        });

        it(`should move labels back when labelLayout is removed: ${name}`, function () {
            chart.setOption(makeOption());
            const origin = getLabelPositions();

            chart.setOption(makeOption({ labelLayout: { dx: 10, dy: 30 } }), true);
            chart.setOption(makeOption(), true);
            expectPositions(origin);
        });
    });

    // Case from #16741
    it('should keep the distance between label and bar after resize when `y` and `dx` are set', function () {
        chart.setOption({
            animation: false,
            xAxis: { data: ['Mon', 'Tue'] },
            yAxis: {},
            series: {
                type: 'bar',
                data: [120, 200],
                label: { show: true },
                labelLayout: { y: 10, dx: -10 }
            }
        });

        function getDistances(): number[] {
            return getLabelPositions().map((pos, i) => pos[0] - chart.convertToPixel({ xAxisIndex: 0 }, i));
        }
        const distances = getDistances();
        expect(distances.length).toEqual(2);
        [500, 400, 600].forEach(function (width) {
            chart.resize({ width });
            getDistances().forEach((distance, i) => expect(distance).toBeCloseTo(distances[i], 5));
        });
    });

    it('should keep label.offset after updates', function () {
        const others = { animation: false, xAxis: { data: ['a', 'b'] }, yAxis: {} };
        chart.setOption({ ...others, series: scatter } as EChartsOption);
        const origin = getLabelPositions();

        chart.setOption({ series: { label: { offset: [5, 6] } } } as EChartsOption);
        expectPositions(moved(origin, 5, 6));
        chart.resize();
        expectPositions(moved(origin, 5, 6));
    });

});
