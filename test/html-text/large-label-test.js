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

async function checkHTMLLargeLabels(ec, root, supported) {
    // In fallback mode the preceding tests can all finish in microtasks.
    // Let the browser start rendering before timing the first progressive chart.
    await new Promise(resolve => requestAnimationFrame(resolve));
    const chart = ec.init(root, null, {renderer: 'canvas'});
    const list = () => chart.getZr().storage.getDisplayList();
    const nodes = () => Array.from(root.querySelectorAll('canvas [data-large-item]'));
    const indices = () => (supported
        ? nodes().map(n => Number(n.dataset.largeItem))
        : list().filter(el => el.type === 'tspan' && /^item-/.test(el.style.text))
            .map(el => Number(el.style.text.slice(5)))
    ).sort((a, b) => a - b);
    const seen = new Map();
    const label = {
        show: true, renderMode: 'html',
        formatter: p => 'item-' + p.dataIndex,
        htmlFormatter(p, previous) {
            seen.set(p.dataIndex, p);
            const node = previous || document.createElement('span');
            node.dataset.largeItem = String(p.dataIndex);
            node.textContent = String(p.value);
            node.style.cssText = 'display:block;width:42px;height:20px';
            return node;
        }
    };
    const seq = [1, 2, 3, 4, 5, 6, 7];
    function option(type, progressive) {
        const data = seq.map(i => type === 'scatter' ? [i, i]
            : type === 'bar' ? i
            : type === 'candlestick' ? [i + 1, i + 2, i, i + 3]
            : {coords: [[i, 1], [i, 5]], value: i});
        return {
            animation: false,
            xAxis: type === 'bar' || type === 'candlestick'
                ? {type: 'category', data: seq.map(String), show: false}
                : {type: 'value', min: 0, max: 8, show: false},
            yAxis: {min: 0, max: 12, show: false},
            series: {
                type, data, coordinateSystem: 'cartesian2d',
                large: true, largeThreshold: 1, progressive, progressiveThreshold: 1, label
            }
        };
    }
    try {
        for (const type of ['scatter', 'bar', 'candlestick', 'lines']) {
            for (const step of [0, 2]) {
                seen.clear();
                chart.setOption(option(type, step), {notMerge: true});
                const name = type + (step ? ' large progressive' : ' large');
                const start = performance.now();
                const ready = await chart.whenHTMLTextReady();
                check(ready, name + ' ready' + (ready ? '' : ' after ' + Math.round(performance.now() - start)
                    + 'ms, ' + indices().length + '/' + seq.length + ' labels, ' + document.visibilityState));
                const pipeline = chart.getModel().getSeriesByIndex(0).pipelineContext;
                check(pipeline.large && !!pipeline.progressiveRender === !!step
                    && (!step || list().some(el => el.incremental))
                    && !list().some(el => el.type === 'html-text' && el.incremental),
                    name + ' keeps batch paths and independently redrawable text');
                check(indices().join() === '0,1,2,3,4,5,6', name + ' covers each raw item once');
                const p = seen.get(4);
                const data = chart.getModel().getSeriesByIndex(0).getDataParams(4);
                check(supported ? p && p.seriesType === type && String(p.value) === String(data.value)
                    && JSON.stringify(p.encode) === JSON.stringify(data.encode)
                    : !seen.size, name + ' keeps value and encode or skips unsupported factories');
            }
        }

        chart.setOption({
            animation: false,
            singleAxis: {type: 'value', min: 0, max: 8},
            series: {
                ...option('scatter', 2).series, coordinateSystem: 'singleAxis', data: seq
            }
        }, {notMerge: true});
        check(await chart.whenHTMLTextReady() && indices().join() === '0,1,2,3,4,5,6',
            'singleAxis retains both screen coordinates for every large scatter point');

        const route = option('lines', 2);
        route.series.polyline = true;
        route.series.label = {...label, position: 'middle'};
        route.series.data = seq.map(i => ({value: i, coords: [[i, 1], [i, 2], [i, 9]]}));
        chart.setOption(route, {notMerge: true});
        check(await chart.whenHTMLTextReady() && indices().length === 7, 'large polyline covers all chunks');
        const first = list().find(el => el.getTextContent()?.style.text === 'item-0');
        const middle = chart.convertToPixel({seriesIndex: 0}, [1, 5]);
        check(first && Math.abs(first.shape.x - middle[0]) < 1 && Math.abs(first.shape.y - middle[1]) < 1,
            'large polyline measures the halfway point by length');

        const zoom = option('scatter', 2);
        zoom.dataZoom = {type: 'inside', xAxisIndex: 0, startValue: 3, endValue: 6};
        chart.setOption(zoom, {notMerge: true});
        check(await chart.whenHTMLTextReady() && indices().join() === '2,3,4,5',
            'dataZoom preserves original raw indices in large series');
        chart.dispatchAction({type: 'dataZoom', startValue: 4, endValue: 7});
        check(await chart.whenHTMLTextReady() && indices().join() === '3,4,5,6',
            'large labels track dataZoom and release filtered items');

        const opt = option('scatter', 2);
        opt.xAxis.min = 2.5;
        opt.xAxis.max = 9;
        opt.series.label = {...label, htmlMaxLabels: 3};
        opt.series.data[3] = {value: [4, 4], label: {show: false}};
        chart.setOption(opt, {notMerge: true});
        check(await chart.whenHTMLTextReady() && indices().join() === '2,4,5',
            'one limit across chunks ignores clipped and hidden labels');
        const keep = nodes().find(n => n.dataset.largeItem === '4');
        chart.resize({width: chart.getWidth() - 12});
        check(await chart.whenHTMLTextReady() && indices().join() === '2,4,5'
            && (!supported || keep === nodes().find(n => n.dataset.largeItem === '4')),
            'resize preserves large label identity');
        chart.setOption({xAxis: {min: 4.5}, series: {label: {htmlMaxLabels: 2}}});
        check(await chart.whenHTMLTextReady() && indices().join() === '4,5',
            'large labels follow the visible region and a changed limit');
        chart.setOption({series: {label: {htmlMaxLabels: 0}}});
        check(await chart.whenHTMLTextReady() && !indices().length, 'zero limit removes all large labels');
        chart.setOption({series: {label: {renderMode: 'richText', htmlMaxLabels: 4}}});
        check(await chart.whenHTMLTextReady() && !indices().length, 'plain large series stay batched without labels');
    }
    finally {
        chart.dispose();
    }
}
