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

async function checkCanvasTooltip(echarts, root, supported) {
    const chart = echarts.init(root, null, {renderer: 'canvas'});
    const check = (ok, message) => {
        if (!ok) {
            throw new Error('htmlCanvas tooltip: ' + message);
        }
    };
    const show = dataIndex => chart.dispatchAction({type: 'showTip', seriesIndex: 0, dataIndex});
    const settle = async () => {
        chart.getZr().flush();
        check(await chart.whenHTMLTextReady(5000), 'paint timed out');
    };
    let calls = 0;
    let clicks = 0;
    let size;
    let late;
    const htmlFormatter = (params, previous) => {
        calls++;
        const node = previous || document.createElement('button');
        node.className = 'canvas-tip';
        node.textContent = params.name + ' ' + params.value;
        node.onclick = () => clicks++;
        return node;
    };
    try {
        chart.setOption({
            animation: false,
            tooltip: {
                renderMode: 'htmlCanvas', triggerOn: 'none', enterable: true, hideDelay: 0,
                position(point, params, element, rect, metrics) {
                    size = metrics.contentSize;
                    return [16, 20];
                },
                formatter: 'ordinary-{b}', htmlFormatter
            },
            xAxis: {type: 'category', data: ['A', 'B']},
            yAxis: {},
            series: [{type: 'bar', data: [13, 27]}]
        });
        show(0);
        await settle();
        const first = root.querySelector('canvas [drawable] .canvas-tip');
        check(size && size[0] > 0 && size[1] > 0, 'position callback receives measured size');
        if (!supported) {
            check(!first && !calls && chart.getZr().storage.getDisplayList().some(
                el => el.style && el.style.text === 'ordinary-A'
            ), 'unsupported canvas must skip factory and paint fallback');
            return;
        }
        check(first && first.textContent === 'A 13', 'detached button rendered into canvas');
        first.focus();
        first.click();
        show(1);
        await settle();
        check(clicks === 1 && first === root.querySelector('.canvas-tip')
            && first.textContent === 'B 27' && document.activeElement === first,
            'position updates should preserve the interactive node and focus');
        chart.dispatchAction({type: 'hideTip'});
        await settle();
        check(!first.isConnected, 'hide must detach interactive nodes');
        chart.setOption({tooltip: {htmlFormatter: null, formatter: null}});
        show(0);
        await settle();
        const plain = root.querySelector('canvas [drawable]').textContent;
        check(plain.includes('13') && !plain.includes('__EC_aUTo_'), 'built-in tooltip content stays readable');
        chart.setOption({tooltip: {
            formatter(params, ticket, done) {
                late = value => done(ticket, value);
                return '<b>literal text</b>';
            }
        }});
        show(0);
        await settle();
        check(root.querySelector('canvas [drawable]').textContent === '<b>literal text</b>'
            && !root.querySelector('canvas b'), 'string content must remain literal');
        const stale = late;
        show(0);
        const result = document.createElement('span');
        result.textContent = 'latest';
        late(result);
        stale('stale');
        await settle();
        check(result.isConnected && result.closest('canvas'), 'only the newest async callback can draw');
        chart.setOption({tooltip: {renderMode: 'richText', formatter: 'plain-{b}'}});
        show(1);
        await settle();
        check(!root.querySelector('canvas [drawable]'), 'changing mode must unmount old canvas content');
        late('obsolete');
        chart.setOption({tooltip: {
            trigger: 'axis', renderMode: 'htmlCanvas', enterable: false,
            htmlFormatter(params) {
                const node = document.createElement('span');
                node.className = 'axis-tip';
                node.textContent = params.map(p => p.value).join(',');
                return node;
            }
        }});
        show(1);
        await settle();
        const axis = root.querySelector('canvas .axis-tip');
        check(axis && axis.textContent === '27' && axis.closest('[inert]'), 'axis arrays and non-enterable mode');
        chart.setOption({tooltip: {showContent: false}});
        await settle();
        check(!axis.isConnected, 'switching off showContent removes the tooltip');
    }
    finally {
        chart.dispose();
    }
    late('disposed');
    check(!root.querySelector('[drawable]'), 'disposed tooltips cannot redraw');
}
