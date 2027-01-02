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

import { createTask } from '../../../../src/core/task';
import type { EChartsOption } from '../../../../src/export/option';
import { createChart } from '../../core/utHelper';
import { EChartsType, init } from '../../../../src/echarts.all';

describe('HTML series labels', function () {
    let chart: EChartsType;
    const proto = HTMLCanvasElement.prototype as any;
    const ctx = CanvasRenderingContext2D.prototype as any;
    const savedContent = Object.getOwnPropertyDescriptor(proto, 'content');
    const savedDraw = Object.getOwnPropertyDescriptor(ctx, 'drawElementImage');

    function enable() {
        Object.defineProperty(proto, 'content', {value: '', configurable: true});
        Object.defineProperty(ctx, 'drawElementImage', {value: jest.fn(), configurable: true});
    }

    function leaves() {
        return chart.getZr().storage.getDisplayList().filter(el => el.type === 'html-text');
    }

    function render(factory: Function, mode = 'html') {
        chart.setOption({
            animation: false,
            xAxis: {type: 'category', data: ['A', 'B']},
            yAxis: {max: 100},
            series: [{
                type: 'bar', data: [20, 60],
                label: {
                    show: true, position: 'top', renderMode: mode,
                    formatter: 'plain-{c}', width: 70, height: 22, htmlFormatter: factory
                }
            }]
        });
    }

    afterEach(() => {
        if (chart && !chart.isDisposed()) {
            chart.dispose();
        }
        delete proto.content;
        delete ctx.drawElementImage;
        if (savedContent) {
            Object.defineProperty(proto, 'content', savedContent);
        }
        if (savedDraw) {
            Object.defineProperty(ctx, 'drawElementImage', savedDraw);
        }
    });

    it('visits every row exactly once across mod chunks and appended rows', () => {
        for (let count = 2; count <= 40; count++) {
            for (let step = 1; step <= count; step++) {
                const order: number[] = [];
                const task = createTask({
                    count: () => count + 2,
                    reset: () => params => {
                        let index;
                        while ((index = params.next()) != null) {
                            order.push(index);
                        }
                    }
                });
                const args = {step, modBy: Math.ceil(count / step), modDataCount: count};
                while (task.perform(args)) {
                    // Advance through the final short chunk.
                }
                expect(order.slice(count)).toEqual([count, count + 1]);
                expect(order.slice(0, count).sort((a, b) => a - b))
                    .toEqual(Array.from({length: count}, (_, i) => i));
            }
        }
    });

    it('keeps existing labels unchanged without native support', async () => {
        delete ctx.drawElementImage;
        chart = createChart();
        const factory = jest.fn();
        render(factory);
        expect(factory).not.toHaveBeenCalled();
        expect(leaves()).toHaveLength(0);
        expect(chart.getZr().storage.getDisplayList().some(el => el.style.text === 'plain-60')).toBe(true);
        expect(await chart.whenHTMLTextReady()).toBe(true);
    });

    it('allows cached layers without enabling the HTML factory on unsupported browsers', () => {
        delete ctx.drawElementImage;
        const root = document.createElement('div');
        chart = init(root, null, {
            width: 600, height: 400, htmlText: {cache: 'layer', willReadFrequently: true}
        });
        const factory = jest.fn();
        render(factory);
        expect(factory).not.toHaveBeenCalled();
        expect(root.querySelector('[drawable]')).toBeNull();
        expect(root.querySelectorAll('canvas')).toHaveLength(1);
    });

    it('uses the data formatter context and a distinct node per item', () => {
        enable();
        chart = createChart();
        const factory = jest.fn(() => document.createElement('button'));
        render(factory);
        expect(factory).toHaveBeenCalledWith(expect.objectContaining({name: 'B', value: 60, dataIndex: 1}));
        const items = leaves();
        expect(items).toHaveLength(2);
        expect(items[0].style.html).not.toBe(items[1].style.html);
        expect(items[0].getBoundingRect()).toMatchObject({width: 70, height: 22});
    });

    it('resolves collisions across series, restores hidden nodes and clears diagnostics', () => {
        enable();
        chart = createChart();
        const factory = jest.fn((p: {seriesName: string}, previous?: HTMLElement) => {
            const button = previous || document.createElement('button');
            button.textContent = p.seriesName;
            return button;
        });
        const series = (name: string, priority: number) => ({
            id: name, name, type: 'scatter', data: [[50, 50]],
            label: {
                show: true, position: 'top', renderMode: 'html', width: 80, height: 20,
                htmlFormatter: factory, htmlVersion: 1,
                htmlLayout: {avoidOverlap: true, candidates: ['current'], diagnostics: true},
                htmlPriority: () => priority
            }
        });
        chart.setOption({
            animation: false, xAxis: {max: 100}, yAxis: {max: 100},
            series: [series('low', 1), series('high', 2)]
        });
        expect(chart.getHTMLLabelLayout().hidden).toBe(1);
        expect(leaves().map(el => el.style.html.textContent)).toEqual(['high']);
        chart.setOption({series: [series('low', 3)]});
        expect(leaves().map(el => el.style.html.textContent)).toEqual(['low']);
        expect(factory).toHaveBeenCalledTimes(2);
        chart.setOption({series: [{id: 'high', label: {htmlLayout: {overflow: 'keep'}}}]});
        expect(chart.getHTMLLabelLayout().hidden).toBe(0);
        expect(leaves()).toHaveLength(2);
        chart.clear();
        expect(chart.getHTMLLabelLayout()).toEqual({moved: 0, hidden: 0});
    });

    it('updates overlap after intrinsic DOM sizes change without an option update', async () => {
        enable();
        const width = jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
            return parseFloat((this.firstElementChild as HTMLElement)?.style.width || '30');
        });
        const height = jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20);
        chart = createChart();
        const root = chart.getDom();
        document.body.appendChild(root);
        const first = document.createElement('button');
        const second = document.createElement('button');
        first.style.width = second.style.width = '30px';
        const factory = jest.fn((params: {id: string}) => params.id === 'first' ? first : second);
        const paint = () => {
            root.querySelectorAll('canvas').forEach(canvas => canvas.dispatchEvent(new Event('paint')));
            chart.getZr().flush();
        };
        try {
            chart.setOption({
                animation: false,
                htmlLayout: {avoidOverlap: true, candidates: ['current'], gap: 0},
                graphic: {elements: [
                    {id: 'first', type: 'html', x: 100, y: 100, htmlFormatter: factory, style: {text: 'first'}},
                    {id: 'second', type: 'html', x: 150, y: 100, htmlFormatter: factory, style: {text: 'second'}}
                ]}
            });
            paint();
            expect(chart.getHTMLLabelLayout().hidden).toBe(0);
            first.style.width = '100px';
            paint();
            expect(leaves()[0].getBoundingRect().width).toBe(100);
            expect(chart.getHTMLLabelLayout().hidden).toBe(1);
            expect(leaves()).toHaveLength(1);
            expect(second.isConnected).toBe(false);
            expect(await chart.whenHTMLTextReady(50)).toBe(true);

            first.style.width = '30px';
            paint();
            expect(chart.getHTMLLabelLayout().hidden).toBe(0);
            expect(leaves()).toHaveLength(2);
            expect(second.isConnected).toBe(true);
            paint();
            expect(await chart.whenHTMLTextReady(50)).toBe(true);
            expect(factory).toHaveBeenCalledTimes(2);
        }
        finally {
            chart.dispose();
            root.remove();
            width.mockRestore();
            height.mockRestore();
        }
    });

    it.each([
        ['highlight', 'downplay', 'emphasis'],
        ['select', 'unselect', 'select']
    ])('restores normal layout after a resized %s label leaves its state', async (enter, leave, stateName) => {
        enable();
        const width = jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
            return parseFloat((this.firstElementChild as HTMLElement)?.style.width || '20');
        });
        const height = jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(20);
        chart = createChart();
        const root = chart.getDom();
        document.body.appendChild(root);
        const normalNodes: HTMLElement[] = [];
        const stateNodes: HTMLElement[] = [];
        const factory = (nodes: HTMLElement[]) => (params: {dataIndex: number}) => {
            const node = document.createElement('span');
            node.style.width = '20px';
            nodes[params.dataIndex] = node;
            return node;
        };
        const paint = () => {
            root.querySelectorAll('canvas').forEach(canvas => canvas.dispatchEvent(new Event('paint')));
            chart.getZr().flush();
        };
        try {
            chart.setOption({
                animation: false,
                grid: {left: 100, top: 50, width: 400, height: 200},
                xAxis: {min: 0, max: 100}, yAxis: {min: 0, max: 100},
                series: [{
                    type: 'scatter', selectedMode: 'multiple', data: [[10, 50], [20, 50]],
                    label: {
                        show: true, position: 'inside', renderMode: 'html', htmlFormatter: factory(normalNodes),
                        htmlLayout: {avoidOverlap: true, candidates: ['current'], gap: 0}
                    },
                    [stateName]: {label: {show: true, renderMode: 'html', htmlFormatter: factory(stateNodes)}}
                }]
            });
            paint();
            const normalLayout = chart.getHTMLLabelLayout();
            expect(normalLayout.hidden).toBe(0);
            chart.dispatchAction({type: enter, seriesIndex: 0, dataIndex: 0});
            const entered = chart.whenHTMLTextReady(100);
            paint();
            expect(await entered).toBe(true);
            expect(chart.getHTMLLabelLayout()).toBe(normalLayout);

            stateNodes[0].style.width = '100px';
            paint();
            expect(chart.getHTMLLabelLayout().hidden).toBe(1);
            expect(normalNodes[1].isConnected).toBe(false);

            chart.dispatchAction({type: leave, seriesIndex: 0, dataIndex: 0});
            const restored = chart.whenHTMLTextReady(100);
            paint();
            expect(await restored).toBe(true);
            expect(chart.getHTMLLabelLayout().hidden).toBe(0);
            expect(normalNodes.every(node => node.isConnected)).toBe(true);
            expect(leaves().map(leaf => leaf.getBoundingRect().width)).toEqual([20, 20]);
        }
        finally {
            chart.dispose();
            root.remove();
            width.mockRestore();
            height.mockRestore();
        }
    });

    it('keeps title, name, series layout and canvas tooltip factories out of SVG SSR', () => {
        enable();
        chart = init(null, null, {renderer: 'svg', ssr: true, width: 480, height: 320});
        const htmlFormatter = jest.fn(() => document.createElement('span'));
        const priority = jest.fn(() => 1);
        const style = {renderMode: 'html', htmlFormatter};
        chart.setOption({
            animation: false, title: {text: 'Total', textStyle: style, subtext: 'Summary', subtextStyle: style},
            tooltip: {renderMode: 'htmlCanvas', htmlFormatter},
            xAxis: {type: 'category', data: ['A'], name: 'Category', nameTextStyle: style}, yAxis: {},
            series: [{type: 'bar', data: [30], label: {
                ...style, show: true, htmlLayout: {avoidOverlap: true, priority}
            }}]
        });
        expect(chart.renderToSVGString()).toContain('Summary');
        expect(htmlFormatter).not.toHaveBeenCalled();
        expect(priority).not.toHaveBeenCalled();
    });

    it('requires an explicit version to skip a callback and respects local keys', () => {
        enable();
        chart = createChart();
        const factory = jest.fn((p: object, old?: HTMLElement) => old || document.createElement('button'));
        render(factory);
        const original = leaves()[0].style.html;
        render(factory);
        expect(factory).toHaveBeenCalledTimes(4);
        expect(factory.mock.calls[2][1]).toBe(original);
        const update = (key: string, version: number) => chart.setOption({
            series: [{type: 'bar', label: {htmlKey: () => key, htmlVersion: version}}]
        });
        update('A', 0);
        expect(factory).toHaveBeenCalledTimes(6);
        expect(factory.mock.calls[4][1]).toBeUndefined();
        const keyed = leaves()[0].style.html;
        expect(leaves()[1].style.html).not.toBe(keyed);
        update('A', 0);
        expect(factory).toHaveBeenCalledTimes(6);
        update('A', 1);
        expect(factory.mock.calls[6][1]).toBe(keyed);
        update('B', 1);
        expect(factory.mock.calls[8][1]).toBeUndefined();
        expect(leaves()[0].style.html).not.toBe(keyed);
        const replacement = jest.fn(() => document.createElement('span'));
        render(replacement);
        expect(replacement).toHaveBeenCalledTimes(2);
    });

    it('isolates key, version and template errors and retries on the next update', () => {
        enable();
        chart = createChart();
        const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});
        let failed = '';
        const callback = (name: string) => (p: {dataIndex: number}) => {
            if (p.dataIndex === 1 && failed === name) {
                throw new Error(name);
            }
            return p.dataIndex;
        };
        const factory = (p: {dataIndex: number}) => {
            callback('factory')(p);
            return document.createElement('button');
        };
        try {
            render(factory);
            for (const name of ['key', 'version', 'factory']) {
                failed = name;
                chart.setOption({series: [{type: 'bar', label: {
                    htmlKey: callback('key'), htmlVersion: (p: {dataIndex: number}) => name + callback('version')(p)
                }}]});
                expect(leaves()).toHaveLength(1);
                failed = '';
                render(factory);
                expect(leaves()).toHaveLength(2);
            }
        }
        finally {
            warning.mockRestore();
        }
    });

    it('cancels lazy waiters on timeout and disposal even with silent updates', async () => {
        chart = createChart();
        // Prevent the frame listener from consuming the pending option during this test.
        chart.getZr().animation.off('frame');
        chart.setOption({series: []}, {silent: true, lazyUpdate: true});
        const pending = chart.whenHTMLTextReady(5000);
        expect(await chart.whenHTMLTextReady(0)).toBe(false);
        chart.dispose();
        expect(await pending).toBe(false);
    });

    it('accepts null per item and switches back to richText on merge', () => {
        enable();
        chart = createChart();
        const factory = jest.fn((p: {value: number}) => (p.value === 20 ? null : document.createElement('span')));
        render(factory);
        expect(leaves()).toHaveLength(1);
        factory.mockClear();
        render(factory, 'richText');
        expect(leaves()).toHaveLength(0);
        expect(factory).not.toHaveBeenCalled();
    });

    it('does not reparent user content or parse a returned string as markup', () => {
        enable();
        chart = createChart();
        const owner = document.createElement('section');
        const node = owner.appendChild(document.createElement('div'));
        render((p: {dataIndex: number}) => (p.dataIndex ? '<b>value</b>' : node));
        expect(leaves()).toHaveLength(0);
        expect(node.parentElement).toBe(owner);
    });

    it('skips HTML factories for SVG and SSR even when the API exists', () => {
        enable();
        chart = init(null, null, {renderer: 'svg', ssr: true, width: 540, height: 360});
        const factory = jest.fn();
        render(factory);
        expect(chart.renderToSVGString()).toContain('plain-60');
        expect(factory).not.toHaveBeenCalled();
    });

    it('renders component factories only for supported Canvas charts', () => {
        enable();
        const factory = jest.fn(() => document.createElement('span'));
        chart = createChart();
        chart.setOption({
            animation: false,
            legend: {data: ['Flow'], renderMode: 'html', htmlFormatter: factory},
            xAxis: {type: 'category', data: ['A'], axisLabel: {renderMode: 'html', htmlFormatter: factory}},
            yAxis: {},
            graphic: {elements: [{type: 'html', style: {text: 'Marker'}, htmlFormatter: factory}]},
            series: [{name: 'Flow', type: 'bar', data: [1]}]
        });
        expect(leaves().length).toBe(3);
        expect((chart.getOption().graphic as any[])[0].elements[0].style.html).toBeUndefined();
    });

    it('does not invoke component HTML factories during SVG SSR', () => {
        enable();
        const factory = jest.fn();
        chart = init(null, null, {renderer: 'svg', ssr: true, width: 540, height: 360});
        chart.setOption({
            animation: false,
            graphic: {elements: [{type: 'html', style: {text: 'Marker'}, htmlFormatter: factory}]},
            xAxis: {type: 'category', data: ['A'], axisLabel: {renderMode: 'html', htmlFormatter: factory}},
            yAxis: {},
            legend: {data: ['Flow'], renderMode: 'html', htmlFormatter: factory},
            series: [{name: 'Flow', type: 'bar', data: [1]}]
        });
        expect(chart.renderToSVGString()).toContain('Marker');
        expect(factory).not.toHaveBeenCalled();
    });

    it('keeps component text and skips DOM factories in a server-rendered dashboard', () => {
        enable();
        chart = init(null, null, {renderer: 'svg', ssr: true, width: 720, height: 480});
        const factory = jest.fn();
        const caption = {renderMode: 'html' as const, htmlFormatter: factory};
        chart.setOption<EChartsOption>({
            animation: false,
            timeline: {axisType: 'category', data: ['Spring', 'Winter'], label: caption},
            visualMap: {type: 'piecewise', pieces: [{min: 0, label: 'Available'}], textStyle: caption},
            dataZoom: {type: 'slider', handleLabel: {show: true}, textStyle: caption},
            toolbox: {feature: {restore: {}}, textStyle: caption},
            xAxis: {type: 'category', data: ['A', 'B'], axisPointer: {show: true, value: 'A', label: caption}},
            yAxis: {},
            series: [{type: 'bar', data: [10, 20]}]
        });
        const svg = chart.renderToSVGString();
        expect(svg).toContain('Spring');
        expect(svg).toContain('Available');
        expect(factory).not.toHaveBeenCalled();
    });

    it('releases matrix label nodes when returning to plain text', () => {
        enable();
        chart = createChart();
        const factory = jest.fn(() => document.createElement('span'));
        chart.setOption({
            animation: false,
            matrix: {x: {data: ['Day'], label: {renderMode: 'html', htmlFormatter: factory}}, y: {data: ['Week']}}
        });
        expect(factory).toHaveBeenCalledWith(expect.objectContaining({coord: [0, -1], text: 'Day'}));
        expect(leaves()).toHaveLength(1);
        chart.setOption({matrix: {x: {label: {renderMode: 'richText'}}}});
        expect(leaves()).toHaveLength(0);
    });

    it('preserves an explicit zero timeout and delegates null to the renderer default', () => {
        chart = createChart();
        const ready = jest.spyOn(chart.getZr(), 'whenHTMLTextReady').mockResolvedValue(true);
        chart.whenHTMLTextReady(0);
        chart.whenHTMLTextReady(null);
        expect(ready.mock.calls).toEqual([[0], [undefined]]);
        ready.mockRestore();
    });

    it('resolves readiness after disposal without accessing the disposed renderer', async () => {
        chart = createChart();
        chart.dispose();
        expect(await chart.whenHTMLTextReady()).toBe(false);
    });
});
