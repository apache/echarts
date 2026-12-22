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

async function checkHTMLRegionLegend(ec, root, supported) {
    const chart = ec.init(root);
    const find = key => root.querySelector('canvas [data-region-key="' + key + '"]');
    const texts = () => chart.getZr().storage.getDisplayList()
        .filter(el => el.type === 'tspan').map(el => el.style.text);
    let calls = 0;
    function card(key, text, previous) {
        calls++;
        const node = previous || document.createElement('span');
        node.dataset.regionKey = key;
        node.textContent = text;
        node.style.cssText = 'display:block;width:72px;height:20px;pointer-events:none';
        return node;
    }
    try {
        const cell = {
            show: true, renderMode: 'html',
            formatter: p => 'Cell ' + p.name,
            htmlFormatter: p => card(p.coord.join(','), p.text)
        };
        chart.setOption({
            animation: false,
            matrix: {
                x: {data: ['East', 'West'], label: cell}, y: {data: ['Port'], label: cell},
                body: {data: [{coord: [0, 0], value: 35}, {coord: [1, 0], value: 12,
                    label: {htmlFormatter: () => null}}], label: cell},
                corner: {data: [{coord: [-1, -1], value: 'Unit'}], label: cell}
            }
        });
        check(await chart.whenHTMLTextReady(), 'matrix labels settled');
        check(supported
            ? find('0,-1')?.textContent === 'Cell East' && find('-1,0')?.textContent === 'Cell Port'
                && find('0,0')?.textContent === 'Cell 35' && find('-1,-1')?.textContent === 'Cell Unit'
            : !calls && texts().includes('Cell 35'), 'matrix dimensions, body and corner honor cell coordinates');
        check(texts().includes('Cell 12') && !find('1,0'), 'matrix per-cell fallback keeps formatted text');
        ec.registerMap('html-test-square', {type: 'FeatureCollection', features: [
            {type: 'Feature', properties: {name: 'Port'}, geometry: {type: 'Polygon',
                coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]]}}
        ]});
        const region = {show: true, renderMode: 'html', formatter: p => 'Area ' + p.name,
            htmlFormatter: p => card('geo-' + p.status, p.name)};
        chart.setOption({animation: false, geo: {selectedMode: 'single', map: 'html-test-square', label: region,
            select: {label: region}}}, true);
        check(await chart.whenHTMLTextReady() && !find('0,0'), 'matrix removed on coordinate system change');
        check(supported ? find('geo-normal')?.textContent === 'Port' : !calls && texts().includes('Area Port'),
            'geo region formatter receives region name and state');
        chart.dispatchAction({type: 'geoSelect', geoIndex: 0, name: 'Port'});
        check(await chart.whenHTMLTextReady() && (!supported || !!find('geo-select')), 'geo selection template');
        const selectorLabel = {renderMode: 'html', htmlFormatter: p => card('selector-' + p.type, p.text)};
        chart.setOption({
            animation: false,
            legend: {type: 'scroll', id: 'list', width: 365, selector: [{type: 'all', title: 'All'}],
                selectorLabel, pageFormatter: 'Page {current}/{total}',
                pageTextStyle: {renderMode: 'html', htmlFormatter: (p, prev) => card('page', p.text, prev)}},
            series: [{type: 'pie', data: Array.from({length: 10}, (_, i) => ({name: 'Item ' + i, value: 1}))}]
        }, true);
        check(await chart.whenHTMLTextReady(), 'legend pagination settled');
        check(supported ? find('selector-all')?.textContent === 'All' && /^Page 1\//.test(find('page')?.textContent)
            : !calls && texts().some(text => /^Page 1\//.test(text)), 'legend selectors and formatted page counter');
        chart.dispatchAction({type: 'legendScroll', legendId: 'list', scrollDataIndex: 6});
        check(await chart.whenHTMLTextReady() && (supported ? /^Page [2-9]/.test(find('page')?.textContent)
            : !calls && texts().some(text => /^Page [2-9]/.test(text))), 'legend counter updates after scrolling');
    }
    finally {
        chart.dispose();
    }
    check(!root.querySelector('[data-region-key]'), 'component labels disposed');
}
