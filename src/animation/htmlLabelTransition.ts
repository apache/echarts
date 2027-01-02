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

import { createHashMap, each, find, isArray } from 'zrender/src/core/util';
import HTMLText from 'zrender/src/graphic/HTMLText';
import type ZRText from 'zrender/src/graphic/Text';
import type Element from 'zrender/src/Element';
import type SeriesData from '../data/SeriesData';
import type SeriesModel from '../model/Series';
import { makeInner } from '../util/model';
import { getAnimationConfig } from './basicTransition';

interface Match {
    source: ZRText
    target?: ZRText
    x?: number
    y?: number
}

const transition = makeInner<{matches?: Match[]}, object>();

// Prepare one render's candidates before any label factories run. Explicit
// series splits/merges and duplicate item IDs have no unique DOM owner.
export function prepareHTMLLabels(
    oldSeries: SeriesModel[], oldData: SeriesData[], updated: SeriesModel[],
    seriesKey: (series: SeriesModel) => string | string[]
) {
    if (!find(updated, series => series.isUniversalTransitionEnabled())) {
        return;
    }
    const bySeries = createHashMap<SeriesData>();
    each(oldSeries, (series, i) => {
        const key = seriesKey(series);
        if (!isArray(key)) {
            bySeries.set(key, bySeries.hasKey(key) ? null : oldData[i]);
        }
    });
    const destinations = createHashMap<SeriesModel, string>();
    each(updated, series => {
        const key = seriesKey(series);
        if (!isArray(key)) {
            destinations.set(key, destinations.hasKey(key) ? null : series);
        }
    });
    destinations.each((series, key) => {
        if (!series || !series.isUniversalTransitionEnabled()) {
            return;
        }
        const old = bySeries.get(key);
        if (!old || old.hostModel === series || (old.hostModel as SeriesModel).subType === series.subType) {
            return;
        }
        const labels = createHashMap<{source: ZRText, index?: number}>();
        old.eachItemGraphicEl((el, i) => {
            const collect = (host: Element) => {
                const text = host.getTextContent();
                if (text && text.style.html && text.style.html.isConnected) {
                    const id = old.getId(i);
                    labels.set(id, labels.hasKey(id) ? null : {source: text});
                }
            };
            collect(el);
            if (el.isGroup) {
                el.traverse(collect);
            }
        });
        const data = series.getData();
        const matches: Match[] = [];
        for (let i = 0; i < data.count(); i++) {
            const id = data.getId(i);
            const item = labels.get(id);
            if (item) {
                if (item.index != null) {
                    matches[item.index] = null;
                }
                else {
                    item.index = i;
                    matches[i] = {source: item.source};
                }
            }
        }
        transition(series).matches = matches;
    });
}

export function takeHTMLLabel(fetcher: object, index: number) {
    const matches = transition(fetcher).matches;
    const match = matches && matches[index];
    if (match && !match.target) {
        const leaf = match.source.childrenRef()[0];
        if (leaf instanceof HTMLText && leaf.style.html === match.source.style.html) {
            return match;
        }
    }
}

export function moveHTMLLabel(match: Match, target: ZRText) {
    const source = match.source;
    const leaf = source.childrenRef()[0];
    const rect = leaf.getBoundingRect().clone();
    rect.applyTransform(leaf.transform);
    match.x = rect.x + rect.width / 2;
    match.y = rect.y + rect.height / 2;
    match.target = target;
    // The native painter owns each drawable wrapper by leaf id. Preserve
    // that leaf instead of detaching the focused control and refocusing it.
    // Text.useStyle rebuilds its parent, style and renderer on the next layout.
    source.childrenRef().length = 0;
    target.childrenRef()[0] = leaf;
}

// Run after label layout and before morphPath replaces the host geometry.
export function animateHTMLLabels(series: SeriesModel) {
    if (!series.isUniversalTransitionEnabled()) {
        return;
    }
    const store = transition(series);
    const matches = store.matches;
    store.matches = null;
    if (!matches) {
        return;
    }
    each(matches, (match, index) => {
        const text = match && match.target;
        if (!text || text.ignore) {
            return;
        }
        // A zero-opacity enter frame would unmount the existing control.
        text.stopAnimation('enter', true);
        const cfg = getAnimationConfig('update', series, index);
        if (!cfg || !cfg.duration) {
            return;
        }
        const host = text.__hostTarget;
        if (host && host.textConfig && host.textConfig.position != null) {
            // The host path already positions attached labels during morphing.
            return;
        }
        const transform = text.getComputedTransform();
        const rect = text.getBoundingRect().clone();
        rect.applyTransform(transform);
        text.animateFrom({
            x: text.x + match.x - (rect.x + rect.width / 2),
            y: text.y + match.y - (rect.y + rect.height / 2)
        }, cfg);
    });
}
