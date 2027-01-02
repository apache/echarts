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
import ExtensionAPI from '../../core/ExtensionAPI';
import { ZRenderType } from 'zrender/src/zrender';
import { TooltipOption, TopLevelFormatterParams } from './TooltipModel';
import { ZRColor } from '../../util/types';
import Model from '../../model/Model';
import ZRText, { TextStyleProps } from 'zrender/src/graphic/Text';
import { TooltipMarkupStyleCreator, getPaddingFromTooltipModel } from './tooltipMarkup';
import { throwError, warn } from '../../util/log';
import { convertToColorString } from '../../util/format';

class TooltipRichContent {

    private _zr: ZRenderType;

    private _show = false;

    private _styleCoord: [number, number, number, number] = [0, 0, 0, 0];

    private _hideTimeout: number;

    private _alwaysShowContent: boolean = false;

    private _enterable = true;

    private _inContent: boolean;

    private _hideDelay: number;

    el: ZRText;

    private _body: HTMLDivElement;
    private _factory: TooltipOption['htmlFormatter'];
    private _previous: HTMLElement;
    private _revision = 0;

    constructor(api: ExtensionAPI, private _htmlCanvas?: boolean, supported?: boolean) {
        if (_htmlCanvas && supported) {
            const body = this._body = api.getDom().ownerDocument.createElement('div');
            body.style.whiteSpace = 'pre';
            body.style.width = 'max-content';
            body.onmouseenter = () => {
                if (this._enterable) {
                    clearTimeout(this._hideTimeout);
                    this._show = this._inContent = true;
                }
            };
            body.onmouseleave = () => {
                if (this._enterable) {
                    this._inContent = false;
                    this.hideLater(this._hideDelay);
                }
            };
        }
        this._zr = api.getZr();
        makeStyleCoord(this._styleCoord, this._zr, api.getWidth() / 2, api.getHeight() / 2);
    }

    /**
     * Update when tooltip is rendered
     */
    update(tooltipModel: Model<TooltipOption>) {
        const alwaysShowContent = tooltipModel.get('alwaysShowContent');
        alwaysShowContent && this._moveIfResized();

        // update alwaysShowContent
        this._alwaysShowContent = alwaysShowContent;
    }

    show() {
        if (this._hideTimeout) {
            clearTimeout(this._hideTimeout);
        }

        this.el.show();
        this._show = true;
    }

    formatHTML(model: Model<TooltipOption>, params: TopLevelFormatterParams) {
        const factory = this._body && model.get('htmlFormatter');
        const previous = factory === this._factory ? this._previous : null;
        this._factory = null;
        this._previous = null;
        if (zrUtil.isFunction(factory)) {
            try {
                const node = previous ? factory(params, previous) : factory(params);
                if (node instanceof HTMLElement && !node.contains(this._body)
                    && (!node.parentNode || node === previous && node.parentNode === this._body)) {
                    this._factory = factory;
                    this._previous = node;
                    return node;
                }
            }
            catch (e) {
                if (__DEV__) {
                    warn('HTML tooltip factory failed. Using the tooltip formatter.');
                }
            }
        }
    }

