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

async function checkHTMLPointerTimeline(ec, root, supported) {
    const chart = ec.init(root, null, {renderer: 'canvas'});
    const find = key => root.querySelector('canvas [data-pointer-timeline="' + key + '"]');
    const leaves = () => chart.getZr().storage.getDisplayList();
    const hasText = text => leaves().some(el => el.type === 'tspan' && el.style.text === text);
    let calls = 0;
    function factory(p, previous) {
        calls++;
        const node = previous || document.createElement('span');
        node.style.cssText = 'display:block;width:88px;height:24px';
        node.dataset.pointerTimeline = p.axisDimension || p.state + '-' + p.dataIndex;
        node.dataset.index = p.axisIndex ?? p.currentIndex;
        node.dataset.value = p.value;
        node.dataset.seriesIndex = p.seriesData?.[0]?.dataIndex;
        node.textContent = p.text;
        return node;
    }
    const html = {renderMode: 'html', htmlFormatter: factory};
    const move = index => {
        const [x, y] = chart.convertToPixel({seriesIndex: 0}, [index, 10 + index * 10]);
        chart.dispatchAction({type: 'updateAxisPointer', x, y});
    };
    try {
        chart.setOption({
            animation: false, htmlLayout: {diagnostics: true},
            tooltip: {
                trigger: 'axis', showContent: false,
                axisPointer: {type: 'cross', animation: false, label: {...html, formatter: 'At {value}'}}
            },
            grid: {left: 55, right: 12, top: 20, bottom: 45},
            xAxis: {type: 'category', boundaryGap: false, data: ['A', 'B']},
            yAxis: {max: 30},
            series: [{type: 'line', data: [10, 20]}]
        });
        move(0);
        check(await chart.whenHTMLTextReady(), 'crosshair labels settled');
        const first = find('x');
        if (supported) {
            check(chart.getHTMLLabelLayout().diagnostics?.placements
                .filter(p => p.componentType === 'axisPointer').length === 2,
                'pointer roots join the global layout after dispatchAction');
            check(first?.textContent === 'At A' && first.dataset.value === 'A'
                && first.dataset.index === '0' && first.dataset.seriesIndex === '0' && find('y'),
                'crosshair exposes both axes, formatted text and the matched series item');
        }
        move(1);
        check(await chart.whenHTMLTextReady(), 'crosshair move settled');
        if (supported) {
            check(first === find('x') && first.textContent === 'At B' && first.dataset.seriesIndex === '1',
                'crosshair updates the previous DOM node');
            const leaf = leaves().find(el => el.style.html === first);
            const r = leaf.getBoundingRect();
            check(leaf.transformCoordToGlobal(r.x + r.width, r.y)[0] <= chart.getWidth() + 0.1,
                'pointer label is confined using its DOM width');
            chart.setOption({tooltip: {axisPointer: {label: {renderMode: 'richText'}}}});
            move(1);
            check(await chart.whenHTMLTextReady(), 'crosshair returns to text');
        }
        check(!find('x') && !find('y') && hasText('At B'), 'crosshair keeps the formatted fallback');

        chart.setOption({
            animation: false,
            timeline: {
                axisType: 'category', data: ['Jan', 'Feb'], currentIndex: 0, autoPlay: false,
                label: {...html, interval: 0, formatter: 'Month {value}'},
                progress: {label: {htmlFormatter: factory}},
                emphasis: {label: {htmlFormatter: factory}}
            }
        }, true);
        check(await chart.whenHTMLTextReady(), 'timeline labels settled');
        if (supported) {
            check(find('progress-0')?.textContent === 'Month Jan' && find('normal-1')?.dataset.value === 'Feb',
                'timeline renders progress and remaining labels independently');
            const label = leaves().find(el => el.style.html === find('normal-1')).parent;
            label.useState('emphasis');
            check(await chart.whenHTMLTextReady() && find('emphasis-1')?.textContent === 'Month Feb',
                'timeline emphasis swaps the HTML label');
        }
        chart.dispatchAction({type: 'timelineChange', currentIndex: 1});
        check(await chart.whenHTMLTextReady(), 'timeline change settled');
        if (supported) {
            check(find('progress-1')?.dataset.index === '1', 'timeline progress follows the active index');
            chart.setOption({timeline: {label: {renderMode: 'richText'}}});
            check(await chart.whenHTMLTextReady(), 'timeline returns to text');
        }
        check(!root.querySelector('[data-pointer-timeline]') && hasText('Month Jan') && hasText('Month Feb'),
            'timeline preserves formatted text fallback');
        chart.setOption({
            animation: false,
            timeline: {
                axisType: 'value', data: [100, {value: 300, label: html}],
                label: {formatter: 'Step {value}'}
            }
        }, true);
        check(await chart.whenHTMLTextReady() && hasText('Step 100') && (supported
            ? find('normal-1')?.dataset.value === '300' : hasText('Step 300')),
            'numeric timeline entries keep their data index for item-specific labels');
        check(supported || !calls, 'unsupported renderers skip pointer and timeline factories');
    }
    finally {
        chart.dispose();
    }
}
