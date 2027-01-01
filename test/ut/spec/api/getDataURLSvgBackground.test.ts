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

function decodeSvgDataURL(url: string): string {
    return decodeURIComponent(url.split(',')[1]);
}

describe('api_getDataURL_svg_backgroundColor', function () {

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({
            width: 200,
            height: 150,
            opts: { renderer: 'svg' }
        });
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should apply backgroundColor option in getDataURL without mutating live chart', function () {
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['a', 'b'] },
            yAxis: { type: 'value' },
            series: [{ type: 'line', data: [1, 2] }]
        });

        const url = chart.getDataURL({
            type: 'svg',
            backgroundColor: '#ff0000'
        });
        const svg = decodeSvgDataURL(url);
        expect(svg).toMatch(/<rect[^>]*fill="#ff0000"/);

        const liveSvg = chart.renderToSVGString();
        expect(liveSvg).not.toContain('fill="#ff0000"');

        const defaultUrl = chart.getDataURL({ type: 'svg' });
        const defaultSvg = decodeSvgDataURL(defaultUrl);
        expect(defaultSvg).not.toContain('fill="#ff0000"');
    });

    it('should override option.backgroundColor in getDataURL and restore afterwards', function () {
        chart.setOption({
            animation: false,
            backgroundColor: '#112233',
            xAxis: { type: 'category', data: ['a', 'b'] },
            yAxis: { type: 'value' },
            series: [{ type: 'line', data: [1, 2] }]
        });

        const url = chart.getDataURL({
            type: 'svg',
            backgroundColor: '#445566'
        });
        const svg = decodeSvgDataURL(url);
        expect(svg).toMatch(/<rect[^>]*fill="#445566"/);

        const liveSvg = chart.renderToSVGString();
        expect(liveSvg).toMatch(/<rect[^>]*fill="#112233"/);
        expect(liveSvg).not.toContain('fill="#445566"');
    });

    it('should apply backgroundColor in getConnectedDataURL for unconnected SVG chart', function () {
        chart.setOption({
            animation: false,
            xAxis: { type: 'category', data: ['a', 'b'] },
            yAxis: { type: 'value' },
            series: [{ type: 'line', data: [1, 2] }]
        });

        const url = chart.getConnectedDataURL({
            type: 'svg',
            backgroundColor: '#00ff00'
        });
        const svg = decodeSvgDataURL(url);
        expect(svg).toMatch(/<rect[^>]*fill="#00ff00"/);

        const liveSvg = chart.renderToSVGString();
        expect(liveSvg).not.toContain('fill="#00ff00"');
    });

});
