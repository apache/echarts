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


import { EChartsType } from '@/src/echarts';
import { createChart } from '../../core/utHelper';


describe('api/converter category axis', function () {

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart({ width: 600, height: 400 });
    });
    afterEach(function () {
        chart.dispose();
    });

    // The plot area is 500 * 300, from [50, 50].
    function setOption(xAxis: object, option?: object) {
        chart.setOption({
            animation: false,
            grid: { left: 50, top: 50, width: 500, height: 300, outerBoundsMode: 'none' },
            xAxis: { type: 'category', data: ['2020', '2021', '2022', '2023', '2024'], ...xAxis },
            yAxis: { min: 0, max: 10 },
            series: [{ type: 'line', data: [1, 2, 3, 4, 5] }],
            ...option
        } as any);
    }

    function toX(x: number | string): number {
        return chart.convertToPixel('grid', [x, 5])[0];
    }

    it('should convert index and name to the same position', function () {
        setOption({});
        expect(toX(0)).toBeCloseTo(100);
        expect(toX(3)).toBeCloseTo(400);
        expect(toX('2023')).toBeCloseTo(400);
        expect(toX(2.6)).toBeCloseTo(400);
        expect(chart.convertToPixel('grid', [3, 5])[1]).toBeCloseTo(200);
    });

    it('should respect inverse and boundaryGap', function () {
        setOption({ inverse: true });
        expect(toX(0)).toBeCloseTo(500);
        expect(toX(4)).toBeCloseTo(100);

        setOption({ inverse: false, boundaryGap: false });
        expect(toX(0)).toBeCloseTo(50);
        expect(toX(4)).toBeCloseTo(550);
    });

    it('should respect dataZoom', function () {
        setOption({}, { dataZoom: [{ type: 'inside', startValue: 1, endValue: 2 }] });
        expect(toX(1)).toBeCloseTo(175);
        expect(toX(2)).toBeCloseTo(425);

        chart.dispatchAction({ type: 'dataZoom', startValue: 3, endValue: 4 });
        expect(toX(3)).toBeCloseTo(175);
    });

    it('should clamp to the zoomed range', function () {
        setOption({}, { dataZoom: [{ type: 'inside', startValue: 1, endValue: 2 }] });
        const coordSys = (chart as any).getModel().getSeriesByIndex(0).coordinateSystem;
        expect(coordSys.dataToPoint([0, 5])[0]).toBeCloseTo(-75);
        expect(coordSys.dataToPoint([0, 5], true)[0]).toBeCloseTo(175);
    });

    it('should round to the category in convertFromPixel', function () {
        setOption({});
        expect(chart.convertFromPixel('grid', [430, 200])[0]).toEqual(3);
    });
});
