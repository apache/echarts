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

import * as zrUtil from 'zrender/src/core/util';
import type { Dictionary } from 'zrender/src/core/types';
import * as graphic from '../../util/graphic';
import type Element from 'zrender/src/Element';
import type Displayable from 'zrender/src/graphic/Displayable';
import AxisView from './AxisView';
import {rectCoordAxisBuildSplitArea, rectCoordAxisHandleRemove} from './axisSplitHelper';
import GlobalModel from '../../model/Global';
import ExtensionAPI from '../../core/ExtensionAPI';
import CartesianAxisModel from '../../coord/cartesian/AxisModel';
import type Axis2D from '../../coord/cartesian/Axis2D';
import GridModel from '../../coord/cartesian/GridModel';
import { Payload } from '../../util/types';
import { getAxisBreakHelper } from './axisBreakHelper';
import { shouldAxisShow } from '../../coord/axisHelper';
import { getECData } from '../../util/innerStore';

const selfBuilderAttrs = [
    'splitArea', 'splitLine', 'minorSplitLine', 'breakArea'
] as const;

class CartesianAxisView extends AxisView {

    static type = 'cartesianAxis';
    type = CartesianAxisView.type;

    axisPointerClass = 'CartesianAxisPointer';

    private _axisGroup: graphic.Group;
    private _oldAxis: Axis2D;

    /**
     * @override
     */
    render(axisModel: CartesianAxisModel, ecModel: GlobalModel, api: ExtensionAPI, payload: Payload) {

        this.group.removeAll();

        const oldAxisGroup = this._axisGroup;
        const oldAxis = this._oldAxis;
        this._axisGroup = new graphic.Group();
        this._oldAxis = null;

        this.group.add(this._axisGroup);

        if (!shouldAxisShow(axisModel)) {
            return;
        }

        this._oldAxis = axisModel.axis;
        this._axisGroup.add(axisModel.axis.axisBuilder.group);

        zrUtil.each(selfBuilderAttrs, function (name) {
            if (axisModel.get([name, 'show'])) {
                axisElementBuilders[name](this, this._axisGroup, axisModel, axisModel.getCoordSysModel(), api);
            }
        }, this);

        // THIS is a special case for bar racing chart.
        // Update the axis label from the natural initial layout to
        // sorted layout should has no animation.
        const isInitialSortFromBarRacing = payload && payload.type === 'changeAxisOrder' && payload.isInitSort;

        if (!isInitialSortFromBarRacing) {
            graphic.groupTransition(oldAxisGroup, this._axisGroup, axisModel);
            transitionEnteringAxisElements(oldAxisGroup, this._axisGroup, oldAxis, axisModel);
        }

        super.render(axisModel, ecModel, api, payload);
    }

    remove() {
        this._oldAxis = null;
        rectCoordAxisHandleRemove(this);
    }
}

interface AxisElementBuilder {
    (
        axisView: CartesianAxisView,
        axisGroup: graphic.Group,
        axisModel: CartesianAxisModel,
        gridModel: GridModel,
        api: ExtensionAPI
    ): void
}

