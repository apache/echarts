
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


import { clone, extend, retrieve3 } from 'zrender/src/core/util';
import * as graphic from '../../util/graphic';
import { setStatesStylesFromModel, toggleHoverEmphasis } from '../../util/states';
import ChartView from '../../view/Chart';
import GlobalModel from '../../model/Global';
import ExtensionAPI from '../../core/ExtensionAPI';
import { Payload, ColorString, ECElement } from '../../util/types';
import ZRText from 'zrender/src/graphic/Text';
import SeriesData from '../../data/SeriesData';
import PieSeriesModel, {PieDataItemOption, SERIES_TYPE_PIE} from './PieSeries';
import labelLayout from './labelLayout';
import { setLabelLineStyle, getLabelLineStatesModels } from '../../label/labelGuideHelper';
import { setLabelStyle, getLabelStatesModels } from '../../label/labelStyle';
import { getSectorCornerRadius } from '../helper/sectorHelper';
import { saveOldStyle } from '../../animation/basicTransition';
import { getSeriesLayoutData } from './pieLayout';


/**
 * Piece of pie including Sector, Label, LabelLine
 */
class PiePiece extends graphic.Sector {

    constructor(data: SeriesData, idx: number, startAngle: number) {
        super();

        this.z2 = 2;

        const text = new graphic.Text();

        this.setTextContent(text);

        this.updateData(data, idx, startAngle, true);
    }

    updateData(data: SeriesData, idx: number, startAngle?: number, firstCreate?: boolean): void {
        const sector = this;

        const seriesModel = data.hostModel as PieSeriesModel;
        const itemModel = data.getItemModel<PieDataItemOption>(idx);
        const emphasisModel = itemModel.getModel('emphasis');
        const layout = data.getItemLayout(idx) as graphic.Sector['shape'];
        // cornerRadius & innerCornerRadius doesn't exist in the item layout. Use `0` if null value is specified.
        // see `setItemLayout` in `pieLayout.ts`.
        const sectorShape = extend(
            getSectorCornerRadius(itemModel.getModel('itemStyle'), layout, true),
            layout
        );

        // Ignore NaN data.
        if (isNaN(sectorShape.startAngle)) {
            // Use NaN shape to avoid drawing shape.
            sector.setShape(sectorShape);
            return;
        }

        if (firstCreate) {
            sector.setShape(sectorShape);

            const animationType = seriesModel.getShallow('animationType');
            if (seriesModel.ecModel.ssr) {
                // Use scale animation in SSR mode(opacity?)
                // Because CSS SVG animation doesn't support very customized shape animation.
                graphic.initProps(sector, {
                    scaleX: 0,
                    scaleY: 0
                }, seriesModel, { dataIndex: idx, isFrom: true});
                sector.originX = sectorShape.cx;
                sector.originY = sectorShape.cy;
            }
            else if (animationType === 'scale') {
                sector.shape.r = layout.r0;
                graphic.initProps(sector, {
                    shape: {
                        r: layout.r
                    }
                }, seriesModel, idx);
            }
            // Expansion
            else {
                if (startAngle != null) {
                    sector.setShape({ startAngle, endAngle: startAngle });
                    graphic.initProps(sector, {
                        shape: {
                            startAngle: layout.startAngle,
                            endAngle: layout.endAngle
                        }
                    }, seriesModel, idx);
                }
                else {
                    sector.shape.endAngle = layout.startAngle;
                    graphic.updateProps(sector, {
                        shape: {
                            endAngle: layout.endAngle
                        }
                    }, seriesModel, idx);
                }
            }
        }
        else {
            saveOldStyle(sector);
            // Transition animation from the old shape
            graphic.updateProps(sector, {
                shape: sectorShape
            }, seriesModel, idx);
        }

        sector.useStyle(data.getItemVisual(idx, 'style'));

        setStatesStylesFromModel(sector, itemModel);

        const midAngle = (layout.startAngle + layout.endAngle) / 2;
        const offset = seriesModel.get('selectedOffset');
        const dx = Math.cos(midAngle) * offset;
        const dy = Math.sin(midAngle) * offset;

        const cursorStyle = itemModel.getShallow('cursor');
        cursorStyle && sector.attr('cursor', cursorStyle);

        this._updateLabel(seriesModel, data, idx);

        sector.ensureState('emphasis').shape = extend({
            r: layout.r + (emphasisModel.get('scale')
                ? (emphasisModel.get('scaleSize') || 0) : 0)
        }, getSectorCornerRadius(emphasisModel.getModel('itemStyle'), layout));
        extend(sector.ensureState('select'), {
            x: dx,
            y: dy,
            shape: getSectorCornerRadius(itemModel.getModel(['select', 'itemStyle']), layout)
        });
        extend(sector.ensureState('blur'), {
            shape: getSectorCornerRadius(itemModel.getModel(['blur', 'itemStyle']), layout)
        });

        const labelLine = sector.getTextGuideLine();
        const labelText = sector.getTextContent();

        labelLine && extend(labelLine.ensureState('select'), {
            x: dx,
            y: dy
        });
        // TODO: needs dx, dy in zrender?
        extend(labelText.ensureState('select'), {
            x: dx,
            y: dy
        });

        toggleHoverEmphasis(
            this, emphasisModel.get('focus'), emphasisModel.get('blurScope'), emphasisModel.get('disabled')
        );
    }

