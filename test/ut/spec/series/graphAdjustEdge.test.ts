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

import { createChart } from '../../core/utHelper';
import GraphSeriesModel from '../../../../src/chart/graph/GraphSeries';
import { getNodeGlobalScale } from '../../../../src/chart/graph/graphHelper';

function createGraphAndGetEdgeLayouts(seriesOption: Record<string, any>) {
    const chart = createChart({ width: 800, height: 600 });
    try {
        chart.setOption({
            animation: false,
            series: [{
                type: 'graph',
                layout: 'none',
                coordinateSystem: null,
                ...seriesOption
            }]
        });
        const seriesModel = (chart as any).getModel().getSeriesByIndex(0) as GraphSeriesModel;
        const scale = getNodeGlobalScale(seriesModel);
        const graph = seriesModel.getGraph();
        const layouts: number[][][] = [];
        graph.eachEdge(function (edge) {
            const pts = edge.getLayout() as number[][];
            layouts.push(pts.map(p => (p ? [p[0], p[1]] : p)));
        });
        return { layouts, scale };
    }
    finally {
        chart.dispose();
    }
}

describe('graph adjustEdge', function () {

    it('intersects rect node with non-square symbolSize [150, 50] on straight edges', function () {
        const { layouts, scale } = createGraphAndGetEdgeLayouts({
            symbol: 'rect',
            symbolSize: [150, 50],
            edgeSymbol: ['circle', 'arrow'],
            data: [
                { name: 'A', x: 100, y: 200 },
                { name: 'B', x: 400, y: 200 },
                { name: 'C', x: 100, y: 400 },
                { name: 'D', x: 400, y: 400 }
            ],
            links: [
                // Horizontal: A(100, 200) -> B(400, 200)
                { source: 'A', target: 'B' },
                // Vertical: A(100, 200) -> C(100, 400)
                { source: 'A', target: 'C' },
                // Diagonal: A(100, 200) -> D(400, 400), dir = (300, 200)
                // Hits bottom edge of A (dy = halfH -> dx = 1.5 * halfH) and top edge of D
                { source: 'A', target: 'D' }
            ]
        });

        const halfW = 75 * scale;
        const halfH = 25 * scale;

        // Horizontal: [100 + halfW, 200] to [400 - halfW, 200]
        expect(layouts[0][0][0]).toBeCloseTo(100 + halfW, 3);
        expect(layouts[0][0][1]).toBeCloseTo(200, 3);
        expect(layouts[0][1][0]).toBeCloseTo(400 - halfW, 3);
        expect(layouts[0][1][1]).toBeCloseTo(200, 3);

        // Vertical: [100, 200 + halfH] to [100, 400 - halfH]
        expect(layouts[1][0][0]).toBeCloseTo(100, 3);
        expect(layouts[1][0][1]).toBeCloseTo(200 + halfH, 3);
        expect(layouts[1][1][0]).toBeCloseTo(100, 3);
        expect(layouts[1][1][1]).toBeCloseTo(400 - halfH, 3);

        // Diagonal: [100 + 1.5 * halfH, 200 + halfH] to [400 - 1.5 * halfH, 400 - halfH]
        expect(layouts[2][0][0]).toBeCloseTo(100 + 1.5 * halfH, 3);
        expect(layouts[2][0][1]).toBeCloseTo(200 + halfH, 3);
        expect(layouts[2][1][0]).toBeCloseTo(400 - 1.5 * halfH, 3);
        expect(layouts[2][1][1]).toBeCloseTo(400 - halfH, 3);
    });

    it('intersects rect node with non-square symbolSize [150, 50] on curved edges', function () {
        const { layouts, scale } = createGraphAndGetEdgeLayouts({
            symbol: 'rect',
            symbolSize: [150, 50],
            edgeSymbol: ['none', 'arrow'],
            lineStyle: { curveness: 0.3 },
            data: [
                { name: 'A', x: 100, y: 200 },
                { name: 'B', x: 400, y: 200 }
            ],
            links: [
                { source: 'A', target: 'B' }
            ]
        });

        const halfW = 75 * scale;
        const halfH = 25 * scale;

        // Start point untouched because fromSymbol is 'none'
        expect(layouts[0][0][0]).toBeCloseTo(100, 3);
        expect(layouts[0][0][1]).toBeCloseTo(200, 3);

        // End point must lie right on the perimeter of rect B centered at (400, 200)
        const dx = Math.abs(layouts[0][1][0] - 400);
        const dy = Math.abs(layouts[0][1][1] - 200);
        expect(Math.max(dx / halfW, dy / halfH)).toBeCloseTo(1, 3);
    });

    it('intersects circle node with both square symbolSize 40 and elliptical symbolSize [150, 50]', function () {
        // Equal-size circle: exact regression check
        const circleRes = createGraphAndGetEdgeLayouts({
            symbol: 'circle',
            symbolSize: 40,
            edgeSymbol: ['circle', 'arrow'],
            data: [
                { name: 'A', x: 100, y: 200 },
                { name: 'B', x: 300, y: 200 }
            ],
            links: [{ source: 'A', target: 'B' }]
        });
        const r = 20 * circleRes.scale;
        expect(circleRes.layouts[0][0][0]).toBeCloseTo(100 + r, 3);
        expect(circleRes.layouts[0][0][1]).toBeCloseTo(200, 3);
        expect(circleRes.layouts[0][1][0]).toBeCloseTo(300 - r, 3);
        expect(circleRes.layouts[0][1][1]).toBeCloseTo(200, 3);

        // Non-square circle -> ellipse rx = 75 * scale, ry = 25 * scale
        const ellipseRes = createGraphAndGetEdgeLayouts({
            symbol: 'circle',
            symbolSize: [150, 50],
            edgeSymbol: ['none', 'arrow'],
            data: [
                { name: 'A', x: 100, y: 200 },
                { name: 'B', x: 400, y: 200 },
                { name: 'C', x: 100, y: 400 },
                { name: 'D', x: 400, y: 400 }
            ],
            links: [
                { source: 'A', target: 'B' },
                { source: 'A', target: 'C' },
                { source: 'A', target: 'D' }
            ]
        });
        const rx = 75 * ellipseRes.scale;
        const ry = 25 * ellipseRes.scale;

        // Horizontal: ends at x = 400 - rx
        expect(ellipseRes.layouts[0][1][0]).toBeCloseTo(400 - rx, 3);
        expect(ellipseRes.layouts[0][1][1]).toBeCloseTo(200, 3);

        // Vertical: ends at y = 400 - ry
        expect(ellipseRes.layouts[1][1][0]).toBeCloseTo(100, 3);
        expect(ellipseRes.layouts[1][1][1]).toBeCloseTo(400 - ry, 3);

        // Diagonal: endpoint lies on ellipse ((x - 400) / rx)^2 + ((y - 400) / ry)^2 = 1
        const ex = (ellipseRes.layouts[2][1][0] - 400) / rx;
        const ey = (ellipseRes.layouts[2][1][1] - 400) / ry;
        expect(ex * ex + ey * ey).toBeCloseTo(1, 3);
    });

    it('intersects roundRect, diamond, triangle, emptyRect, image, and none symbols accurately', function () {
        // roundRect: flat edges match rect, 45-degree diagonal hits rounded corner
        const roundRectRes = createGraphAndGetEdgeLayouts({
            symbol: 'roundRect',
            symbolSize: 100,
            edgeSymbol: ['none', 'arrow'],
            data: [
                { name: 'A', x: 100, y: 100 },
                { name: 'B', x: 400, y: 100 },
                { name: 'C', x: 400, y: 400 }
            ],
            links: [
                { source: 'A', target: 'B' },
                { source: 'A', target: 'C' }
            ]
        });
        const half = 50 * roundRectRes.scale;
        const cornerR = half / 2;
        // Horizontal hits flat left edge of B at x = 400 - half
        expect(roundRectRes.layouts[0][1][0]).toBeCloseTo(400 - half, 3);
        expect(roundRectRes.layouts[0][1][1]).toBeCloseTo(100, 3);
        // 45-degree diagonal hits corner arc centered at (400 - cornerR, 400 - cornerR) with radius cornerR
        const rdx = (roundRectRes.layouts[1][1][0] - (400 - cornerR)) / cornerR;
        const rdy = (roundRectRes.layouts[1][1][1] - (400 - cornerR)) / cornerR;
        expect(rdx * rdx + rdy * rdy).toBeCloseTo(1, 3);

        // diamond: |ux| + |uy| = 1
        const diamondRes = createGraphAndGetEdgeLayouts({
            symbol: 'diamond',
            symbolSize: [100, 60],
            edgeSymbol: ['none', 'arrow'],
            data: [
                { name: 'A', x: 100, y: 100 },
                { name: 'B', x: 400, y: 100 },
                { name: 'C', x: 300, y: 300 }
            ],
            links: [
                { source: 'A', target: 'B' },
                { source: 'A', target: 'C' }
            ]
        });
        const drx = 50 * diamondRes.scale;
        const dry = 30 * diamondRes.scale;
        expect(diamondRes.layouts[0][1][0]).toBeCloseTo(400 - drx, 3);
        expect(diamondRes.layouts[0][1][1]).toBeCloseTo(100, 3);
        const ddx = Math.abs(diamondRes.layouts[1][1][0] - 300) / drx;
        const ddy = Math.abs(diamondRes.layouts[1][1][1] - 300) / dry;
        expect(ddx + ddy).toBeCloseTo(1, 3);

        // triangle: top (0, -1), bottom-right (1, 1), bottom-left (-1, 1) in unit space
        const triangleRes = createGraphAndGetEdgeLayouts({
            symbol: 'triangle',
            symbolSize: [100, 80],
            edgeSymbol: ['none', 'arrow'],
            data: [
                { name: 'Top', x: 200, y: 50 },
                { name: 'Center', x: 200, y: 250 },
                { name: 'Bottom', x: 200, y: 450 },
                { name: 'Left', x: 50, y: 250 }
            ],
            links: [
                // From Top to Center: hits top vertex of Center at (200, 250 - try)
                { source: 'Top', target: 'Center' },
                // From Bottom to Center: hits bottom edge of Center at (200, 250 + try)
                { source: 'Bottom', target: 'Center' },
                // From Left to Center: hits left sloped edge at ux = -0.5 -> x = 200 - 0.5 * trx
                { source: 'Left', target: 'Center' }
            ]
        });
        const trx = 50 * triangleRes.scale;
        const tryH = 40 * triangleRes.scale;
        expect(triangleRes.layouts[0][1][0]).toBeCloseTo(200, 3);
        expect(triangleRes.layouts[0][1][1]).toBeCloseTo(250 - tryH, 3);
        expect(triangleRes.layouts[1][1][0]).toBeCloseTo(200, 3);
        expect(triangleRes.layouts[1][1][1]).toBeCloseTo(250 + tryH, 3);
        expect(triangleRes.layouts[2][1][0]).toBeCloseTo(200 - 0.5 * trx, 3);
        expect(triangleRes.layouts[2][1][1]).toBeCloseTo(250, 3);

        // emptyRect, image://, and symbol: 'none'
        const mixedRes = createGraphAndGetEdgeLayouts({
            edgeSymbol: ['circle', 'arrow'],
            data: [
                { name: 'A', x: 100, y: 200, symbol: 'none', symbolSize: [150, 50] },
                { name: 'B', x: 400, y: 200, symbol: 'emptyRect', symbolSize: [150, 50] },
                { name: 'C', x: 700, y: 200, symbol: 'image://data:image/gif;base64,R0lGODlhAQABAAD/ACwAAAAAAQABAAACADs=', symbolSize: [120, 40] }
            ],
            links: [
                { source: 'A', target: 'B' },
                { source: 'B', target: 'C' }
            ]
        });
        expect(mixedRes.layouts[0][0][0]).toBeCloseTo(100, 3);
        expect(mixedRes.layouts[0][0][1]).toBeCloseTo(200, 3);
        expect(mixedRes.layouts[0][1][0]).toBeCloseTo(400 - 75 * mixedRes.scale, 3);
        expect(mixedRes.layouts[0][1][1]).toBeCloseTo(200, 3);
        expect(mixedRes.layouts[1][1][0]).toBeCloseTo(700 - 60 * mixedRes.scale, 3);
        expect(mixedRes.layouts[1][1][1]).toBeCloseTo(200, 3);
    });

    it('accounts for symbolRotate and symbolOffset on non-square nodes', function () {
        // 90-degree rotated [150, 50] rect becomes 50 wide x 150 tall
        const rotRes = createGraphAndGetEdgeLayouts({
            symbol: 'rect',
            symbolSize: [150, 50],
            symbolRotate: 90,
            edgeSymbol: ['none', 'arrow'],
            data: [
                { name: 'A', x: 100, y: 200 },
                { name: 'B', x: 400, y: 200 },
                { name: 'C', x: 100, y: 500 }
            ],
            links: [
                { source: 'A', target: 'B' },
                { source: 'A', target: 'C' }
            ]
        });

        // Horizontal into B: half-extent along x is now 25 * scale
        expect(rotRes.layouts[0][1][0]).toBeCloseTo(400 - 25 * rotRes.scale, 3);
        expect(rotRes.layouts[0][1][1]).toBeCloseTo(200, 3);

        // Vertical into C: half-extent along y is now 75 * scale
        expect(rotRes.layouts[1][1][0]).toBeCloseTo(100, 3);
        expect(rotRes.layouts[1][1][1]).toBeCloseTo(500 - 75 * rotRes.scale, 3);

        // symbolOffset: [20, 0] shifts the [100, 50] rect 20px right -> left edge is at -30 * scale
        const offsetRes = createGraphAndGetEdgeLayouts({
            symbol: 'rect',
            symbolSize: [100, 50],
            symbolOffset: [20, 0],
            edgeSymbol: ['none', 'arrow'],
            data: [
                { name: 'A', x: 100, y: 200 },
                { name: 'B', x: 400, y: 200 }
            ],
            links: [{ source: 'A', target: 'B' }]
        });
        expect(offsetRes.layouts[0][1][0]).toBeCloseTo(400 - 30 * offsetRes.scale, 3);
        expect(offsetRes.layouts[0][1][1]).toBeCloseTo(200, 3);
    });

    it('handles edge cases: overlapping nodes, self-loops, and zero symbolSize without NaN or inversion', function () {
        // Overlapping nodes (distance 40 < halfW * 2)
        const overlapRes = createGraphAndGetEdgeLayouts({
            symbol: 'rect',
            symbolSize: [150, 50],
            edgeSymbol: ['circle', 'arrow'],
            data: [
                { name: 'A', x: 100, y: 200 },
                { name: 'B', x: 140, y: 200 }
            ],
            links: [
                { source: 'A', target: 'B' },
                { source: 'A', target: 'B', lineStyle: { curveness: 0.3 } }
            ]
        });
        // Must not invert (p0.x <= p1.x) and must not be NaN
        expect(isNaN(overlapRes.layouts[0][0][0])).toBe(false);
        expect(isNaN(overlapRes.layouts[0][1][0])).toBe(false);
        expect(overlapRes.layouts[0][0][0]).toBeLessThanOrEqual(overlapRes.layouts[0][1][0] + 1e-6);
        expect(isNaN(overlapRes.layouts[1][0][0])).toBe(false);
        expect(isNaN(overlapRes.layouts[1][1][0])).toBe(false);

        // Self-loop (straight & curved)
        const selfLoopRes = createGraphAndGetEdgeLayouts({
            symbol: 'rect',
            symbolSize: [150, 50],
            edgeSymbol: ['circle', 'arrow'],
            data: [
                { name: 'A', x: 200, y: 200 }
            ],
            links: [
                { source: 'A', target: 'A' },
                { source: 'A', target: 'A', lineStyle: { curveness: 0.3 } }
            ]
        });
        expect(selfLoopRes.layouts[0][0]).toEqual([200, 200]);
        expect(selfLoopRes.layouts[0][1]).toEqual([200, 200]);
        expect(isNaN(selfLoopRes.layouts[1][0][0])).toBe(false);
        expect(isNaN(selfLoopRes.layouts[1][1][0])).toBe(false);

        // Zero and partially-zero symbolSize
        const zeroSizeRes = createGraphAndGetEdgeLayouts({
            symbol: 'rect',
            edgeSymbol: ['circle', 'arrow'],
            data: [
                { name: 'A', x: 100, y: 200, symbolSize: 0 },
                { name: 'B', x: 300, y: 200, symbolSize: [0, 0] },
                { name: 'C', x: 500, y: 200, symbolSize: [150, 0] }
            ],
            links: [
                { source: 'A', target: 'B' },
                { source: 'B', target: 'C' }
            ]
        });
        expect(zeroSizeRes.layouts[0][0]).toEqual([100, 200]);
        expect(zeroSizeRes.layouts[0][1]).toEqual([300, 200]);
        expect(zeroSizeRes.layouts[1][0]).toEqual([300, 200]);
        expect(zeroSizeRes.layouts[1][1]).toEqual([500, 200]);
    });

});
