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
import { Rect } from '../../../../src/util/graphic';

describe('series/sankey', function () {
    it('includes outside labels in the initial animation clip (#20651)', function () {
        const chart = createChart({
            opts: { renderer: 'svg', ssr: true, width: 600, height: 360 }
        });
        try {
            chart.setOption({
                animation: true,
                animationDuration: 2000,
                series: [{
                    type: 'sankey',
                    left: 140,
                    top: 80,
                    data: [
                        { name: 'Source label', label: { position: 'left' } },
                        { name: 'Target label', label: { position: 'top', distance: 20 } }
                    ],
                    links: [{ source: 'Source label', target: 'Target label', value: 1 }]
                }]
            });

            const nodes = chart.getZr().storage.getDisplayList(true).filter(el => el.type === 'rect');
            expect(nodes.length).toBe(2);
            for (const node of nodes) {
                const group = node.parent;
                const clip = group.getClipPath() as Rect;
                const label = node.getTextContent();
                const bounds = label.getBoundingRect().clone();
                bounds.applyTransform(label.getComputedTransform());
                const corner = group.transformCoordToLocal(bounds.x, bounds.y);
                expect(clip.shape.x).toBeLessThanOrEqual(corner[0]);
                expect(clip.shape.y).toBeLessThanOrEqual(corner[1]);
            }
        }
        finally {
            chart.dispose();
        }
    });
});
