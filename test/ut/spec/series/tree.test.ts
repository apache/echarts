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
import { TreeSeriesOption } from '../../../../src/chart/tree/TreeSeries';
import { DisplayState, ECElement } from '../../../../src/util/types';
import { HOVER_STATE_BLUR, HOVER_STATE_EMPHASIS, HOVER_STATE_NORMAL } from '../../../../src/util/states';

describe('series/tree', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    function setTree(edgeShape: TreeSeriesOption['edgeShape'], focus: TreeSeriesOption['emphasis']['focus']) {
        chart.setOption({
            animation: false,
            series: [{
                type: 'tree',
                edgeShape,
                emphasis: { focus },
                initialTreeDepth: -1,
                data: [{
                    name: 'root',
                    children: [{
                        name: 'a',
                        children: [{
                            name: 'a1',
                            children: [{ name: 'a11' }, { name: 'a12' }]
                        }, {
                            name: 'a2'
                        }]
                    }, {
                        name: 'b',
                        children: [{ name: 'b1' }, { name: 'b2' }]
                    }]
                }]
            }]
        });
    }

    function getSymbolEl(name: string) {
        // @ts-ignore
        const data = chart.getModel().getSeriesByIndex(0).getData();
        return data.getItemGraphicEl(data.indexOfName(name)) as unknown as ECElement & { __edge: ECElement };
    }

    function getEdgeState(name: string): DisplayState {
        return ({
            [HOVER_STATE_NORMAL]: 'normal',
            [HOVER_STATE_BLUR]: 'blur',
            [HOVER_STATE_EMPHASIS]: 'emphasis'
        } as const)[getSymbolEl(name).__edge.hoverState || HOVER_STATE_NORMAL];
    }

    // In the 'polyline' shape, the edge of a node links it to its children.
    it('should not blur the polyline edge of the highlighted node when focusing on descendant (#20136)', function () {
        setTree('polyline', 'descendant');
        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, name: 'a' });
        expect(getEdgeState('a')).toEqual('emphasis');
        expect(getEdgeState('a1')).toEqual('normal');
        expect(getEdgeState('root')).toEqual('blur');
        expect(getEdgeState('b')).toEqual('blur');

        chart.dispatchAction({ type: 'downplay', seriesIndex: 0, name: 'a' });
        ['root', 'a', 'a1', 'b'].forEach(function (name) {
            expect(getEdgeState(name)).toEqual('normal');
        });
    });

    it('should not blur the polyline edge when hovering a node highlighted by an action (#20136)', function () {
        setTree('polyline', 'descendant');
        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, name: 'a' });
        chart.getZr().trigger('mouseover', { target: getSymbolEl('a') });
        // Mouse emphasis is skipped on an element highlighted by an action, so the node returns to normal.
        expect(getSymbolEl('a').hoverState).toEqual(HOVER_STATE_NORMAL);
        expect(getEdgeState('a')).toEqual('normal');
        expect(getEdgeState('a1')).toEqual('normal');
        expect(getEdgeState('root')).toEqual('blur');
        expect(getEdgeState('b')).toEqual('blur');
    });

    it('should blur the polyline edge of the highlighted node when focusing on self', function () {
        setTree('polyline', 'self');
        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, name: 'a' });
        ['root', 'a', 'a1', 'b'].forEach(function (name) {
            expect(getEdgeState(name)).toEqual('blur');
        });
    });

    // In the 'curve' shape, the edge of a node links it to its parent.
    it('should blur the curve edge of the highlighted node when focusing on descendant', function () {
        setTree('curve', 'descendant');
        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, name: 'a' });
        expect(getEdgeState('a')).toEqual('blur');
        expect(getEdgeState('a1')).toEqual('normal');
        expect(getEdgeState('a2')).toEqual('normal');
        expect(getEdgeState('b')).toEqual('blur');
    });

});
