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

async function checkHTMLProgressive(ec, root, supported) {
    const chart = ec.init(root, null, {width: 680, height: 380});
    const seen = [];
    const names = () => supported
        ? Array.from(root.querySelectorAll('canvas [data-chunk]'), node => node.textContent)
        : chart.getZr().storage.getDisplayList().filter(el => el.type === 'tspan'
            && /^chunk/.test(el.style.text)).map(el => el.style.text);
    const rows = (length, start = 0) => Array.from({length}, (_, i) => [
        1 + (i + start) % 15, 1 + Math.floor((i + start) / 15)
    ]);
    function option(length, generation) {
        return {
            animation: false,
            xAxis: {min: 0, max: 16}, yAxis: {min: 0, max: 10},
            series: [{
                type: 'scatter', large: false, data: rows(length), progressive: 13,
                progressiveThreshold: 14, progressiveChunkMode: 'mod',
                label: {
                    show: true, renderMode: 'html', position: 'inside',
                    formatter: p => 'chunk' + generation + p.dataIndex,
                    htmlLayout: {avoidOverlap: true, diagnostics: true, gap: 0},
                    htmlFormatter(p) {
                        seen.push(p.dataIndex);
                        const el = document.createElement('span');
                        el.dataset.chunk = generation;
                        el.style.cssText = 'display:block;width:12px;height:10px;overflow:hidden';
                        el.textContent = 'chunk' + generation + p.dataIndex;
                        return el;
                    }
                }
            }]
        };
    }
    function complete(count, generation) {
        const items = names();
        return items.length === count && rows(count).every((_, i) => items.includes('chunk' + generation + i));
    }
    try {
        chart.setOption(option(83, 'a'));
        check(chart.getModel().getSeriesByIndex(0).pipelineContext.progressiveRender
            && (supported ? seen.length === 13 : !seen.length), 'scatter really uses progressive chunks');
        check(await chart.whenHTMLTextReady(5000) && complete(83, 'a'), 'readiness covers the uneven final chunk');
        check(!supported || new Set(seen).size === 83 && seen.length === 83,
            'each progressive HTML factory runs once per row');
        chart.appendData({seriesIndex: 0, data: rows(19, 83)});
        check(await chart.whenHTMLTextReady(5000) && complete(102, 'a'), 'appended labels join the current render');
        chart.resize({width: 630});
        check(await chart.whenHTMLTextReady(5000) && complete(102, 'a'), 'resize rebuilds every chunk once');
        chart.setOption(option(92, 'b'), true);
        const waiting = chart.whenHTMLTextReady(5000);
        chart.setOption(option(35, 'c'), {notMerge: true, silent: true, lazyUpdate: true});
        check(await waiting && complete(35, 'c'), 'silent replacement supersedes an unfinished render');
        chart.clear();
        check(await chart.whenHTMLTextReady() && !names().length, 'clear releases progressive captions');
        chart.setOption(option(101, 'd'));
        const cancelled = chart.whenHTMLTextReady();
        chart.dispose();
        check(!await cancelled, 'dispose cancels a pending progressive wait');
    }
    finally {
        if (!chart.isDisposed()) chart.dispose();
    }
}
