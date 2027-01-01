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

import { createChart, getECModel } from '../../core/utHelper';
import Tree, { TreeNode } from '../../../../src/data/Tree';
import TreeSeriesModel, { TreeSeriesNodeItemOption } from '../../../../src/chart/tree/TreeSeries';
import { EChartsType } from '../../../../src/echarts.all';


function makeTreeData() {
    return [{
        name: 'root',
        children: [{
            name: 'childA',
            children: [{ name: 'leaf1' }]
        }, {
            name: 'childB',
            children: [{ name: 'leaf2' }]
        }]
    }];
}

function makeTreeDataWithLabel() {
    const data = makeTreeData();
    (data[0] as TreeSeriesNodeItemOption).label = { color: '#123456' };
    return data;
}

function getTreeSeries(chart: EChartsType, seriesIndex: number = 0): TreeSeriesModel {
    return getECModel(chart).getSeriesByIndex(seriesIndex) as TreeSeriesModel;
}

function findNode(tree: Tree, name: string): TreeNode {
    let found: TreeNode;
    tree.eachNode('preorder', function (node) {
        if (node.name === name) {
            found = node;
        }
    });
    return found;
}

function isDrawn(node: TreeNode): boolean {
    const layout = node.getLayout();
    return !!layout && !isNaN(layout.x) && !isNaN(layout.y);
}


