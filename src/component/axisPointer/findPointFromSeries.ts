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
import * as modelUtil from '../../util/model';
import GlobalModel from '../../model/Global';
import Element from 'zrender/src/Element';
import { Payload } from '../../util/types';
import { CoordinateSystem, isCoordinateSystemType } from '../../coord/CoordinateSystem';
import type Cartesian2D from '../../coord/cartesian/Cartesian2D';

/**
 * @param finder contains {seriesIndex, dataIndex, dataIndexInside}
 * @param ecModel
 * @return  {point: [x, y], el: ...} point Will not be null.
 */
export default function findPointFromSeries(finder: {
    seriesIndex?: number
    dataIndex?: number | number[]
    dataIndexInside?: number | number[]
    name?: string | string[]
    isStacked?: boolean
    // If the data item has no position on one of the axes of a cartesian (e.g., its value
    // is `null`), use the center of the cartesian on that axis rather than `NaN`.
    fillEmptyOnAxis?: boolean
}, ecModel: GlobalModel): {
    point: number[]
    el?: Element
} {
    let point: number[] = [];
    const seriesIndex = finder.seriesIndex;
    let seriesModel;
    if (seriesIndex == null || !(
        seriesModel = ecModel.getSeriesByIndex(seriesIndex)
    )) {
        return {
            point: []
        };
    }

    const data = seriesModel.getData();
    const dataIndex = modelUtil.queryDataIndex(data, finder as Payload);
    if (dataIndex == null || dataIndex < 0 || zrUtil.isArray(dataIndex)) {
        return {point: []};
    }

    const el = data.getItemGraphicEl(dataIndex);
    const coordSys = seriesModel.coordinateSystem;

    if (seriesModel.getTooltipPosition) {
        point = seriesModel.getTooltipPosition(dataIndex) || [];
    }
    else if (coordSys && coordSys.dataToPoint) {
        if (finder.isStacked) {
            const baseAxis = coordSys.getBaseAxis();
            const valueAxis = coordSys.getOtherAxis(baseAxis as any);
            const valueAxisDim = valueAxis.dim;
            const baseAxisDim = baseAxis.dim;
            const baseDataOffset = valueAxisDim === 'x' || valueAxisDim === 'radius' ? 1 : 0;
            const baseDim = data.mapDimension(baseAxisDim);
            const stackedData = [];
            stackedData[baseDataOffset] = data.get(baseDim, dataIndex);
            stackedData[1 - baseDataOffset] = data.get(data.getCalculationInfo('stackResultDimension'), dataIndex);
            point = coordSys.dataToPoint(stackedData) || [];
        }
        else {
            point = coordSys.dataToPoint(
                data.getValues(
                    zrUtil.map(coordSys.dimensions, function (dim) {
                        return data.mapDimension(dim);
                    }), dataIndex
                )
            ) || [];
            if (finder.fillEmptyOnAxis) {
                fillEmptyOnAxis(point, coordSys);
            }
        }
    }
    else if (el) {
        // Use graphic bounding rect
        const rect = el.getBoundingRect().clone();
        rect.applyTransform(el.transform);
        point = [
            rect.x + rect.width / 2,
            rect.y + rect.height / 2
        ];
    }

    return {point: point, el: el};
}

/**
 * A data item whose value is empty (like `null`, `NaN`, `'-'`) has no position on the
 * value axis, but it still has a position on the other axis, which is enough to trigger
 * the axisPointer and the tooltip of that axis. Only cartesian is supported currently.
 */
function fillEmptyOnAxis(point: number[], coordSys: CoordinateSystem): void {
    if (!isCoordinateSystemType<Cartesian2D>(coordSys, 'cartesian2d')) {
        return;
    }
    const isXEmpty = !isFinite(point[0]);
    const isYEmpty = !isFinite(point[1]);
    // If both are empty, there is no axis to trigger.
    if (isXEmpty === isYEmpty) {
        return;
    }
    const area = coordSys.getArea();
    if (isXEmpty) {
        point[0] = area.x + area.width / 2;
    }
    else {
        point[1] = area.y + area.height / 2;
    }
}
