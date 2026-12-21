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


import { each } from 'zrender/src/core/util';
import Element from 'zrender/src/Element';
import * as graphic from '../../util/graphic';
import * as modelUtil from '../../util/model';
import MapDraw from '../../component/helper/MapDraw';
import ChartView from '../../view/Chart';
import MapSeries, { getMainMapSeries, MapDataItemOption, mapSeriesNeedsDrawMap, SERIES_TYPE_MAP } from './MapSeries';
import GlobalModel from '../../model/Global';
import ExtensionAPI from '../../core/ExtensionAPI';
import { Payload, DisplayState, ECElement, RoamPayload } from '../../util/types';
import { setLabelStyle, getLabelStatesModels } from '../../label/labelStyle';
import {
    setStatesFlag,
    Z2_EMPHASIS_LIFT,
    enterEmphasis,
    leaveEmphasis,
    isHighDownDispatcher,
    getHighlightDigit
} from '../../util/states';


class MapView extends ChartView {

    static readonly type = SERIES_TYPE_MAP;
    readonly type = SERIES_TYPE_MAP;

    private _mapDraw: MapDraw;

    render(
        mapModel: MapSeries,
        ecModel: GlobalModel,
        api: ExtensionAPI,
        payload: Payload
    ): void {
        // Not render if it is an toggleSelect action from self
        if (payload && payload.type === 'mapToggleSelect'
            && payload.from === this.uid
        ) {
            return;
        }

        const group = this.group;
        group.removeAll();

        if (mapModel.getHostGeoModel()) {
            return;
        }

        let mapDraw = this._mapDraw;
        if (mapDraw && payload && payload.type === 'geoRoam') {
            mapDraw.resetForLabelLayout();
        }

        // Not update map if it is an roam action from self
        if (!(payload && payload.type === 'geoRoam'
                && payload.componentType === 'series'
                && payload.seriesId === mapModel.id
            )
        ) {
            if (mapSeriesNeedsDrawMap(mapModel)) {
                mapDraw = mapDraw || (this._mapDraw = new MapDraw(api));
                group.add(mapDraw.group);

                mapDraw.draw(mapModel, ecModel, api, this, payload);
            }
            else {
                this._clearMapDraw();
            }
        }
        else {
            mapDraw && group.add(mapDraw.group);
        }

        mapModel.get('showLegendSymbol') && ecModel.getComponent('legend')
            && this._renderSymbols(mapModel);
    }

    /**
     * @implements RoamHostView['__updateOnOwnRoam']
     */
    __updateOnOwnRoam(
        payload: RoamPayload,
        model: MapSeries,
        api: ExtensionAPI
    ): void {
        const mapDraw = this._mapDraw;
        if (mapSeriesNeedsDrawMap(model) && mapDraw) {
            mapDraw.__updateOnOwnRoam(model);
        }
    }

    highlight(
        mapModel: MapSeries,
        ecModel: GlobalModel,
        api: ExtensionAPI,
        payload: Payload
    ): void {
        this._toggleHighlight(mapModel, ecModel, api, payload, 'emphasis');
    }

    downplay(
        mapModel: MapSeries,
        ecModel: GlobalModel,
        api: ExtensionAPI,
        payload: Payload
    ): void {
        this._toggleHighlight(mapModel, ecModel, api, payload, 'normal');
    }

    private _toggleHighlight(
        mapModel: MapSeries,
        ecModel: GlobalModel,
        api: ExtensionAPI,
        payload: Payload,
        state: 'emphasis' | 'normal'
    ): void {
        if (mapModel.getHostGeoModel()) {
            state === 'emphasis'
                ? super.highlight(mapModel, ecModel, api, payload)
                : super.downplay(mapModel, ecModel, api, payload);
            return;
        }

        let mapDraw = this._mapDraw;
        if (!mapDraw && mapModel.seriesGroup) {
            const mainMapSeries = getMainMapSeries(mapModel.seriesGroup);
            if (mainMapSeries) {
                const mainMapView = api.getViewOfSeriesModel(mainMapSeries) as MapView;
                mapDraw = mainMapView && mainMapView._mapDraw;
            }
        }

        if (mapDraw && mapModel.coordinateSystem && mapModel.coordinateSystem.resourceType === 'geoSVG') {
            const data = mapModel.getData(payload && payload.dataType);
            if (!data) {
                state === 'emphasis'
                    ? super.highlight(mapModel, ecModel, api, payload)
                    : super.downplay(mapModel, ecModel, api, payload);
                return;
            }

            const highlightDigit = (payload && payload.highlightKey != null)
                ? getHighlightDigit(payload.highlightKey)
                : null;

            const applyState = function (el: Element): void {
                if (el && isHighDownDispatcher(el)) {
                    (state === 'emphasis' ? enterEmphasis : leaveEmphasis)(el, highlightDigit);
                }
            };

            const applyByName = function (name: string, fallbackEl?: Element): void {
                const dispatchers = name ? mapDraw.findHighDownDispatchers(name, mapModel) : null;
                if (dispatchers && dispatchers.length) {
                    each(dispatchers, applyState);
                }
                else if (fallbackEl) {
                    applyState(fallbackEl);
                }
            };

            if (payload && (payload.dataIndexInside != null || payload.dataIndex != null)) {
                const dataIndex = modelUtil.queryDataIndex(data, payload);
                each(modelUtil.normalizeToArray(dataIndex), function (dataIdx) {
                    if (dataIdx != null && dataIdx >= 0 && dataIdx < data.count()) {
                        applyByName(data.getName(dataIdx), data.getItemGraphicEl(dataIdx));
                    }
                });
            }
            else if (payload && payload.name != null) {
                each(modelUtil.normalizeToArray(payload.name), function (name) {
                    if (name == null || name === '') {
                        return;
                    }
                    const dataIdx = data.indexOfName(name);
                    const fallbackEl = dataIdx >= 0 && dataIdx < data.count()
                        ? data.getItemGraphicEl(dataIdx)
                        : null;
                    applyByName(name, fallbackEl);
                });
            }
            else {
                data.each(function (dataIdx) {
                    applyByName(data.getName(dataIdx), data.getItemGraphicEl(dataIdx));
                });
            }
            return;
        }

        state === 'emphasis'
            ? super.highlight(mapModel, ecModel, api, payload)
            : super.downplay(mapModel, ecModel, api, payload);
    }

