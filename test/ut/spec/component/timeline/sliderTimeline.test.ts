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

/* global jest */

import { EChartsType } from '@/src/echarts';
import TimelineModel, { TimelineOption } from '@/src/component/timeline/TimelineModel';
import SliderTimelineView from '@/src/component/timeline/SliderTimelineView';
import { createChart, getECModel } from '../../../core/utHelper';
import { EChartsOption } from '@/src/export/option';
import Displayable from 'zrender/src/graphic/Displayable';

function getTimelineModel(chart: EChartsType): TimelineModel {
    return getECModel(chart).getComponent('timeline', 0) as TimelineModel;
}

function getTimelineView(chart: EChartsType): SliderTimelineView {
    const timelineModel = getTimelineModel(chart);
    return (chart as any)._componentsViews.find(
        (view: any) => view.__model === timelineModel
    ) as SliderTimelineView;
}

function getControlButtonCenter(el: Displayable): [number, number] {
    const rect = el.getBoundingRect().clone();
    el.updateTransform();
    if (el.transform) {
        rect.applyTransform(el.transform);
    }
    return [rect.x + rect.width / 2, rect.y + rect.height / 2];
}

function getControlBtn(chart: EChartsType, key: 'play' | 'prev' | 'next'): Displayable {
    const view = getTimelineView(chart);
    const controlBtns = (view as any)._controlBtns;
    return controlBtns && controlBtns[key] && controlBtns[key].el;
}

function createTimelineOption(timelineOverrides?: TimelineOption): EChartsOption {
    return {
        baseOption: {
            timeline: Object.assign({
                axisType: 'category' as const,
                autoPlay: true,
                playInterval: 100,
                data: ['2020', '2021', '2022', '2023']
            }, timelineOverrides),
            xAxis: { type: 'category', data: ['A', 'B'] },
            yAxis: { type: 'value' },
            series: [{ type: 'bar' }]
        },
        options: [
            { series: [{ data: [10, 20] }] },
            { series: [{ data: [20, 30] }] },
            { series: [{ data: [30, 40] }] },
            { series: [{ data: [40, 50] }] }
        ]
    };
}

