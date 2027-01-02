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

import { createChart } from '../../core/utHelper';
import { EChartsType } from '../../../../src/echarts';

function makeSampleTreeData() {
    return {
        name: 'flare',
        children: [
            {
                name: 'analytics',
                children: [
                    { name: 'cluster', value: 3938 },
                    { name: 'graph', value: 3812 }
                ]
            },
            {
                name: 'animate',
                children: [
                    { name: 'Easing', value: 17010 },
                    {
                        name: 'interpolate',
                        children: [
                            { name: 'ArrayInterpolator', value: 1983 },
                            { name: 'ColorInterpolator', value: 2047 }
                        ]
                    }
                ]
            },
            {
                name: 'data',
                children: [
                    { name: 'DataField', value: 1759 },
                    { name: 'DataSchema', value: 2165 }
                ]
            }
        ]
    };
}

function getVisibleNodeIndices(tree: any): number[] {
    const indices: number[] = [];
    const realRoot = tree.root.children[0];
    if (!realRoot) {
        return indices;
    }
    function visit(node: any) {
        indices.push(node.dataIndex);
        if (node.isExpand) {
            for (let i = 0; i < node.children.length; i++) {
                visit(node.children[i]);
            }
        }
    }
    visit(realRoot);
    return indices;
}

function getExpectedMainGroupCount(tree: any, edgeShape: 'curve' | 'polyline'): number {
    const indices = getVisibleNodeIndices(tree);
    let edges = 0;
    for (let i = 0; i < indices.length; i++) {
        const node = tree.getNodeByDataIndex(indices[i]);
        const hasEdge = edgeShape === 'curve'
            ? (node.parentNode && node.parentNode !== tree.root)
            : (node.children.length > 0 && node.isExpand);
        if (hasEdge) {
            edges++;
        }
    }
    return indices.length + edges;
}

