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

import { parse } from '@/extension-src/dataTool/gexf';

const NODE_ATTRIBUTES = `
    <attributes mode="static" class="node">
        <attribute id="0" title="dept" type="string" />
        <attribute id="1" title="age" type="integer" />
    </attributes>`;
const EDGE_ATTRIBUTES = `
    <attributes mode="static" class="edge">
        <attribute id="0" title="weeks" type="integer" />
    </attributes>`;

function parseNodeAttributes(attributes: string) {
    const graph = parse(`<?xml version="1.0" encoding="UTF-8"?>
<gexf xmlns="http://www.gexf.net/1.2draft" version="1.2">
    <graph defaultedgetype="undirected">${attributes}
    <nodes>
        <node id="a" label="A">
            <attvalues>
                <attvalue for="0" value="sales" />
                <attvalue for="1" value="30" />
            </attvalues>
        </node>
        <node id="b" label="B" />
    </nodes>
    <edges>
        <edge id="0" source="a" target="b">
            <attvalues>
                <attvalue for="0" value="5" />
            </attvalues>
        </edge>
    </edges>
    </graph>
</gexf>`);
    return (graph.nodes[0] as any).attributes;
}

describe('gexf', function () {
    const expected = {0: 'sales', 1: 30};

    it('reads node attributes when edge attributes are defined first', function () {
        expect(parseNodeAttributes(EDGE_ATTRIBUTES + NODE_ATTRIBUTES)).toEqual(expected);
    });

    it('reads node attributes when they are defined first', function () {
        expect(parseNodeAttributes(NODE_ATTRIBUTES + EDGE_ATTRIBUTES)).toEqual(expected);
    });

    it('reads node attributes without a class', function () {
        expect(parseNodeAttributes(NODE_ATTRIBUTES.replace(' class="node"', ''))).toEqual(expected);
    });
});
