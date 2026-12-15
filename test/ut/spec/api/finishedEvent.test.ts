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

import { EChartsType } from '../../../../src/echarts';
import { createChart } from '../../core/utHelper';

describe('api/finishedEvent', function () {

    let chart: EChartsType;
    let events: string[];

    beforeEach(function () {
        // Fake `Date` so that animation progress only depends on `runFrames`.
        jest.useFakeTimers('modern');
        chart = createChart();
        events = [];
        chart.on('rendered', function () {
            events.push('rendered');
        });
        chart.on('finished', function () {
            events.push('finished');
        });
        chart.on('updated', function () {
            events.push('updated');
        });
    });

    afterEach(function () {
        chart.dispose();
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    // Perform what zrender does in each animation frame.
    function runFrames(count: number): void {
        const animation = chart.getZr().animation;
        for (let i = 0; i < count; i++) {
            jest.advanceTimersByTime(16);
            animation.update();
        }
    }

    function count(eventName: string): number {
        return events.filter(name => name === eventName).length;
    }

    function makeOption(animation: boolean, data?: number[]) {
        return {
            animation: animation,
            animationDuration: 100,
            animationDurationUpdate: 100,
            legend: {},
            xAxis: {type: 'category', data: ['a', 'b', 'c']},
            yAxis: {},
            series: [{name: 's', type: 'bar', data: data || [1, 2, 3]}]
        };
    }

    it('should trigger finished on setOption with lazyUpdate', function () {
        chart.setOption(makeOption(false), {lazyUpdate: true});
        expect(events).toEqual([]);

        runFrames(10);
        // The same as a setOption without lazyUpdate.
        expect(events).toEqual(['rendered', 'finished', 'updated']);
    });

    it('should trigger finished on setOption with lazyUpdate and silent', function () {
        chart.setOption(makeOption(false), {lazyUpdate: true, silent: true});
        runFrames(10);
        expect(events).toEqual(['rendered', 'finished']);
    });

    it('should trigger finished once on multiple lazyUpdate setOption in one frame', function () {
        chart.setOption(makeOption(false, [1, 2, 3]), {lazyUpdate: true});
        chart.setOption(makeOption(false, [4, 5, 6]), {lazyUpdate: true});
        chart.setOption(makeOption(false, [7, 8, 9]), {lazyUpdate: true});
        runFrames(10);

        expect(events).toEqual(['rendered', 'finished', 'updated']);
        expect((chart.getOption() as any).series[0].data).toEqual([7, 8, 9]);
    });

    it('should trigger finished on setOption after a pending lazyUpdate', function () {
        chart.setOption(makeOption(false, [1, 2, 3]), {lazyUpdate: true});
        chart.setOption(makeOption(false, [4, 5, 6]));
        expect(events).toEqual(['rendered', 'finished', 'updated']);

        runFrames(10);
        expect(events).toEqual(['rendered', 'finished', 'updated']);
    });

    it('should trigger finished after the animation of a lazyUpdate setOption', function () {
        const animationFinishedWhenTriggered: boolean[] = [];
        chart.on('finished', function () {
            animationFinishedWhenTriggered.push(chart.getZr().animation.isFinished());
        });

        chart.setOption(makeOption(true), {lazyUpdate: true});
        runFrames(1);
        expect(count('finished')).toEqual(0);

        runFrames(30);
        expect(count('finished')).toEqual(1);
        expect(animationFinishedWhenTriggered).toEqual([true]);
        expect(events[events.length - 1]).toEqual('finished');
    });

    it('should trigger finished after progressive rendering of a lazyUpdate setOption', function () {
        const data = [];
        for (let i = 0; i < 1000; i++) {
            data.push([i, i]);
        }
        chart.setOption({
            animation: false,
            xAxis: {},
            yAxis: {},
            series: [{
                type: 'scatter',
                data: data,
                progressive: 100,
                progressiveThreshold: 200
            }]
        }, {lazyUpdate: true});

        // Only the first chunk is rendered in the frame of the lazy update.
        runFrames(1);
        expect(count('rendered')).toBeGreaterThan(0);
        expect(count('finished')).toEqual(0);

        runFrames(10);
        expect(count('finished')).toEqual(1);
        expect(events[events.length - 1]).toEqual('finished');
    });

    it('should trigger finished on dispatchAction after a pending lazyUpdate', function () {
        chart.setOption(makeOption(false), {lazyUpdate: true});
        chart.dispatchAction({type: 'legendToggleSelect', name: 's'});
        runFrames(10);

        expect(count('finished')).toEqual(1);
        expect(events[events.length - 1]).toEqual('finished');
    });

    it('should trigger finished on resize after a pending lazyUpdate', function () {
        chart.setOption(makeOption(false), {lazyUpdate: true});
        chart.resize();
        runFrames(10);

        expect(count('finished')).toEqual(1);
        expect(events[events.length - 1]).toEqual('finished');
    });

    it('should allow setOption in the finished handler of a lazyUpdate setOption', function () {
        let first = true;
        chart.on('finished', function () {
            if (first) {
                first = false;
                chart.setOption(makeOption(false, [4, 5, 6]));
            }
        });

        chart.setOption(makeOption(false, [1, 2, 3]), {lazyUpdate: true});
        runFrames(10);

        expect((chart.getOption() as any).series[0].data).toEqual([4, 5, 6]);
        expect(count('finished')).toEqual(2);
    });

    it('should behave like a normal setOption when a normal setOption follows a pending lazyUpdate', function () {
        const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
        let first = true;
        chart.on('finished', function () {
            if (first) {
                first = false;
                // Rejected, the same as in the finished handler of a normal setOption,
                // because `finished` is triggered within the flush of that setOption.
                chart.setOption(makeOption(false, [7, 8, 9]));
            }
        });

        chart.setOption(makeOption(false, [1, 2, 3]), {lazyUpdate: true});
        chart.setOption(makeOption(false, [4, 5, 6]));
        runFrames(10);

        expect(events).toEqual(['rendered', 'finished', 'updated']);
        expect((chart.getOption() as any).series[0].data).toEqual([4, 5, 6]);
        expect(errorSpy).toHaveBeenCalledTimes(1);
    });

    it('should accept setOption right after a rendered handler throws in the frame of a lazyUpdate', function () {
        let first = true;
        chart.on('rendered', function () {
            if (first) {
                first = false;
                throw new Error('rendered handler error');
            }
        });

        chart.setOption(makeOption(false, [1, 2, 3]), {lazyUpdate: true});
        expect(function () {
            runFrames(1);
        }).toThrow('rendered handler error');

        chart.setOption(makeOption(false, [4, 5, 6]));
        expect((chart.getOption() as any).series[0].data).toEqual([4, 5, 6]);
    });
});
