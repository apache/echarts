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

import { createChart } from '../../core/utHelper';
import { EChartsType } from '../../../../src/echarts';

const hierarchicalData = [
    {
        name: 'nodeA',
        value: 10,
        children: [
            { name: 'nodeAa', value: 4 },
            { name: 'nodeAb', value: 6 }
        ]
    },
    {
        name: 'nodeB',
        value: 20,
        children: [
            {
                name: 'nodeBa',
                value: 20,
                children: [
                    { name: 'nodeBa1', value: 20 }
                ]
            }
        ]
    }
];

function decodeSvgDataUrl(url: string): string {
    const prefix = 'data:image/svg+xml;charset=UTF-8,';
    expect(url.indexOf(prefix)).toBe(0);
    return decodeURIComponent(url.slice(prefix.length));
}

function getTextElements(svg: string): string[] {
    return svg.match(/<text[\s\S]*?<\/text>/g) || [];
}

describe('api_getDataURL', function () {

    let chart: EChartsType;

    afterEach(function () {
        if (chart) {
            chart.dispose();
            chart = null;
        }
    });

    it('should export visible text labels for treemap in svg renderer', function () {
        chart = createChart({ width: 500, height: 400, opts: { renderer: 'svg' } });
        chart.setOption({
            series: [{
                type: 'treemap',
                label: { color: 'red' },
                data: hierarchicalData
            }]
        });

        const svg = decodeSvgDataUrl(chart.getDataURL({ type: 'svg' }));
        const texts = getTextElements(svg);

        for (const label of ['nodeAa', 'nodeAb', 'nodeBa1']) {
            const matched = texts.find(t => t.indexOf('>' + label + '<') >= 0);
            expect(matched).toBeDefined();
            expect(matched).not.toContain('fill-opacity="0"');
        }
    });

    it('should export visible text labels for sunburst in svg renderer', function () {
        chart = createChart({ width: 500, height: 400, opts: { renderer: 'svg' } });
        chart.setOption({
            series: [{
                type: 'sunburst',
                data: hierarchicalData
            }]
        });

        const svg = decodeSvgDataUrl(chart.getDataURL({ type: 'svg' }));
        const texts = getTextElements(svg);

        for (const label of ['nodeA', 'nodeAa', 'nodeAb', 'nodeB', 'nodeBa', 'nodeBa1']) {
            const matched = texts.find(t => t.indexOf('>' + label + '<') >= 0);
            expect(matched).toBeDefined();
            expect(matched).not.toContain('fill-opacity="0"');
        }
    });

    it('should export visible and positioned text labels for tree in svg renderer', function () {
        chart = createChart({ width: 500, height: 400, opts: { renderer: 'svg' } });
        chart.setOption({
            series: [{
                type: 'tree',
                data: [{
                    name: 'root',
                    children: hierarchicalData
                }]
            }]
        });

        const svg = decodeSvgDataUrl(chart.getDataURL({ type: 'svg' }));
        const texts = getTextElements(svg);

        const transforms = new Set<string>();
        for (const label of ['root', 'nodeA', 'nodeAa', 'nodeAb', 'nodeB']) {
            const matched = texts.find(t => t.indexOf('>' + label + '<') >= 0);
            expect(matched).toBeDefined();
            expect(matched).not.toContain('fill-opacity="0"');
            const m = matched.match(/transform="([^"]+)"/);
            if (m) {
                transforms.add(m[1]);
            }
        }
        // Nodes must be at their final laid-out positions, not collapsed at the root.
        expect(transforms.size).toBeGreaterThan(1);
    });

    it('should export visible series labels for pie and bar in svg renderer', function () {
        chart = createChart({ width: 500, height: 400, opts: { renderer: 'svg' } });
        chart.setOption({
            series: [{
                type: 'pie',
                data: [
                    { name: 'sliceA', value: 10 },
                    { name: 'sliceB', value: 20 }
                ]
            }]
        });

        const pieSvg = decodeSvgDataUrl(chart.getDataURL({ type: 'svg' }));
        const pieTexts = getTextElements(pieSvg);
        for (const label of ['sliceA', 'sliceB']) {
            const matched = pieTexts.find(t => t.indexOf('>' + label + '<') >= 0);
            expect(matched).toBeDefined();
            expect(matched).not.toContain('fill-opacity="0"');
        }
        chart.dispose();

        chart = createChart({ width: 500, height: 400, opts: { renderer: 'svg' } });
        chart.setOption({
            xAxis: { type: 'category', data: ['catA', 'catB'] },
            yAxis: { type: 'value' },
            series: [{
                type: 'bar',
                label: { show: true, formatter: '{b}_val' },
                data: [10, 20]
            }]
        });

        const barSvg = decodeSvgDataUrl(chart.getDataURL({ type: 'svg' }));
        const barTexts = getTextElements(barSvg);
        for (const label of ['catA_val', 'catB_val']) {
            const matched = barTexts.find(t => t.indexOf('>' + label + '<') >= 0);
            expect(matched).toBeDefined();
            expect(matched).not.toContain('fill-opacity="0"');
        }
    });

    it('should respect top-level animation: false for treemap labels in canvas renderer', function () {
        chart = createChart({ width: 500, height: 400, opts: { renderer: 'canvas' } });
        chart.setOption({
            animation: false,
            series: [{
                type: 'treemap',
                label: { color: 'red' },
                data: hierarchicalData
            }]
        });

        const displayList = chart.getZr().storage.getDisplayList();
        const labelEls = displayList.filter(
            (el: any) => el.style && ['nodeAa', 'nodeAb', 'nodeBa1'].indexOf(el.style.text) >= 0
        );
        expect(labelEls.length).toBeGreaterThanOrEqual(3);
        for (const el of labelEls) {
            expect(el.style.opacity).not.toBe(0);
        }
    });

});
