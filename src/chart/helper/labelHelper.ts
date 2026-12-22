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


import {retrieveRawValue} from '../../data/helper/dataProvider';
import SeriesData from '../../data/SeriesData';
import { InterpolatableValue } from '../../util/types';
import { isArray } from 'zrender/src/core/util';
import type Element from 'zrender/src/Element';
import type Model from '../../model/Model';
import type SeriesModel from '../../model/Series';
import { getLabelStatesModels, setLabelStyle } from '../../label/labelStyle';

/**
 * @return label string. Not null/undefined
 */
export function getDefaultLabel(
    data: SeriesData,
    dataIndex: number
): string {
    const labelDims = data.mapDimensionsAll('defaultedLabel');
    const len = labelDims.length;

    // Simple optimization (in lots of cases, label dims length is 1)
    if (len === 1) {
        const rawVal = retrieveRawValue(data, dataIndex, labelDims[0]);
        return rawVal != null ? rawVal + '' : null;
    }
    else if (len) {
        const vals = [];
        for (let i = 0; i < labelDims.length; i++) {
            vals.push(retrieveRawValue(data, dataIndex, labelDims[i]));
        }
        return vals.join(' ');
    }
}

export function getDefaultInterpolatedLabel(
    data: SeriesData,
    interpolatedValue: InterpolatableValue
): string {
    const labelDims = data.mapDimensionsAll('defaultedLabel');
    if (!isArray(interpolatedValue)) {
        return interpolatedValue + '';
    }

    const vals = [];
    for (let i = 0; i < labelDims.length; i++) {
        const dimIndex = data.getDimensionIndex(labelDims[i]);
        if (dimIndex >= 0) {
            vals.push(interpolatedValue[dimIndex]);
        }
    }
    return vals.join(' ');
}

export function setItemLabel(host: Element, model: Model, data: SeriesData, index: number) {
    setLabelStyle(host, getLabelStatesModels(model), {
        labelFetcher: data.hostModel as SeriesModel,
        labelDataIndex: index,
        defaultText: () => getDefaultLabel(data, index) || data.getName(index)
    });
}

// Line and ribbon labels need a path anchor, not a corner of their bounding box.
// Resolve the anchor on every position update so that it follows shape animations.
export function setPathLabel(
    host: Element, data: SeriesData, index: number, model: Model,
    anchor: (position: 'start' | 'middle' | 'end') => number[]
) {
    const series = data.hostModel as SeriesModel;
    setLabelStyle(host, getLabelStatesModels(model), {
        labelDataIndex: index,
        labelFetcher: {
            getFormattedLabel(idx, state, type, dim, formatter, extra) {
                return series.getFormattedLabel(idx, state, data.dataType, dim, formatter, extra);
            }
        },
        defaultText: () => data.getName(index) || String(series.getRawValue(index, data.dataType) ?? '')
    });
    if (host.getTextContent()) {
        host.setTextConfig({local: true});
        host.calculateTextPosition = (out, config) => {
            const pos = String(config.position);
            const point = anchor(/start/i.test(pos) ? 'start' : /end/i.test(pos) ? 'end' : 'middle');
            const distance = isArray(config.distance) ? config.distance[1] : config.distance;
            const side = /Top$/.test(pos) ? -1 : /Bottom$/.test(pos) ? 1 : 0;
            out.x = point[0];
            out.y = point[1] + side * (distance || 0);
            out.align = 'center';
            out.verticalAlign = side < 0 ? 'bottom' : side > 0 ? 'top' : 'middle';
            return out;
        };
    }
}
