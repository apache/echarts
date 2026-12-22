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

import { TooltipOption } from './TooltipModel';
import Model from '../../model/Model';

/* global document */

export function shouldTooltipConfine(tooltipModel: Model<TooltipOption>): boolean {
    const confineOption = tooltipModel.get('confine');
    const renderMode = tooltipModel.get('renderMode');
    return confineOption != null
        ? !!confineOption
        // The canvas clips any part of the tooltip outside its bounds.
        : renderMode === 'richText' || renderMode === 'htmlCanvas';
}

export function getComputedStyle(el: HTMLElement, style?: string) {
    const stl = (el as any).currentStyle
        || (document.defaultView && document.defaultView.getComputedStyle(el));
    return stl
        ? style ? stl[style] : stl
        : null;
}
