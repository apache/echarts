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

import { createChart } from '../../../core/utHelper';

describe('visualMap continuous handle color', function () {
    it('should update handleThumb fill color in both normal and emphasis states during drag', function () {
        const chart = createChart({width: 400, height: 300});
        try {
            chart.setOption({
                animation: false,
                xAxis: {},
                yAxis: {},
                visualMap: {
                    type: 'continuous',
                    min: 0,
                    max: 100,
                    calculable: true,
                    inRange: {
                        color: ['#0000ff', '#ff0000']
                    }
                },
                series: [{
                    type: 'scatter',
                    data: [[10, 10], [20, 90]]
                }]
            });

            const vmView = (chart as any).getViewOfComponentModel(
                (chart as any).getModel().getComponent('visualMap', 0)
            );
            const handleThumb = vmView._shapes.handleThumbs[1];
            const initialFill = handleThumb.style.fill;

            // Enter emphasis (hovering handle during drag)
            handleThumb.useStates(['emphasis']);
            // Simulate slow drag downward
            vmView._updateInterval(1, -50);
            vmView._updateView();

            expect(handleThumb.style.fill).not.toBe(initialFill);

            // Leave emphasis after drag
            handleThumb.clearStates();
            expect(handleThumb.style.fill).not.toBe(initialFill);
        }
        finally {
            chart.dispose();
        }
    });
});
