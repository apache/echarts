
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

import {extend, map} from 'zrender/src/core/util';
import {mul} from 'zrender/src/core/matrix';
import Group from 'zrender/src/graphic/Group';
import Element from 'zrender/src/Element';
import ZRText from 'zrender/src/graphic/Text';
import {RectLike} from 'zrender/src/core/BoundingRect';
import ExtensionAPI from '../core/ExtensionAPI';
import GlobalModel from '../model/Global';
import Model from '../model/Model';
import {makeInner} from '../util/model';
import {
    CallbackDataParams, HTMLLabelLayoutOption, HTMLLabelPosition, HTMLTextOption, SeriesLabelOption
} from '../util/types';

type Placement = {
    componentType: string
    priority: number
    componentIndex: number
    dataIndex: number
    original: RectLike
    placed: RectLike | null
};
export interface HTMLLayoutResult {
    moved: number
    hidden: number
    diagnostics?: {elapsedMs: number, placements: Placement[]}
}

interface Metadata {
    componentParams?: unknown
    options: Omit<HTMLLabelLayoutOption, 'priority'>
    priority: number
    dataIndex: number
    edge: boolean
}
interface Item extends Metadata {
    text: ZRText
    host: Element
    componentType: string
    clip: RectLike
    componentIndex: number
    box: RectLike
}
// Axis pointers live in ZRender roots outside their owning component views.
const pointerRoot = makeInner<{axisIndex?: number}, Element>();
export function registerHTMLPointerRoot(group: Group, axisIndex: number) {
    pointerRoot(group).axisIndex = axisIndex;
}

const labelInfo = makeInner<{value?: Metadata}, ZRText>();
const active = makeInner<{enabled?: boolean}, GlobalModel>();
const state = makeInner<{
    result?: HTMLLayoutResult
    restore?: (() => void)[]
    cancel?: () => void
    stateful?: boolean
}, ExtensionAPI>();

function priorityOf<P>(score: (params: P) => number, params: P): number {
    if (score) {
        try {
            const value = score(params);
            return isFinite(value) ? value : 0;
        }
        catch (e) {
            // A failed priority callback must not discard a successful HTML factory.
        }
    }
    return 0;
}

export function configureComponentHTMLLayout<P>(
    text: ZRText, ecModel: GlobalModel, option: HTMLTextOption<P>, params: P
) {
    if (!ecModel || !text.style.html) {
        labelInfo(text).value = null;
        return;
    }
    const options = option.htmlLayout;
    if (options) {
        active(ecModel).enabled = true;
    }
    const data = params as {dataIndex?: number, index?: number};
    const score = option.htmlPriority || (options && options.priority);
    // Components such as graphic can retain their Text across global option
    // changes. Preserve their context for newly added chart-wide priorities.
    labelInfo(text).value = {
        options, priority: priorityOf(score, params), componentParams: score ? null : params,
        dataIndex: data.dataIndex != null ? data.dataIndex : data.index, edge: false
    };
}

export function configureHTMLLayout(text: ZRText, model?: Model<SeriesLabelOption>, params?: CallbackDataParams) {
    if (!model) {
        if (text.style.html) {
            labelInfo(text).value = null;
        }
        return;
    }
    const options = model.get('htmlLayout');
    const defaults = model.ecModel && model.ecModel.get('htmlLayout');
    if (!model.ecModel || (!options && !defaults)) {
        return;
    }
    if (options) {
        active(model.ecModel).enabled = true;
    }
    const score = model.get('htmlPriority') || (options && options.priority) || (defaults && defaults.priority);
    // Avoid retaining entire data parameter objects for dense series.
    labelInfo(text).value = {
        options, priority: priorityOf(score, params), dataIndex: params.dataIndex, edge: params.dataType === 'edge'
    };
}

export function getHTMLLayoutResult(api: ExtensionAPI): HTMLLayoutResult {
    return api && state(api).result || {moved: 0, hidden: 0};
}

