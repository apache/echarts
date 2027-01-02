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


describe('chord', function () {

    function getEdgeLayouts(chart: any) {
        const edgeData = chart.getModel().getSeriesByIndex(0).getEdgeData();
        const layouts: any[] = [];
        edgeData.each(function (idx: number) {
            layouts.push(edgeData.getItemLayout(idx));
        });
        return layouts;
    }

    it('should not throw when the only link value is negative', function () {
        const chart = createChart();
        try {
            expect(() => chart.setOption({
                animation: false,
                series: {
                    type: 'chord',
                    data: [{ name: 'A' }, { name: 'B' }],
                    links: [{ source: 'A', target: 'B', value: -5 }]
                }
            })).not.toThrow();
            getEdgeLayouts(chart).forEach(layout => expect(layout).toBeTruthy());
        }
        finally {
            chart.dispose();
        }
    });

    it('should treat a negative link value as zero', function () {
        const chart = createChart();
        try {
            expect(() => chart.setOption({
                animation: false,
                series: {
                    type: 'chord',
                    data: [{ name: 'A' }, { name: 'B' }, { name: 'C' }],
                    links: [
                        { source: 'A', target: 'B', value: 10 },
                        { source: 'B', target: 'C', value: -5 }
                    ]
                }
            })).not.toThrow();
            const layouts = getEdgeLayouts(chart);
            expect(layouts[0].sEndAngle).not.toBe(layouts[0].sStartAngle);
            expect(layouts[1].sEndAngle).toBe(layouts[1].sStartAngle);
            expect(layouts[1].tEndAngle).toBe(layouts[1].tStartAngle);
        }
        finally {
            chart.dispose();
        }
    });

});
