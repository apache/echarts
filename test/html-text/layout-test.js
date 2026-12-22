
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
async function checkHTMLLayout(ec, root, supported) {
    const chart = ec.init(root);
    const policy = {avoidOverlap: true, diagnostics: true, candidates: ['current'], gap: 3};
    const label = {
        show: true, position: 'top', width: 70, height: 22, renderMode: 'html',
        htmlFormatter: p => {
            const node = document.createElement('button');
            node.textContent = p.name;
            return node;
        },
        htmlLayout: policy,
        htmlPriority: p => p.dataIndex
    };
    try {
        chart.setOption({
            animation: false, xAxis: {max: 10}, yAxis: {max: 10},
            series: [{type: 'scatter', label, data: [
                {name: 'minor', value: [5, 5]}, {name: 'major', value: [5, 5]}
            ]}]
        });
        await chart.whenHTMLTextReady();
        if (!supported) {
            check(!root.querySelector('canvas button'), 'plain layout fallback');
            return;
        }
        const stats = chart.getHTMLLabelLayout();
        check(stats.hidden === 1 && stats.diagnostics.placements[0].dataIndex === 1
            && root.querySelector('canvas button').textContent === 'major', 'higher priority wins');
        chart.setOption({series: [{label: {htmlLayout: {candidates: ['current', 'bottom']}}}]});
        await chart.whenHTMLTextReady();
        const moved = chart.getHTMLLabelLayout();
        check(moved.moved === 1 && !moved.hidden && root.querySelectorAll('canvas button').length === 2,
            'a displaced label returns on the opposite side');
        const before = moved.diagnostics.placements[1].placed.y;
        chart.updateLabelLayout();
        check(chart.getHTMLLabelLayout().diagnostics.placements[1].placed.y === before, 'no layout drift');
        chart.setOption({series: [{label: {htmlLayout: {avoidOverlap: false}}}]});
        const reset = chart.getHTMLLabelLayout();
        check(!reset.moved && !reset.hidden, 'disabling placement restores both labels');
    }
    finally {
        chart.dispose();
    }
}
