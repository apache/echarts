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

import { EChartsType } from '../../../../src/echarts';
import { createChart, getViewGroup } from '../../core/utHelper';

interface VisibleLabel {
    text: string;
    fontSize: number;
    fontWeight: string;
    states: string[];
}

function getVisibleLabels(chart: EChartsType): VisibleLabel[] {
    const group = getViewGroup(chart, 'series', 0);
    const labels: VisibleLabel[] = [];
    group.traverse(function (el: any) {
        if (el.type === 'sector') {
            const textEl = el.getTextContent();
            if (textEl && !textEl.ignore) {
                labels.push({
                    text: textEl.style.text,
                    fontSize: textEl.style.fontSize,
                    fontWeight: textEl.style.fontWeight,
                    states: textEl.currentStates.slice()
                });
            }
        }
    });
    return labels;
}

function flushStates(chart: EChartsType): void {
    chart.getZr().animation.update();
}

const centerData = [
    { value: 1048, name: 'Search Engine' },
    { value: 735, name: 'Direct' },
    { value: 580, name: 'Email' }
];

describe('pie center label with emphasis', function () {
    let chart: EChartsType;
    afterEach(function () {
        chart && chart.dispose();
    });

    function createCenterPie(label: any, emphasisLabel: any): void {
        chart = createChart();
        chart.setOption({
            animation: false,
            series: [{
                type: 'pie',
                radius: ['25%', '50%'],
                center: ['50%', '50%'],
                label: label,
                emphasis: { label: emphasisLabel },
                labelLine: { show: false },
                data: centerData
            }]
        });
    }

    it('keeps the fixed center label visible when emphasis label is disabled', function () {
        createCenterPie(
            { show: true, position: 'center', formatter: 'fixed text' },
            { show: false }
        );
        expect(getVisibleLabels(chart).map(l => l.text)).toEqual(['fixed text']);

        // Hovering the slice whose label is the visible one must not hide it.
        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 0 });
        flushStates(chart);
        expect(getVisibleLabels(chart).map(l => l.text)).toEqual(['fixed text']);

        // Hovering another slice keeps the fixed center label visible too.
        chart.dispatchAction({ type: 'downplay', seriesIndex: 0 });
        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 1 });
        flushStates(chart);
        expect(getVisibleLabels(chart).map(l => l.text)).toEqual(['fixed text']);

        chart.dispatchAction({ type: 'downplay', seriesIndex: 0 });
        flushStates(chart);
        expect(getVisibleLabels(chart).map(l => l.text)).toEqual(['fixed text']);
    });

    it('does not render duplicate center labels when another slice is emphasized', function () {
        createCenterPie(
            { show: true, position: 'center', formatter: 'fixed text', fontSize: 50 },
            { show: true, fontSize: 40, fontWeight: 'bold' }
        );
        expect(getVisibleLabels(chart)).toEqual([{
            text: 'fixed text',
            fontSize: 50,
            fontWeight: 'normal',
            states: []
        }]);

        // Emphasizing a slice whose normal label was hidden by overlap must
        // replace the visible center label instead of adding a second one.
        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 1 });
        flushStates(chart);
        expect(getVisibleLabels(chart)).toEqual([{
            text: 'fixed text',
            fontSize: 40,
            fontWeight: 'bold',
            states: ['emphasis']
        }]);

        chart.dispatchAction({ type: 'downplay', seriesIndex: 0 });
        flushStates(chart);
        expect(getVisibleLabels(chart)).toEqual([{
            text: 'fixed text',
            fontSize: 50,
            fontWeight: 'normal',
            states: []
        }]);
    });

    it('shows the emphasized center label when normal labels are hidden', function () {
        createCenterPie(
            { show: false, position: 'center', formatter: 'fixed text' },
            { show: true, formatter: 'fixed text' }
        );
        expect(getVisibleLabels(chart)).toEqual([]);

        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 1 });
        flushStates(chart);
        expect(getVisibleLabels(chart).map(l => l.text)).toEqual(['fixed text']);

        chart.dispatchAction({ type: 'downplay', seriesIndex: 0 });
        flushStates(chart);
        expect(getVisibleLabels(chart)).toEqual([]);
    });

    it('keeps the label hidden when minShowLabelAngle hides tiny slices', function () {
        chart = createChart();
        chart.setOption({
            animation: false,
            series: [{
                type: 'pie',
                radius: ['25%', '50%'],
                center: ['50%', '50%'],
                minShowLabelAngle: 180,
                label: { show: true, position: 'center', formatter: 'fixed text' },
                emphasis: { label: { show: true } },
                labelLine: { show: false },
                data: centerData
            }]
        });
        expect(getVisibleLabels(chart)).toEqual([]);

        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 0 });
        flushStates(chart);
        expect(getVisibleLabels(chart)).toEqual([]);
    });
});