    remove(): void {
        this._clearMapDraw();
        this.group.removeAll();
    }

    dispose(): void {
        this._clearMapDraw();
    }

    private _clearMapDraw(): void {
        this._mapDraw && this._mapDraw.remove();
        this._mapDraw = null;
    }

    private _renderSymbols(mapModel: MapSeries): void {
        const originalData = mapModel.originalData;
        const group = this.group;

        originalData.each(originalData.mapDimension('value'), function (value, originalDataIndex) {
            if (isNaN(value as number)) {
                return;
            }

            const layout = originalData.getItemLayout(originalDataIndex);

            if (!layout || !layout.point) {
                // Not exists in map
                return;
            }

            const point = layout.point;
            const offset = layout.offset;

            const circle = new graphic.Circle({
                style: {
                    // Because the special of map draw.
                    // Which needs statistic of multiple series and draw on one map.
                    // And each series also need a symbol with legend color
                    //
                    // Layout and visual are put one the different data
                    // TODO
                    fill: mapModel.getData().getVisual('style').fill
                },
                shape: {
                    cx: point[0] + offset * 9,
                    cy: point[1],
                    r: 3
                },
                silent: true,
                // Do not overlap the first series, on which labels are displayed.
                z2: 8 + (!offset ? Z2_EMPHASIS_LIFT + 1 : 0)
            });

            // Only the series that has the first value on the same region is in charge of rendering the label.
            // But consider the case:
            // series: [
            //     {id: 'X', type: 'map', map: 'm', {data: [{name: 'A', value: 11}, {name: 'B', {value: 22}]},
            //     {id: 'Y', type: 'map', map: 'm', {data: [{name: 'A', value: 21}, {name: 'C', {value: 33}]}
            // ]
            // The offset `0` of item `A` is at series `X`, but of item `C` is at series `Y`.
            // For backward compatibility, we follow the rule that render label `A` by the
            // settings on series `X` but render label `C` by the settings on series `Y`.
            if (!offset) {
                // `mapModel.seriesGroup.f` must not be empty here.
                const fullData = getMainMapSeries(mapModel.seriesGroup).getData();
                const name = originalData.getName(originalDataIndex);

                const fullIndex = fullData.indexOfName(name);

                const itemModel = originalData.getItemModel<MapDataItemOption>(originalDataIndex);
                const labelModel = itemModel.getModel('label');

                const regionGroup = fullData.getItemGraphicEl(fullIndex);

                // `getFormattedLabel` needs to use `getData` inside. Here
                // `mapModel.getData()` is shallow cloned from `mainSeries.getData()`.
                // FIXME
                // If this is not the `mainSeries`, the item model (like label formatter)
                // set on original data item will never get. But it has been working
                // like that from the beginning, and this scenario is rarely encountered.
                // So it won't be fixed until we have to.

                setLabelStyle(circle, getLabelStatesModels(itemModel), {
                    labelFetcher: {
                        getFormattedLabel(idx: number, state: DisplayState) {
                            return mapModel.getFormattedLabel(fullIndex, state);
                        }
                    },
                    defaultText: name
                });
                (circle as ECElement).disableLabelAnimation = true;
                if (!labelModel.get('position')) {
                    circle.setTextConfig({
                        position: 'bottom'
                    });
                }

                (regionGroup as ECElement).onHoverStateChange = function (toState) {
                    setStatesFlag(circle, toState);
                };
            }

            group.add(circle);
        });
    }
}

export default MapView;