describe('SliderTimelineView playback control buttons', function () {
    let chart: EChartsType;

    beforeEach(function () {
        jest.useFakeTimers();
        chart = createChart({
            width: 600,
            height: 400
        });
    });

    afterEach(function () {
        chart.dispose();
        jest.useRealTimers();
    });

    it('should stop playback when a timeline tick occurs between mousedown and mouseup (#15610)', function () {
        chart.setOption(createTimelineOption());
        const zr = chart.getZr();
        zr.flush();

        const timelineModel = getTimelineModel(chart);
        expect(timelineModel.getPlayState()).toBe(true);
        expect(timelineModel.getCurrentIndex()).toBe(0);

        const playBtn = getControlBtn(chart, 'play');
        expect(playBtn).toBeTruthy();

        const [x, y] = getControlButtonCenter(playBtn);
        const zrEvent = { zrX: x, zrY: y, which: 1 };

        // User presses mouse button down on pause button
        zr.handler.dispatch('mousedown', zrEvent);
        expect((zr.handler as any)._downEl).toBe(playBtn);

        // Before mouseup, playInterval elapses and timeline advances to next tick
        jest.advanceTimersByTime(100);
        zr.flush();
        expect(timelineModel.getCurrentIndex()).toBe(1);

        // User releases mouse button and browser dispatches click
        zr.handler.dispatch('mouseup', zrEvent);
        zr.handler.dispatch('click', zrEvent);

        // Playback MUST stop
        expect(timelineModel.getPlayState()).toBe(false);

        // Advancing time further should NOT advance timeline
        const stoppedIndex = timelineModel.getCurrentIndex();
        jest.advanceTimersByTime(500);
        expect(timelineModel.getCurrentIndex()).toBe(stoppedIndex);
    });

    it('should stop playback when multiple timeline ticks occur between mousedown and mouseup', function () {
        chart.setOption(createTimelineOption({ playInterval: 50 }));
        const zr = chart.getZr();
        zr.flush();

        const timelineModel = getTimelineModel(chart);
        const playBtn = getControlBtn(chart, 'play');
        const [x, y] = getControlButtonCenter(playBtn);
        const zrEvent = { zrX: x, zrY: y, which: 1 };

        zr.handler.dispatch('mousedown', zrEvent);

        // Simulate 3 ticks firing before mouseup
        for (let i = 0; i < 3; i++) {
            jest.advanceTimersByTime(50);
            zr.flush();
        }
        expect(timelineModel.getCurrentIndex()).toBe(3);

        zr.handler.dispatch('mouseup', zrEvent);
        zr.handler.dispatch('click', zrEvent);

        expect(timelineModel.getPlayState()).toBe(false);

        jest.advanceTimersByTime(300);
        expect(timelineModel.getCurrentIndex()).toBe(3);
    });

    it('should not toggle playback when pointer moves away from play/stop button before mouseup', function () {
        chart.setOption(createTimelineOption());
        const zr = chart.getZr();
        zr.flush();

        const timelineModel = getTimelineModel(chart);
        const playBtn = getControlBtn(chart, 'play');
        const [x, y] = getControlButtonCenter(playBtn);

        zr.handler.dispatch('mousedown', { zrX: x, zrY: y, which: 1 });

        jest.advanceTimersByTime(100);
        zr.flush();
        expect(timelineModel.getCurrentIndex()).toBe(1);

        // Release pointer away from the button
        const awayEvent = { zrX: 5, zrY: 5, which: 1 };
        zr.handler.dispatch('mouseup', awayEvent);
        zr.handler.dispatch('click', awayEvent);

        // Playback should continue unaffected
        expect(timelineModel.getPlayState()).toBe(true);
        jest.advanceTimersByTime(100);
        expect(timelineModel.getCurrentIndex()).toBe(2);
    });

    it('should switch icon and restart/clear timers cleanly on play -> pause -> play', function () {
        chart.setOption(createTimelineOption({ autoPlay: false, playInterval: 100 }));
        const zr = chart.getZr();
        zr.flush();

        const timelineModel = getTimelineModel(chart);
        expect(timelineModel.getPlayState()).toBe(false);

        const initialPlayBtn = getControlBtn(chart, 'play');
        const [x, y] = getControlButtonCenter(initialPlayBtn);
        const clickAt = () => {
            const ev = { zrX: x, zrY: y, which: 1 };
            zr.handler.dispatch('mousedown', ev);
            zr.handler.dispatch('mouseup', ev);
            zr.handler.dispatch('click', ev);
            zr.flush();
        };

        // Start playback (playIcon -> stopIcon)
        clickAt();
        expect(timelineModel.getPlayState()).toBe(true);
        const stopBtn = getControlBtn(chart, 'play');
        expect(stopBtn).not.toBe(initialPlayBtn);

        // Advance one tick; stopBtn should be reused
        jest.advanceTimersByTime(100);
        zr.flush();
        expect(timelineModel.getCurrentIndex()).toBe(1);
        expect(getControlBtn(chart, 'play')).toBe(stopBtn);

        // Pause playback (stopIcon -> playIcon)
        clickAt();
        expect(timelineModel.getPlayState()).toBe(false);
        const pausedPlayBtn = getControlBtn(chart, 'play');
        expect(pausedPlayBtn).not.toBe(stopBtn);

        jest.advanceTimersByTime(300);
        expect(timelineModel.getCurrentIndex()).toBe(1);

        // Resume playback again
        clickAt();
        expect(timelineModel.getPlayState()).toBe(true);
        jest.advanceTimersByTime(100);
        expect(timelineModel.getCurrentIndex()).toBe(2);
    });

    it('should keep prevBtn and nextBtn clickable across a tick during playback', function () {
        chart.setOption(createTimelineOption({ playInterval: 100 }));
        const zr = chart.getZr();
        zr.flush();

        const timelineModel = getTimelineModel(chart);
        expect(timelineModel.getCurrentIndex()).toBe(0);

        const nextBtn = getControlBtn(chart, 'next');
        const [nx, ny] = getControlButtonCenter(nextBtn);
        const nextEvent = { zrX: nx, zrY: ny, which: 1 };

        // Press down on nextBtn, let 1 tick happen (0 -> 1), then release -> should advance (1 -> 2)
        zr.handler.dispatch('mousedown', nextEvent);
        jest.advanceTimersByTime(100);
        zr.flush();
        expect(timelineModel.getCurrentIndex()).toBe(1);

        zr.handler.dispatch('mouseup', nextEvent);
        zr.handler.dispatch('click', nextEvent);
        zr.flush();
        expect(timelineModel.getCurrentIndex()).toBe(2);

        // Press down on prevBtn, let 1 tick happen (2 -> 3), then release -> should go back (3 -> 2)
        const prevBtn = getControlBtn(chart, 'prev');
        const [px, py] = getControlButtonCenter(prevBtn);
        const prevEvent = { zrX: px, zrY: py, which: 1 };

        zr.handler.dispatch('mousedown', prevEvent);
        jest.advanceTimersByTime(100);
        zr.flush();
        expect(timelineModel.getCurrentIndex()).toBe(3);

        zr.handler.dispatch('mouseup', prevEvent);
        zr.handler.dispatch('click', prevEvent);
        zr.flush();
        expect(timelineModel.getCurrentIndex()).toBe(2);
    });

    it('should update control buttons accurately on setOption and resize', function () {
        chart.setOption(createTimelineOption({ autoPlay: false }));
        const zr = chart.getZr();
        zr.flush();

        const playBtnLeft = getControlBtn(chart, 'play');
        const [leftX] = getControlButtonCenter(playBtnLeft);

        // Move controlPosition from left to right
        chart.setOption<EChartsOption>({
            baseOption: {
                timeline: {
                    controlStyle: {
                        position: 'right',
                        color: '#ff0000'
                    }
                }
            }
        });
        zr.flush();

        const playBtnRight = getControlBtn(chart, 'play');
        const [rightX] = getControlButtonCenter(playBtnRight);
        expect(rightX).toBeGreaterThan(leftX);
        expect(playBtnRight.style.fill).toBe('#ff0000');

        // Hide play button
        chart.setOption<EChartsOption>({
            baseOption: {
                timeline: {
                    controlStyle: {
                        showPlayBtn: false
                    }
                }
            }
        });
        zr.flush();
        expect(getControlBtn(chart, 'play')).toBeUndefined();

        // Show play button again with custom icon, bottom position, and vertical orientation
        chart.setOption<EChartsOption>({
            baseOption: {
                timeline: {
                    orient: 'vertical',
                    left: 10,
                    top: 20,
                    bottom: 20,
                    width: 60,
                    height: null,
                    controlStyle: {
                        position: 'bottom',
                        showPlayBtn: true,
                        playIcon: 'path://M0,0 L10,5 L0,10 Z',
                        itemSize: 30
                    }
                }
            }
        });
        zr.flush();
        const customPlayBtn = getControlBtn(chart, 'play');
        expect(customPlayBtn).toBeTruthy();
        expect(customPlayBtn).not.toBe(playBtnRight);

        // Resize chart and verify button position updates and remains clickable
        const [, beforeResizeY] = getControlButtonCenter(customPlayBtn);
        chart.resize({ width: 800, height: 500 });
        zr.flush();

        const resizedPlayBtn = getControlBtn(chart, 'play');
        const [afterResizeX, afterResizeY] = getControlButtonCenter(resizedPlayBtn);
        expect(afterResizeY).toBeGreaterThan(beforeResizeY);

        const ev = { zrX: afterResizeX, zrY: afterResizeY, which: 1 };
        zr.handler.dispatch('mousedown', ev);
        zr.handler.dispatch('mouseup', ev);
        zr.handler.dispatch('click', ev);
        expect(getTimelineModel(chart).getPlayState()).toBe(true);
    });

    it('should preserve hover emphasis state on play/stop button across playback ticks', function () {
        chart.setOption(createTimelineOption({ playInterval: 100 }));
        const zr = chart.getZr();
        zr.flush();

        const playBtn = getControlBtn(chart, 'play');
        const [x, y] = getControlButtonCenter(playBtn);

        // Hover over play/stop button
        zr.handler.dispatch('mousemove', { zrX: x, zrY: y });
        (chart as any)._onframe();
        expect(playBtn.currentStates).toContain('emphasis');

        // Tick fires while pointer is still hovering
        jest.advanceTimersByTime(100);
        zr.flush();

        expect(getControlBtn(chart, 'play')).toBe(playBtn);
        expect(playBtn.currentStates).toContain('emphasis');
    });
});
