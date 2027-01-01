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

import * as curveTool from 'zrender/src/core/curve';
import * as vec2 from 'zrender/src/core/vector';
import Graph, { GraphNode } from '../../data/Graph';
import { normalizeSymbolOffset, normalizeSymbolSize } from '../../util/symbol';

type ShapeType = 'circle' | 'rect' | 'roundRect' | 'diamond' | 'triangle' | 'none';

interface NodeShape {
    type: ShapeType;
    cx: number;
    cy: number;
    rx: number;
    ry: number;
    cos: number;
    sin: number;
}

const v1: number[] = [];
const v2: number[] = [];
const quadraticAt = curveTool.quadraticAt;
const mathAbs = Math.abs;

// Convex half-plane equations (nx * x + ny * y <= d) in unit symbol space [-1, 1] x [-1, 1]
const DIAMOND_PLANES = [
    [1, 1, 1],
    [1, -1, 1],
    [-1, 1, 1],
    [-1, -1, 1]
] as const;

// Triangle vertices in src/util/symbol.ts: (0, -1), (1, 1), (-1, 1)
const TRIANGLE_PLANES = [
    [0, 1, 1],
    [2, -1, 1],
    [-2, -1, 1]
] as const;

function resolveShapeType(symbolType: string): ShapeType {
    if (symbolType === 'none') {
        return 'none';
    }
    if (!symbolType) {
        return 'circle';
    }
    if (symbolType.indexOf('empty') === 0) {
        symbolType = symbolType.charAt(5).toLowerCase() + symbolType.slice(6);
    }
    if (symbolType === 'rect' || symbolType === 'square' || symbolType.indexOf('image://') === 0) {
        return 'rect';
    }
    if (symbolType === 'roundRect' || symbolType === 'diamond' || symbolType === 'triangle') {
        return symbolType;
    }
    return 'circle';
}

function getNodeShape(node: GraphNode, center: number[], scale: number, out: NodeShape): boolean {
    const type = resolveShapeType(node.getVisual('symbol'));
    if (type === 'none' || !isFinite(scale) || scale <= 0) {
        out.type = 'none';
        return false;
    }
    const symbolSize = normalizeSymbolSize(node.getVisual('symbolSize'));
    const rx = symbolSize[0] * scale / 2;
    const ry = symbolSize[1] * scale / 2;
    if (!(rx > 0 && ry > 0)) {
        out.type = 'none';
        return false;
    }
    const symbolOffset = normalizeSymbolOffset(node.getVisual('symbolOffset'), symbolSize);
    const symbolRotate = node.getVisual('symbolRotate');
    const rad = ((symbolRotate || 0) * Math.PI / 180) || 0;

    out.type = type;
    out.cx = center[0] + (symbolOffset ? symbolOffset[0] * scale : 0);
    out.cy = center[1] + (symbolOffset ? symbolOffset[1] * scale : 0);
    out.rx = rx;
    out.ry = ry;
    out.cos = rad ? Math.cos(rad) : 1;
    out.sin = rad ? Math.sin(rad) : 0;
    return true;
}

function toUnitSpace(px: number, py: number, shape: NodeShape, out: number[]) {
    const dx = px - shape.cx;
    const dy = py - shape.cy;
    // Inverse of zrender matrix.rotate (anticlockwise in screen coords):
    // forward: dx = lx * cos + ly * sin, dy = -lx * sin + ly * cos
    const lx = dx * shape.cos - dy * shape.sin;
    const ly = dx * shape.sin + dy * shape.cos;
    out[0] = lx / shape.rx;
    out[1] = ly / shape.ry;
}

/**
 * Signed-like metric in normalized unit shape space:
 * < 0 inside, === 0 on boundary, > 0 outside.
 */
function unitShapeMetric(type: ShapeType, ux: number, uy: number): number {
    switch (type) {
        case 'rect':
            return Math.max(mathAbs(ux), mathAbs(uy)) - 1;
        case 'roundRect': {
            const ax = mathAbs(ux);
            const ay = mathAbs(uy);
            const dx = ax - 0.5;
            const dy = ay - 0.5;
            if (dx > 0 && dy > 0) {
                return dx * dx + dy * dy - 0.25;
            }
            return Math.max(ax, ay) - 1;
        }
        case 'diamond':
            return mathAbs(ux) + mathAbs(uy) - 1;
        case 'triangle':
            return Math.max(uy - 1, 2 * mathAbs(ux) - uy - 1);
        default:
            return ux * ux + uy * uy - 1;
    }
}

