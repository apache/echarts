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

import PathProxy from 'zrender/src/core/PathProxy';
import { ECPolyline } from '../../../../src/chart/line/poly';
import { createChart } from '../../core/utHelper';

function getPathCoords(pathData: ArrayLike<number>): number[] {
    const CMD = PathProxy.CMD;
    const coords: number[] = [];
    for (let i = 0; i < pathData.length;) {
        const cmd = pathData[i++];
        if (cmd === CMD.M || cmd === CMD.L) {
            coords.push(pathData[i++], pathData[i++]);
        }
        else if (cmd === CMD.C) {
            coords.push(
                pathData[i++], pathData[i++],
                pathData[i++], pathData[i++],
                pathData[i++], pathData[i++]
            );
        }
        else if (cmd === CMD.Z) {
            // no coords
        }
    }
    return coords;
}

describe('line', function () {

    it('should clip extreme out-of-range coordinates without breaking segment connections', function () {
        const chart = createChart({ width: 500, height: 400 });

        try {
            chart.setOption({
                animation: false,
                xAxis: { type: 'category', data: ['Mon', 'Tue', 'Wed', 'Thu'] },
                yAxis: { type: 'value', min: 0, max: 300 },
                series: [{ type: 'line', data: [150, 1e11, 200, 100] }]
            });

            let polyline: ECPolyline | null = null;
            chart.getZr().storage.traverse((el) => {
                if (el.type === 'ec-polyline') {
                    polyline = el as ECPolyline;
                }
            });

            expect(polyline).not.toBeNull();
            const path = new PathProxy();
            polyline.buildPath(path, polyline.shape);
            const coords = getPathCoords(path.data);

            expect(coords.length).toBeGreaterThanOrEqual(8);
            for (const c of coords) {
                expect(Math.abs(c)).toBeLessThanOrEqual(1e6);
            }

            // Last visible segment (Wed -> Thu) must still end at Thu's exact coordinates.
            const pts = polyline.shape.points;
            expect(coords[coords.length - 2]).toBeCloseTo(pts[6], 5);
            expect(coords[coords.length - 1]).toBeCloseTo(pts[7], 5);
        }
        finally {
            chart.dispose();
        }
    });

    it('should handle starting and negative extreme coordinates safely', function () {
        const polyline = new ECPolyline({
            shape: {
                points: [0, -1e12, 100, 50, 200, 1e12, 300, 150],
                smooth: 0,
                connectNulls: false
            }
        });
        const path = new PathProxy();
        polyline.buildPath(path, polyline.shape);
        const coords = getPathCoords(path.data);

        for (const c of coords) {
            expect(Math.abs(c)).toBeLessThanOrEqual(1e6);
        }
        expect(coords[coords.length - 2]).toBeCloseTo(300, 5);
        expect(coords[coords.length - 1]).toBeCloseTo(150, 5);
    });

});
