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

import '../../../../../src/echarts.all';
import AxisView from '../../../../../src/component/axis/AxisView';
import BaseAxisPointer from '../../../../../src/component/axisPointer/BaseAxisPointer';

describe('AxisView.registerAxisPointerClass', function () {

    it('should allow idempotent re-registration silently and warn when overriding with a different class', function () {
        const type = '__test_axis_pointer_21084__';
        class TestAxisPointerA extends BaseAxisPointer {}
        class TestAxisPointerB extends BaseAxisPointer {}

        const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

        try {
            AxisView.registerAxisPointerClass(type, TestAxisPointerA);
            expect(AxisView.getAxisPointerClass(type)).toBe(TestAxisPointerA);
            expect(warnSpy).not.toHaveBeenCalled();

            expect(function () {
                AxisView.registerAxisPointerClass(type, TestAxisPointerA);
            }).not.toThrow();
            expect(AxisView.getAxisPointerClass(type)).toBe(TestAxisPointerA);
            expect(warnSpy).not.toHaveBeenCalled();

            expect(function () {
                AxisView.registerAxisPointerClass(type, TestAxisPointerB);
            }).not.toThrow();
            expect(AxisView.getAxisPointerClass(type)).toBe(TestAxisPointerB);
            expect(warnSpy).toHaveBeenCalledTimes(1);
            expect(warnSpy.mock.calls[0][0]).toContain('exists');
        }
        finally {
            warnSpy.mockRestore();
        }
    });

    it('should not throw or warn when re-registering CartesianAxisPointer with the same class', function () {
        const CartesianAxisPointer = AxisView.getAxisPointerClass('CartesianAxisPointer');
        expect(CartesianAxisPointer).toBeDefined();

        const warnSpy = jest.spyOn(console, 'warn').mockImplementation(() => {});

        try {
            expect(function () {
                AxisView.registerAxisPointerClass('CartesianAxisPointer', CartesianAxisPointer);
            }).not.toThrow();
            expect(AxisView.getAxisPointerClass('CartesianAxisPointer')).toBe(CartesianAxisPointer);
            expect(warnSpy).not.toHaveBeenCalled();
        }
        finally {
            if (CartesianAxisPointer && AxisView.getAxisPointerClass('CartesianAxisPointer') !== CartesianAxisPointer) {
                AxisView.registerAxisPointerClass('CartesianAxisPointer', CartesianAxisPointer);
            }
            warnSpy.mockRestore();
        }
    });

});
