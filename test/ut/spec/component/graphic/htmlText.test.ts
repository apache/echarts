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
import type { EChartsType } from '../../../../../src/echarts.all';

describe('graphic HTML text updates', () => {
    let chart: EChartsType;
    const canvasProto = HTMLCanvasElement.prototype;
    const contextProto = CanvasRenderingContext2D.prototype;
    const savedContent = Object.getOwnPropertyDescriptor(canvasProto, 'content');
    const savedDraw = Object.getOwnPropertyDescriptor(contextProto, 'drawElementImage');

    beforeEach(() => {
        Object.defineProperty(canvasProto, 'content', {value: '', configurable: true});
        Object.defineProperty(contextProto, 'drawElementImage', {value: jest.fn(), configurable: true});
        chart = createChart();
    });

    afterEach(() => {
        chart.dispose();
        delete (canvasProto as any).content;
        delete (contextProto as any).drawElementImage;
        if (savedContent) {
            Object.defineProperty(canvasProto, 'content', savedContent);
        }
        if (savedDraw) {
            Object.defineProperty(contextProto, 'drawElementImage', savedDraw);
        }
    });

    it.each(['text', 'html'])('restores the retained %s factory after a renderMode-only update', type => {
        const factory = jest.fn(() => document.createElement('button'));
        const leaves = () => chart.getZr().storage.getDisplayList().filter(el => el.type === 'html-text');
        chart.setOption({
            animation: false,
            graphic: {elements: [{
                id: 'label', type, renderMode: 'html', htmlFormatter: factory,
                style: {text: 'fallback', width: 50, height: 20}
            }]}
        });
        expect(leaves()).toHaveLength(1);
        expect(factory).toHaveBeenCalledTimes(1);

        chart.setOption({graphic: {elements: [{id: 'label', renderMode: 'richText'}]}});
        expect(leaves()).toHaveLength(0);
        expect(factory).toHaveBeenCalledTimes(1);
        expect(chart.getZr().storage.getDisplayList().some(el => el.style.text === 'fallback')).toBe(true);

        chart.setOption({graphic: {elements: [{id: 'label', renderMode: 'html'}]}});
        expect((chart.getOption().graphic as any[])[0].elements[0].htmlFormatter).toBe(factory);
        expect(leaves()).toHaveLength(1);
        expect(factory).toHaveBeenCalledTimes(2);
    });

    it('restores an attached label after changing only its renderMode', () => {
        const factory = jest.fn(() => document.createElement('button'));
        const leaves = () => chart.getZr().storage.getDisplayList().filter(el => el.type === 'html-text');
        chart.setOption({
            animation: false,
            graphic: {elements: [{
                id: 'host', type: 'rect', shape: {x: 0, y: 0, width: 100, height: 100},
                textContent: {
                    type: 'text', renderMode: 'html', htmlFormatter: factory,
                    style: {text: 'attached', width: 50, height: 20}
                }
            }]}
        });
        expect(leaves()).toHaveLength(1);
        chart.setOption({graphic: {elements: [{id: 'host', textContent: {renderMode: 'richText'}}]}});
        expect(leaves()).toHaveLength(0);
        chart.setOption({graphic: {elements: [{id: 'host', textContent: {renderMode: 'html'}}]}});
        expect(leaves()).toHaveLength(1);
        expect(factory).toHaveBeenCalledTimes(2);
    });

    it.each([false, true])('updates retained HTML formatter inputs (attached: %s)', attached => {
        const factory = jest.fn((params: {name: string, text: string}, previous?: HTMLElement) => {
            const node = previous || document.createElement('button');
            node.textContent = params.name + ':' + params.text;
            return node;
        });
        const leaves = () => chart.getZr().storage.getDisplayList().filter(el => el.type === 'html-text');
        const text = {
            type: 'html', name: 'nameA', htmlFormatter: factory,
            style: {text: 'A', width: 50, height: 20}
        };
        const update = (patch: object) => chart.setOption({graphic: {elements: [attached
            ? {id: 'label', textContent: patch}
            : {id: 'label', ...patch}
        ]}});
        chart.setOption({
            animation: false,
            graphic: {elements: [attached
                ? {id: 'label', type: 'rect', shape: {x: 0, y: 0, width: 100, height: 100}, textContent: text}
                : {id: 'label', ...text}
            ]}
        });
        const node = leaves()[0].style.html;
        expect(node.textContent).toBe('nameA:A');
        update({style: {text: 'B'}});
        expect(leaves()[0].style.html).toBe(node);
        expect(node.textContent).toBe('nameA:B');
        update({name: 'nameB'});
        expect(node.textContent).toBe('nameB:B');
        expect(factory).toHaveBeenCalledTimes(3);

        update({x: 10});
        expect(factory).toHaveBeenCalledTimes(3);
        update({htmlFormatter: null});
        update({style: {text: 'C'}});
        expect(leaves()).toHaveLength(0);
        expect(factory).toHaveBeenCalledTimes(3);
    });
});