    private _updateLabel(seriesModel: PieSeriesModel, data: SeriesData, idx: number): void {
        const sector = this;
        const itemModel = data.getItemModel<PieDataItemOption>(idx);
        const labelLineModel = itemModel.getModel('labelLine');

        const style = data.getItemVisual(idx, 'style');
        const visualColor = style && style.fill as ColorString;
        const visualOpacity = style && style.opacity;

        setLabelStyle(
            sector,
            getLabelStatesModels(itemModel),
            {
                labelFetcher: data.hostModel as PieSeriesModel,
                labelDataIndex: idx,
                inheritColor: visualColor,
                defaultOpacity: visualOpacity,
                defaultText: seriesModel.getFormattedLabel(idx, 'normal')
                    || data.getName(idx)
            }
        );
        const labelText = sector.getTextContent();

        // Set textConfig on sector.
        sector.setTextConfig({
            // reset position, rotation
            position: null,
            rotation: null,
        });

        // Make sure update style on labelText after setLabelStyle.
        // Because setLabelStyle will replace a new style on it.
        labelText.attr({
            z2: 10
        });

        const labelPosition = itemModel.get(['label', 'position']);
        if (labelPosition !== 'outside' && labelPosition !== 'outer') {
            sector.removeTextGuideLine();
        }
        else {
            let polyline = this.getTextGuideLine();
            if (!polyline) {
                polyline = new graphic.Polyline();
                this.setTextGuideLine(polyline);
            }

            // Default use item visual color
            setLabelLineStyle(this, getLabelLineStatesModels(itemModel), {
                stroke: visualColor,
                opacity: retrieve3(labelLineModel.get(['lineStyle', 'opacity']), visualOpacity, 1)
            });
        }
    }
}


interface CenterLabelEntry {
    sector: PiePiece;
    label: ZRText;
    /**
     * Visibility of the label in normal state. Center labels all sit at the same
     * point, so at most one of them is visible when none is emphasized.
     */
    baseIgnore: boolean;
    /**
     * Whether the label is expected to be visible when its own sector is
     * emphasized.
     */
    emphasisVisible: boolean;
    emphasized: boolean;
}

function hasVisibleEmphasizedCenterLabel(entries: CenterLabelEntry[]): boolean {
    for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        if (entry.emphasized && entry.emphasisVisible) {
            return true;
        }
    }
    return false;
}

function refreshCenterLabelVisibility(entries: CenterLabelEntry[]): void {
    const hasVisibleEmphasized = hasVisibleEmphasizedCenterLabel(entries);
    for (let i = 0; i < entries.length; i++) {
        const entry = entries[i];
        let ignore: boolean;
        if (hasVisibleEmphasized) {
            // Only the emphasized center label should be visible. Do not force
            // the emphasized label visible here: its emphasis state is applied
            // later by `stateProxy`, and zrender restores the normal-state
            // `ignore` value when the state is cleared.
            ignore = entry.emphasized && entry.emphasisVisible ? entry.baseIgnore : true;
        }
        else {
            ignore = entry.baseIgnore;
        }
        entry.label.ignore = ignore;
        entry.label.markRedraw();
    }
}


class PieView extends ChartView {

    static readonly type = SERIES_TYPE_PIE;
    readonly type = SERIES_TYPE_PIE;

    ignoreLabelLineUpdate = true;

    private _data: SeriesData;
    private _emptyCircleSector: graphic.Sector;

    render(seriesModel: PieSeriesModel, ecModel: GlobalModel, api: ExtensionAPI, payload: Payload): void {
        const data = seriesModel.getData();

        const oldData = this._data;
        const group = this.group;

        let startAngle: number;
        // First render
        if (!oldData && data.count() > 0) {
            let shape = data.getItemLayout(0) as graphic.Sector['shape'];
            for (let s = 1; isNaN(shape && shape.startAngle) && s < data.count(); ++s) {
                shape = data.getItemLayout(s);
            }
            if (shape) {
                startAngle = shape.startAngle;
            }
        }

        // remove empty-circle if it exists
        if (this._emptyCircleSector) {
            group.remove(this._emptyCircleSector);
        }
        // when all data are filtered, show lightgray empty circle
        if (data.count() === 0 && seriesModel.get('showEmptyCircle')) {
            const layoutData = getSeriesLayoutData(seriesModel);
            const sector = new graphic.Sector({
                shape: clone(layoutData)
            });
            sector.useStyle(seriesModel.getModel('emptyCircleStyle').getItemStyle());
            this._emptyCircleSector = sector;
            group.add(sector);
        }

        data.diff(oldData)
            .add(function (idx) {
                const piePiece = new PiePiece(data, idx, startAngle);

                data.setItemGraphicEl(idx, piePiece);

                group.add(piePiece);
            })
            .update(function (newIdx, oldIdx) {
                const piePiece = oldData.getItemGraphicEl(oldIdx) as PiePiece;

                piePiece.updateData(data, newIdx, startAngle);

                piePiece.off('click');

                group.add(piePiece);
                data.setItemGraphicEl(newIdx, piePiece);
            })
            .remove(function (idx) {
                const piePiece = oldData.getItemGraphicEl(idx);
                if (piePiece) {
                    (piePiece as unknown as ECElement).onHoverStateChange = null;
                    graphic.removeElementWithFadeOut(piePiece, seriesModel, idx);
                }
            })
            .execute();

        labelLayout(seriesModel);
        this._updateCenterLabels(seriesModel, data);

        // Always use initial animation.
        if (seriesModel.get('animationTypeUpdate') !== 'expansion') {
            this._data = data;
        }
    }

