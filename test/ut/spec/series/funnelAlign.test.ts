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

function getFunnelPoints(chart: EChartsType): number[][][] {
    const data = (chart as any).getModel().getSeriesByIndex(0).getData();
    const result: number[][][] = [];
    for (let i = 0; i < data.count(); i++) {
        result.push(data.getItemLayout(i).points);
    }
    return result;
}

function expectFinitePoints(allPoints: number[][][]): void {
    expect(allPoints.length).toBeGreaterThan(0);
    for (const points of allPoints) {
        expect(points.length).toBe(4);
        for (const pt of points) {
            expect(typeof pt[0]).toBe('number');
            expect(typeof pt[1]).toBe('number');
            expect(Number.isFinite(pt[0])).toBe(true);
            expect(Number.isFinite(pt[1])).toBe(true);
        }
    }
}

describe('funnel_align_orient', function () {
    const sampleData = [
        { value: 60, name: 'Visit' },
        { value: 40, name: 'Inquiry' },
        { value: 20, name: 'Order' }
    ];

    let chart: EChartsType;
    let warnSpy: jest.SpyInstance;

    beforeEach(function () {
        chart = createChart({ width: 400, height: 300 });
        warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(function () {
        warnSpy.mockRestore();
        chart.dispose();
    });

    it('should warn and fallback to center when orient is horizontal and funnelAlign is left', function () {
        const refChart = createChart({ width: 400, height: 300 });
        refChart.setOption({
            animation: false,
            series: [{
                type: 'funnel',
                orient: 'horizontal',
                funnelAlign: 'center',
                data: sampleData
            }]
        });
        const expectedPoints = getFunnelPoints(refChart);
        refChart.dispose();
        expect(warnSpy).not.toHaveBeenCalled();

        chart.setOption({
            animation: false,
            series: [{
                type: 'funnel',
                orient: 'horizontal',
                funnelAlign: 'left',
                data: sampleData
            }]
        });
        const actualPoints = getFunnelPoints(chart);
        expectFinitePoints(actualPoints);
        expect(actualPoints).toEqual(expectedPoints);
        expect(warnSpy).toHaveBeenCalledTimes(1);
    });

    it('should warn and fallback to center when orient is vertical and funnelAlign is top', function () {
        const refChart = createChart({ width: 400, height: 300 });
        refChart.setOption({
            animation: false,
            series: [{
                type: 'funnel',
                orient: 'vertical',
                funnelAlign: 'center',
                data: sampleData
            }]
        });
        const expectedPoints = getFunnelPoints(refChart);
        refChart.dispose();
        expect(warnSpy).not.toHaveBeenCalled();

        chart.setOption({
            animation: false,
            series: [{
                type: 'funnel',
                orient: 'vertical',
                funnelAlign: 'top',
                data: sampleData
            }]
        });
        const actualPoints = getFunnelPoints(chart);
        expectFinitePoints(actualPoints);
        expect(actualPoints).toEqual(expectedPoints);
        expect(warnSpy).toHaveBeenCalledTimes(1);
    });

    it('should support valid funnelAlign values without warning', function () {
        const cases: Array<{
            orient: 'horizontal' | 'vertical';
            aligns: Array<'top' | 'center' | 'bottom' | 'left' | 'right'>;
        }> = [
            { orient: 'horizontal', aligns: ['top', 'center', 'bottom'] },
            { orient: 'vertical', aligns: ['left', 'center', 'right'] }
        ];

        for (const testCase of cases) {
            const seen = new Set<string>();
            for (const align of testCase.aligns) {
                const c = createChart({ width: 400, height: 300 });
                c.setOption({
                    animation: false,
                    series: [{
                        type: 'funnel',
                        orient: testCase.orient,
                        funnelAlign: align,
                        data: sampleData
                    }]
                });
                const points = getFunnelPoints(c);
                c.dispose();
                expectFinitePoints(points);
                const key = JSON.stringify(points);
                expect(seen.has(key)).toBe(false);
                seen.add(key);
            }
            expect(seen.size).toBe(3);
        }

        expect(warnSpy).not.toHaveBeenCalled();
    });
});