const axisElementBuilders: Record<typeof selfBuilderAttrs[number], AxisElementBuilder> = {

    splitLine(axisView, axisGroup, axisModel, gridModel, api) {
        const axis = axisModel.axis;

        if (axis.scale.isBlank()) {
            return;
        }

        const splitLineModel = axisModel.getModel('splitLine');
        const lineStyleModel = splitLineModel.getModel('lineStyle');
        let lineColors = lineStyleModel.get('color');
        const showMinLine = splitLineModel.get('showMinLine') !== false;
        const showMaxLine = splitLineModel.get('showMaxLine') !== false;

        lineColors = zrUtil.isArray(lineColors) ? lineColors : [lineColors];

        const gridRect = gridModel.coordinateSystem.getRect();
        const isHorizontal = axis.isHorizontal();

        let lineCount = 0;

        const ticksCoords = axis.getTicksCoords({
            tickModel: splitLineModel,
            breakTicks: 'none',
            pruneByBreak: 'preserve_extent_bound',
        });

        const p1 = [];
        const p2 = [];

        const lineStyle = lineStyleModel.getLineStyle();
        for (let i = 0; i < ticksCoords.length; i++) {
            const tickCoord = axis.toGlobalCoord(ticksCoords[i].coord);

            if ((i === 0 && !showMinLine) || (i === ticksCoords.length - 1 && !showMaxLine)) {
                continue;
            }

            const tickValue = ticksCoords[i].tickValue;

            if (isHorizontal) {
                p1[0] = tickCoord;
                p1[1] = gridRect.y;
                p2[0] = tickCoord;
                p2[1] = gridRect.y + gridRect.height;
            }
            else {
                p1[0] = gridRect.x;
                p1[1] = tickCoord;
                p2[0] = gridRect.x + gridRect.width;
                p2[1] = tickCoord;
            }

            const colorIndex = (lineCount++) % lineColors.length;
            const line = new graphic.Line({
                anid: tickValue != null ? 'line_' + tickValue : null,
                autoBatch: true,
                shape: {
                    x1: p1[0],
                    y1: p1[1],
                    x2: p2[0],
                    y2: p2[1]
                },
                style: zrUtil.defaults({
                    stroke: lineColors[colorIndex]
                }, lineStyle),
                silent: true
            });
            graphic.subPixelOptimizeLine(line.shape, lineStyle.lineWidth);
            axisGroup.add(line);
        }
    },

    minorSplitLine(axisView, axisGroup, axisModel, gridModel, api) {
        const axis = axisModel.axis;

        const minorSplitLineModel = axisModel.getModel('minorSplitLine');
        const lineStyleModel = minorSplitLineModel.getModel('lineStyle');

        const gridRect = gridModel.coordinateSystem.getRect();
        const isHorizontal = axis.isHorizontal();

        const minorTicksCoords = axis.getMinorTicksCoords();
        if (!minorTicksCoords.length) {
            return;
        }
        const p1 = [];
        const p2 = [];

        const lineStyle = lineStyleModel.getLineStyle();

        for (let i = 0; i < minorTicksCoords.length; i++) {
            for (let k = 0; k < minorTicksCoords[i].length; k++) {
                const tickCoord = axis.toGlobalCoord(minorTicksCoords[i][k].coord);

                if (isHorizontal) {
                    p1[0] = tickCoord;
                    p1[1] = gridRect.y;
                    p2[0] = tickCoord;
                    p2[1] = gridRect.y + gridRect.height;
                }
                else {
                    p1[0] = gridRect.x;
                    p1[1] = tickCoord;
                    p2[0] = gridRect.x + gridRect.width;
                    p2[1] = tickCoord;
                }

                const line = new graphic.Line({
                    anid: 'minor_line_' + minorTicksCoords[i][k].tickValue,
                    autoBatch: true,
                    shape: {
                        x1: p1[0],
                        y1: p1[1],
                        x2: p2[0],
                        y2: p2[1]
                    },
                    style: lineStyle,
                    silent: true
                });
                graphic.subPixelOptimizeLine(line.shape, lineStyle.lineWidth);
                axisGroup.add(line);
            }
        }
    },

    splitArea(axisView, axisGroup, axisModel, gridModel, api) {
        rectCoordAxisBuildSplitArea(axisView, axisGroup, axisModel, gridModel);
    },

    breakArea(axisView, axisGroup, axisModel, gridModel, api) {
        const axisBreakHelper = getAxisBreakHelper();
        const scale = axisModel.axis.scale;
        if (axisBreakHelper && scale.type !== 'ordinal') {
            axisBreakHelper.rectCoordBuildBreakAxis(
                axisGroup, axisView, axisModel, gridModel.coordinateSystem.getRect(), api
            );
        }
    }
};

