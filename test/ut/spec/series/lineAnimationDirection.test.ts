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

import { createChart, getECModel, getViewGroup } from '../../core/utHelper';
import { LineSeriesOption } from '../../../../src/chart/line/LineSeries';
import Symbol from '../../../../src/chart/helper/Symbol';
import Rect, { RectShape } from 'zrender/src/graphic/shape/Rect';


describe('line animationDirection', function () {
    const cases: {
        direction?: LineSeriesOption['animationDirection']
        inverse: boolean
        vertical?: boolean
        revealFromEnd: boolean
    }[] = [
        { inverse: false, revealFromEnd: false },
        { direction: 'auto', inverse: true, revealFromEnd: true },
        { direction: 'right-to-left', inverse: false, revealFromEnd: true },
        { direction: 'left-to-right', inverse: true, revealFromEnd: false },
        { direction: 'right-to-left', inverse: false, vertical: true, revealFromEnd: false }
    ];

    cases.forEach(({ direction, inverse, vertical, revealFromEnd }) => {
        it('reveals ' + (direction || 'by default') + ' with inverse=' + inverse
            + ' and vertical=' + !!vertical, function () {
            const chart = createChart({ width: 500, height: 400 });
            const initialShapes = new Map<Rect, RectShape>();
            const symbolDelays = new Map<Symbol, number>();

            const animateRect = Rect.prototype.animateTo;
            const rectSpy = jest.spyOn(Rect.prototype, 'animateTo').mockImplementation(function (this: Rect, target, config) {
                initialShapes.set(this, { ...this.shape });
                return animateRect.call(this, target, config);
            });
            const animateSymbol = Symbol.prototype.animateTo;
            const symbolSpy = jest.spyOn(Symbol.prototype, 'animateTo').mockImplementation(function (this: Symbol, target, config) {
                symbolDelays.set(this, config.delay);
                return animateSymbol.call(this, target, config);
            });

            try {
                const category = { type: 'category' as const, inverse, data: ['A', 'B', 'C'] };
                chart.setOption({
                    animation: true,
                    animationDuration: 1000,
                    xAxis: vertical ? { type: 'value' } : category,
                    yAxis: vertical ? category : { type: 'value' },
                    series: [{
                        type: 'line',
                        animationDirection: direction,
                        data: [2, 4, 3]
                    }]
                });

                const lineGroup = getViewGroup(chart, 'series', 0).children().find(el => el.getClipPath());
                const clip = lineGroup.getClipPath() as Rect;
                const initial = initialShapes.get(clip);
                expect(initial).toBeDefined();
                if (vertical) {
                    expect(initial.height).toBe(0);
                    expect(initial.y).toBeCloseTo(clip.shape.y + clip.shape.height);
                }
                else {
                    expect(initial.width).toBe(0);
                    expect(initial.x).toBeCloseTo(clip.shape.x + (revealFromEnd ? clip.shape.width : 0));
                }

                const data = getECModel(chart).getSeriesByIndex(0).getData();
                const firstDelay = symbolDelays.get(data.getItemGraphicEl(0) as Symbol);
                const lastDelay = symbolDelays.get(data.getItemGraphicEl(2) as Symbol);
                expect(firstDelay).toBeDefined();
                expect(lastDelay).toBeDefined();
                if (revealFromEnd === inverse) {
                    expect(firstDelay).toBeLessThan(lastDelay);
                }
                else {
                    expect(firstDelay).toBeGreaterThan(lastDelay);
                }
            }
            finally {
                chart.dispose();
                rectSpy.mockRestore();
                symbolSpy.mockRestore();
            }
        });
    });
});
