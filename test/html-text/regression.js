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

function makeButton(p) {
    const button = document.createElement('button');
    button.textContent = String(p.name || 'Value') + ' ' + String(p.value);
    button.style.cssText = 'width:80px;height:28px;color:white;background:#145183;border:0';
    return button;
}
const nextFrame = () => new Promise(resolve => requestAnimationFrame(resolve));
const visibleLeaves = chart =>
    chart
        .getZr()
        .storage.getDisplayList()
        .filter(el => el.type === 'html-text' && !el.invisible && !el.ignore);
const nativeLabel = {show: true, renderMode: 'html', formatter: '{c}', htmlFormatter: makeButton};
const bars = data => ({
    animation: false,
    xAxis: {type: 'category', data: ['A', 'B']},
    yAxis: {max: 100},
    series: [{type: 'bar', data, label: {...nativeLabel, position: 'top'}}]
});

async function seriesRegression(root) {
    const chart = echarts.init(root, null, {devicePixelRatio: 2, useDirtyRect: true});
    try {
        chart.setOption({
            animation: false,
            xAxis: {max: 10},
            yAxis: {max: 10},
            series: [
                {
                    type: 'scatter',
                    data: [
                        [3, 5],
                        [3, 5],
                        [8, 7]
                    ],
                    label: nativeLabel,
                    labelLayout: {hideOverlap: true}
                }
            ]
        });
        check(
            (await chart.whenHTMLTextReady()) &&
                visibleLeaves(chart).length === 2 &&
                root.querySelectorAll('[drawable]').length === 2,
            'scatter hides overlapping DOM labels'
        );
        chart.setOption(
            {
                animation: false,
                series: [
                    {
                        type: 'pie',
                        radius: 90,
                        label: {...nativeLabel, position: 'outside'},
                        labelLine: {show: true, length: 15, length2: 20},
                        data: [
                            {name: 'A', value: 40},
                            {name: 'B', value: 60}
                        ]
                    }
                ]
            },
            true
        );
        check(await chart.whenHTMLTextReady(), 'pie drawing settled');
        const sectors = chart
            .getZr()
            .storage.getDisplayList()
            .filter(el => el.type === 'sector');
        check(
            sectors.length === 2 &&
                sectors.every(sector => {
                    const points = sector.getTextGuideLine().shape.points;
                    const [x, y] = points[points.length - 1];
                    const dom = sector.getTextContent().style.html.getBoundingClientRect();
                    const base = root.getBoundingClientRect();
                    return (
                        points.length === 3 &&
                        Math.min(Math.abs(x + base.x - dom.left), Math.abs(x + base.x - dom.right)) <= 8 &&
                        y + base.y >= dom.top - 1 &&
                        y + base.y <= dom.bottom + 1
                    );
                }),
            'leader lines terminate beside the correct DOM labels'
        );
        chart.setOption(bars([20, 70]), true);
        check(await chart.whenHTMLTextReady(), 'initial bar frame');
        const oldButtons = Array.from(root.querySelectorAll('button'));
        for (let i = 0; i < 30; i++) chart.setOption({series: [{data: [i + 10, i + 20]}]});
        check(
            (await chart.whenHTMLTextReady()) &&
                oldButtons.every(el => !el.isConnected) &&
                root.querySelectorAll('button').length === 2 &&
                visibleLeaves(chart)
                    .map(el => el.style.html.textContent)
                    .join() === 'A 39,B 49',
            '30 synchronous setOption calls keep only the final data'
        );
        const oldX = visibleLeaves(chart)[1].style.html.getBoundingClientRect().left;
        chart.resize({width: 540, height: 320});
        check(
            (await chart.whenHTMLTextReady()) &&
                visibleLeaves(chart)[1].style.html.getBoundingClientRect().left < oldX,
            'resize follows axes'
        );
        const initial = {
            ...bars([15, 25]),
            animation: true,
            animationDuration: 0,
            animationDurationUpdate: 300,
            animationEasingUpdate: 'linear'
        };
        chart.setOption(initial, true);
        check(await chart.whenHTMLTextReady(), 'before update animation');
        const top = () => visibleLeaves(chart)[0].style.html.getBoundingClientRect().top;
        const before = top();
        chart.setOption({series: [{data: [75, 30]}]});
        const samples = [];
        const deadline = performance.now() + 4000;
        do {
            await nextFrame();
            samples.push(top());
        } while (!chart.getZr().animation.isFinished() && performance.now() < deadline);
        check(
            (await chart.whenHTMLTextReady()) &&
                chart.getZr().animation.isFinished() &&
                top() < before - 30 &&
                samples.some(y => y > top() + 1 && y < before - 1) &&
                visibleLeaves(chart)[0].style.html.textContent === 'A 75',
            'animated bar update reaches final label position'
        );
    } finally {
        chart.dispose();
    }
}