describe('tree rapid expand/collapse animation', function () {
    let fakeTime = 1000;
    let realDateNow: () => number;
    let realGetTimeDesc: PropertyDescriptor;

    beforeEach(() => {
        fakeTime = 1000;
        realDateNow = Date.now;
        realGetTimeDesc = Object.getOwnPropertyDescriptor(Date.prototype, 'getTime');
        Date.now = () => fakeTime;
        // eslint-disable-next-line no-extend-native
        Object.defineProperty(Date.prototype, 'getTime', {
            configurable: true,
            value: () => fakeTime
        });
    });

    afterEach(() => {
        Date.now = realDateNow;
        if (realGetTimeDesc) {
            // eslint-disable-next-line no-extend-native
            Object.defineProperty(Date.prototype, 'getTime', realGetTimeDesc);
        }
    });

    function stepAnimation(chart: EChartsType, ms: number, step = 20) {
        const zr = chart.getZr();
        const target = fakeTime + ms;
        while (fakeTime < target) {
            fakeTime = Math.min(fakeTime + step, target);
            zr.animation.update(true);
            zr.refreshImmediately();
        }
    }

    function getTreeInternals(chart: EChartsType) {
        const seriesModel = (chart as any).getModel().getSeriesByIndex(0);
        const data = seriesModel.getData();
        const view = (chart as any).getViewOfSeriesModel(seriesModel);
        return {
            seriesModel,
            data,
            tree: data.tree,
            view,
            mainGroup: view._mainGroup
        };
    }

    function assertCleanVisibleState(chart: EChartsType, edgeShape: 'curve' | 'polyline', expectedOpacity = 1) {
        const { data, tree, mainGroup } = getTreeInternals(chart);
        const visibleIndices = getVisibleNodeIndices(tree);
        const expectedCount = getExpectedMainGroupCount(tree, edgeShape);
        expect(mainGroup.children().length).toBe(expectedCount);

        for (let i = 0; i < visibleIndices.length; i++) {
            const idx = visibleIndices[i];
            const node = tree.getNodeByDataIndex(idx);
            const el = data.getItemGraphicEl(idx);
            expect(el).toBeTruthy();
            expect(el.parent).toBe(mainGroup);
            expect(el.silent).toBe(false);
            expect(isNaN(el.x)).toBe(false);
            expect(isNaN(el.y)).toBe(false);

            const symPath = el.getSymbolPath();
            const textContent = symPath.getTextContent();
            expect(textContent).toBeTruthy();
            expect(symPath.style.opacity == null ? 1 : symPath.style.opacity).toBeCloseTo(expectedOpacity, 5);
            expect(textContent.style.opacity == null ? 1 : textContent.style.opacity)
                .toBeCloseTo(expectedOpacity, 5);

            const hasEdge = edgeShape === 'curve'
                ? (node.parentNode && node.parentNode !== tree.root)
                : (node.children.length > 0 && node.isExpand);
            if (hasEdge) {
                expect(el.__edge).toBeTruthy();
                expect(el.__edge.parent).toBe(mainGroup);
                expect(el.__edge.style.opacity == null ? 1 : el.__edge.style.opacity).toBeCloseTo(1, 5);
            }
        }
    }

    it('reuses leaving nodes, labels, and edges when rapidly toggling radial tree root', function () {
        const chart = createChart({ width: 600, height: 600 });
        try {
            chart.setOption({
                series: [{
                    type: 'tree',
                    data: [makeSampleTreeData()],
                    top: '18%',
                    bottom: '14%',
                    layout: 'radial',
                    symbol: 'emptyCircle',
                    symbolSize: 7,
                    initialTreeDepth: 3,
                    expandAndCollapse: true,
                    animationDuration: 550,
                    animationDurationUpdate: 750
                }]
            });

            stepAnimation(chart, 700);
            const init = getTreeInternals(chart);
            const rootNode = init.tree.root.children[0];
            const analyticsNode = rootNode.children[0];
            const originalAnalyticsEl = init.data.getItemGraphicEl(analyticsNode.dataIndex);
            const originalAnalyticsEdge = originalAnalyticsEl.__edge;
            const originalCount = init.mainGroup.children().length;
            expect(originalCount).toBe(23);

            // Collapse root
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: rootNode.dataIndex
            });
            stepAnimation(chart, 200);
            const midX = originalAnalyticsEl.x;
            const midY = originalAnalyticsEl.y;
            expect(Math.hypot(midX, midY)).toBeGreaterThan(20);

            // Rapidly re-expand root while collapse animation is in flight
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: rootNode.dataIndex
            });

            const afterReexpand = getTreeInternals(chart);
            const reusedAnalyticsEl = afterReexpand.data.getItemGraphicEl(analyticsNode.dataIndex);
            expect(reusedAnalyticsEl).toBe(originalAnalyticsEl);
            expect(reusedAnalyticsEl.__edge).toBe(originalAnalyticsEdge);
            expect(afterReexpand.mainGroup.children().length).toBe(originalCount);

            // Step one frame: animation should continue smoothly from mid-flight position
            // (not jump back to root at (0, 0)).
            stepAnimation(chart, 20, 20);
            expect(Math.abs(reusedAnalyticsEl.x - midX)).toBeLessThan(1);
            expect(Math.abs(reusedAnalyticsEl.y - midY)).toBeLessThan(1);

            // Wait past the original collapse duration to ensure leave callbacks do not strip labels or nodes
            stepAnimation(chart, 1000);
            assertCleanVisibleState(chart, 'curve');
        }
        finally {
            chart.dispose();
        }
    });

    it('does not accumulate duplicate elements during repeated rapid clicks on radial root', function () {
        const chart = createChart({ width: 600, height: 600 });
        try {
            chart.setOption({
                series: [{
                    type: 'tree',
                    data: [makeSampleTreeData()],
                    layout: 'radial',
                    initialTreeDepth: 2,
                    expandAndCollapse: true,
                    animationDuration: 550,
                    animationDurationUpdate: 750
                }]
            });

            stepAnimation(chart, 700);
            const init = getTreeInternals(chart);
            const rootNode = init.tree.root.children[0];
            const initialCount = init.mainGroup.children().length;
            expect(initialCount).toBe(19);

            for (let i = 0; i < 10; i++) {
                chart.dispatchAction({
                    type: 'treeExpandAndCollapse',
                    seriesIndex: 0,
                    dataIndex: rootNode.dataIndex
                });
                stepAnimation(chart, 50);
                expect(getTreeInternals(chart).mainGroup.children().length).toBe(initialCount);
            }

            stepAnimation(chart, 1200);
            assertCleanVisibleState(chart, 'curve');
        }
        finally {
            chart.dispose();
        }
    });

    it('preserves custom symbol opacity with non-empty symbol across rapid radial toggle', function () {
        const chart = createChart({ width: 600, height: 600 });
        try {
            chart.setOption({
                series: [{
                    type: 'tree',
                    data: [makeSampleTreeData()],
                    layout: 'radial',
                    symbol: 'circle',
                    symbolSize: 8,
                    itemStyle: { opacity: 0.6 },
                    initialTreeDepth: 2,
                    expandAndCollapse: true,
                    animationDuration: 550,
                    animationDurationUpdate: 750
                }]
            });

            stepAnimation(chart, 700);
            const rootNode = getTreeInternals(chart).tree.root.children[0];

            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: rootNode.dataIndex
            });
            stepAnimation(chart, 350);

            const analyticsNode = rootNode.children[0];
            const midSymbolOpacity = getTreeInternals(chart).view._leavingEls[analyticsNode.dataIndex]
                .getSymbolPath().style.opacity;
            expect(midSymbolOpacity).toBeLessThan(0.6);
            expect(midSymbolOpacity).toBeGreaterThan(0);

            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: rootNode.dataIndex
            });
            // On the first animation frame after re-expand, opacity resumes from mid-flight
            // (updateProps uses setToFinal so synchronous property value is already target 0.6).
            stepAnimation(chart, 20, 20);
            const resumedOpacity = getTreeInternals(chart).data.getItemGraphicEl(analyticsNode.dataIndex)
                .getSymbolPath().style.opacity;
            expect(resumedOpacity).toBeGreaterThanOrEqual(midSymbolOpacity - 1e-5);
            expect(resumedOpacity).toBeLessThan(0.5);

            stepAnimation(chart, 1000);
            assertCleanVisibleState(chart, 'curve', 0.6);
        }
        finally {
            chart.dispose();
        }
    });

    it('handles rapid branch collapse followed by root collapse and re-expand', function () {
        const chart = createChart({ width: 600, height: 600 });
        try {
            chart.setOption({
                series: [{
                    type: 'tree',
                    data: [makeSampleTreeData()],
                    layout: 'radial',
                    initialTreeDepth: 3,
                    expandAndCollapse: true,
                    animationDuration: 550,
                    animationDurationUpdate: 750
                }]
            });

            stepAnimation(chart, 700);
            const rootNode = getTreeInternals(chart).tree.root.children[0];
            const analyticsNode = rootNode.children[0];

            // Collapse branch
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: analyticsNode.dataIndex
            });
            stepAnimation(chart, 100);

            // Collapse root while branch children are still leaving
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: rootNode.dataIndex
            });
            stepAnimation(chart, 100);

            // Re-expand root (branch stays collapsed)
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: rootNode.dataIndex
            });

            stepAnimation(chart, 1200);
            assertCleanVisibleState(chart, 'curve');
        }
        finally {
            chart.dispose();
        }
    });

    it.each(['LR', 'RL', 'TB', 'BT'] as const)(
        'reuses leaving elements smoothly for orthogonal curve tree (%s)',
        function (orient) {
            const chart = createChart({ width: 600, height: 600 });
            try {
                chart.setOption({
                    series: [{
                        type: 'tree',
                        data: [makeSampleTreeData()],
                        layout: 'orthogonal',
                        edgeShape: 'curve',
                        orient,
                        initialTreeDepth: 3,
                        expandAndCollapse: true,
                        animationDuration: 550,
                        animationDurationUpdate: 750
                    }]
                });

                stepAnimation(chart, 700);
                const init = getTreeInternals(chart);
                const rootNode = init.tree.root.children[0];
                const initialCount = init.mainGroup.children().length;

                chart.dispatchAction({
                    type: 'treeExpandAndCollapse',
                    seriesIndex: 0,
                    dataIndex: rootNode.dataIndex
                });
                stepAnimation(chart, 200);

                chart.dispatchAction({
                    type: 'treeExpandAndCollapse',
                    seriesIndex: 0,
                    dataIndex: rootNode.dataIndex
                });
                expect(getTreeInternals(chart).mainGroup.children().length).toBe(initialCount);

                stepAnimation(chart, 1000);
                assertCleanVisibleState(chart, 'curve');
            }
            finally {
                chart.dispose();
            }
        }
    );

    it.each(['LR', 'TB'] as const)(
        'reuses leaving elements and collapses all polyline branches (%s)',
        function (orient) {
            const chart = createChart({ width: 600, height: 600 });
            try {
                chart.setOption({
                    series: [{
                        type: 'tree',
                        data: [makeSampleTreeData()],
                        layout: 'orthogonal',
                        edgeShape: 'polyline',
                        orient,
                        initialTreeDepth: 3,
                        expandAndCollapse: true,
                        animationDuration: 550,
                        animationDurationUpdate: 750
                    }]
                });

                stepAnimation(chart, 700);
                const init = getTreeInternals(chart);
                const rootNode = init.tree.root.children[0];
                const analyticsNode = rootNode.children[0];
                const initialCount = init.mainGroup.children().length;

                const originalAnalyticsLayout = analyticsNode.getLayout();
                const originalChildLayouts = analyticsNode.children.map((c: any) => ({
                    x: c.getLayout().x,
                    y: c.getLayout().y
                }));

                chart.dispatchAction({
                    type: 'treeExpandAndCollapse',
                    seriesIndex: 0,
                    dataIndex: rootNode.dataIndex
                });
                stepAnimation(chart, 200);

                // All child points of analytics polyline should be animating toward root, not frozen
                const leavingAnalyticsEl = getTreeInternals(chart).view._leavingEls[analyticsNode.dataIndex];
                const midChildPoints = leavingAnalyticsEl.__edge.shape.childPoints;
                expect(midChildPoints.length).toBe(originalChildLayouts.length);
                for (let i = 0; i < midChildPoints.length; i++) {
                    const distFromOrig = Math.hypot(
                        midChildPoints[i][0] - originalChildLayouts[i].x,
                        midChildPoints[i][1] - originalChildLayouts[i].y
                    );
                    expect(distFromOrig).toBeGreaterThan(1);
                }

                // Rapidly re-expand root
                chart.dispatchAction({
                    type: 'treeExpandAndCollapse',
                    seriesIndex: 0,
                    dataIndex: rootNode.dataIndex
                });
                const afterReexpand = getTreeInternals(chart);
                expect(afterReexpand.mainGroup.children().length).toBe(initialCount);
                expect(afterReexpand.data.getItemGraphicEl(analyticsNode.dataIndex)).toBe(leavingAnalyticsEl);
                expect(afterReexpand.data.getItemGraphicEl(analyticsNode.dataIndex).getSymbolPath())
                    .toBe(leavingAnalyticsEl.getSymbolPath());
                expect(originalAnalyticsLayout).toBeTruthy();

                stepAnimation(chart, 1000);
                assertCleanVisibleState(chart, 'polyline');
            }
            finally {
                chart.dispose();
            }
        }
    );

    it('clears leaving elements synchronously when animation is disabled', function () {
        const chart = createChart({ width: 600, height: 600 });
        try {
            chart.setOption({
                animation: false,
                series: [{
                    type: 'tree',
                    data: [makeSampleTreeData()],
                    layout: 'radial',
                    initialTreeDepth: 2,
                    expandAndCollapse: true
                }]
            });

            const rootNode = getTreeInternals(chart).tree.root.children[0];
            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: rootNode.dataIndex
            });

            const collapsed = getTreeInternals(chart);
            expect(Object.keys(collapsed.view._leavingEls || {}).length).toBe(0);
            for (let i = 0; i < rootNode.children.length; i++) {
                expect(collapsed.data.getItemGraphicEl(rootNode.children[i].dataIndex)).toBeFalsy();
            }

            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: rootNode.dataIndex
            });
            expect(getTreeInternals(chart).data.getItemGraphicEl(rootNode.children[0].dataIndex)).toBeTruthy();
        }
        finally {
            chart.dispose();
        }
    });

    it('does not reuse leaving elements from a previous tree after setOption replaces data', function () {
        const chart = createChart({ width: 600, height: 600 });
        try {
            chart.setOption({
                series: [{
                    type: 'tree',
                    data: [makeSampleTreeData()],
                    layout: 'radial',
                    initialTreeDepth: 2,
                    expandAndCollapse: true,
                    animationDuration: 550,
                    animationDurationUpdate: 750
                }]
            });

            stepAnimation(chart, 700);
            const init = getTreeInternals(chart);
            const rootNode = init.tree.root.children[0];
            const oldAnalyticsEl = init.data.getItemGraphicEl(rootNode.children[0].dataIndex);

            chart.dispatchAction({
                type: 'treeExpandAndCollapse',
                seriesIndex: 0,
                dataIndex: rootNode.dataIndex
            });
            stepAnimation(chart, 100);

            // Replace data with a brand new tree while old elements are still leaving
            chart.setOption({
                series: [{
                    type: 'tree',
                    data: [{
                        name: 'newRoot',
                        children: [
                            { name: 'childA' },
                            { name: 'childB' }
                        ]
                    }],
                    layout: 'radial',
                    initialTreeDepth: 2,
                    expandAndCollapse: true,
                    animationDuration: 550,
                    animationDurationUpdate: 750
                }]
            });

            const afterReplace = getTreeInternals(chart);
            const newChildIdx = afterReplace.tree.root.children[0].children[0].dataIndex;
            const newChildEl = afterReplace.data.getItemGraphicEl(newChildIdx);
            expect(newChildEl).not.toBe(oldAnalyticsEl);

            stepAnimation(chart, 1200);
            assertCleanVisibleState(chart, 'curve');
        }
        finally {
            chart.dispose();
        }
    });
});
