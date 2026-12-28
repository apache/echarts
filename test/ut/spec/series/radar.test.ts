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

import { createChart, getViewGroup } from '../../core/utHelper';
import { EChartsType } from '../../../../src/echarts';

describe('series/radar', function () {

    const radar = {
        indicator: [{ max: 5 }, { max: 5 }, { max: 5 }]
    };
    const data = [{ value: [1, 2, 3] }, { value: [3, 2, 1] }];

    let chart: EChartsType;
    beforeEach(function () {
        chart = createChart();
    });

    afterEach(function () {
        chart.dispose();
    });

    function getDrawnItemCount(): number {
        return getViewGroup(chart, 'series', 0).childCount();
    }

    it('draws the data when the radar component is added later (#22106)', function () {
        chart.setOption({ series: [{ type: 'radar', data }] });
        expect(getDrawnItemCount()).toEqual(0);

        chart.setOption({ radar });
        expect(getDrawnItemCount()).toEqual(2);
    });

    it('draws the data when an invalid radarIndex is corrected (#22106)', function () {
        chart.setOption({ radar, series: [{ type: 'radar', radarIndex: 1, data }] });
        expect(getDrawnItemCount()).toEqual(0);

        chart.setOption({ series: [{ radarIndex: 0 }] });
        expect(getDrawnItemCount()).toEqual(2);
    });

    it('clears and redraws the data when radarIndex becomes invalid and valid again', function () {
        chart.setOption({ radar, series: [{ type: 'radar', data }] });
        expect(getDrawnItemCount()).toEqual(2);

        chart.setOption({ series: [{ radarIndex: 1 }] });
        expect(getDrawnItemCount()).toEqual(0);

        chart.setOption({ series: [{ radarIndex: 0 }] });
        expect(getDrawnItemCount()).toEqual(2);
    });

});