    private _updateCenterLabels(seriesModel: PieSeriesModel, data: SeriesData): void {
        const entries: CenterLabelEntry[] = [];
        const minShowLabelRadian = (seriesModel.get('minShowLabelAngle') || 0) * Math.PI / 180;
        let hasShownNormalLabel = false;

        data.each((idx: number) => {
            const sector = data.getItemGraphicEl(idx) as PiePiece;
            if (!sector) {
                return;
            }
            const textEl = sector.getTextContent();
            // Reset hooks from a previous render; only center labels set them.
            (sector as unknown as ECElement).onHoverStateChange = null;
            if (!textEl) {
                return;
            }
            const itemModel = data.getItemModel<PieDataItemOption>(idx);
            const labelModel = itemModel.getModel('label');
            const labelPosition = labelModel.get('position')
                || itemModel.get(['emphasis', 'label', 'position']);
            const isCenter = labelPosition === 'center';
            // Center labels share the same position and manage their normal/emphasis
            // visibility in `_updateCenterLabels`, so exclude them from LabelManager's
            // generic layout/overlap handling (labelLayout callbacks do not apply).
            (textEl as unknown as ECElement).disableLabelLayout = isCenter;
            if (!isCenter) {
                return;
            }

            const normalShow = !!labelModel.getShallow('show');
            const emphasisShow = itemModel.getModel(['emphasis', 'label']).getShallow('show');
            const shape = sector.shape;
            const notShown = Math.abs(shape.endAngle - shape.startAngle) < minShowLabelRadian
                || isNaN(textEl.x)
                || isNaN(textEl.y);
            const canShowNormal = !notShown && !textEl.ignore;
            const baseIgnore = !(canShowNormal && !hasShownNormalLabel);
            if (!baseIgnore) {
                hasShownNormalLabel = true;
            }
            // When `emphasis.label.show` is explicitly false while the normal
            // label is shown, keep the normal visibility instead of hiding the
            // only visible center label on hover.
            const emphasisVisible = !notShown
                && (emphasisShow == null ? normalShow : !!emphasisShow);

            textEl.ignore = baseIgnore;
            const entry: CenterLabelEntry = {
                sector,
                label: textEl,
                baseIgnore,
                emphasisVisible,
                emphasized: false
            };
            entries.push(entry);

            (sector as unknown as ECElement).onHoverStateChange = function (toState) {
                entry.emphasized = toState === 'emphasis';
                refreshCenterLabelVisibility(entries);
            };

            const originStateProxy = textEl.stateProxy as (
                this: ZRText, stateName: string, targetStates?: string[]
            ) => ReturnType<ZRText['stateProxy']>;
            textEl.stateProxy = (function (this: ZRText, stateName: string, targetStates?: string[]) {
                const state = originStateProxy
                    ? originStateProxy.call(this, stateName, targetStates)
                    : this.states[stateName];
                if (stateName !== 'emphasis' || !state) {
                    return state;
                }
                const adjustedState = extend({}, state);
                if (hasVisibleEmphasizedCenterLabel(entries)) {
                    adjustedState.ignore = !(entry.emphasized && entry.emphasisVisible);
                }
                else {
                    // No visible emphasized center label: keep the normal-state
                    // visibility instead of letting `emphasis.label.show: false`
                    // hide the only visible center label.
                    delete adjustedState.ignore;
                }
                return adjustedState;
            }) as ZRText['stateProxy'];
        });
    }

    dispose() {}

    containPoint(point: number[], seriesModel: PieSeriesModel): boolean {
        const data = seriesModel.getData();
        const itemLayout = data.getItemLayout(0);
        if (itemLayout) {
            const dx = point[0] - itemLayout.cx;
            const dy = point[1] - itemLayout.cy;
            const radius = Math.sqrt(dx * dx + dy * dy);
            return radius <= itemLayout.r && radius >= itemLayout.r0;
        }
    }
}

export default PieView;
