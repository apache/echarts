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

async function checkHTMLComponents(echarts, root, supported) {
    const chart = echarts.init(root, null, {renderer: 'canvas'});
    const find = key => root.querySelector('canvas [data-component-test="' + key + '"]');
    const texts = () => chart.getZr().storage.getDisplayList()
        .filter(el => el.type === 'tspan').map(el => el.style.text);
    let calls = 0;
    function factory(p, previous) {
        calls++;
        const button = previous || document.createElement('button');
        button.dataset.componentTest = p.target || p.axisDim || p.labelRole;
        button.textContent = p.text;
        button.style.cssText = 'width:96px;height:28px;border:0;padding:0';
        button.dataset.index = p.componentIndex ?? p.axisIndex ?? p.dataIndex;
        return button;
    }
    const html = {renderMode: 'html', htmlFormatter: factory};
    const plain = {renderMode: 'richText'};
    try {
        chart.setOption({
            animation: false,
            title: {text: 'Sales', subtext: 'Q2', textStyle: html, subtextStyle: html},
            grid: {left: 115, right: 120, top: 90, bottom: 85},
            xAxis: {type: 'category', data: ['A', 'B'], name: 'Period', nameTextStyle: html},
            yAxis: {name: 'Profit', nameLocation: 'middle', nameGap: 42, nameTextStyle: html},
            series: [{type: 'bar', data: [10, 20]}]
        });
        check(await chart.whenHTMLTextReady(), 'title and axis name labels settled');
        if (supported) {
            check(['title', 'subtext', 'x', 'y'].every(key => find(key)?.dataset.index === '0')
                && find('title').textContent === 'Sales' && find('subtext').textContent === 'Q2'
                && find('x').textContent === 'Period' && find('y').textContent === 'Profit',
                'title, subtitle and both axis names render from setOption');
            chart.setOption({
                title: {textStyle: plain, subtextStyle: plain},
                xAxis: {nameTextStyle: plain},
                yAxis: {nameTextStyle: {...html, htmlFormatter: () => null}}
            });
            check(await chart.whenHTMLTextReady(), 'component labels return to text');
        }
        check(!root.querySelector('[data-component-test]')
            && ['Sales', 'Q2', 'Period', 'Profit'].every(text => texts().includes(text)),
            'title and axis names preserve text fallback');

        const names = ['Load', 'Heat', 'Fan'];
        chart.setOption({
            animation: false,
            radar: {radius: '45%', axisName: html, indicator: names.map(name => ({name, max: 100}))},
            series: [{type: 'radar', data: [[10, 50, 75]]}]
        }, true);
        check(await chart.whenHTMLTextReady(), 'radar axis names settled');
        const indicators = supported
            ? Array.from(root.querySelectorAll('canvas [data-component-test]'), node => node.textContent)
            : texts();
        check(names.every(name => indicators.includes(name)), 'radar indicator names use the axis name path');

        const datum = value => ({id: 'cpu', name: 'CPU', value, title: html});
        chart.setOption({
            animation: false,
            series: [{id: 'usage', type: 'gauge', detail: {...html, formatter: '{value}%'}, data: [datum(42)]}]
        }, true);
        check(await chart.whenHTMLTextReady(), 'gauge labels settled');
        if (supported) {
            const detail = find('detail');
            check(find('title')?.textContent === 'CPU' && detail?.textContent === '42%',
                'gauge item title and series detail have separate DOM labels');
            chart.setOption({series: [{id: 'usage', data: [datum(76)]}]});
            check(await chart.whenHTMLTextReady() && detail === find('detail') && detail.textContent === '76%',
                'gauge detail keeps its DOM node on a value change');
            chart.setOption({series: [{id: 'usage', detail: plain, data: [{id: 'cpu', name: 'CPU', value: 42}]}]});
            check(await chart.whenHTMLTextReady(), 'gauge labels return to text');
        }
        check(!root.querySelector('[data-component-test]') && texts().includes('CPU') && texts().includes('42%'),
            'gauge title and formatted detail preserve text fallback');
        check(supported || !calls, 'component HTML callbacks are skipped on unsupported renderers');
    }
    finally {
        chart.dispose();
    }
}
