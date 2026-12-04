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

import Axis from '@/src/coord/Axis';
import IntervalScale from '@/src/scale/Interval';
import defaultLoading from '@/src/loading/default';
import type ExtensionAPI from '@/src/core/ExtensionAPI';
import Group from 'zrender/src/graphic/Group';
import { EPSILON } from 'zrender/src/core/util';

function createAxis(extent: [number, number]) {
    const scale = new IntervalScale();
    scale.setExtent(10, 20);
    return new Axis('x', scale, extent);
}

function createLoading(options: Parameters<typeof defaultLoading>[1]) {
    const effect = defaultLoading({
        getWidth: () => 480,
        getHeight: () => 320
    } as ExtensionAPI, options);
    if (!(effect instanceof Group)) {
        throw new Error('The default loading effect must contain graphical children');
    }
    return effect;
}

function getAnimators(group: Group) {
    const arc = group.children().filter(child => child.type === 'arc')[0];
    return arc.animators.map(animator => [
        animator.getMaxTime(), animator.getDelay() ?? 0, animator.getClip().easing
    ]);
}

describe('chart numeric options', function () {
    const extents: [number, number][] = [[0, 1], [1, 0]];
    extents.forEach(function (extent) {
        it('snaps round-trip endpoint error for extent ' + extent, function () {
            const axis = createAxis(extent);
            const coordinate = 1 + 3 * EPSILON;
            expect(axis.contain(coordinate)).toBe(true);
            expect(axis.contain(1 + 1e-9)).toBe(false);
            expect(axis.coordToData(coordinate)).toBe(axis.coordToData(1));
        });
    });

    it('rejects non-finite coordinates', function () {
        const axis = createAxis([0, 1]);
        [NaN, Infinity, -Infinity].forEach(function (coordinate) {
            expect(axis.contain(coordinate)).toBe(false);
        });
    });

    it('rejects non-numeric runtime coordinates', function () {
        const axis = createAxis([0, 1]);
        [null, undefined, '1', {}].forEach(function (coordinate) {
            expect((axis.contain as (value: unknown) => boolean)(coordinate)).toBe(false);
        });
    });

    it('preserves default loading timing', function () {
        expect(getAnimators(createLoading({}))).toEqual([
            [1000, 0, 'circularInOut'], [1000, 300, 'circularInOut']
        ]);
    });

    it('keeps the spinner visible without animation when duration is zero', function () {
        const group = createLoading({ animationDuration: 0 });
        expect(group.children().some(child => child.type === 'arc')).toBe(true);
        expect(getAnimators(group)).toEqual([]);
    });

    it('uses explicit loading duration, delay and easing', function () {
        expect(getAnimators(createLoading({
            animationDuration: 260, animationDelay: 19, animationEasing: 'linear'
        }))).toEqual([[260, 0, 'linear'], [260, 19, 'linear']]);
    });

    it('accepts cubic-bezier loading easing strings', function () {
        const group = createLoading({ animationEasing: 'cubic-bezier(0,0,1,1)' });
        const arc = group.children().filter(child => child.type === 'arc')[0];
        arc.animators.forEach(function (animator) {
            const easing = animator.getClip().easing;
            expect(typeof easing).toBe('function');
            expect(typeof easing === 'function' && Math.abs(easing(0.25) - 0.25) < 1e-4).toBe(true);
        });
    });

    it('retains loading easing callbacks', function () {
        const easing = (percent: number) => percent * percent;
        const group = createLoading({ animationEasing: easing });
        const arc = group.children().filter(child => child.type === 'arc')[0];
        arc.animators.forEach(function (animator) {
            expect(animator.getClip().easing).toBe(easing);
        });
    });

    [NaN, Infinity, -1].forEach(function (invalid) {
        it('uses defaults for invalid loading timing ' + invalid, function () {
            expect(getAnimators(createLoading({ animationDuration: invalid, animationDelay: invalid }))).toEqual([
                [1000, 0, 'circularInOut'], [1000, 300, 'circularInOut']
            ]);
        });
    });
});
