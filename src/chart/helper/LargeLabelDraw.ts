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

import { createHashMap, HashMap, isArray } from 'zrender/src/core/util';
import type Element from 'zrender/src/Element';
import { Group, Rect } from '../../util/graphic';
import { setCommonECData } from '../../util/innerStore';
import type { SeriesLabelOption, SeriesOption, StageHandlerProgressParams } from '../../util/types';
import type SeriesModel from '../../model/Series';
import type { default as LinesSeriesModel, LinesDataItemOption } from '../lines/LinesSeries';
import { getLabelStatesModels, setLabelStyle } from '../../label/labelStyle';
import { getDefaultLabel, setPathLabel } from './labelHelper';
import { createCoordSysClipAreaSimply } from './createClipPathFromCoordSys';

type LabelSeries = SeriesModel<SeriesOption & { label?: SeriesLabelOption, clip?: boolean }>;

// Keep batched geometry and its hit testing intact. Only selected items get a
// silent text host. These belong to the normal layer so they can be remeasured,
// moved or hidden after any progressive chunk, without replaying earlier paths.
export default class LargeLabelDraw {
    private _group: Group;
    private _current: HashMap<Rect>;
    private _previous: HashMap<Rect>;
    private _added: Rect[];

    remove() {
        if (this._group) {
            this._group.parent && this._group.parent.remove(this._group);
            this._group = this._current = this._previous = this._added = null;
        }
    }

    eachRendered(cb: (el: Element) => boolean | void) {
        const added = this._added;
        if (added) {
            for (let i = 0; i < added.length; i++) {
                cb(added[i]);
            }
        }
    }