async function lifecycle(root, cycles = 25) {
    const refs = [];
    for (let i = 0; i < cycles; i++) {
        const htmlText = i % 3 ? {cache: i % 3 === 1 ? 'layer' : 'bitmap', willReadFrequently: true} : undefined;
        const chart = echarts.init(root, null, {htmlText});
        try {
            chart.setOption(bars([i, 70]));
            if (!(await chart.whenHTMLTextReady())) throw Error('paint timeout in cycle ' + i);
            const nodes = root.querySelectorAll('[drawable],button');
            if (nodes.length !== 4) throw Error('missing labels in cycle ' + i);
            if (typeof WeakRef !== 'undefined') nodes.forEach(el => refs.push(new WeakRef(el)));
            chart.clear();
            if (root.querySelector('[drawable],button')) throw Error('retained subtree after clear ' + i);
        } finally {
            chart.dispose();
        }
        if (root.children.length || echarts.getInstanceByDom(root)) throw Error('live chart after dispose ' + i);
    }
    // Only weak references escape this function. Inspect them after an external GC.
    window.labelRefs = refs;
    check(true, cycles + ' create / paint / clear / dispose cycles');
}

async function legacyPixels(root, baseline) {
    // Compare two builds in the same browser. This avoids OS-specific font goldens.
    function draw(lib, rich, dpr) {
        const ec = lib.init(root, null, {devicePixelRatio: dpr});
        try {
            const option = bars([30, 60]);
            option.series[0].label = rich
                ? {
                      show: true,
                      position: 'top',
                      formatter: '{tag|{c}}',
                      rich: {tag: {padding: [3, 6], color: '#123', backgroundColor: '#dfd'}}
                  }
                : {show: true, position: 'top', formatter: '{c}'};
            ec.setOption(option);
            const c = ec.getZr().painter.getRenderedCanvas({pixelRatio: dpr});
            return c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        } finally {
            ec.dispose();
        }
    }
    for (const dpr of [1, 2])
        for (const rich of [false, true]) {
            const a = draw(baseline, rich, dpr);
            const b = draw(echarts, rich, dpr);
            check(
                a.some(v => v !== 0) && a.length === b.length && a.every((v, i) => v === b[i]),
                'pixel parity with upstream ' + (rich ? 'rich' : 'plain') + ' DPR ' + dpr
            );
        }
}

async function labelLayerRegression(root) {
    for (const cache of ['layer', 'bitmap']) {
        const chart = echarts.init(root, null, {devicePixelRatio: 2, htmlText: {cache, willReadFrequently: true}});
        try {
            chart.setOption(bars([40, 60]));
            check(await chart.whenHTMLTextReady(), cache + ' bars ready');
            const zr = chart.getZr();
            const labels = visibleLeaves(chart);
            const node = labels[0].style.html;
            const canvas = node.closest('canvas');
            const old = node.getBoundingClientRect();
            const move = x => {
                labels.forEach(leaf => leaf.attr('x', x));
                zr.flush();
            };
            move(15);
            const moved = node.getBoundingClientRect();
            check(canvas.style.transform && Math.abs(moved.x - old.x - 15) < 0.1
                && document.elementFromPoint(moved.left + 4, moved.top + 4) === node,
                cache + ' chart label moves with the layer');
            labels[1].attr('x', -5);
            zr.flush();
            check(!canvas.style.transform && Math.abs(node.getBoundingClientRect().x - moved.x) < 0.1,
                cache + ' exit pan on independent movement');
            chart.setOption({series: [{data: [42, 58]}]});
            check(await chart.whenHTMLTextReady() && !node.isConnected
                && visibleLeaves(chart)[0].style.html.textContent === 'A 42', cache + ' invalidation on update');
            chart.setOption({series: [{label: {renderMode: 'richText'}}]});
            check(await chart.whenHTMLTextReady() && !root.querySelector('[drawable]'), cache + ' rich restore');
        } finally {
            chart.dispose();
        }
    }
}