function parseEnteringTickAnid(anid: string): { kind: 'label' | 'line', value: number } | null {
    let valStr: string;
    let kind: 'label' | 'line';
    if (anid.indexOf('label_') === 0) {
        kind = 'label';
        valStr = anid.slice(6);
    }
    else if (anid.indexOf('ticks_') === 0) {
        kind = 'line';
        valStr = anid.slice(6);
    }
    else if (anid.indexOf('line_') === 0) {
        kind = 'line';
        valStr = anid.slice(5);
    }
    else if (anid.indexOf('minor_line_') === 0) {
        kind = 'line';
        valStr = anid.slice(11);
    }
    else if (anid.indexOf('minorticks_') === 0) {
        kind = 'line';
        const lastSep = anid.lastIndexOf('_');
        valStr = lastSep > 10 ? anid.slice(lastSep + 1) : '';
    }
    else {
        return null;
    }
    if (!valStr) {
        return null;
    }
    const value = Number(valStr);
    return isFinite(value) ? { kind, value } : null;
}

/**
 * Animate newly entering ticks, labels, and splitLines on continuous axes
 * from their corresponding positions on the previous axis so they move in
 * lockstep with matched elements instead of snapping statically and being
 * crossed over by animating elements.
 */
function transitionEnteringAxisElements(
    oldAxisGroup: graphic.Group,
    newAxisGroup: graphic.Group,
    oldAxis: Axis2D,
    axisModel: CartesianAxisModel
) {
    const axis = axisModel.axis;
    if (
        !oldAxisGroup
        || !newAxisGroup
        || !oldAxis
        || !axis
        || axis.type === 'category'
        || oldAxis.type !== axis.type
        || oldAxis.scale.isBlank()
        || axis.scale.isBlank()
        || oldAxis.isHorizontal() !== axis.isHorizontal()
        || !axisModel.isAnimationEnabled()
    ) {
        return;
    }

    const isHorizontal = axis.isHorizontal();
    const oldAnidMap: Dictionary<boolean> = {};
    const anchorMap: Dictionary<{ value: number, coord: number, priority: number }> = {};

    oldAxisGroup.traverse(function (el: Element) {
        if (!el.isGroup && el.anid) {
            oldAnidMap[el.anid] = true;
            if (el.ignore) {
                return;
            }
            const parsed = parseEnteringTickAnid(el.anid);
            if (!parsed) {
                return;
            }
            const coord = parsed.kind === 'label'
                ? (isHorizontal ? el.x : el.y)
                : (el as graphic.Line).shape
                    ? (isHorizontal ? (el as graphic.Line).shape.x1 : (el as graphic.Line).shape.y1)
                    : NaN;
            if (!isFinite(coord)) {
                return;
            }
            const priority = parsed.kind === 'label' ? 2 : 1;
            const key = String(parsed.value);
            const existing = anchorMap[key];
            if (!existing || priority > existing.priority) {
                anchorMap[key] = { value: parsed.value, coord, priority };
            }
        }
    });

    const oldAnchors: { value: number, coord: number }[] = [];
    zrUtil.each(anchorMap, function (item) {
        oldAnchors.push({ value: item.value, coord: item.coord });
    });
    oldAnchors.sort(function (a, b) {
        return a.value - b.value;
    });

    const oldGlobalExtent = oldAxis.getGlobalExtent();
    const oldMinCoord = Math.min(oldGlobalExtent[0], oldGlobalExtent[1]);
    const oldMaxCoord = Math.max(oldGlobalExtent[0], oldGlobalExtent[1]);
    const isGlobalAsc = oldGlobalExtent[1] >= oldGlobalExtent[0];

    function clampCoord(coord: number): number {
        return Math.max(oldMinCoord, Math.min(oldMaxCoord, coord));
    }

    function getStartGlobalCoord(tickValue: number): number {
        const anchorsLen = oldAnchors.length;
        if (anchorsLen >= 2
            && tickValue >= oldAnchors[0].value
            && tickValue <= oldAnchors[anchorsLen - 1].value
        ) {
            for (let i = 0; i < anchorsLen - 1; i++) {
                const a = oldAnchors[i];
                const b = oldAnchors[i + 1];
                if (tickValue >= a.value && tickValue <= b.value) {
                    if (tickValue === a.value) {
                        return a.coord;
                    }
                    if (tickValue === b.value) {
                        return b.coord;
                    }
                    const dA = oldAxis.dataToCoord(a.value);
                    const dB = oldAxis.dataToCoord(b.value);
                    const dV = oldAxis.dataToCoord(tickValue);
                    if (isFinite(dA) && isFinite(dB) && isFinite(dV) && dB !== dA) {
                        const t = (dV - dA) / (dB - dA);
                        return clampCoord(a.coord + (b.coord - a.coord) * t);
                    }
                    const t = (tickValue - a.value) / (b.value - a.value);
                    return clampCoord(a.coord + (b.coord - a.coord) * t);
                }
            }
        }

        let coord = oldAxis.toGlobalCoord(oldAxis.dataToCoord(tickValue, true));
        if (!isFinite(coord)) {
            return NaN;
        }
        if (anchorsLen >= 1) {
            if (tickValue < oldAnchors[0].value) {
                coord = isGlobalAsc
                    ? Math.min(coord, oldAnchors[0].coord)
                    : Math.max(coord, oldAnchors[0].coord);
            }
            else if (tickValue > oldAnchors[anchorsLen - 1].value) {
                coord = isGlobalAsc
                    ? Math.max(coord, oldAnchors[anchorsLen - 1].coord)
                    : Math.min(coord, oldAnchors[anchorsLen - 1].coord);
            }
        }
        return clampCoord(coord);
    }

    newAxisGroup.traverse(function (el: Element) {
        if (el.isGroup || !el.anid || el.ignore || oldAnidMap[el.anid]) {
            return;
        }
        const parsed = parseEnteringTickAnid(el.anid);
        if (!parsed) {
            return;
        }
        const startCoord = getStartGlobalCoord(parsed.value);
        if (!isFinite(startCoord)) {
            return;
        }

        const displayable = el as Displayable;
        const targetOpacity = displayable.style && displayable.style.opacity != null
            ? displayable.style.opacity
            : 1;

        if (parsed.kind === 'label') {
            const targetProp = isHorizontal
                ? { x: displayable.x, style: { opacity: targetOpacity } }
                : { y: displayable.y, style: { opacity: targetOpacity } };
            displayable.attr(isHorizontal
                ? { x: startCoord, style: { opacity: 0 } }
                : { y: startCoord, style: { opacity: 0 } }
            );
            graphic.updateProps(displayable, targetProp, axisModel, getECData(displayable).dataIndex);
        }
        else if ((el as graphic.Line).shape) {
            const lineEl = el as graphic.Line;
            const targetShape = zrUtil.clone(lineEl.shape);
            const startShape = zrUtil.clone(lineEl.shape);
            if (isHorizontal) {
                startShape.x1 = startCoord;
                startShape.x2 = startCoord;
            }
            else {
                startShape.y1 = startCoord;
                startShape.y2 = startCoord;
            }
            graphic.subPixelOptimizeLine(startShape, lineEl.style && lineEl.style.lineWidth);
            lineEl.attr({
                shape: startShape,
                style: { opacity: 0 }
            });
            graphic.updateProps(
                lineEl,
                { shape: targetShape, style: { opacity: targetOpacity } },
                axisModel,
                getECData(lineEl).dataIndex
            );
        }
    });
}

export class CartesianXAxisView extends CartesianAxisView {
    static type = 'xAxis';
    type = CartesianXAxisView.type;
}
export class CartesianYAxisView extends CartesianAxisView {
    static type = 'yAxis';
    type = CartesianXAxisView.type;
}

export default CartesianAxisView;