function intersectRayRect(u0x: number, u0y: number, dux: number, duy: number): number {
    let s = Infinity;
    if (dux > 0) {
        s = Math.min(s, (1 - u0x) / dux);
    }
    else if (dux < 0) {
        s = Math.min(s, (-1 - u0x) / dux);
    }
    if (duy > 0) {
        s = Math.min(s, (1 - u0y) / duy);
    }
    else if (duy < 0) {
        s = Math.min(s, (-1 - u0y) / duy);
    }
    return s;
}

function intersectRayHalfPlanes(
    u0x: number,
    u0y: number,
    dux: number,
    duy: number,
    planes: readonly (readonly [number, number, number])[]
): number {
    let s = Infinity;
    for (let i = 0; i < planes.length; i++) {
        const plane = planes[i];
        const nx = plane[0];
        const ny = plane[1];
        const d = plane[2];
        const denom = nx * dux + ny * duy;
        if (denom > 0) {
            const t = (d - (nx * u0x + ny * u0y)) / denom;
            if (t < s) {
                s = t;
            }
        }
    }
    return s;
}

/**
 * Compute parameter s >= 0 where segment pStart + s * (pEnd - pStart) exits shape.
 */
function intersectSegmentShape(pStart: number[], pEnd: number[], shape: NodeShape): number {
    toUnitSpace(pStart[0], pStart[1], shape, v1);
    const u0x = v1[0];
    const u0y = v1[1];
    if (unitShapeMetric(shape.type, u0x, u0y) >= 0) {
        return 0;
    }

    toUnitSpace(pEnd[0], pEnd[1], shape, v2);
    const dux = v2[0] - u0x;
    const duy = v2[1] - u0y;
    const a = dux * dux + duy * duy;
    if (a === 0) {
        return 0;
    }

    let s: number;
    switch (shape.type) {
        case 'rect':
            s = intersectRayRect(u0x, u0y, dux, duy);
            break;
        case 'roundRect': {
            s = intersectRayRect(u0x, u0y, dux, duy);
            const hx = u0x + s * dux;
            const hy = u0y + s * duy;
            if (mathAbs(hx) > 0.5 && mathAbs(hy) > 0.5) {
                const ccx = hx > 0 ? 0.5 : -0.5;
                const ccy = hy > 0 ? 0.5 : -0.5;
                const ox = u0x - ccx;
                const oy = u0y - ccy;
                const b = ox * dux + oy * duy;
                const c = ox * ox + oy * oy - 0.25;
                const disc = b * b - a * c;
                s = (-b + Math.sqrt(Math.max(0, disc))) / a;
            }
            break;
        }
        case 'diamond':
            s = intersectRayHalfPlanes(u0x, u0y, dux, duy, DIAMOND_PLANES);
            break;
        case 'triangle':
            s = intersectRayHalfPlanes(u0x, u0y, dux, duy, TRIANGLE_PLANES);
            break;
        default: {
            const b = u0x * dux + u0y * duy;
            const c = u0x * u0x + u0y * u0y - 1;
            const disc = b * b - a * c;
            s = (-b + Math.sqrt(Math.max(0, disc))) / a;
            break;
        }
    }

    return s > 0 && isFinite(s) ? s : 0;
}

function evalCurveMetric(curvePoints: number[][], shape: NodeShape, t: number): number {
    const p0 = curvePoints[0];
    const p1 = curvePoints[1];
    const p2 = curvePoints[2];
    const px = quadraticAt(p0[0], p1[0], p2[0], t);
    const py = quadraticAt(p0[1], p1[1], p2[1], t);
    toUnitSpace(px, py, shape, v1);
    return unitShapeMetric(shape.type, v1[0], v1[1]);
}

function intersectCurveShape(
    curvePoints: number[][],
    shape: NodeShape,
    fromStart: boolean
): number {
    const m0 = evalCurveMetric(curvePoints, shape, 0);
    const m1 = evalCurveMetric(curvePoints, shape, 1);
    let lo: number;
    let hi: number;

    if (fromStart) {
        if (m0 >= 0) {
            return 0;
        }
        if (m1 > 0) {
            lo = 0;
            hi = 1;
        }
        else if (evalCurveMetric(curvePoints, shape, 0.5) > 0) {
            lo = 0;
            hi = 0.5;
        }
        else {
            return 1;
        }
    }
    else {
        if (m1 >= 0) {
            return 1;
        }
        if (m0 > 0) {
            lo = 0;
            hi = 1;
        }
        else if (evalCurveMetric(curvePoints, shape, 0.5) > 0) {
            lo = 0.5;
            hi = 1;
        }
        else {
            return 0;
        }
    }

    for (let i = 0; i < 32; i++) {
        const mid = (lo + hi) / 2;
        const m = evalCurveMetric(curvePoints, shape, mid);
        if (mathAbs(m) < 1e-6) {
            return mid;
        }
        if (fromStart ? m <= 0 : m > 0) {
            lo = mid;
        }
        else {
            hi = mid;
        }
    }

    return (lo + hi) / 2;
}

