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

import SeriesModel from '../../model/Series';
import createSeriesData from '../helper/createSeriesData';
import {
    SeriesOption,
    SeriesOnCartesianOptionMixin,
    SeriesOnPolarOptionMixin,
    ScaleDataValue,
    DefaultStatesMixin,
    StatesMixinBase
} from '../../util/types';
import GlobalModel from '../../model/Global';
import Cartesian2D from '../../coord/cartesian/Cartesian2D';
import SeriesData from '../../data/SeriesData';
import {dimPermutations} from '../../component/marker/MarkAreaView';
import { each } from 'zrender/src/core/util';
import type Axis2D from '../../coord/cartesian/Axis2D';
import type Model from '../../model/Model';
import { CategoryAxisBaseOption } from '../../coord/axisCommonTypes';
import type Axis from '../../coord/Axis';
import { calcBandWidth } from '../../coord/axisBand';
import type OrdinalScale from '../../scale/Ordinal';


export interface BaseBarSeriesOption<StateOption, ExtraStateOption extends StatesMixinBase = DefaultStatesMixin>
    extends SeriesOption<StateOption, ExtraStateOption>,
    SeriesOnCartesianOptionMixin,
    SeriesOnPolarOptionMixin {

    /**
     * Min height of bar
     */
    barMinHeight?: number
    /**
     * Min angle of bar. Available on polar coordinate system.
     */
    barMinAngle?: number

    /**
     * Max width of bar. Defaults to 1 on cartesian coordinate system. Otherwise it's null.
     */
    barMaxWidth?: number | string

    barMinWidth?: number | string

    /**
     * Bar width. Will be calculated automatically.
     * Can be pixel width or percent string.
     */
    barWidth?: number | string

    /**
     * Gap between each bar inside category. Default to be 30%. Can be an aboslute pixel value
     */
    barGap?: string | number

    /**
     * @private
     */
    defaultBarGap?: string | number

    /**
     * Gap between each category. Default to be 20%. can be an absolute pixel value.
     */
    barCategoryGap?: string | number

    large?: boolean
    largeThreshold?: number
}

class BaseBarSeriesModel<Opts extends BaseBarSeriesOption<unknown> = BaseBarSeriesOption<unknown>>
    extends SeriesModel<Opts> {

    static type = 'series.__base_bar__';
    type = BaseBarSeriesModel.type;

    getInitialData(option: Opts, ecModel: GlobalModel): SeriesData {
        return createSeriesData(null, this, {useEncodeDefaulter: true});
    }

    getMarkerPosition(
        value: ScaleDataValue[],
        dims?: typeof dimPermutations[number],
        startingAtTick?: boolean
    ) {
        const coordSys = this.coordinateSystem;
        if (coordSys && coordSys.clampData) {
            // PENDING if clamp ?
            const clampData = coordSys.clampData(value);
            const pt = coordSys.dataToPoint(clampData);
            if (startingAtTick) {
                each(coordSys.getAxes(), function (axis: Axis2D, idx: number) {
                    // If axis type is category, the area covers whole categories
                    if (axis.type === 'category' && dims != null) {
                        const alignTicksWithLabel = (axis.getTickModel() as Model<CategoryAxisBaseOption['axisTick']>)
                            .get('alignWithLabel');

                        // The end of markArea is the far side of the x1/y1 category
                        const isEnd = dims[idx] === 'x1' || dims[idx] === 'y1';
                        // With bands, the area starts and ends between two categories
                        const onBandEdge = axis.onBand && !alignTicksWithLabel;
                        const scale = axis.scale as OrdinalScale;
                        const extent = axis.getExtent();
                        let coord: number;

                        // Calculate from the category, not from `axis.getTicksCoords()`: ticks are
                        // left out when labels do not fit, so the wanted one may not be there.
                        if (scale.count() === (onBandEdge ? 1 : 2)) {
                            // One band, or two categories without band edges: the whole axis
                            coord = extent[isEnd ? 1 : 0];
                        }
                        else if (isNaN(clampData[idx])) {
                            // A category name that does not exist: use the first tick, if any
                            const firstTick = axis.getTicksCoords()[0];
                            if (!firstTick) {
                                return;
                            }
                            coord = firstTick.coord;
                        }
                        // `getRawOrdinalNumber`: as with ticks, the value is a position on a sorted axis
                        else if (onBandEdge) {
                            const halfBand = calcBandWidth(axis).w / 2 * (extent[1] >= extent[0] ? 1 : -1);
                            coord = axis.dataToCoord(scale.getRawOrdinalNumber(clampData[idx]))
                                + (isEnd ? halfBand : -halfBand);
                        }
                        else {
                            // With `boundaryGap: false` the end is at the next category, if there is one
                            const next = isEnd && !alignTicksWithLabel ? 1 : 0;
                            coord = axis.dataToCoord(scale.getRawOrdinalNumber(
                                Math.min(clampData[idx] + next, scale.getExtent()[1])
                            ));
                        }
                        pt[idx] = axis.toGlobalCoord(coord);
                    }
                });
            }
            else {
                const data = this.getData();
                const offset = data.getLayout('offset');
                const size = data.getLayout('size');
                const offsetIndex = (coordSys as Cartesian2D).getBaseAxis().isHorizontal() ? 0 : 1;
                pt[offsetIndex] += offset + size / 2;
            }
            return pt;
        }
        return [NaN, NaN];
    }

    /**
     * @implements
     */
    __requireStartValue(axis: Axis): boolean {
        return this.getBaseAxis() !== axis;
    }

    static defaultOption: BaseBarSeriesOption<unknown, unknown> = {
        // zlevel: 0,
        z: 2,
        coordinateSystem: 'cartesian2d',
        legendHoverLink: true,
        // stack: null

        // Cartesian coordinate system
        // xAxisIndex: 0,
        // yAxisIndex: 0,

        barMinHeight: 0,
        barMinAngle: 0,
        // cursor: null,

        large: false,
        largeThreshold: 400,
        progressive: 3e3,
        progressiveChunkMode: 'mod',

        defaultBarGap: '10%'
    };
}

SeriesModel.registerClass(BaseBarSeriesModel);

export default BaseBarSeriesModel;
