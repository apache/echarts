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

async function checkHTMLCoordLabels(ec, root, supported) {
    const chart = ec.init(root, null, {renderer: 'canvas'});
    const find = key => root.querySelector('canvas [data-coord-test="' + key + '"]');
    const plain = {renderMode: 'richText'};
    let calls = 0;
    function html(key) {
        return {
            renderMode: 'html',
            htmlFormatter(p) {
                calls++;
                const node = document.createElement('span');
                node.dataset.coordTest = key(p);
                node.textContent = p.text;
                return node;
            }
        };
    }
    async function fallback(labels, name) {
        check(await chart.whenHTMLTextReady(), name + ' fallback settled');
        const texts = chart.getZr().storage.getDisplayList()
            .filter(el => el.type === 'tspan').map(el => el.style.text);
        check(!root.querySelector('[data-coord-test]') && labels.every(label => texts.includes(label)),
            name + ' preserves formatted fallback text');
    }
    try {
        chart.setOption({
            animation: false,
            calendar: {
                range: ['2024-12-01', '2025-01-31'], cellSize: [30, 24],
                yearLabel: {...html(p => [p.componentIndex, p.start, p.end].join('-')),
                    formatter: p => 'FY ' + p.nameMap},
                monthLabel: {...html(p => [p.componentIndex, p.yyyy, p.M].join('-')),
                    formatter: p => p.MM + '/' + p.yy},
                dayLabel: {...html(p => [p.componentIndex, p.day].join('-')), firstDay: 1,
                    nameMap: ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']}
            }
        });
        check(await chart.whenHTMLTextReady(), 'calendar labels settled');
        if (supported) {
            check(find('0-2024-2025')?.textContent === 'FY 2024-2025'
                && find('0-2024-12')?.textContent === '12/24' && find('0-2025-1')?.textContent === '01/25'
                && find('0-0')?.textContent === 'Su' && find('0-1')?.textContent === 'Mo',
                'calendar years, months and weekdays retain date metadata across New Year');
            chart.setOption({calendar: {yearLabel: plain, monthLabel: plain, dayLabel: plain}});
        }
        await fallback(['FY 2024-2025', '12/24', '01/25', 'Su', 'Mo'], 'calendar');

        chart.setOption({
            animation: false, polar: {radius: '55%'}, radiusAxis: {},
            angleAxis: {
                type: 'category', data: ['N', 'E', 'S', 'W'],
                axisLabel: {...html(p => [p.axisDim, p.axisIndex, p.index, p.value].join('-')),
                    interval: 0, formatter: 'Dir {value}'}
            },
            series: [{type: 'bar', coordinateSystem: 'polar', data: [1, 2, 3, 4]}]
        }, true);
        check(await chart.whenHTMLTextReady(), 'polar angle labels settled');
        if (supported) {
            check(find('angle-0-0-N')?.textContent === 'Dir N' && find('angle-0-3-W')?.textContent === 'Dir W',
                'polar angle labels receive raw categories and formatted text');
            chart.setOption({angleAxis: {axisLabel: {htmlFormatter: () => null}}});
        }
        await fallback(['Dir N', 'Dir W'], 'polar angle axis');

        chart.setOption({
            animation: false,
            series: [0, 'tangential'].map((rotate, index) => ({
                type: 'gauge', center: [index ? '75%' : '25%', '50%'], radius: '40%',
                min: -10, max: 10, splitNumber: 2, data: [3],
                axisLabel: {...html(p => [p.seriesIndex, p.index, p.value].join('-')), rotate, formatter: '{value}°'}
            }))
        }, true);
        check(await chart.whenHTMLTextReady(), 'gauge tick labels settled');
        if (supported) {
            check(find('0-0--10')?.textContent === '-10°' && find('1-2-10')?.textContent === '10°',
                'normal and rotated gauge labels use their series and tick values');
            chart.setOption({series: [{axisLabel: plain}, {axisLabel: plain}]});
        }
        await fallback(['-10°', '0°', '10°'], 'gauge axis');
        check(supported || !calls, 'unsupported renderers skip coordinate label factories');
    }
    finally {
        chart.dispose();
    }
}
