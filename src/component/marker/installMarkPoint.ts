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
import { isArray } from 'zrender/src/core/util';
import { EChartsExtensionInstallRegisters } from '../../extension';
import checkMarkerInSeries from './checkMarkerInSeries';
import MarkPointModel from './MarkPointModel';
import MarkPointView from './MarkPointView';

export function install(registers: EChartsExtensionInstallRegisters) {
    registers.registerComponentModel(MarkPointModel);
    registers.registerComponentView(MarkPointView);

    registers.registerPreprocessor(function (opt) {
        if (opt && checkMarkerInSeries(opt.series, 'markPoint')) {
            // Make sure markPoint component is enabled
            if (!opt.markPoint || (isArray(opt.markPoint) && !opt.markPoint.length)) {
                opt.markPoint = {};
            }
        }
    });
}