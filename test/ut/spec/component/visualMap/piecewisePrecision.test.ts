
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
import PiecewiseModel, { PiecewiseVisualMapOption } from '../../../../../src/component/visualMap/PiecewiseModel';


describe('visualMap_piecewise_label_precision', function () {
    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    function getLabels(visualMapOption: PiecewiseVisualMapOption): string[] {
        chart.setOption({
            xAxis: {},
            yAxis: {},
            series: [{type: 'scatter', data: [[1, 1]]}],
            visualMap: {type: 'piecewise', ...visualMapOption}
        });
        const visualMapModel = getECModel(chart).getComponent('visualMap') as PiecewiseModel;
        return visualMapModel.getPieceList().map(piece => piece.text);
    }

    it('should keep the decimals of min when the step is an integer', function () {
        expect(getLabels({min: 36.5, max: 41.5})).toEqual([
            '36.5 - 37.5', '37.5 - 38.5', '38.5 - 39.5', '39.5 - 40.5', '40.5 - 41.5'
        ]);
    });

    it('should keep the decimals of min when it has more than the step', function () {
        expect(getLabels({min: -0.25, max: 0.75, splitNumber: 2})).toEqual([
            '-0.25 - 0.25', '0.25 - 0.75'
        ]);
    });

    it('should keep the decimals of min in the open pieces', function () {
        expect(getLabels({min: 0.5, max: 2.5, splitNumber: 2, minOpen: true, maxOpen: true})).toEqual([
            '< 0.5', '0.5 - 1.5', '1.5 - 2.5', '> 2.5'
        ]);
    });

    it('should not show more than 5 decimals by default', function () {
        expect(getLabels({min: 0.1234567, max: 2.1234567, splitNumber: 2})).toEqual([
            '0.12346 - 1.12346', '1.12346 - 2.12346'
        ]);
    });

    it('should not add decimals that are not needed', function () {
        expect(getLabels({min: 0, max: 10, splitNumber: 2})).toEqual(['0 - 5', '5 - 10']);
        expect(getLabels({min: 0, max: 1, splitNumber: 2})).toEqual(['0.0 - 0.5', '0.5 - 1.0']);
    });

    it('should ignore the floating-point error of min', function () {
        expect(getLabels({min: 0.1 + 0.2, max: 1.3})).toEqual([
            '0.3 - 0.5', '0.5 - 0.7', '0.7 - 0.9', '0.9 - 1.1', '1.1 - 1.3'
        ]);
    });

    it('should respect a larger precision', function () {
        expect(getLabels({min: 0.5, max: 2.5, splitNumber: 2, precision: 3})).toEqual([
            '0.500 - 1.500', '1.500 - 2.500'
        ]);
    });
});
