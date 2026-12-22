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

async function checkHTMLZoomToolbox(ec, root, supported) {
    const chart = ec.init(root, null, {renderer: 'canvas'});
    const find = key => root.querySelector('canvas [data-zoom-test="' + key + '"]');
    const texts = () => chart.getZr().storage.getDisplayList()
        .filter(el => el.type === 'tspan').map(el => el.style.text);
    const icon = () => chart.getViewOfComponentModel(chart.getModel().getComponent('toolbox'))
        .group.children().find(el => el.getTextContent());
    let calls = 0;
    function factory(p, previous) {
        calls++;
        const node = previous || document.createElement('span');
        node.dataset.zoomTest = p.featureName || p.handleIndex;
        node.dataset.component = p.componentIndex;
        node.dataset.value = p.iconName || p.value;
        node.textContent = p.text;
        node.style.cssText = 'display:block;width:84px;height:24px;pointer-events:none';
        return node;
    }
    const html = {renderMode: 'html', htmlFormatter: factory};
    try {
        chart.setOption({
            animation: false,
            xAxis: {min: 0, max: 100},
            yAxis: {},
            series: [{type: 'line', data: [[0, 1], [50, 2], [100, 3]]}],
            toolbox: {textStyle: html, feature: {restore: {title: 'Reset'}}},
            dataZoom: [{
                type: 'slider', start: 20, end: 80, textStyle: html,
                handleLabel: {show: true}, labelFormatter: value => 'Range ' + value
            }]
        });
        check(await chart.whenHTMLTextReady(), 'slider labels settled');
        function checkRange(start, end) {
            check([start, end].every((value, i) => supported
                ? find(i)?.textContent === 'Range ' + value && find(i).dataset.component === '0'
                    && +find(i).dataset.value === value
                : texts().includes('Range ' + value)), 'slider endpoints preserve formatted text and raw values');
        }
        checkRange(20, 80);
        chart.dispatchAction({type: 'dataZoom', start: 30, end: 70});
        check(await chart.whenHTMLTextReady(), 'slider zoom settled');
        checkRange(30, 70);
        check(!find('restore'), 'toolbox caption hidden before hover');
        icon().trigger('mouseover');
        check(await chart.whenHTMLTextReady(), 'toolbox caption settled');
        const caption = find('restore');
        check(supported
            ? caption?.textContent === 'Reset' && caption.dataset.value === 'restore' && caption.dataset.component === '0'
            : texts().includes('Reset'), 'toolbox hover displays feature title');
        icon().trigger('mouseout');
        check(await chart.whenHTMLTextReady() && !find('restore'), 'toolbox caption removed on mouseout');
        icon().trigger('mouseover');
        check(await chart.whenHTMLTextReady() && find('restore') === caption, 'toolbox reuses caption on hover');
        icon().trigger('mouseout');
        chart.setOption({dataZoom: [{handleLabel: {show: false}}]});
        check(await chart.whenHTMLTextReady() && !find(0) && !find(1), 'slider hides labels outside emphasis');
        const handle = chart.getZr().storage.getDisplayList().find(el => el.draggable && el.onmouseover);
        handle.onmouseover();
        check(await chart.whenHTMLTextReady(), 'slider hover settled');
        checkRange(30, 70);
        handle.onmouseout();
        check(await chart.whenHTMLTextReady() && !find(0) && !find(1), 'slider removes labels on mouseout');
        const before = calls;
        chart.setOption({dataZoom: [{showDetail: false}], toolbox: {showTitle: false}});
        icon().trigger('mouseover');
        check(await chart.whenHTMLTextReady() && !root.querySelector('[data-zoom-test]') && calls === before,
            'disabled slider details and toolbox captions skip HTML');
        check(supported || calls === 0, 'unsupported renderer never invokes zoom or toolbox DOM factories');
    }
    finally {
        chart.dispose();
    }
}
