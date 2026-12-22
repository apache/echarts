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

// Standalone regression. No gallery helpers or secondary anchor series.
async function checkHTMLTransition(echarts, root, supported) {
    const chart = echarts.init(root, null, {renderer: 'canvas'});
    const assert = (ok, message) => {
        if (!ok) {
            throw new Error('Universal transition: ' + message);
        }
    };
    const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
    let created = 0;
    const factory = (params, previous) => {
        const button = previous || document.createElement('button');
        if (!previous) {
            created++;
        }
        button.setAttribute('data-morph-id', params.name);
        button.textContent = params.name;
        return button;
    };
    function show(type, reverse = false, htmlFormatter = factory, keyPrefix = '') {
        const data = ['A', 'B'].map((id, i) => ({
            name: id, id,
            value: type === 'pie' ? [35, 65][i] : [[15, 45], [77, 68]][i]
        }));
        chart.setOption({
            animation: true, animationDuration: 0, animationDurationUpdate: 400,
            animationEasingUpdate: 'linear',
            grid: {left: 24, top: 24, right: 24, bottom: 24},
            xAxis: {type: 'value', min: 0, max: 100, show: false},
            yAxis: {type: 'value', min: 0, max: 100, show: false},
            series: [{
                id: 'main', type, universalTransition: true,
                data: reverse ? data.reverse() : data,
                label: {
                    show: true, position: 'inside', renderMode: 'html',
                    width: 44, height: 24, htmlKey: p => keyPrefix + p.name, htmlFormatter
                }
            }]
        });
    }
    // A newly created control can start fully transparent. Readiness covers
    // mounted drawables, so wait for the enter animation as well as the paint.
    async function waitForReplacement(count) {
        assert(created === count, 'changed identity did not create fresh controls');
        const deadline = performance.now() + 5000;
        while (!chart.getZr().animation.isFinished() && performance.now() < deadline) {
            await nextFrame();
        }
        assert(chart.getZr().animation.isFinished(), 'replacement animation timed out');
        assert(await chart.whenHTMLTextReady(), 'replacement did not paint');
    }
    const button = () => root.querySelector('canvas [data-morph-id="A"]');
    const x = () => {
        const data = chart.getModel().getSeriesByIndex(0).getData();
        const host = data.getItemGraphicEl(data.indexOfName('A'));
        const text = (host.isGroup ? host.childAt(0) : host).getTextContent();
        const rect = text.getBoundingRect().clone();
        rect.applyTransform(text.getComputedTransform());
        return rect.x + rect.width / 2;
    };
    try {
        show('bar');
        assert(await chart.whenHTMLTextReady(), 'initial draw timed out');
        if (!supported) {
            show('pie');
            assert(!button() && created === 0, 'unsupported renderer called factory');
            return;
        }
        const first = button();
        first.focus();
        let blurred = false;
        first.addEventListener('blur', () => { blurred = true; });
        for (const type of ['pie', 'scatter', 'bar']) {
            const start = x();
            show(type, type === 'scatter');
            const samples = [];
            const deadline = performance.now() + 5000;
            while (!chart.getZr().animation.isFinished() && performance.now() < deadline) {
                await nextFrame();
                samples.push(x());
                assert(button() === first && !blurred && document.activeElement === first, type + ' lost focus');
            }
            assert(await chart.whenHTMLTextReady(), type + ' draw timed out');
            const end = x();
            assert(samples.some(v => v > Math.min(start, end) + 0.1 && v < Math.max(start, end) - 0.1),
                type + ' missing intermediate position');
            assert(created === 2 && button() === first, type + ' recreated nodes');
        }
        show('pie', false, factory, 'changed-');
        await waitForReplacement(4);
        const replacement = button();
        assert(replacement && replacement !== first && !first.isConnected, 'different key took previous node');
        show('scatter', false, (p, prev) => factory(p, prev), 'changed-');
        await waitForReplacement(6);
        assert(button() && button() !== replacement && !replacement.isConnected, 'different factory took previous node');
        const last = button();
        chart.clear();
        assert(!last.isConnected && !button(), 'clear retained live controls');
    }
    finally {
        chart.dispose();
    }
    assert(!button(), 'disposed label retained');
}
