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

import { createChart, getECModel } from '../../../core/utHelper';
import { EChartsType } from '../../../../../src/echarts';
import ParallelAxisModel from '../../../../../src/coord/parallel/AxisModel';
import ParallelAxisView from '../../../../../src/component/axis/ParallelAxisView';

describe('parallel axisAreaSelect', function () {

    let chart: EChartsType;

    function setupParallelChart() {
        chart.setOption({
            animation: false,
            parallelAxis: [
                { dim: 0, name: 'Axis 0' },
                { dim: 1, name: 'Axis 1' },
                { dim: 2, name: 'Axis 2' }
            ],
            series: [{
                type: 'parallel',
                data: [
                    [10, 20, 30],
                    [20, 40, 50],
                    [30, 60, 70]
                ]
            }]
        });
    }

    function getParallelAxisState(index: number) {
        const axisModel = getECModel(chart).getComponent('parallelAxis', index) as ParallelAxisModel;
        const axisView = (chart as any)._componentsMap[axisModel.__viewId] as ParallelAxisView;
        const covers = (axisView as any)._brushController._covers as unknown[];
        return {
            axisModel,
            axisView,
            covers
        };
    }

    beforeEach(function () {
        chart = createChart({ width: 500, height: 400 });
        setupParallelChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    it('should update activeIntervals and create brush cover on programmatic axisAreaSelect', function () {
        chart.dispatchAction({
            type: 'axisAreaSelect',
            parallelAxisIndex: 0,
            intervals: [[10, 30]]
        });

        const state0 = getParallelAxisState(0);
        expect(state0.axisModel.activeIntervals).toEqual([[10, 30]]);
        expect(state0.covers.length).toBe(1);
    });

    it('should clear activeIntervals and remove brush cover when intervals is empty', function () {
        chart.dispatchAction({
            type: 'axisAreaSelect',
            parallelAxisIndex: 0,
            intervals: [[10, 30]]
        });
        expect(getParallelAxisState(0).covers.length).toBe(1);

        chart.dispatchAction({
            type: 'axisAreaSelect',
            parallelAxisIndex: 0,
            intervals: []
        });

        const state0 = getParallelAxisState(0);
        expect(state0.axisModel.activeIntervals).toEqual([]);
        expect(state0.covers.length).toBe(0);
    });

    it('should clear activeIntervals and brush covers on all axes including axis 0 (Toolbox Brush Clear)', function () {
        chart.dispatchAction({
            type: 'axisAreaSelect',
            parallelAxisIndex: 0,
            intervals: [[10, 30]]
        });
        chart.dispatchAction({
            type: 'axisAreaSelect',
            parallelAxisIndex: 1,
            intervals: [[20, 40]]
        });

        expect(getParallelAxisState(0).covers.length).toBe(1);
        expect(getParallelAxisState(1).covers.length).toBe(1);

        chart.dispatchAction({
            type: 'axisAreaSelect',
            intervals: []
        });

        for (let i = 0; i < 3; i++) {
            const state = getParallelAxisState(i);
            expect(state.axisModel.activeIntervals).toEqual([]);
            expect(state.covers.length).toBe(0);
        }
    });

    it('should clear activeIntervals and covers without throwing when intervals is omitted', function () {
        chart.dispatchAction({
            type: 'axisAreaSelect',
            parallelAxisIndex: 0,
            intervals: [[10, 30]]
        });
        expect(getParallelAxisState(0).covers.length).toBe(1);

        chart.dispatchAction({
            type: 'axisAreaSelect'
        });

        const state0 = getParallelAxisState(0);
        expect(state0.axisModel.activeIntervals).toEqual([]);
        expect(state0.covers.length).toBe(0);
        expect(state0.axisModel.getActiveState(20)).toBe('normal');
    });

    it('should skip re-rendering the originating axis view when dispatched with from: view.uid', function () {
        const state0 = getParallelAxisState(0);
        const refreshSpy = jest.spyOn(state0.axisView, '_refreshBrushController');

        chart.dispatchAction({
            type: 'axisAreaSelect',
            parallelAxisIndex: 0,
            intervals: [[10, 20]],
            from: state0.axisView.uid
        });

        expect(refreshSpy).not.toHaveBeenCalled();
        expect(state0.axisModel.activeIntervals).toEqual([[10, 20]]);
        expect(state0.covers.length).toBe(0);

        refreshSpy.mockRestore();
    });

});
