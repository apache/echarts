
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

async function checkHTMLGlobalLayout(ec, root, supported) {
    const chart = ec.init(root);
    const policy = {avoidOverlap: true, diagnostics: true, candidates: ['current'], gap: 3};
    const html = {
        renderMode: 'html', width: 80, height: 24,
        htmlFormatter: p => {
            const node = document.createElement('span');
            node.textContent = p.target || 'point';
            node.style.cssText = 'display:block;width:80px;height:24px';
            return node;
        }
    };
    const label = {...html, show: true, position: 'inside', htmlLayout: policy, htmlPriority: () => 5};
    const title = {text: 'Obstacle', left: 160, top: 88, padding: 0};
    const option = {
        animation: false,
        grid: {left: 100, top: 50, width: 200, height: 100},
        xAxis: {min: 0, max: 10}, yAxis: {min: 0, max: 10},
        series: [{type: 'scatter', label, data: [[5, 5]]}]
    };
    const stats = () => chart.getHTMLLabelLayout();
    const placed = type => stats().diagnostics.placements.find(p => p.componentType === type);
    try {
        chart.setOption({...option, title});
        await chart.whenHTMLTextReady();
        if (!supported) {
            check(!stats().hidden && !stats().moved && !root.querySelector('canvas span'),
                'global avoidance preserves fallback text');
            return;
        }
        check(stats().hidden === 1 && !placed('series').placed, 'a plain title reserves space for series labels');
        chart.setOption({title: {show: false}});
        await chart.whenHTMLTextReady();
        check(!stats().hidden && placed('series').placed, 'an invisible title releases its space');

        chart.setOption({title: {show: true, textStyle: {...html, htmlLayout: policy,
            htmlPriority: p => p.target === 'title' ? 10 : 0}}});
        await chart.whenHTMLTextReady();
        check(placed('title').priority === 10 && placed('title').placed && !placed('series').placed,
            'component and series labels share a priority order');
        chart.setOption({title: {textStyle: {htmlPriority: () => 1,
            htmlLayout: {candidates: ['current', 'bottom']}}}});
        await chart.whenHTMLTextReady();
        const displaced = placed('title');
        check(!stats().hidden && stats().moved === 1 && displaced.placed.y > displaced.original.y,
            'a component can move around a higher priority series label');
        chart.updateLabelLayout();
        check(placed('title').placed.y === displaced.placed.y, 'a repeated global pass does not drift');
        chart.setOption({title: {textStyle: {htmlLayout: {avoidOverlap: false}}}});
        check(stats().hidden === 1 && !stats().moved && placed('title').placed.y === displaced.original.y,
            'disabling component placement restores its original box');

        chart.setOption({
            ...option, htmlLayout: {...policy, priority: p => p.target === 'title' ? 8 : 0},
            title: {...title, textStyle: html},
            series: [{...option.series[0], label: {...html, show: true, position: 'inside'}}]
        }, true);
        check(placed('title').priority === 8 && placed('title').placed && !placed('series').placed,
            'a chart-wide policy applies to unconfigured HTML labels');
        chart.setOption({series: [{label: {htmlLayout: {avoidOverlap: false}}}]});
        check(placed('series').placed && !placed('title').placed, 'local policy overrides only its own fields');
        chart.setOption({htmlLayout: {avoidOverlap: false}});
        check(!stats().hidden && !stats().moved, 'disabling the chart-wide policy restores hidden labels');

        chart.setOption({...option, legend: {left: 140, top: 90, padding: 0, data: ['Obstacle']},
            series: [{...option.series[0], name: 'Obstacle'}]}, true);
        check(stats().hidden === 1, 'legend captions block series labels');
        chart.setOption({...option, xAxis: {type: 'category', data: ['Obstacle']},
            yAxis: {min: 0, max: 10}, series: [{...option.series[0], data: [[0, 0]]}]}, true);
        check(stats().hidden === 1, 'axis tick labels block series labels');

        chart.setOption({
            animation: false, title: {...title, textStyle: html},
            graphic: {elements: [{...html, id: 'card', type: 'html', left: 160, top: 88,
                style: {text: 'Card', width: 80, height: 24}}]}
        }, true);
        chart.setOption({htmlLayout: {...policy, priority: p => p.id === 'card' ? 10 : 1}});
        check(placed('graphic').priority === 10 && !placed('title').placed,
            'a global policy can be enabled for existing components without a series');
        chart.setOption({htmlLayout: {priority: p => p.target === 'title' ? 10 : 1}});
        check(placed('graphic').priority === 1 && !placed('graphic').placed && placed('title').placed,
            'retained components honor new chart-wide priorities');
        chart.resize();
        check(stats().hidden === 1 && !placed('graphic').placed, 'resize restores and re-evaluates hidden graphics');

        chart.setOption({graphic: {elements: [{id: 'card', htmlPriority: () => 20}]}});
        check(placed('graphic').priority === 20 && placed('graphic').placed && !placed('title').placed,
            'a partial graphic policy update retains the HTML factory');

        for (const large of [false, true]) {
            chart.setOption({
                ...option, htmlLayout: {...policy, priority: p => p.target ? 3 : p.dataIndex},
                title: {...title, textStyle: html},
                series: [{
                    type: 'scatter', large, largeThreshold: 1, progressive: 2, progressiveThreshold: 1,
                    label: {...html, show: true, position: 'inside'},
                    data: Array.from({length: 5}, () => [5, 5])
                }]
            }, true);
            const ready = await chart.whenHTMLTextReady();
            const pipeline = chart.getModel().getSeriesByIndex(0).pipelineContext;
            check(ready && pipeline.progressiveRender && !!pipeline.large === large && stats().hidden === 5
                && placed('series').dataIndex === 4 && placed('series').placed && !placed('title').placed,
                (large ? 'large' : 'regular') + ' progressive placement includes the last chunk');
        }

        chart.setOption({...option, series: [
            option.series[0],
            {type: 'scatter', data: [[5, 5]], label: {show: true, position: 'inside', formatter: 'Plain'}}
        ]}, true);
        check(stats().hidden === 1 && !placed('series').placed, 'plain series captions block HTML labels');

        const blocker = {id: 'obstacle', type: 'text', left: 160, top: 88, style: {text: 'Blocker'}};
        chart.setOption({...option, graphic: {elements: [blocker]}}, true);
        check(stats().hidden === 1, 'plain graphic text is included');
        chart.setOption({graphic: {elements: [{...blocker, style: {text: 'Blocker', opacity: 0}}]}});
        check(!stats().hidden, 'fully transparent text does not block placement');
        chart.setOption({...option, graphic: {elements: [{...blocker,
            clipPath: {type: 'rect', shape: {x: 200, y: 0, width: 10, height: 10}}}]}}, true);
        check(!stats().hidden, 'fully clipped text does not block placement');

        const growing = document.createElement('button');
        const neighbour = document.createElement('button');
        growing.style.cssText = neighbour.style.cssText = 'width:30px;height:20px;border:0;padding:0';
        const factory = p => p.id === 'growing' ? growing : neighbour;
        chart.setOption({
            animation: false, htmlLayout: {...policy, gap: 0},
            graphic: {elements: [
                {id: 'growing', type: 'html', x: 100, y: 100, htmlFormatter: factory, style: {text: 'Growing'}},
                {id: 'neighbour', type: 'html', x: 150, y: 100, htmlFormatter: factory, style: {text: 'Neighbour'}}
            ]}
        }, true);
        check(await chart.whenHTMLTextReady() && !stats().hidden, 'intrinsic labels initially fit');
        const afterDOMPaint = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        growing.style.width = '100px';
        await afterDOMPaint();
        check(await chart.whenHTMLTextReady() && stats().hidden === 1 && !neighbour.isConnected,
            'DOM growth reflows overlapping labels without setOption');
        growing.style.width = '30px';
        await afterDOMPaint();
        check(await chart.whenHTMLTextReady() && !stats().hidden && neighbour.isConnected,
            'DOM shrink restores the hidden neighbour');
        chart.setOption({graphic: {elements: [{id: 'growing', renderMode: 'richText'}]}});
        await chart.whenHTMLTextReady();
        check(!growing.isConnected, 'partial graphic renderMode restores fallback');
        chart.setOption({graphic: {elements: [{id: 'growing', renderMode: 'html'}]}});
        check(await chart.whenHTMLTextReady() && growing.isConnected,
            'partial graphic renderMode retains its HTML formatter');

        for (const [enter, leave, stateName] of [
            ['highlight', 'downplay', 'emphasis'], ['select', 'unselect', 'select']
        ]) {
            const normalNodes = [];
            const stateNodes = [];
            const make = nodes => p => {
                const node = document.createElement('span');
                node.style.cssText = 'display:block;width:20px;height:20px';
                nodes[p.dataIndex] = node;
                return node;
            };
            chart.setOption({
                animation: false,
                grid: {left: 100, top: 50, width: 400, height: 200},
                xAxis: {min: 0, max: 100}, yAxis: {min: 0, max: 100},
                series: [{
                    type: 'scatter', selectedMode: 'multiple', data: [[10, 50], [20, 50]],
                    label: {
                        show: true, position: 'inside', renderMode: 'html', htmlFormatter: make(normalNodes),
                        htmlLayout: {avoidOverlap: true, candidates: ['current'], gap: 0}
                    },
                    [stateName]: {label: {show: true, renderMode: 'html', htmlFormatter: make(stateNodes)}}
                }]
            }, true);
            await chart.whenHTMLTextReady();
            chart.dispatchAction({type: enter, seriesIndex: 0, dataIndex: 0});
            check(await chart.whenHTMLTextReady(), stateName + ' label settled before DOM growth');
            stateNodes[0].style.width = '100px';
            await afterDOMPaint();
            check(await chart.whenHTMLTextReady() && stats().hidden === 1 && !normalNodes[1].isConnected,
                stateName + ' DOM growth hides the overlapping neighbour');
            chart.dispatchAction({type: leave, seriesIndex: 0, dataIndex: 0});
            check(await chart.whenHTMLTextReady() && !stats().hidden && normalNodes.every(node => node.isConnected),
                stateName + ' exit restores the normal neighbour');
        }
    }
    finally {
        chart.dispose();
    }
}