async function reuseRegression(root) {
    const chart = echarts.init(root, null, {htmlText: {cache: 'bitmap'}, devicePixelRatio: 1});
    let calls = 0;
    const data = Array.from({length: 500}, (_, i) => [1 + i % 25, 1 + Math.floor(i / 25)]);
    function factory(p, previous) {
        calls++;
        const el = previous || document.createElement('button');
        el.textContent = String(p.value[1]);
        el.style.cssText = 'width:16px;height:12px;outline:none;border:none;border-radius:0;padding:0;font:9px sans-serif;background:'
            + (p.value[1] === 0.5 ? '#ee4422' : '#005588');
        return el;
    }
    const option = () => ({
        animation: false,
        xAxis: {min: 0, max: 26}, yAxis: {min: 0, max: 21},
        series: [{
            type: 'scatter', data, symbolSize: 2, itemStyle: {opacity: 1},
            label: {
                show: true, renderMode: 'html', width: 16, height: 12,
                htmlKey: p => p.dataIndex, htmlVersion: p => p.value[1], htmlFormatter: factory
            }
        }]
    });
    const nodes = () => Array.from(root.querySelectorAll('[drawable] button'));
    try {
        let early = false;
        let finished = 0;
        chart.on('finished', () => {
            early = early || chart.getZr().painter.hasPendingHTMLText();
            finished++;
        });
        chart.setOption(option(), {lazyUpdate: true, silent: true});
        const ready = await Promise.all([chart.whenHTMLTextReady(), chart.whenHTMLTextReady()]);
        const original = nodes();
        check(ready.every(Boolean) && original.length === 500 && calls === 500, 'silent lazy update + two waiters');
        check(!early && finished > 0, 'finished waits for native paint');
        const wrappers = original.map(el => el.parentElement);
        original[0].focus();
        calls = 0;
        chart.setOption(option());
        check(await chart.whenHTMLTextReady() && calls === 0, '500 unchanged versions skip all factories');
        check(nodes().every((el, i) => el === original[i] && el.parentElement === wrappers[i])
            && document.activeElement === original[0], '500 nodes and wrappers retain focus');
        data[0] = [1, 0.5];
        chart.setOption(option());
        check(await chart.whenHTMLTextReady() && calls === 1 && original[0].textContent === '0.5'
            && document.activeElement === original[0], 'one changed version updates one button in place');
        const button = original[0];
        const canvas = button.closest('canvas');
        const bounds = button.getBoundingClientRect();
        const layer = canvas.getBoundingClientRect();
        const pixel = canvas.getContext('2d').getImageData(bounds.left - layer.left + 2, bounds.top - layer.top + 2, 1, 1);
        check(pixel.data[0] === 238 && pixel.data[1] === 68, 'ready includes updated bitmap pixels ' + pixel.data);
        chart.setOption(option(), {lazyUpdate: true});
        const pending = chart.whenHTMLTextReady();
        chart.dispose();
        check(!await pending && !root.querySelector('[drawable]'), 'dispose cancels lazy paint');
    }
    finally {
        if (!chart.isDisposed()) {
            chart.dispose();
        }
    }
}

async function stateRegression(root) {
    const chart = echarts.init(root);
    const label = {show: true, renderMode: 'html', width: 80, height: 28, formatter: 'plain-{c}'};
    let fail = true;
    function factory(p) {
        if (fail && p.dataIndex === 1) {
            throw new Error('bad datum');
        }
        const node = makeButton(p);
        node.dataset.state = p.status;
        return node;
    }
    const state = {label: {htmlFormatter: factory}};
    const option = {
        ...bars([20, 60]),
        stateAnimation: {duration: 0},
        series: [{
            type: 'bar', selectedMode: 'multiple', data: [20, 60],
            label: {...label, htmlFormatter: factory},
            emphasis: {...state, focus: 'self'}, select: state, blur: state
        }]
    };
    try {
        chart.setOption(option);
        check(await chart.whenHTMLTextReady() && visibleLeaves(chart).length === 1
            && chart.getZr().storage.getDisplayList().some(el => el.style.text === 'plain-60'),
            'one failing factory falls back without aborting the series');
        fail = false;
        chart.setOption(option);
        check(await chart.whenHTMLTextReady() && visibleLeaves(chart).length === 2, 'retry after failure');
        for (const [type, expected] of [
            ['highlight', 'blur,emphasis'], ['downplay', 'normal,normal'],
            ['select', 'normal,select'], ['unselect', 'normal,normal']
        ]) {
            chart.dispatchAction({type, seriesIndex: 0, dataIndex: 0});
            check(await chart.whenHTMLTextReady(), type + ' ready');
            const states = visibleLeaves(chart).map(el => el.style.html.dataset.state).sort().join();
            check(states === expected, type + ' state templates ' + states);
        }
        fail = true;
        chart.setOption(option);
        check(await chart.whenHTMLTextReady() && root.querySelectorAll('[drawable]').length === 1,
            'failed update releases stale DOM');
    }
    finally {
        chart.dispose();
    }
}