describe('tree preserve expand state on merge setOption', function () {

    it('should preserve collapse state after merge setOption without data change', function () {
        const chart = createChart({ width: 400, height: 300 });

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'tree',
                    initialTreeDepth: 2,
                    data: makeTreeData()
                }]
            });

            let series = getTreeSeries(chart);
            let childA = findNode(series.getData().tree, 'childA');
            expect(childA.isExpand).toBe(true);

            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: childA.dataIndex
            });

            series = getTreeSeries(chart);
            childA = findNode(series.getData().tree, 'childA');
            expect(childA.isExpand).toBe(false);

            chart.setOption({ series: [{ zoom: 1.5 }] });

            series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(false);
            expect(findNode(series.getData().tree, 'childB').isExpand).toBe(true);
            expect(isDrawn(findNode(series.getData().tree, 'leaf1'))).toBe(false);

            chart.setOption({ series: [{ label: { fontSize: 16 } }] });

            series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(false);
            expect(findNode(series.getData().tree, 'childB').isExpand).toBe(true);
            expect(isDrawn(findNode(series.getData().tree, 'leaf1'))).toBe(false);
        }
        finally {
            chart.dispose();
        }
    });

    it('should preserve expanded state of initially collapsed node after merge setOption', function () {
        const chart = createChart({ width: 400, height: 300 });

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'tree',
                    initialTreeDepth: 1,
                    data: makeTreeData()
                }]
            });

            let series = getTreeSeries(chart);
            let childA = findNode(series.getData().tree, 'childA');
            expect(childA.isExpand).toBe(false);

            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: childA.dataIndex
            });

            series = getTreeSeries(chart);
            childA = findNode(series.getData().tree, 'childA');
            expect(childA.isExpand).toBe(true);

            chart.setOption({ series: [{ zoom: 2 }] });

            series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(true);
            expect(isDrawn(findNode(series.getData().tree, 'leaf1'))).toBe(true);
        }
        finally {
            chart.dispose();
        }
    });

    it('should preserve expand state when initialTreeDepth is provided unchanged', function () {
        const chart = createChart({ width: 400, height: 300 });

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'tree',
                    initialTreeDepth: 2,
                    data: makeTreeData()
                }]
            });

            let series = getTreeSeries(chart);
            const childA = findNode(series.getData().tree, 'childA');
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: childA.dataIndex
            });
            series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(false);

            chart.setOption({ series: [{ initialTreeDepth: 2 }] });

            series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(false);
        }
        finally {
            chart.dispose();
        }
    });

    it('should recompute expand state when initialTreeDepth is changed', function () {
        const chart = createChart({ width: 400, height: 300 });

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'tree',
                    initialTreeDepth: 2,
                    data: makeTreeData()
                }]
            });

            let series = getTreeSeries(chart);
            const childA = findNode(series.getData().tree, 'childA');
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: childA.dataIndex
            });
            series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(false);

            chart.setOption({ series: [{ initialTreeDepth: 3 }] });

            series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(true);
        }
        finally {
            chart.dispose();
        }
    });

    it('should preserve expand state when full option is re-applied with unchanged data', function () {
        const chart = createChart({ width: 400, height: 300 });

        try {
            const data = makeTreeDataWithLabel();
            const seriesItem = {
                type: 'tree' as const,
                initialTreeDepth: 2,
                expandAndCollapse: true,
                data,
                zoom: 1
            };
            const option = {
                animation: false,
                series: [seriesItem]
            };

            chart.setOption(option);

            let series = getTreeSeries(chart);
            const childA = findNode(series.getData().tree, 'childA');
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: childA.dataIndex
            });

            // Issue reproduction 1: a new series object with the same data reference.
            chart.setOption({
                animation: false,
                series: [{
                    type: 'tree',
                    initialTreeDepth: 2,
                    expandAndCollapse: true,
                    data,
                    zoom: 1.2
                }]
            });
            series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(false);
            expect(isDrawn(findNode(series.getData().tree, 'leaf1'))).toBe(false);

            // Issue reproduction 2: the same series object is mutated in place.
            seriesItem.zoom = 1.5;
            chart.setOption(option);
            series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(false);
            expect(findNode(series.getData().tree, 'childB').isExpand).toBe(true);
            expect(isDrawn(findNode(series.getData().tree, 'leaf1'))).toBe(false);
            expect(
                findNode(series.getData().tree, 'root')
                    .getModel<TreeSeriesNodeItemOption>().get(['label', 'color'])
            ).toBe('#123456');

            // Equivalent freshly allocated data (including data-item label defaults)
            // should also be treated as unchanged.
            chart.setOption({
                animation: false,
                series: [{
                    type: 'tree',
                    initialTreeDepth: 2,
                    expandAndCollapse: true,
                    data: makeTreeDataWithLabel(),
                    zoom: 1.7
                }]
            });
            series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(false);
            expect(isDrawn(findNode(series.getData().tree, 'leaf1'))).toBe(false);
        }
        finally {
            chart.dispose();
        }
    });

    it('should recompute expand state when expandAndCollapse is explicitly changed', function () {
        const chart = createChart({ width: 400, height: 300 });

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'tree',
                    initialTreeDepth: 1,
                    data: makeTreeData()
                }]
            });

            let series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(false);

            chart.setOption({ series: [{ expandAndCollapse: false }] });

            series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(true);
        }
        finally {
            chart.dispose();
        }
    });

    it('should recompute expand state when new data is provided', function () {
        const chart = createChart({ width: 400, height: 300 });

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'tree',
                    initialTreeDepth: 2,
                    data: makeTreeData()
                }]
            });

            let series = getTreeSeries(chart);
            const childA = findNode(series.getData().tree, 'childA');
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: childA.dataIndex
            });
            series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(false);

            chart.setOption({
                series: [{
                    data: [{
                        name: 'root',
                        children: [{
                            name: 'childA',
                            children: [{ name: 'leaf1', value: 99 }]
                        }, {
                            name: 'childB',
                            children: [{ name: 'leaf2' }]
                        }]
                    }]
                }]
            });

            series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(true);
            expect(findNode(series.getData().tree, 'leaf1').getValue()).toBe(99);
        }
        finally {
            chart.dispose();
        }
    });

    it('should recompute expand state when setOption is called with notMerge', function () {
        const chart = createChart({ width: 400, height: 300 });

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'tree',
                    initialTreeDepth: 2,
                    data: makeTreeData()
                }]
            });

            let series = getTreeSeries(chart);
            const childA = findNode(series.getData().tree, 'childA');
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: childA.dataIndex
            });
            series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(false);

            chart.setOption({
                animation: false,
                series: [{
                    type: 'tree',
                    initialTreeDepth: 2,
                    zoom: 2,
                    data: makeTreeData()
                }]
            }, true);

            series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(true);
        }
        finally {
            chart.dispose();
        }
    });

    it('should preserve expanded state of node initially collapsed via item.collapsed', function () {
        const chart = createChart({ width: 400, height: 300 });

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'tree',
                    initialTreeDepth: 2,
                    data: [{
                        name: 'root',
                        children: [{
                            name: 'childA',
                            collapsed: true,
                            children: [{ name: 'leaf1' }]
                        }, {
                            name: 'childB',
                            children: [{ name: 'leaf2' }]
                        }]
                    }]
                }]
            });

            let series = getTreeSeries(chart);
            let childA = findNode(series.getData().tree, 'childA');
            expect(childA.isExpand).toBe(false);

            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: childA.dataIndex
            });

            series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(true);

            chart.setOption({ series: [{ zoom: 1.5 }] });

            series = getTreeSeries(chart);
            childA = findNode(series.getData().tree, 'childA');
            expect(childA.isExpand).toBe(true);
            expect(isDrawn(findNode(series.getData().tree, 'leaf1'))).toBe(true);
            expect(series.getDataParams(childA.dataIndex).collapsed).toBe(false);
        }
        finally {
            chart.dispose();
        }
    });

    it('should preserve nested collapse state beneath a collapsed ancestor', function () {
        const chart = createChart({ width: 400, height: 300 });

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'tree',
                    initialTreeDepth: 4,
                    data: [{
                        name: 'root',
                        children: [{
                            name: 'childA',
                            children: [{
                                name: 'grandChild',
                                children: [{ name: 'deepLeaf' }]
                            }]
                        }]
                    }]
                }]
            });

            let series = getTreeSeries(chart);
            let grandChild = findNode(series.getData().tree, 'grandChild');
            let childA = findNode(series.getData().tree, 'childA');

            // Collapse descendant first, then its parent
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: grandChild.dataIndex
            });
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: childA.dataIndex
            });

            chart.setOption({ series: [{ zoom: 1.5, label: { fontSize: 14 } }] });

            series = getTreeSeries(chart);
            childA = findNode(series.getData().tree, 'childA');
            grandChild = findNode(series.getData().tree, 'grandChild');
            expect(childA.isExpand).toBe(false);
            expect(grandChild.isExpand).toBe(false);

            // Re-expanding parent should keep nested descendant collapsed
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: childA.dataIndex
            });

            series = getTreeSeries(chart);
            expect(findNode(series.getData().tree, 'childA').isExpand).toBe(true);
            expect(findNode(series.getData().tree, 'grandChild').isExpand).toBe(false);
            expect(isDrawn(findNode(series.getData().tree, 'grandChild'))).toBe(true);
            expect(isDrawn(findNode(series.getData().tree, 'deepLeaf'))).toBe(false);
        }
        finally {
            chart.dispose();
        }
    });

    it('should preserve leaves itemModel and collapsed dataParams after merge setOption', function () {
        const chart = createChart({ width: 400, height: 300 });

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'tree',
                    initialTreeDepth: 2,
                    label: { color: '#111111' },
                    leaves: { label: { color: '#ff0000' } },
                    data: makeTreeData()
                }]
            });

            let series = getTreeSeries(chart);
            let childA = findNode(series.getData().tree, 'childA');
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: childA.dataIndex
            });

            chart.setOption({ series: [{ zoom: 1.25 }] });

            series = getTreeSeries(chart);
            childA = findNode(series.getData().tree, 'childA');
            const childB = findNode(series.getData().tree, 'childB');
            expect(series.getDataParams(childA.dataIndex).collapsed).toBe(true);
            expect(series.getDataParams(childB.dataIndex).collapsed).toBe(false);
            expect(childA.getModel<TreeSeriesNodeItemOption>().get(['label', 'color'])).toBe('#ff0000');
            expect(childB.getModel<TreeSeriesNodeItemOption>().get(['label', 'color'])).toBe('#111111');
        }
        finally {
            chart.dispose();
        }
    });

    it('should preserve expand state accurately with duplicate node names and across layouts', function () {
        const chart = createChart({ width: 400, height: 300 });

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'tree',
                    initialTreeDepth: 2,
                    edgeShape: 'polyline',
                    data: [{
                        name: 'root',
                        children: [{
                            name: 'dup',
                            children: [{ name: 'leafA' }]
                        }, {
                            name: 'dup',
                            children: [{ name: 'leafB' }]
                        }]
                    }]
                }]
            });

            let series = getTreeSeries(chart);
            const firstDup = series.getData().tree.root.children[0].children[0];
            const secondDup = series.getData().tree.root.children[0].children[1];

            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: firstDup.dataIndex
            });

            chart.setOption({ series: [{ zoom: 1.5, orient: 'TB' }] });

            series = getTreeSeries(chart);
            const newFirstDup = series.getData().tree.root.children[0].children[0];
            const newSecondDup = series.getData().tree.root.children[0].children[1];
            expect(newFirstDup.isExpand).toBe(false);
            expect(newSecondDup.isExpand).toBe(true);
            expect(isDrawn(findNode(series.getData().tree, 'leafA'))).toBe(false);
            expect(isDrawn(findNode(series.getData().tree, 'leafB'))).toBe(true);

            // Switch to radial layout with curve edgeShape and verify state still preserved
            chart.setOption({ series: [{ layout: 'radial', edgeShape: 'curve' }] });
            series = getTreeSeries(chart);
            expect(series.getData().tree.root.children[0].children[0].isExpand).toBe(false);
            expect(series.getData().tree.root.children[0].children[1].isExpand).toBe(true);
            expect(isDrawn(findNode(series.getData().tree, 'leafA'))).toBe(false);
            expect(isDrawn(findNode(series.getData().tree, 'leafB'))).toBe(true);
        }
        finally {
            chart.dispose();
        }
    });

    it('should preserve expand state on sibling tree series and unrelated component updates', function () {
        const chart = createChart({ width: 500, height: 300 });

        try {
            chart.setOption({
                animation: false,
                legend: { data: ['tree0', 'tree1'] },
                series: [{
                    id: 'tree0',
                    name: 'tree0',
                    type: 'tree',
                    initialTreeDepth: 2,
                    data: makeTreeData()
                }, {
                    id: 'tree1',
                    name: 'tree1',
                    type: 'tree',
                    initialTreeDepth: 2,
                    data: makeTreeData()
                }]
            });

            const tree0ChildA = findNode(getTreeSeries(chart, 0).getData().tree, 'childA');
            const tree1ChildB = findNode(getTreeSeries(chart, 1).getData().tree, 'childB');

            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: tree0ChildA.dataIndex
            });
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 1,
                dataIndex: tree1ChildB.dataIndex
            });

            // Unrelated legend update triggers mergeOption({}) on dependent series
            chart.setOption({ legend: { top: 10 } });
            expect(findNode(getTreeSeries(chart, 0).getData().tree, 'childA').isExpand).toBe(false);
            expect(findNode(getTreeSeries(chart, 1).getData().tree, 'childB').isExpand).toBe(false);

            // Change initialTreeDepth on tree0 only; tree1 should stay preserved
            chart.setOption({
                series: [
                    { id: 'tree0', initialTreeDepth: 3 },
                    { id: 'tree1', zoom: 1.4 }
                ]
            });
            expect(findNode(getTreeSeries(chart, 0).getData().tree, 'childA').isExpand).toBe(true);
            expect(findNode(getTreeSeries(chart, 1).getData().tree, 'childB').isExpand).toBe(false);
        }
        finally {
            chart.dispose();
        }
    });

    it('should recompute expand state when initialTreeDepth is explicitly set to undefined or -1', function () {
        const chart = createChart({ width: 400, height: 300 });

        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'tree',
                    initialTreeDepth: 1,
                    data: makeTreeData()
                }]
            });

            expect(findNode(getTreeSeries(chart).getData().tree, 'childA').isExpand).toBe(false);

            // Explicitly passing initialTreeDepth: undefined should expand all nodes
            chart.setOption({ series: [{ initialTreeDepth: undefined }] });
            expect(findNode(getTreeSeries(chart).getData().tree, 'childA').isExpand).toBe(true);

            // Collapse childA, then explicitly pass initialTreeDepth: -1 to expand all
            const childA = findNode(getTreeSeries(chart).getData().tree, 'childA');
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: childA.dataIndex
            });
            expect(findNode(getTreeSeries(chart).getData().tree, 'childA').isExpand).toBe(false);

            chart.setOption({ series: [{ initialTreeDepth: -1 }] });
            expect(findNode(getTreeSeries(chart).getData().tree, 'childA').isExpand).toBe(true);
        }
        finally {
            chart.dispose();
        }
    });

    it('should reset expand state on toolbox restore action', function () {
        const chart = createChart({ width: 400, height: 300 });

        try {
            chart.setOption({
                animation: false,
                toolbox: { feature: { restore: {} } },
                series: [{
                    type: 'tree',
                    initialTreeDepth: 2,
                    data: makeTreeData()
                }]
            });

            const childA = findNode(getTreeSeries(chart).getData().tree, 'childA');
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: childA.dataIndex
            });
            expect(findNode(getTreeSeries(chart).getData().tree, 'childA').isExpand).toBe(false);

            chart.dispatchAction({ type: 'restore' });
            expect(findNode(getTreeSeries(chart).getData().tree, 'childA').isExpand).toBe(true);
        }
        finally {
            chart.dispose();
        }
    });

});
