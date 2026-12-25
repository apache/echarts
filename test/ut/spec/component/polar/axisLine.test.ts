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

import { createChart, getViewGroup } from '../../../core/utHelper';
import { EChartsType } from '../../../../../src/echarts';
import { EChartsOption } from '../../../../../src/export/option';
import Element from 'zrender/src/Element';
import Path from 'zrender/src/graphic/Path';
import * as graphic from '../../../../../src/util/graphic';

const originalMergePath = graphic.mergePath;

describe('polar_axisLine', function () {

    let chart: EChartsType;

    beforeEach(function () {
        chart = createChart({width: 400, height: 400});
    });

    afterEach(function () {
        chart.dispose();
    });

    type ArcShape = {startAngle: number, endAngle: number};

    function collectPaths(group: Element, out: Path[]): Path[] {
        group.traverse(function (el) {
            if (el instanceof Path) {
                out.push(el);
            }
        });
        return out;
    }

    function sweptOf(path: Path): number {
        if (path.type === 'circle') {
            return 360;
        }
        const shape = path.shape as ArcShape;
        return Math.round(Math.abs(shape.endAngle - shape.startAngle) / Math.PI * 180);
    }

    function isCircleOrArc(path: Path): boolean {
        return path.type === 'circle' || path.type === 'arc';
    }

    // The swept angle in degree of the axis line of angleAxis and of each split line of radiusAxis.
    // A full circle is represented as 360.
    function setOptionAndGetSweptAngles(option: EChartsOption): {axisLine: number, splitLines: number[]} {
        // Split lines are merged into one path, so collect them before they are merged.
        const splitLines: number[] = [];
        const mergePathSpy = jest.spyOn(graphic, 'mergePath').mockImplementation(function (paths, opts) {
            (paths as Path[]).forEach(function (path) {
                isCircleOrArc(path) && splitLines.push(sweptOf(path));
            });
            return originalMergePath(paths, opts);
        });
        chart.setOption(option);
        mergePathSpy.mockRestore();

        const axisLine = collectPaths(getViewGroup(chart, 'angleAxis'), []).filter(isCircleOrArc)[0];
        return {axisLine: sweptOf(axisLine), splitLines: splitLines};
    }

    function makeOption(angleAxis: EChartsOption['angleAxis']): EChartsOption {
        return {
            animation: false,
            polar: {},
            angleAxis: angleAxis,
            radiusAxis: {min: 0, max: 10, splitLine: {show: true}},
            series: [{type: 'bar', coordinateSystem: 'polar', data: [1, 2, 3, 4]}]
        };
    }

    const categories = ['a', 'b', 'c', 'd'];

    it('category angleAxis with boundaryGap: true is a full circle', function () {
        const result = setOptionAndGetSweptAngles(makeOption({type: 'category', data: categories, boundaryGap: true}));
        expect(result.axisLine).toEqual(360);
        expect(result.splitLines.length).toBeGreaterThan(0);
        result.splitLines.forEach(swept => expect(swept).toEqual(360));
    });

    // The extent of the axis is shrunk by one band in this case, to avoid the last category
    // overlapping the first one. But the axis line should not be shrunk. See #20697.
    it('category angleAxis with boundaryGap: false is a full circle', function () {
        const result = setOptionAndGetSweptAngles(makeOption({type: 'category', data: categories, boundaryGap: false}));
        expect(result.axisLine).toEqual(360);
        expect(result.splitLines.length).toBeGreaterThan(0);
        result.splitLines.forEach(swept => expect(swept).toEqual(360));
    });

    it('category angleAxis with boundaryGap: false respects startAngle and endAngle', function () {
        const result = setOptionAndGetSweptAngles(makeOption({
            type: 'category', data: categories, boundaryGap: false, startAngle: 180, endAngle: 0
        }));
        expect(result.axisLine).toEqual(180);
        expect(result.splitLines.length).toBeGreaterThan(0);
        result.splitLines.forEach(swept => expect(swept).toEqual(180));
    });

    it('value angleAxis respects startAngle and endAngle', function () {
        const result = setOptionAndGetSweptAngles(makeOption({type: 'value', startAngle: 180, endAngle: 0}));
        expect(result.axisLine).toEqual(180);
        expect(result.splitLines.length).toBeGreaterThan(0);
        result.splitLines.forEach(swept => expect(swept).toEqual(180));
    });

});