// Adjust edge to avoid overlapping with node symbols
export default function adjustEdge(graph: Graph, scale: number) {
    const tmp0: number[] = [];
    const quadraticSubdivide = curveTool.quadraticSubdivide;
    const pts: number[][] = [[], [], []];
    const tmpShape: NodeShape = {
        type: 'circle',
        cx: 0,
        cy: 0,
        rx: 0,
        ry: 0,
        cos: 1,
        sin: 0
    };

    graph.eachEdge(function (edge) {
        const linePoints = edge.getLayout();
        const fromSymbol = edge.getVisual('fromSymbol');
        const toSymbol = edge.getVisual('toSymbol');

        if (!linePoints.__original) {
            linePoints.__original = [
                vec2.clone(linePoints[0]),
                vec2.clone(linePoints[1])
            ];
            if (linePoints[2]) {
                linePoints.__original.push(vec2.clone(linePoints[2]));
            }
        }
        const originalPoints = linePoints.__original;
        // Quadratic curve
        if (linePoints[2] != null) {
            vec2.copy(pts[0], originalPoints[0]);
            vec2.copy(pts[1], originalPoints[2]);
            vec2.copy(pts[2], originalPoints[1]);
            if (fromSymbol && fromSymbol !== 'none'
                && getNodeShape(edge.node1, originalPoints[0], scale, tmpShape)
            ) {
                const t = intersectCurveShape(pts, tmpShape, true);
                // Subdivide and get the second
                quadraticSubdivide(pts[0][0], pts[1][0], pts[2][0], t, tmp0);
                pts[0][0] = tmp0[3];
                pts[1][0] = tmp0[4];
                quadraticSubdivide(pts[0][1], pts[1][1], pts[2][1], t, tmp0);
                pts[0][1] = tmp0[3];
                pts[1][1] = tmp0[4];
            }
            if (toSymbol && toSymbol !== 'none'
                && getNodeShape(edge.node2, originalPoints[1], scale, tmpShape)
            ) {
                const t = intersectCurveShape(pts, tmpShape, false);
                // Subdivide and get the first
                quadraticSubdivide(pts[0][0], pts[1][0], pts[2][0], t, tmp0);
                pts[1][0] = tmp0[1];
                pts[2][0] = tmp0[2];
                quadraticSubdivide(pts[0][1], pts[1][1], pts[2][1], t, tmp0);
                pts[1][1] = tmp0[1];
                pts[2][1] = tmp0[2];
            }
            // Copy back to layout
            vec2.copy(linePoints[0], pts[0]);
            vec2.copy(linePoints[1], pts[2]);
            vec2.copy(linePoints[2], pts[1]);
        }
        // Line
        else {
            let s1 = 0;
            let s2 = 0;
            if (fromSymbol && fromSymbol !== 'none'
                && getNodeShape(edge.node1, originalPoints[0], scale, tmpShape)
            ) {
                s1 = intersectSegmentShape(originalPoints[0], originalPoints[1], tmpShape);
            }
            if (toSymbol && toSymbol !== 'none'
                && getNodeShape(edge.node2, originalPoints[1], scale, tmpShape)
            ) {
                s2 = intersectSegmentShape(originalPoints[1], originalPoints[0], tmpShape);
            }
            if (s1 + s2 > 1) {
                const total = s1 + s2;
                s1 /= total;
                s2 /= total;
            }
            const dx = originalPoints[1][0] - originalPoints[0][0];
            const dy = originalPoints[1][1] - originalPoints[0][1];
            linePoints[0][0] = originalPoints[0][0] + dx * s1;
            linePoints[0][1] = originalPoints[0][1] + dy * s1;
            linePoints[1][0] = originalPoints[1][0] - dx * s2;
            linePoints[1][1] = originalPoints[1][1] - dy * s2;
        }
    });
}