// Restore only our changes before views apply the next option or partial layout.
export function resetHTMLLayout(api: ExtensionAPI) {
    const current = state(api);
    if (current.cancel) {
        current.cancel();
        current.cancel = null;
    }
    const restore = current.restore;
    if (restore) {
        for (let i = restore.length - 1; i >= 0; i--) {
            restore[i]();
        }
        current.restore = null;
    }
    current.result = null;
    current.stateful = false;
}

// A DOM resize can lay out a non-normal state. Restore those placements before
// applying the next state, without relayout on ordinary emphasis changes.
export function resetHTMLLayoutOnStateChange(api: ExtensionAPI): boolean {
    const current = state(api);
    if (current.stateful && current.restore && current.restore.length) {
        resetHTMLLayout(api);
        return true;
    }
    return false;
}

function screenBox(el: Element): RectLike {
    const transform = el.getComputedTransform();
    const rect = el.getBoundingRect().clone();
    if (transform) {
        rect.applyTransform(transform);
    }
    return rect;
}

function intersect(a: RectLike, b: RectLike): RectLike {
    const x = Math.max(a.x, b.x);
    const y = Math.max(a.y, b.y);
    const width = Math.min(a.x + a.width, b.x + b.width) - x;
    const height = Math.min(a.y + a.height, b.y + b.height) - y;
    return width > 0 && height > 0 ? {x, y, width, height} : null;
}

// Storage has not yet rebuilt __clipPaths for this frame. Compose the clip
// transforms without reparenting paths. Curved clips use conservative bounds.
function visibleBounds(text: ZRText, viewport: RectLike): RectLike {
    let bounds = viewport;
    let el: Element = text;
    while (el && !el.ignoreClip) {
        let clip = el.getClipPath();
        if (clip) {
            let transform = el.getComputedTransform();
            while (clip) {
                const local = clip.getLocalTransform();
                transform = transform ? mul(local, transform, local) : local;
                const box = clip.getBoundingRect().clone();
                box.applyTransform(transform);
                bounds = intersect(bounds, box);
                if (!bounds) {
                    return;
                }
                clip = clip.getClipPath();
            }
        }
        el = el.__hostTarget || el.parent;
    }
    return bounds;
}

interface Blocker {
    box: RectLike
    gap: number
}

// Index padded bounds in screen coordinates. Exact comparisons use the larger
// of the two clearances, so adjacent labels do not pay the same gap twice.
function spatialIndex(width: number, height: number) {
    const columns = Math.ceil(width / 64) + 1;
    const cells: Blocker[][] = [];
    return (box: RectLike, gap: number, insert?: boolean): Blocker | null => {
        const right = box.x + box.width;
        const bottom = box.y + box.height;
        const lastX = Math.floor(Math.min(width, right + gap) / 64);
        const lastY = Math.floor(Math.min(height, bottom + gap) / 64);
        const entry = {box, gap};
        for (let y = Math.max(0, Math.floor((box.y - gap) / 64)); y <= lastY; y++) {
            for (let x = Math.max(0, Math.floor((box.x - gap) / 64)); x <= lastX; x++) {
                const key = y * columns + x;
                const cell = cells[key];
                if (insert) {
                    (cell || (cells[key] = [])).push(entry);
                }
                else if (cell) {
                    for (let i = 0; i < cell.length; i++) {
                        const other = cell[i].box;
                        const distance = Math.max(gap, cell[i].gap);
                        if (right + distance > other.x && bottom + distance > other.y
                            && box.x < other.x + other.width + distance
                            && box.y < other.y + other.height + distance) {
                            return cell[i];
                        }
                    }
                }
            }
        }
        return null;
    };
}

const sides: HTMLLabelPosition[] = ['current', 'top', 'bottom', 'right', 'left'];

