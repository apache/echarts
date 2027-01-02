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

// Run through setOption alone, without any gallery hooks or post-layout rewrites.
async function checkHTMLSeries(echarts, root, supported) {
    const chart = echarts.init(root);
    const received = new Map();
    function check(ok, message) {
        if (!ok) {
            throw new Error('HTML series: ' + message);
        }
    }
    function label(kind) {
        return {
            show: true,
            renderMode: 'html',
            formatter: () => kind,
            htmlFormatter(params) {
                const values = received.get(kind) || [];
                received.set(kind, values);
                values.push(params);
                const el = document.createElement('span');
                el.dataset.seriesTest = kind;
                el.textContent = kind;
                return el;
            }
        };
    }
    async function render(option, kinds) {
        received.clear();
        chart.setOption({animation: false, ...option}, true);
        check(await chart.whenHTMLTextReady(), kinds + ' not ready');
        if (!supported) {
            check(!received.size && !root.querySelector('[data-series-test]'), kinds + ' fallback');
            return;
        }
        for (const kind of kinds) {
            check(received.has(kind), kind + ' factory');
            check(root.querySelector('canvas [data-series-test="' + kind + '"]'), kind + ' mounting');
        }
    }
    const nodes = [{name: 'A', x: 0, y: 0}, {name: 'B', x: 100, y: 100}];
    const links = [{source: 'A', target: 'B', value: 23}];
    try {
        await render({
            series: [{
                type: 'graph', layout: 'none', data: nodes, links,
                label: {show: false}, edgeLabel: label('relationship')
            }]
        }, ['relationship']);
        if (supported) {
            const p = received.get('relationship')[0];
            check(p.dataType === 'edge' && p.value === 23 && p.data.source === 'A', 'graph edge data');
        }

        await render({
            series: [{
                type: 'sankey', data: nodes, links,
                label: label('node'), edgeLabel: label('flow')
            }]
        }, ['node', 'flow']);
        if (supported) {
            check(received.get('node').some(p => p.name === 'B' && p.dataType === 'node'), 'Sankey nodes');
            check(received.get('flow')[0].dataType === 'edge', 'Sankey edge');
        }

        await render({
            xAxis: {type: 'category', data: ['A', 'B']}, yAxis: {max: 100},
            series: [{
                type: 'bar', data: [50, 70],
                markLine: {label: label('threshold'), data: [{name: 'Goal', yAxis: 60}]},
                markPoint: {label: label('point'), data: [{type: 'max'}]},
                markArea: {label: label('area'), data: [[{yAxis: 20}, {yAxis: 40}]]}
            }]
        }, ['threshold', 'point', 'area']);
        if (supported) {
            const p = received.get('threshold')[0];
            check(p.componentType === 'markLine' && p.name === 'Goal', 'markLine data');
        }

        await render({
            radar: {indicator: ['A', 'B', 'C'].map(name => ({name, max: 100}))},
            series: [{type: 'radar', label: label('radar'), data: [[60, 70, 80]]}]
        }, ['radar']);
        if (supported) {
            check(received.get('radar').some(p => p.indicatorName === 'B'
                && p.dimensionIndex === 1 && p.dimensionValue === 70), 'radar indicator');
        }

        const data = [{name: 'Parent', children: [{name: 'Left', value: 12}, {name: 'Right', value: 8}]}];
        await render({
            series: [{type: 'treemap', animation: false, data, label: label('leaf'), upperLabel: label('branch')}]
        }, ['leaf', 'branch']);
        if (supported) {
            check(received.get('leaf').some(p => p.availableWidth > 0 && p.availableHeight > 0
                && p.labelRole === 'label'), 'treemap content dimensions');
            check(received.get('branch').some(p => p.labelRole === 'upperLabel'), 'treemap header');
        }
        await render({series: [{type: 'sunburst', data, label: label('sector')}]}, ['sector']);
        if (supported) {
            check(received.get('sector').some(p => p.name === 'Right' && p.value === 8), 'sunburst node');
        }
        await render({
            singleAxis: {type: 'time'},
            series: [{
                type: 'themeRiver', label: label('river'),
                data: [['2026-01-01', 10, 'A'], ['2026-01-02', 15, 'A']]
            }]
        }, ['river']);

        await render({
            xAxis: {type: 'category', data: ['A', 'B']}, yAxis: {max: 100},
            series: [
                {type: 'boxplot', data: [[10, 20, 30, 40, 50]], label: label('box')},
                {type: 'candlestick', data: [[40, 60, 30, 70]], label: label('candle')}
            ]
        }, ['box', 'candle']);
        await render({
            parallelAxis: [{dim: 0, max: 100}, {dim: 1, max: 100}],
            series: [{type: 'parallel', label: label('parallel'), data: [[35, 60]]}]
        }, ['parallel']);

        await render({
            series: [{type: 'chord', data: nodes, links, edgeLabel: label('ribbon')}]
        }, ['ribbon']);
        if (supported) {
            check(received.get('ribbon')[0].dataType === 'edge', 'chord edge');
        }
        await render({
            xAxis: {min: 0, max: 100}, yAxis: {min: 0, max: 100},
            series: [{
                type: 'lines', polyline: true, coordinateSystem: 'cartesian2d',
                data: [{coords: [[20, 30], [40, 50], [80, 90]]}],
                label: {...label('route'), position: 'middle'}
            }]
        }, ['route']);

        echarts.registerMap('html-label-test', {
            type: 'FeatureCollection',
            features: [{
                type: 'Feature', properties: {name: 'Zone'},
                geometry: {type: 'Polygon', coordinates: [[[0, 0], [4, 0], [4, 4], [0, 4], [0, 0]]]}
            }]
        });
        for (const showLegendSymbol of [false, true]) {
            await render({
                legend: {},
                series: [{
                    type: 'map', name: 'Locations', map: 'html-label-test', showLegendSymbol,
                    label: label('region'), data: [{name: 'Zone', value: 7}]
                }]
            }, ['region']);
            if (supported) {
                check(received.get('region')[0].name === 'Zone', 'map region data');
            }
        }
    }
    finally {
        chart.dispose();
    }
}
