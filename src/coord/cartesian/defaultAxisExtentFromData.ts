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

import { createHashMap, each, HashMap, map } from 'zrender/src/core/util';
import SeriesModel from '../../model/Series';
import {
    isCartesian2DDeclaredSeries, findAxisModels, isCartesian2DInjectedAsDataCoordSys
} from './cartesianAxisHelper';
import { getDataDimensionsOnAxis } from '../axisHelper';
import CartesianAxisModel from './AxisModel';
import type Axis from '../Axis';
import OrdinalScale from '../../scale/Ordinal';
import { OrdinalNumber, StageHandler } from '../../util/types';
import {
    AXIS_EXTENT_INFO_BUILD_FROM_DATA_ZOOM,
    AXIS_EXTENT_INFO_BUILD_FROM_DEFAULT_AXIS_EXTENT,
    scaleRawExtentInfoCreate
} from '../scaleRawExtentInfo';
import { initExtentForUnion, unionExtentFromNumber } from '../../util/model';
import { parseSanitizationFilter, passesSanitizationFilter } from '../../data/helper/dataValueHelper';

/**
 * See test case `test/axis-filter-extent.html`.
 *
 * The responsibility of this processor:
 *  Enable category axis to use the specified `min`/`max` to shrink the extent of the orthogonal axis in
 *  Cartesian2D. That is, if some data item on a category axis is out of the range of `min`/`max`, the
 *  extent of the orthogonal axis will exclude the data items.
 *  A typical case is bar-racing, where bars are sorted dynamically and may only need to
 *  display part of the whole bars.
 *
 * IMPL_MEMO:
 *  - Registered at `PRIORITY.PROCESSOR.FILTER + 10` (just after `dataZoomProcessor`, before `Grid.update`).
 *  - For each triple xAxis-yAxis-series, if either xAxis or yAxis is controlled by a dataZoom,
 *    the triple is ignored in this processor.
 *  - For a category condition axis with `min`/`max` shrinking its range, we filter the orthogonal
 *    non-category axis dimensions and record the filtered extent via `data.setApproximateExtent`.
 *    When `Grid.update` subsequently creates `ScaleRawExtentInfo` for the target axis, it picks up
 *    the filtered approximate extent automatically (respecting `scale`, `boundaryGap`, `min`/`max`, etc.).
 */