function findSpace(item: Item, gap: number, test: ReturnType<typeof spatialIndex>): RectLike {
    const {host, box, edge, options, clip} = item;
    function check(rect: RectLike) {
        return (rect.x < clip.x || rect.y < clip.y || rect.x + rect.width > clip.x + clip.width
            || rect.y + rect.height > clip.y + clip.height) ? 'outside' : test(rect, gap);
    }
    const anchor = host && !edge && !host.getTextGuideLine() ? screenBox(host) : box;
    const positions = options.candidates || sides;
    const slide = isFinite(options.maxShift) ? Math.max(0, options.maxShift) : 0;
    for (let i = 0; i < positions.length; i++) {
        const side = positions[i];
        if (side === 'current') {
            if (!check(box)) {
                return box;
            }
            continue;
        }
        const {width, height} = box;
        const rect = {width, height, x: anchor.x + (anchor.width - width) / 2,
            y: anchor.y + (anchor.height - height) / 2};
        const axis = side === 'top' || side === 'bottom' ? 'y' : 'x';
        const size = axis === 'y' ? 'height' : 'width';
        const before = side === 'top' || side === 'left';
        const beside = (b: RectLike, distance: number) => {
            return b[axis] + (before ? -rect[size] - distance : b[size] + distance);
        };
        const start = rect[axis] = beside(anchor, gap);
        // Jump over blockers rather than probing every pixel.
        while (Math.abs(rect[axis] - start) <= slide) {
            const hit = check(rect);
            if (!hit) {
                return rect;
            }
            if (hit === 'outside' || !slide) {
                break;
            }
            const next = beside(hit.box, Math.max(gap, hit.gap));
            if (next === rect[axis]) {
                break;
            }
            rect[axis] = next;
        }
    }
}

function local(el: Element, dx: number, dy: number) {
    const m = el && el.getComputedTransform();
    if (!m) {
        return [dx, dy];
    }
    const det = m[0] * m[3] - m[1] * m[2];
    return Math.abs(det) > 1e-10
        ? [(m[3] * dx - m[2] * dy) / det, (m[0] * dy - m[1] * dx) / det] : null;
}

function shift(item: Item, dx: number, dy: number, restore: (() => void)[]) {
    const {host, text} = item;
    if (!host) {
        const delta = local(text.parent, dx, dy);
        if (!delta) {
            return false;
        }
        const {x, y} = text;
        text.attr({x: x + delta[0], y: y + delta[1]});
        restore.push(() => text.attr({x, y}));
        return true;
    }
    const config = host.textConfig || {};
    const delta = local(config.origin != null && config.rotation != null ? config.local && host : text, dx, dy);
    if (!delta) {
        return false;
    }
    const offset = config.offset;
    host.setTextConfig({offset: [(offset ? offset[0] : 0) + delta[0], (offset ? offset[1] : 0) + delta[1]]});
    restore.push(() => host.setTextConfig({offset}));
    const guide = host.getTextGuideLine();
    const points = guide && guide.shape.points;
    const move = guide && local(guide, dx, dy);
    if (points && points.length > 1 && move) {
        guide.setShape('points', map(points, (p, i) => (i ? [p[0] + move[0], p[1] + move[1]] : p)));
        restore.push(() => guide.setShape('points', points));
    }
    return true;
}

function hide(el: Element, restore: (() => void)[]) {
    if (el && !el.ignore) {
        el.hide();
        restore.push(() => el.show());
    }
}