    update(parent: Group, model: SeriesModel, params?: StageHandlerProgressParams, rendered?: Element[]) {
        const series = model as LabelSeries;
        const label = series.option.label;
        if (!series.pipelineContext.large || !label || !label.show || label.renderMode !== 'html') {
            this.remove();
            return;
        }

        const data = series.getData();
        const start = params ? params.start : 0;
        const end = params ? params.end : data.count();
        const limit = label.htmlMaxLabels != null && isFinite(label.htmlMaxLabels)
            ? Math.max(0, Math.floor(label.htmlMaxLabels)) : 256;
        if (!start || !this._group) {
            this._previous = this._current;
            this._current = createHashMap();
            const group = this._group || (this._group = new Group());
            group.removeAll();
            parent.add(group);
        }
        const group = this._group;
        const added = this._added = [] as Rect[];
        if (group.childCount() >= limit) {
            this._previous = null;
            return;
        }

        const clip = createCoordSysClipAreaSimply(series);
        const zr = parent.__zr;
        const viewWidth = zr ? zr.getWidth() : Infinity;
        const viewHeight = zr ? zr.getHeight() : Infinity;
        const scatter = series.subType === 'scatter';
        const bar = series.subType === 'bar';
        const lines = series.subType === 'lines';
        const points = data.getLayout(scatter ? 'points' : lines ? 'linesPoints' : 'largePoints');
        if (!points) {
            return;
        }
        const size = data.getVisual('symbolSize');
        const horizontal = data.getLayout('valueAxisHorizontal');
        const barSize = data.getLayout('size');
        const indices = data.getLayout('largeDataIndices');
        const lineSeries = model as LinesSeriesModel;
        const polyline = lines && lineSeries.get('polyline');
        const curve = lines && !polyline ? lineSeries.get(['lineStyle', 'curveness']) : 0;
        let offset = 0;
        for (let i = start; i < end && group.childCount() < limit; i++) {
            let idx = i;
            let x: number;
            let y: number;
            let width = 0;
            let height = 0;
            let outside: 'left' | 'right' | 'top' | 'bottom';
            let lineStart: number;
            let middle: number[];
            if (scatter) {
                width = isArray(size) ? size[0] : size;
                height = isArray(size) ? size[1] : size;
                x = points[offset++] - width / 2;
                y = points[offset++] - height / 2;
            }
            else if (bar) {
                idx = indices[i - start];
                x = points[offset++];
                y = points[offset++];
                const length = points[offset++];
                width = horizontal ? length : barSize;
                height = horizontal ? barSize : length;
                outside = horizontal ? (length >= 0 ? 'right' : 'left') : (length >= 0 ? 'bottom' : 'top');
            }
            else if (lines) {
                // Copy only the anchor, never retain a chunk's typed array.
                const count = polyline ? points[offset++] : 2;
                lineStart = offset;
                offset += count * 2;
                if (count < 2) {
                    continue;
                }
                const raw = data.hasItemOption && data.getRawDataItem(idx) as LinesDataItemOption;
                const pos = raw && raw.label && raw.label.position || lineSeries.option.label.position;
                const j = /start/i.test(pos) ? lineStart : offset - 2;
                if (/middle/i.test(pos)) {
                    middle = middlePoint(points, lineStart, offset, curve);
                    x = middle[0];
                    y = middle[1];
                }
                else {
                    x = points[j];
                    y = points[j + 1];
                }
            }
            else {
                // Candlestick layout uses the scheduler's modulo iterator.
                idx = params && params.next ? params.next() : i;
                if (isNaN(points[offset++])) { // Invalid candles only store a NaN sign.
                    offset += 3;
                    continue;
                }
                x = points[offset++];
                y = points[offset++];
                height = points[offset++] - y;
            }
            const cx = x + width / 2;
            const cy = y + height / 2;
            if (!isFinite(cx) || !isFinite(cy) || cx < 0 || cx > viewWidth || cy < 0 || cy > viewHeight
                || (clip && !clip.contain(cx, cy))
            ) {
                continue;
            }
            const item = data.getItemModel<{label?: SeriesLabelOption}>(idx);
            if (!item.get(['label', 'show']) || item.get(['label', 'renderMode']) !== 'html') {
                continue;
            }
            const key = data.getId(idx);
            // Keep hosts above all the batch paths (z2 0 or 1), including later chunks.
            const host = this._previous && this._previous.get(key)
                || new Rect({silent: true, z2: 2, style: {fill: null, stroke: null}});
            this._previous && this._previous.removeKey(key);
            this._current.set(key, host);
            host.setShape({
                x: width < 0 ? x + width : x, y: height < 0 ? y + height : y,
                width: Math.abs(width), height: Math.abs(height)
            });
            // Avoid a sparse per-item array as long as the entire large series.
            setCommonECData(series.seriesIndex, data.dataType, idx, host);
            if (lines) {
                const from = [points[lineStart], points[lineStart + 1]];
                const to = [points[offset - 2], points[offset - 1]];
                const mid = middle || middlePoint(points, lineStart, offset, curve);
                setPathLabel(host, data, idx, item, pos => (pos === 'start' ? from : pos === 'end' ? to : mid));
            }
            else {
                setLabelStyle(host, getLabelStatesModels(item), {
                    labelFetcher: series, labelDataIndex: idx, defaultOutsidePosition: outside,
                    defaultText: () => getDefaultLabel(data, idx) || data.getName(idx)
                });
            }
            group.add(host);
            added.push(host);
            rendered && rendered.push(host);
        }
        if (end === data.count() || group.childCount() >= limit) {
            this._previous = null;
        }
    }
}

// Use the same quadratic control point as LargeLineDraw, or half the
// accumulated length for polylines whose segments have unequal lengths.
function middlePoint(points: ArrayLike<number>, start: number, end: number, curve: number): number[] {
    if (end - start === 4) {
        const dx = points[start + 2] - points[start];
        const dy = points[start + 3] - points[start + 1];
        const k = curve > 0 ? curve : 0;
        return [points[start] + (dx + dy * k) / 2, points[start + 1] + (dy - dx * k) / 2];
    }
    let length = 0;
    for (let i = start + 2; i < end; i += 2) {
        length += segmentLength(points, i);
    }
    let remaining = length / 2;
    for (let i = start + 2; i < end; i += 2) {
        const len = segmentLength(points, i);
        if (len > 0 && len >= remaining) {
            const t = remaining / len;
            return [
                points[i - 2] * (1 - t) + points[i] * t,
                points[i - 1] * (1 - t) + points[i + 1] * t
            ];
        }
        remaining -= len;
    }
    return [points[end - 2], points[end - 1]];
}

function segmentLength(points: ArrayLike<number>, i: number) {
    const dx = points[i] - points[i - 2];
    const dy = points[i + 1] - points[i - 1];
    return Math.sqrt(dx * dx + dy * dy);
}
