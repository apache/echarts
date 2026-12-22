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

async function checkHTMLAxisLayout(ec, root, supported) {
    const chart = ec.init(root, null, {renderer: 'canvas'});
    const data = Array.from({length: 10}, (_, i) => String(i));
    const axis = (type = 'xAxis') => chart.getModel().getComponent(type).axis;
    const bottom = () => {
        const rect = chart.getModel().getComponent('grid').coordinateSystem.getRect();
        return chart.getHeight() - rect.y - rect.height;
    };
    const calls = [];
    let width = 175;
    let height = 54;
    function factory(p) {
        calls.push([p.axisDim, p.value, p.text, p.index].join('/'));
        const node = document.createElement('div');
        node.style.cssText = 'width:' + width + 'px;height:' + height + 'px';
        node.textContent = p.text;
        return node;
    }
    const html = {renderMode: 'html', htmlFormatter: factory};
    try {
        chart.setOption({
            animation: false,
            grid: {left: 20, top: 20, right: 20, bottom: 0, containLabel: true},
            xAxis: {type: 'category', data, axisLabel: {...html, margin: 8, formatter: 'C{value}'}},
            yAxis: {axisLabel: {show: false}},
            series: [{type: 'bar', data: data.map(Number)}]
        });
        check(await chart.whenHTMLTextReady(), 'HTML grid layout settled');
        const count = axis().getViewLabels().length;
        if (supported) {
            check(count > 0 && count < data.length && bottom() >= 62,
                'category interval and containLabel use HTML width and height');
            check(new Set(calls).size === calls.length && calls.includes('x/0/C0/0'),
                'sampling, grid estimates and drawing share factories with identical arguments');
        }
        else {
            check(count === data.length && bottom() < 50, 'unsupported grid retains text metrics');
        }

        width = 70;
        chart.setOption({xAxis: {axisLabel: {rotate: 0}}});
        check(await chart.whenHTMLTextReady()
            && (!supported || axis().getViewLabels().filter(label => !label.tick.offInterval).length === data.length / 2),
            'medium-width HTML labels skip alternating ticks');
        width = 20;
        height = 18;
        chart.setOption({xAxis: {axisLabel: {rotate: 0}}});
        check(await chart.whenHTMLTextReady() && axis().getViewLabels().length === data.length && bottom() < 50,
            'a new layout remeasures the same HTML factory');
        width = 94;
        chart.setOption({xAxis: {axisLabel: {rotate: 90}}});
        check(await chart.whenHTMLTextReady() && (supported ? bottom() >= 102 : bottom() < 60),
            'rotated HTML labels reserve space along the rotated dimension');

        calls.length = 0;
        height = 64;
        chart.setOption({
            animation: false, grid: {bottom: 0, outerBoundsMode: 'same', outerBoundsContain: 'all'},
            xAxis: {type: 'category', data, axisLabel: {show: false},
                name: 'Units', nameLocation: 'middle', nameTextStyle: html},
            yAxis: {}, series: [{type: 'bar', data: data.map(Number)}]
        }, true);
        check(await chart.whenHTMLTextReady()
            && (supported ? bottom() >= 64 && calls.length === 1 : bottom() < 64),
            'outer bounds include the HTML axis name and reuse its estimated node');

        height = 18;
        chart.setOption({
            animation: false, polar: {radius: '50%'}, radiusAxis: {},
            angleAxis: {type: 'category', data, axisLabel: html},
            series: [{type: 'bar', coordinateSystem: 'polar', data: data.map(Number)}]
        }, true);
        check(await chart.whenHTMLTextReady()
            && (supported ? axis('angleAxis').getViewLabels().length < data.length
                : axis('angleAxis').getViewLabels().length === data.length),
            'polar intervals account for wide, short HTML along the circle');
        chart.setOption({angleAxis: {axisLabel: {htmlFormatter: () => null}}});
        check(await chart.whenHTMLTextReady() && axis('angleAxis').getViewLabels().length === data.length,
            'unavailable HTML reverts to ordinary angle-axis intervals');
        check(supported || calls.length === 0, 'unsupported axis layouts skip HTML factories');
    }
    finally {
        chart.dispose();
    }
}