export function layoutHTMLLabels(ecModel: GlobalModel, api: ExtensionAPI) {
    const defaults = ecModel.get('htmlLayout');
    if (!ecModel.supportsHTMLText || (!active(ecModel).enabled && !defaults)) {
        return;
    }
    const current = state(api);
    current.stateful = false;
    const zr = api.getZr();
    const restore = current.restore = [] as (() => void)[];
    const result: HTMLLayoutResult = {moved: 0, hidden: 0};
    current.result = result;
    const start = +new Date();
    const items: Item[] = [];
    const viewport = {x: 0, y: 0, width: api.getWidth(), height: api.getHeight()};
    const index = spatialIndex(viewport.width, viewport.height);
    function collect(group: Group, componentType: string, componentIndex: number) {
        if (!group || group.ignore) {
            return;
        }
        let ordinal = 0;
        group.traverse(child => {
            if (child.ignore) {
                return true;
            }
            const text = child instanceof ZRText ? child : child.getTextContent();
            if (!text || text.ignore || text.invisible || text.style.opacity === 0) {
                return;
            }
            if (text.currentStates.length) {
                current.stateful = true;
            }
            // Reserve plain and rich labels in their final LabelManager positions.
            // Only HTML labels opt into displacement by this pass.
            if (!text.style.html && (text.style.text == null || text.style.text === '')) {
                return;
            }
            const meta = text.style.html && labelInfo(text).value;
            const local = meta && meta.options;
            // Read defaults on every pass: retained graphic elements need not
            // re-run their factories when only a chart-wide policy changes.
            const options = text.style.html && (defaults && local
                ? extend(extend({}, defaults), local) : local || defaults);
            const box = screenBox(text);
            const clip = visibleBounds(text, viewport);
            const visible = clip && intersect(box, clip);
            if (!visible || !isFinite(box.x + box.y + box.width + box.height)) {
                return;
            }
            if (!options || !options.avoidOverlap) {
                index(visible, 0, true);
            }
            if (options) {
                if (options.diagnostics && !result.diagnostics) {
                    result.diagnostics = {elapsedMs: 0, placements: []};
                }
                const priority = meta && meta.componentParams && defaults && defaults.priority
                    ? priorityOf(defaults.priority, meta.componentParams)
                    : meta ? meta.priority : 0;
                items.push({
                    options, priority, edge: meta && meta.edge,
                    dataIndex: meta && meta.dataIndex != null ? meta.dataIndex : ordinal,
                    box, clip, text, host: text.__hostTarget, componentType, componentIndex
                });
                ordinal++;
            }
        });
    }
    ecModel.eachComponent((type, model, index) => {
        if (type !== 'series') {
            const view = api.getViewOfComponentModel(model);
            view && collect(view.group, type, index);
        }
    });
    const roots = zr.storage.getRoots();
    for (let i = 0; i < roots.length; i++) {
        const axisIndex = pointerRoot(roots[i]).axisIndex;
        if (axisIndex != null) {
            collect(roots[i] as Group, 'axisPointer', axisIndex);
        }
    }
    ecModel.eachSeries(series => {
        const view = api.getViewOfSeriesModel(series);
        view && collect(view.group, 'series', series.seriesIndex);
    });
    items.sort((a, b) => b.priority - a.priority
        || (a.componentType === b.componentType ? 0 : a.componentType < b.componentType ? -1 : 1)
        || a.componentIndex - b.componentIndex || a.dataIndex - b.dataIndex);
    for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const {box, options, dataIndex, componentIndex, componentType, priority} = item;
        let placed = box;
        if (options.avoidOverlap) {
            const gap = isFinite(options.gap) ? Math.max(0, options.gap) : 4;
            placed = findSpace(item, gap, index);
            if (placed && (placed.x !== box.x || placed.y !== box.y)) {
                if (shift(item, placed.x - box.x, placed.y - box.y, restore)) {
                    result.moved++;
                }
                else {
                    placed = null;
                }
            }
            if (!placed && options.overflow === 'keep') {
                placed = box;
            }
            if (placed) {
                index(intersect(placed, item.clip), gap, true);
            }
            else {
                hide(item.text, restore);
                hide(item.host && item.host.getTextGuideLine(), restore);
                result.hidden++;
            }
        }
        if (options.diagnostics) {
            result.diagnostics.placements.push({
                componentType, componentIndex, dataIndex, priority, original: box, placed: placed || null
            });
        }
    }
    if (result.diagnostics) {
        result.diagnostics.elapsedMs = +new Date() - start;
    }
    // Animated hosts may not have reached their target geometry on the layout pass.
    if (!zr.animation.isFinished()) {
        const settle = () => {
            if (zr.animation.isFinished()) {
                resetHTMLLayout(api);
                layoutHTMLLabels(ecModel, api);
            }
        };
        zr.on('rendered', settle);
        current.cancel = () => zr.off('rendered', settle);
    }
}
