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

async function checkHTMLVisualMap(ec, root, supported) {
    const chart = ec.init(root, null, {renderer: 'canvas'});
    const find = key => root.querySelector('canvas [data-map-label="' + key + '"]');
    const texts = () => chart.getZr().storage.getDisplayList()
        .filter(el => el.type === 'tspan').map(el => el.style.text);
    let calls = 0;
    function htmlFormatter(p, previous) {
        calls++;
        const label = previous || document.createElement('span');
        label.dataset.mapLabel = [p.componentIndex, p.target, p.index].join('-');
        label.dataset.value = String(p.value);
        label.textContent = p.text;
        label.style.cssText = 'display:block;width:68px;height:22px';
        return label;
    }
    const textStyle = {renderMode: 'html', htmlFormatter};
    try {
        chart.setOption({
            animation: false,
            visualMap: [{
                type: 'continuous', min: 0, max: 100, range: [20, 80], calculable: true,
                itemHeight: 200, itemWidth: 20, text: ['High', 'Low'], formatter: '{value}%', textStyle
            }, {
                type: 'piecewise', orient: 'horizontal', left: 170, top: 40, showLabel: true,
                text: ['Hot', 'Cold'], pieces: [{min: 1, max: 5, label: 'Mild'}, {value: 9, label: 'Peak'}],
                textStyle
            }, {
                type: 'piecewise', left: 170, top: 150, categories: ['East', 'West'], textStyle
            }]
        });
        check(await chart.whenHTMLTextReady(), 'visualMap labels settled');
        const handle = find('0-handle-0');
        if (supported) {
            check(find('0-end-0')?.textContent === 'High' && find('0-end-1')?.textContent === 'Low'
                && handle?.textContent === '20%' && find('0-handle-1')?.dataset.value === '80',
                'continuous visualMap uses original end indices and formatted handles');
            check(find('1-end-0')?.textContent === 'Hot' && find('1-end-1')?.textContent === 'Cold'
                && find('1-piece-0')?.dataset.value === '1,5' && find('1-piece-0').textContent === 'Mild'
                && find('1-piece-1')?.dataset.value === '9' && find('2-piece-0')?.dataset.value === 'East',
                'piecewise visualMap preserves endpoint, interval, single value and category metadata');
        }
        const model = chart.getModel().getComponent('visualMap', 0);
        const shapes = chart.getViewOfComponentModel(model)._shapes;
        shapes.handleLabels[0].drift(0, -20);
        shapes.handleLabels[0].ondragend();
        check(await chart.whenHTMLTextReady() && (supported
            ? handle === find('0-handle-0') && handle.textContent === '30%' : texts().includes('30%')),
            'dragging a visualMap handle updates the existing label');
        const hover = y => {
            const [offsetX, offsetY] = shapes.mainGroup.transformCoordToGlobal(10, y);
            shapes.mainGroup.trigger('mousemove', {offsetX, offsetY});
        };
        hover(100);
        check(await chart.whenHTMLTextReady(), 'visualMap hover settled');
        const indicator = find('0-indicator-0');
        check(supported ? indicator?.textContent === '≈ 50%' : texts().includes('≈ 50%'),
            'visualMap indicator keeps the hover range symbol');
        hover(120);
        check(await chart.whenHTMLTextReady() && (supported
            ? indicator === find('0-indicator-0') && indicator.textContent === '≈ 60%' : texts().includes('≈ 60%')),
            'moving over visualMap updates the existing indicator');
        shapes.mainGroup.trigger('mouseout');
        if (supported) {
            const plain = {textStyle: {renderMode: 'richText'}};
            chart.setOption({visualMap: [plain, {textStyle: {htmlFormatter: () => null}}, plain]});
            check(await chart.whenHTMLTextReady(), 'visualMap returns to ordinary text');
        }
        check(!root.querySelector('[data-map-label]') && (supported || !calls)
            && ['High', 'Low', '80%', 'Hot', 'Cold', 'Mild', 'Peak', 'East', 'West'].every(s => texts().includes(s)),
            'visualMap keeps text fallback and skips unsupported factories');
    }
    finally {
        chart.dispose();
    }
}
