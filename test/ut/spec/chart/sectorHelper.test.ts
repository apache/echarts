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

import { getSectorCornerRadius } from '@/src/chart/helper/sectorHelper';


describe('chart/helper/sectorHelper', function () {

    function makeModel(borderRadius: string | number | (string | number)[]) {
        return {
            get: function () {
                return borderRadius;
            }
        } as any;
    }

    it('percent borderRadius is based on the ring thickness', function () {
        // r is 100 and r0 is 60, so 50 percent of the thickness 40 is 20.
        expect(getSectorCornerRadius(makeModel('50%'), { r: 100, r0: 60 }))
            .toEqual({ cornerRadius: [20, 20, 20, 20] });
        expect(getSectorCornerRadius(makeModel(['50%', '25%']), { r: 100, r0: 60 }))
            .toEqual({ cornerRadius: [20, 10] });
    });

    it('numeric borderRadius is unchanged', function () {
        expect(getSectorCornerRadius(makeModel(8), { r: 100, r0: 60 }))
            .toEqual({ cornerRadius: [8, 8, 8, 8] });
    });

});
