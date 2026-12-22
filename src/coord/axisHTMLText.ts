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

import { isObject } from 'zrender/src/core/util';
import { Dictionary } from 'zrender/src/core/types';
import Text from 'zrender/src/graphic/Text';
import BoundingRect from 'zrender/src/core/BoundingRect';
import { createTextStyle, resolveHTMLText } from '../label/labelStyle';
import { configureComponentHTMLLayout } from '../label/htmlLabelLayout';
import Model from '../model/Model';
import { makeInner } from '../util/model';
import { HTMLTextOption, ScaleTick } from '../util/types';
import type Axis from './Axis';
import { AxisBaseOptionCommon, AxisLabelBaseOptionNuance, CategoryAxisBaseOption } from './axisCommonTypes';
import { getTickValueOutermost } from './axisHelper';

type LabelModel = Model<AxisBaseOptionCommon['axisLabel']>;

interface PreparedText {
    factory: unknown
    text: string
    node: HTMLElement
    rect?: BoundingRect
}

// Axis instances are recreated for each main update. Share the *same* detached node
// across interval sampling, grid estimation and rendering, including failed factories.
// A sampled index can differ from the final visible index after interval filtering.
const inner = makeInner<{entries?: Dictionary<PreparedText>}, Axis>();

function prepare<P extends {text: string}>(
    axis: Axis, key: string, model: Model<HTMLTextOption<P>>, params: P, el: Text
) {
    const store = inner(axis);
    const entries = store.entries || (store.entries = {});
    const factory = model.get('htmlFormatter');
    let entry = entries[key];
    if (!entry || entry.factory !== factory || entry.text !== params.text) {
        entry = entries[key] = {factory, text: params.text, node: resolveHTMLText(factory, params)};
    }
    if (el && entry.node) {
        el.setStyle({html: entry.node, htmlRevision: 1});
        configureComponentHTMLLayout(el, axis.model.ecModel, {
            htmlLayout: model.get('htmlLayout'), htmlPriority: model.get('htmlPriority')
        }, params);
    }
    return entry;
}

export function applyAxisHTMLName(
    axis: Axis, model: Model<AxisBaseOptionCommon['nameTextStyle']>, name: string, el: Text
) {
    if (axis.model.ecModel.supportsHTMLText && model.get('renderMode') === 'html') {
        prepare(axis, 'name', model, {
            name, text: name, axisIndex: axis.model.componentIndex, axisDim: axis.dim
        }, el);
    }
}

export function axisLabelModelForTick(
    model: LabelModel, data: CategoryAxisBaseOption['data'], tickValue: number
): LabelModel {
    const item = data && data[tickValue];
    return isObject(item) && item.textStyle
        ? new Model(item.textStyle, model, model.ecModel)
        : model;
}

export function applyAxisHTMLLabel(
    axis: Axis, model: LabelModel, tickValue: number, raw: string, text: string, index: number, el?: Text
) {
    if (axis.model.ecModel.supportsHTMLText && model.get('renderMode') === 'html') {
        return prepare(axis, tickValue + ':' + index, model, {
            value: axis.type === 'category' ? raw : tickValue,
            text, index, axisIndex: axis.model.componentIndex, axisDim: axis.dim
        }, el);
    }
}

export function createAxisHTMLLabelMeasurer(axis: Axis) {
    const axisModel = axis.model;
    if (!axisModel.ecModel?.supportsHTMLText || axisModel.get('show') === false) {
        return;
    }
    const model = axis.getLabelModel();
    if (!model.get('show') || model.get('renderMode') !== 'html') {
        return;
    }
    const data = axisModel.getCategories && axisModel.getCategories(true);
    return function (tick: ScaleTick, text: string, index: number) {
        const value = getTickValueOutermost(axis.scale, tick);
        const itemModel = axisLabelModelForTick(model, data, value);
        const entry = applyAxisHTMLLabel(axis, itemModel, value, axis.scale.getLabel(tick), text, index);
        if (entry && entry.node) {
            if (!entry.rect) {
                const style = createTextStyle<AxisLabelBaseOptionNuance>(itemModel, {
                    html: entry.node, text, align: 'center', verticalAlign: 'top'
                });
                entry.rect = new Text({style}).getBoundingRect();
            }
            return entry.rect;
        }
    };
}