    /**
     * Keep the same drawable and wrapper so hover updates do not detach focused controls.
     * The regular formatter may also return detached nodes or literal text. Never use innerHTML.
     */
    private _setBody(
        content: string | HTMLElement | HTMLElement[],
        markup: TooltipMarkupStyleCreator,
        model: Model<TooltipOption>,
        borderColor: ZRColor
    ) {
        const body = this._body;
        const textStyle = model.getModel('textStyle');
        const css = body.style;
        css.font = textStyle.getFont();
        css.lineHeight = (textStyle.get('lineHeight') || 22) + 'px';
        css.color = textStyle.getTextColor() || '';
        css.backgroundColor = model.get('backgroundColor');
        css.borderStyle = 'solid';
        css.borderColor = convertToColorString(borderColor);
        css.borderWidth = model.get('borderWidth') + 'px';
        css.borderRadius = model.get('borderRadius') + 'px';
        css.padding = zrUtil.normalizeCssArray(getPaddingFromTooltipModel(model, 'richText')).join('px ') + 'px';
        if (zrUtil.isObject(content)) {
            const nodes = zrUtil.isArray(content) ? content : [content];
            let valid = true;
            let identical = nodes.length === body.childNodes.length;
            for (let i = 0; i < nodes.length; i++) {
                const node = nodes[i];
                if (!(node instanceof HTMLElement) || node.contains(body)
                    || node.parentNode && node.parentNode !== body) {
                    valid = false;
                    break;
                }
                identical = identical && node === body.childNodes[i];
            }
            if (valid) {
                if (!identical) {
                    body.replaceChildren.apply(body, nodes);
                }
            }
            else {
                // A formatter must never move a node from another DOM owner.
                body.textContent = nodeText(content);
            }
        }
        else {
            // Drop only the generated rich-text run delimiters, retaining names and values.
            body.textContent = String(content == null ? '' : content).replace(
                /\{(__EC_aUTo_\d+)\|([^}]*)\}/g,
                (match, id, value) => {
                    const style = markup.richTextStyles[id];
                    return !style ? match : style.backgroundColor ? '●' : (style.padding ? '  ' : '') + value;
                }
            );
        }
        this._hideDelay = model.get('hideDelay');
        if (!this.el) {
            this.el = new ZRText();
            this._zr.add(this.el);
        }
        this.el.silent = !this._enterable;
        this.el.z = model.get('z');
        this.el.zlevel = model.get('zlevel') || 0;
        this.el.setStyle({
            html: body, htmlRevision: ++this._revision, text: body.textContent,
            align: 'left', verticalAlign: 'top'
        });
    }

    /**
     * Set tooltip content
     */
    setContent(
        content: string | HTMLElement | HTMLElement[],
        markupStyleCreator: TooltipMarkupStyleCreator,
        tooltipModel: Model<TooltipOption>,
        borderColor: ZRColor,
        arrowPosition: TooltipOption['position']
    ) {
        if (this._body) {
            this._setBody(content, markupStyleCreator, tooltipModel, borderColor);
            return;
        }
        if (this._htmlCanvas && zrUtil.isObject(content)) {
            content = nodeText(content);
        }
        if (zrUtil.isObject(content)) {
            throwError(__DEV__ ? 'Passing DOM nodes as content is not supported in richText tooltip!' : '');
        }
        if (this.el) {
            this._zr.remove(this.el);
        }

        const textStyleModel = tooltipModel.getModel('textStyle');

        this.el = new ZRText({
            style: {
                rich: markupStyleCreator.richTextStyles,
                text: content as string,
                lineHeight: 22,
                borderWidth: 1,
                borderColor: borderColor as string,
                textShadowColor: textStyleModel.get('textShadowColor'),
                fill: tooltipModel.get(['textStyle', 'color']),
                padding: getPaddingFromTooltipModel(tooltipModel, 'richText'),
                verticalAlign: 'top',
                align: 'left'
            },
            z: tooltipModel.get('z')
        });
        zrUtil.each([
            'backgroundColor', 'borderRadius', 'shadowColor', 'shadowBlur', 'shadowOffsetX', 'shadowOffsetY'
        ] as const, propName => {
            (this.el.style as any)[propName] = tooltipModel.get(propName);
        });
        zrUtil.each([
            'textShadowBlur', 'textShadowOffsetX', 'textShadowOffsetY'
        ] as const, propName => {
            this.el.style[propName] = textStyleModel.get(propName) || 0;
        });

        this._zr.add(this.el);

        const self = this;
        this.el.on('mouseover', function () {
            // clear the timeout in hideLater and keep showing tooltip
            if (self._enterable) {
                clearTimeout(self._hideTimeout);
                self._show = true;
            }
            self._inContent = true;
        });
        this.el.on('mouseout', function () {
            if (self._enterable) {
                if (self._show) {
                    self.hideLater(self._hideDelay);
                }
            }
            self._inContent = false;
        });
    }

    setEnterable(enterable?: boolean) {
        this._enterable = enterable;
        if (this._body) {
            this._body.toggleAttribute('inert', !enterable);
            this._body.style.pointerEvents = enterable ? 'auto' : 'none';
            if (!enterable) {
                this._inContent = false;
            }
        }
    }

    getSize() {
        const el = this.el;
        const bounding = this.el.getBoundingRect();
        // bounding rect does not include shadow. For renderMode richText,
        // if overflow, it will be cut. So calculate them accurately.
        const shadowOuterSize = calcShadowOuterSize(el.style);
        return [
            bounding.width + shadowOuterSize.left + shadowOuterSize.right,
            bounding.height + shadowOuterSize.top + shadowOuterSize.bottom
        ];
    }

    moveTo(x: number, y: number) {
        const el = this.el;
        if (el) {
            const styleCoord = this._styleCoord;
            makeStyleCoord(styleCoord, this._zr, x, y);
            x = styleCoord[0];
            y = styleCoord[1];
            const style = el.style;
            const borderWidth = mathMaxWith0(style.borderWidth || 0);
            const shadowOuterSize = calcShadowOuterSize(style);
            // rich text x, y do not include border.
            el.x = x + borderWidth + shadowOuterSize.left;
            el.y = y + borderWidth + shadowOuterSize.top;
            el.markRedraw();
        }
    }


    /**
     * when `alwaysShowContent` is true,
     * move the tooltip after chart resized
     */
    _moveIfResized() {
        // The ratio of left to width
        const ratioX = this._styleCoord[2];
        // The ratio of top to height
        const ratioY = this._styleCoord[3];
        this.moveTo(
            ratioX * this._zr.getWidth(),
            ratioY * this._zr.getHeight()
        );
    }

    hide() {
        if (this.el) {
            this.el.hide();
        }
        this._show = false;
        if (this._htmlCanvas) {
            this._inContent = false;
        }
    }

    hideLater(time?: number) {
        if (this._show && !(this._inContent && this._enterable) && !this._alwaysShowContent) {
            if (time) {
                this._hideDelay = time;
                // Set show false to avoid invoke hideLater multiple times
                this._show = false;
                this._hideTimeout = setTimeout(zrUtil.bind(this.hide, this), time) as any;
            }
            else {
                this.hide();
            }
        }
    }

    isShow() {
        return this._show;
    }

    dispose() {
        // Keep it consistent with `TooltipHTMLContent#dispose`, so that a pending
        // `hideDelay` timer does not outlive the disposed chart.
        clearTimeout(this._hideTimeout);
        if (this._body) {
            this._body.onmouseenter = this._body.onmouseleave = null;
            this._body = null;
            this._previous = null;
            this._factory = null;
        }
        this.el && this._zr.remove(this.el);
    }
}

function nodeText(content: HTMLElement | HTMLElement[]) {
    return zrUtil.map(zrUtil.isArray(content) ? content : [content], node => node && node.textContent || '').join('');
}

function mathMaxWith0(val: number): number {
    return Math.max(0, val);
}

function calcShadowOuterSize(style: TextStyleProps) {
    const shadowBlur = mathMaxWith0(style.shadowBlur || 0);
    const shadowOffsetX = mathMaxWith0(style.shadowOffsetX || 0);
    const shadowOffsetY = mathMaxWith0(style.shadowOffsetY || 0);
    return {
        left: mathMaxWith0(shadowBlur - shadowOffsetX),
        right: mathMaxWith0(shadowBlur + shadowOffsetX),
        top: mathMaxWith0(shadowBlur - shadowOffsetY),
        bottom: mathMaxWith0(shadowBlur + shadowOffsetY)
    };
}

function makeStyleCoord(out: number[], zr: ZRenderType, zrX: number, zrY: number) {
    out[0] = zrX;
    out[1] = zrY;
    out[2] = out[0] / zr.getWidth();
    out[3] = out[1] / zr.getHeight();
}

export default TooltipRichContent;