export const defaultAxisExtentFromDataProcessor: StageHandler = {

    getTargetSeries: function (ecModel) {
        const seriesModelMap = createHashMap<SeriesModel>();
        ecModel.eachSeries(function (seriesModel: SeriesModel) {
            isCartesian2DDeclaredSeries(seriesModel) && seriesModelMap.set(seriesModel.uid, seriesModel);
        });
        return seriesModelMap;
    },

    overallReset: function (ecModel) {
        const axisRecordMap = createHashMap<AxisRecord>();

        ecModel.eachSeries(function (seriesModel: SeriesModel) {
            // If pie (or other similar series) use cartesian2d, the logic below is
            // probably wrong, therefore skip it temporarily.
            if (!isCartesian2DInjectedAsDataCoordSys(seriesModel)) {
                return;
            }

            const axesModelMap = findAxisModels(seriesModel);
            const xAxisModel = axesModelMap.xAxisModel;
            const yAxisModel = axesModelMap.yAxisModel;
            const xAxis = xAxisModel.axis;
            const yAxis = yAxisModel.axis;

            // If either axis is controlled by dataZoom, use the rule of dataZoom
            // rather than adopting the rules here.
            if (isControlledByDataZoom(xAxis) || isControlledByDataZoom(yAxis)) {
                return;
            }

            let condAxis: Axis;
            let condExtent: number[];
            let tarAxis: Axis;

            // For simplicity, safety and performance, only adopt this feature on category axis.
            if (xAxis.type === 'category' && yAxis.type !== 'category') {
                const xRecord = prepareConditionAxisRecord(axisRecordMap, xAxisModel);
                if (xRecord.isShrunk) {
                    condAxis = xAxis;
                    condExtent = xRecord.effMM;
                    tarAxis = yAxis;
                }
            }
            else if (yAxis.type === 'category' && xAxis.type !== 'category') {
                const yRecord = prepareConditionAxisRecord(axisRecordMap, yAxisModel);
                if (yRecord.isShrunk) {
                    condAxis = yAxis;
                    condExtent = yRecord.effMM;
                    tarAxis = xAxis;
                }
            }

            if (!condAxis) {
                return;
            }

            const data = seriesModel.getData();
            const condDims = getDataDimensionsOnAxis(data, condAxis.dim);
            const tarDims = getDataDimensionsOnAxis(data, tarAxis.dim);
            const condDimsLen = condDims.length;
            const tarDimsLen = tarDims.length;

            if (!condDimsLen || !tarDimsLen) {
                return;
            }

            const condScale = condAxis.scale as OrdinalScale;
            const catLen = condScale.getOrdinalMeta().categories.length;
            const condMin = condExtent[0];
            const condMax = condExtent[1];
            const tarFilter = tarAxis.scale.getFilter
                ? parseSanitizationFilter(tarAxis.scale.getFilter())
                : null;

            const tarDimExtents = map(tarDims, function () {
                return initExtentForUnion();
            });

            const singleCondDim = condDimsLen === 1 ? condDims[0] : null;
            const singleTarDim = tarDimsLen === 1 ? tarDims[0] : null;
            const dataLen = data.count();

            // Simple optimization for the vast majority of cases.
            if (singleCondDim && singleTarDim) {
                for (let dataIdx = 0; dataIdx < dataLen; dataIdx++) {
                    const condVal = data.get(singleCondDim, dataIdx) as number;
                    if (isOrdinalInRange(condScale, condVal, catLen, condMin, condMax)) {
                        const tarVal = data.get(singleTarDim, dataIdx) as number;
                        if (!tarFilter || passesSanitizationFilter(tarFilter, tarVal)) {
                            unionExtentFromNumber(tarDimExtents[0], tarVal);
                        }
                    }
                }
            }
            else {
                for (let dataIdx = 0; dataIdx < dataLen; dataIdx++) {
                    for (let j = 0; j < condDimsLen; j++) {
                        const condVal = data.get(condDims[j], dataIdx) as number;
                        if (isOrdinalInRange(condScale, condVal, catLen, condMin, condMax)) {
                            for (let k = 0; k < tarDimsLen; k++) {
                                const tarVal = data.get(tarDims[k], dataIdx) as number;
                                if (!tarFilter || passesSanitizationFilter(tarFilter, tarVal)) {
                                    unionExtentFromNumber(tarDimExtents[k], tarVal);
                                }
                            }
                            // Any one dim is in range means satisfied.
                            break;
                        }
                    }
                }
            }

            each(tarDimExtents, function (tarDimExtent, i) {
                data.setApproximateExtent(tarDimExtent, tarDims[i]);
            });
        });
    }
};

type AxisRecord = {
    isShrunk: boolean;
    effMM?: number[];
};

function isControlledByDataZoom(axis: Axis): boolean {
    const rawExtentInfo = axis.scale.rawExtentInfo;
    return rawExtentInfo != null && rawExtentInfo.from === AXIS_EXTENT_INFO_BUILD_FROM_DATA_ZOOM;
}

function prepareConditionAxisRecord(
    axisRecordMap: HashMap<AxisRecord>,
    axisModel: CartesianAxisModel
): AxisRecord {
    let record = axisRecordMap.get(axisModel.uid);
    if (record) {
        return record;
    }

    const axis = axisModel.axis;
    const scale = axis.scale as OrdinalScale;

    if (axisModel.get('min', true) == null && axisModel.get('max', true) == null) {
        return axisRecordMap.set(axisModel.uid, { isShrunk: false });
    }

    scaleRawExtentInfoCreate(axis, AXIS_EXTENT_INFO_BUILD_FROM_DEFAULT_AXIS_EXTENT);
    const rawExtentResult = scale.rawExtentInfo.makeFinal();
    const effMM = rawExtentResult.effMM;
    const catLen = scale.getOrdinalMeta().categories.length;

    const isShrunk = !rawExtentResult.isBlank
        && catLen > 0
        && (effMM[0] > 0 || effMM[1] < catLen - 1);

    if (isShrunk) {
        // Ensure sortInfo (e.g. from realtimeSort) is applied before checking tick numbers.
        scale.setSortInfo(axisModel.get('categorySortInfo'));
    }

    record = {
        isShrunk: isShrunk,
        effMM: effMM
    };
    return axisRecordMap.set(axisModel.uid, record);
}

function isOrdinalInRange(
    scale: OrdinalScale,
    val: OrdinalNumber,
    catLen: number,
    condMin: number,
    condMax: number
): boolean {
    if (val >= 0 && val < catLen) {
        const tickNum = scale.getTickNumber(val);
        return tickNum >= condMin && tickNum <= condMax;
    }
    return false;
}
