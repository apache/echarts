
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

import { EChartsType } from '@/src/echarts.all';
import { createChart, getECModel } from '../../core/utHelper';

describe('treemapRootToNode', function () {
    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('renders a node below leafDepth without first visiting its parents (#21010)', function () {
        chart.setOption({
            series: [{
                type: 'treemap',
                animation: false,
                leafDepth: 1,
                levels: [{}, {color: ['red', 'blue']}],
                data: [{
                    id: 'parent',
                    children: [{
                        id: 'branch',
                        children: [{id: 'leaf', value: 2}]
                    }, {
                        id: 'sibling',
                        value: 3
                    }]
                }]
            }]
        });

        const data = getECModel(chart).getSeriesByIndex(0).getData();
        function isRendered(id: string) {
            const node = data.tree.getNodeById(id);
            return !!data.getItemGraphicEl(node.dataIndex);
        }

        expect(isRendered('parent')).toBe(true);
        expect(isRendered('branch')).toBe(false);

        chart.dispatchAction({type: 'treemapRootToNode', targetNodeId: 'branch'});
        expect(isRendered('leaf')).toBe(true);
        // With descending sort the larger sibling takes the first color.
        const leaf = data.tree.getNodeById('leaf');
        expect(data.getItemVisual(leaf.dataIndex, 'style').fill).toBe('blue');

        chart.dispatchAction({type: 'treemapRootToNode', targetNodeId: 'parent'});
        expect(isRendered('branch')).toBe(true);
        expect(isRendered('sibling')).toBe(true);
    });
});