async function componentRegression(root, native, renderer) {
    const chart = echarts.init(root, null, {renderer});
    const enabled = native && renderer === 'canvas';
    const seen = [];
    const factory = kind => (p, previous) => {
        seen.push(kind);
        const node = previous || document.createElement(kind === 'graphic' ? 'button' : 'span');
        node.dataset.kind = kind;
        node.dir = 'auto';
        node.textContent = kind === 'axis' ? p.text : kind + ' Station ' + (p.name || p.text || '');
        node.style.cssText = 'display:flex;align-items:center;white-space:normal;font:14px sans-serif';
        return node;
    };
    const label = kind => ({renderMode:'html', htmlFormatter:factory(kind)});
    const custom = label('custom'), attached = label('custom-attached');
    const graphic = factory('graphic');
    const option = {
        animation:false, aria:{enabled:true, label:{description:'Stations'}},
        legend:{data:['Flow'], ...label('legend')},
        grid:{bottom:80},
        xAxis:{type:'category', data:['محطة (A) ١٢', '東京駅 07'], axisLabel:{interval:0, ...label('axis')}},
        yAxis:{max:120},
        graphic:{elements:[
            {id:'card',type:'html',left:10,top:10,style:{text:'Graphic fallback'},htmlFormatter:graphic},
            {id:'pin',type:'circle',shape:{cx:555,cy:65,r:6},textConfig:{position:'bottom'},
                textContent:{type:'text', ...label('attached'), style:{text:'Attached fallback'}}}
        ]},
        series:[
            {type:'bar',name:'Flow',data:[45,60]},
            {type:'custom',coordinateSystem:'none',data:[12],renderItem:()=>({
                type:'group',children:[
                    {type:'html',x:100,y:95,style:{text:'Custom fallback'},...custom},
                    {type:'rect',shape:{x:300,y:180,width:12,height:10},textConfig:{position:'top'},
                        textContent:{type:'text',style:{text:'Custom attached fallback'},...attached}}
                ]
            })}
        ]
    };
    try {
        chart.setOption(option);
        check(await chart.whenHTMLTextReady(), renderer + ' component ready');
        if (!enabled) {
            const content = renderer === 'svg' ? root.textContent : chart.getZr().storage.getDisplayList()
                .filter(el=>el.type==='tspan').map(el=>el.style.text).join(' ');
            check(!seen.length && !root.querySelector('[drawable]')
                && ['Graphic fallback','Custom fallback','Attached fallback','Custom attached fallback']
                    .every(s=>content.includes(s)), renderer + ' component text fallback');
            return;
        }
        const get = kind=>root.querySelector('canvas [data-kind="'+kind+'"]');
        for (const kind of ['graphic','attached','axis','legend','custom','custom-attached']) {
            check(!!get(kind), kind + ' mounted in canvas');
        }
        check(get('legend').textContent.includes('Flow'), 'legend name');
        const ticks = Array.from(root.querySelectorAll('canvas [data-kind="axis"]'));
        check(ticks.length===2 && ticks.some(el=>getComputedStyle(el).direction==='rtl')
            && ticks.some(el=>el.textContent.includes('東京駅')), 'Bidi and CJK tick labels');
        check(root.getAttribute('role')==='group' && root.getAttribute('aria-label')==='Stations',
            'ARIA label and child semantics');
        const button = get('graphic');
        button.focus();
        chart.setOption({graphic:{elements:[{id:'card',type:'html',style:{text:'Updated'}, htmlFormatter:graphic}]}});
        check(await chart.whenHTMLTextReady() && button===get('graphic') && document.activeElement===button
            && button.textContent.includes('Updated'), 'graphic preserves focus');
        chart.setOption({animation:false,aria:{enabled:true},xAxis:{},yAxis:{},
            series:[{type:'line',data:[[1,2]]}]},{notMerge:true});
        check(await chart.whenHTMLTextReady() && !button.isConnected && root.getAttribute('role')==='img',
            'text-only chart restores image semantics');
    } finally {
        chart.dispose();
        root.removeAttribute('role');
        root.removeAttribute('aria-label');
    }
}
