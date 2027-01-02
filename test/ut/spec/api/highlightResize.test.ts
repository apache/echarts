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

import { EChartsType, registerMap } from '../../../../src/echarts';
import { GeoJSON } from '../../../../src/coord/geo/geoTypes';
import { createChart, getECModel } from '../../core/utHelper';
import { ECElement } from '../../../../src/util/types';
import { HOVER_STATE_EMPHASIS, HOVER_STATE_BLUR, HOVER_STATE_NORMAL } from '../../../../src/util/states';
import Group from 'zrender/src/graphic/Group';
import Displayable from 'zrender/src/graphic/Displayable';

function flushAnimation(chart: EChartsType) {
    (chart as any)._onframe();
}

function getSeriesItemEl(chart: EChartsType, seriesIndex: number, dataIndex: number): ECElement {
    const ecModel = getECModel(chart);
    const seriesModel = ecModel.getSeriesByIndex(seriesIndex);
    return seriesModel.getData().getItemGraphicEl(dataIndex) as ECElement;
}

function getGeoRegionEl(chart: EChartsType, geoIndex: number, name: string): ECElement {
    const geoModel = getECModel(chart).getComponent('geo', geoIndex);
    const geoView = (chart as any)._componentsMap[geoModel.__viewId];
    return geoView.findHighDownDispatchers(name)[0] as ECElement;
}

function getPrimaryDisplayable(el: ECElement): Displayable & ECElement {
    return (el.isGroup ? (el as Group).childAt(0) : el) as Displayable & ECElement;
}

describe('api/highlightResize', function () {
    const testGeoJson: GeoJSON = {
        type: 'FeatureCollection',
        features: [
            {
                type: 'Feature',
                geometry: {
                    type: 'Polygon',
                    coordinates: [[[0, 0], [10, 0], [10, 10], [0, 10]]]
                },
                properties: { name: 'A' }
            },
            {
                type: 'Feature',
                geometry: {
                    type: 'Polygon',
                    coordinates: [[[20, 0], [30, 0], [30, 10], [20, 10]]]
                },
                properties: { name: 'B' }
            }
        ]
    };
    const testGeoJsonOther: GeoJSON = {
        type: 'FeatureCollection',
        features: [
            {
                type: 'Feature',
                geometry: {
                    type: 'Polygon',
                    coordinates: [[[0, 0], [10, 0], [10, 10], [0, 10]]]
                },
                properties: { name: 'A' }
            }
        ]
    };
    registerMap('highlight_resize_geojson', testGeoJson);
    registerMap('highlight_resize_geojson_other', testGeoJsonOther);

    const testSvg = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
            <rect name="A" x="0" y="0" width="40" height="40" fill="#ccc"/>
            <rect name="B" x="50" y="0" width="40" height="40" fill="#ccc"/>
        </svg>
    `;
    registerMap('highlight_resize_svg', { svg: testSvg });

    let chart: EChartsType;
    afterEach(function () {
        if (chart) {
            chart.dispose();
            chart = null;
        }
    });

    it('should preserve highlight, blur, select and visual style on GeoJSON map series resize', function () {
        chart = createChart({ width: 400, height: 300 });
        chart.setOption({
            animation: false,
            series: [{
                type: 'map',
                map: 'highlight_resize_geojson',
                selectedMode: 'single',
                itemStyle: { areaColor: '#cccccc' },
                emphasis: {
                    focus: 'self',
                    itemStyle: { areaColor: '#ff0000' }
                },
                data: [
                    { name: 'A', value: 10 },
                    { name: 'B', value: 20 }
                ]
            }]
        });

        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 0 });
        chart.dispatchAction({ type: 'select', seriesIndex: 0, dataIndex: 0 });
        flushAnimation(chart);

        let elA = getSeriesItemEl(chart, 0, 0);
        let elB = getSeriesItemEl(chart, 0, 1);
        expect(getPrimaryDisplayable(elA).currentStates).toEqual(['select', 'emphasis']);
        expect(getPrimaryDisplayable(elA).style.fill).toBe('#ff0000');
        expect(getPrimaryDisplayable(elB).currentStates).toEqual(['blur']);

        chart.resize({ width: 600, height: 500 });
        flushAnimation(chart);

        elA = getSeriesItemEl(chart, 0, 0);
        elB = getSeriesItemEl(chart, 0, 1);
        expect(elA.hoverState).toBe(HOVER_STATE_EMPHASIS);
        expect((elA as any).__highByOuter).toBe(1);
        expect(elA.selected).toBe(true);
        expect(getPrimaryDisplayable(elA).currentStates).toEqual(['select', 'emphasis']);
        expect(getPrimaryDisplayable(elA).style.fill).toBe('#ff0000');
        expect(elB.hoverState).toBe(HOVER_STATE_BLUR);
        expect(getPrimaryDisplayable(elB).currentStates).toEqual(['blur']);

        // Downplay should still clear emphasis cleanly after resize
        chart.dispatchAction({ type: 'downplay', seriesIndex: 0, dataIndex: 0 });
        flushAnimation(chart);

        elA = getSeriesItemEl(chart, 0, 0);
        expect(elA.hoverState).toBe(HOVER_STATE_NORMAL);
        expect((elA as any).__highByOuter).toBe(0);
        expect(getPrimaryDisplayable(elA).currentStates).toEqual(['select']);
    });

    it('should preserve highlight without select on GeoJSON map series resize', function () {
        chart = createChart({ width: 400, height: 300 });
        chart.setOption({
            animation: false,
            series: [{
                type: 'map',
                map: 'highlight_resize_geojson',
                emphasis: {
                    itemStyle: { areaColor: '#00ff00' }
                },
                data: [
                    { name: 'A', value: 10 },
                    { name: 'B', value: 20 }
                ]
            }]
        });

        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 0 });
        flushAnimation(chart);

        chart.resize({ width: 600, height: 500 });
        flushAnimation(chart);

        const elA = getSeriesItemEl(chart, 0, 0);
        expect(elA.hoverState).toBe(HOVER_STATE_EMPHASIS);
        expect(getPrimaryDisplayable(elA).currentStates).toEqual(['emphasis']);
        expect(getPrimaryDisplayable(elA).style.fill).toBe('#00ff00');
    });

    it('should preserve highlight and blur on GeoJSON geo component resize', function () {
        chart = createChart({ width: 400, height: 300 });
        chart.setOption({
            animation: false,
            geo: {
                map: 'highlight_resize_geojson',
                selectedMode: 'single',
                itemStyle: { areaColor: '#cccccc' },
                emphasis: {
                    focus: 'self',
                    itemStyle: { areaColor: '#0000ff' }
                }
            }
        });

        chart.dispatchAction({ type: 'highlight', geoIndex: 0, name: 'A' });
        flushAnimation(chart);

        let elA = getGeoRegionEl(chart, 0, 'A');
        let elB = getGeoRegionEl(chart, 0, 'B');
        expect(getPrimaryDisplayable(elA).currentStates).toEqual(['emphasis']);
        expect(getPrimaryDisplayable(elA).style.fill).toBe('#0000ff');
        expect(getPrimaryDisplayable(elB).currentStates).toEqual(['blur']);

        chart.resize({ width: 600, height: 500 });
        flushAnimation(chart);

        elA = getGeoRegionEl(chart, 0, 'A');
        elB = getGeoRegionEl(chart, 0, 'B');
        expect(elA.hoverState).toBe(HOVER_STATE_EMPHASIS);
        expect((elA as any).__highByOuter).toBe(1);
        expect(getPrimaryDisplayable(elA).currentStates).toEqual(['emphasis']);
        expect(getPrimaryDisplayable(elA).style.fill).toBe('#0000ff');
        expect(elB.hoverState).toBe(HOVER_STATE_BLUR);
        expect(getPrimaryDisplayable(elB).currentStates).toEqual(['blur']);

        // Downplay should clear emphasis cleanly after resize
        chart.dispatchAction({ type: 'downplay', geoIndex: 0, name: 'A' });
        flushAnimation(chart);

        elA = getGeoRegionEl(chart, 0, 'A');
        expect(elA.hoverState).toBe(HOVER_STATE_NORMAL);
        expect((elA as any).__highByOuter).toBe(0);
        expect(getPrimaryDisplayable(elA).currentStates).toEqual([]);
    });

    it('should preserve highlight on resize when map uses hoverLayerThreshold', function () {
        chart = createChart({ width: 400, height: 300 });
        chart.setOption({
            animation: false,
            hoverLayerThreshold: 0,
            series: [{
                type: 'map',
                map: 'highlight_resize_geojson',
                emphasis: {
                    itemStyle: { areaColor: '#ff0000' }
                },
                data: [
                    { name: 'A', value: 10 },
                    { name: 'B', value: 20 }
                ]
            }]
        });

        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 0 });
        flushAnimation(chart);

        chart.resize({ width: 600, height: 500 });
        flushAnimation(chart);

        const elA = getSeriesItemEl(chart, 0, 0);
        expect(elA.hoverState).toBe(HOVER_STATE_EMPHASIS);
        expect(getPrimaryDisplayable(elA).currentStates).toEqual(['emphasis']);
    });

    it('should not carry highlight over when switching to a different GeoJSON map', function () {
        chart = createChart({ width: 400, height: 300 });
        chart.setOption({
            animation: false,
            series: [{
                type: 'map',
                map: 'highlight_resize_geojson',
                data: [{ name: 'A', value: 10 }, { name: 'B', value: 20 }]
            }]
        });

        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 0 });
        flushAnimation(chart);

        chart.setOption({
            series: [{
                type: 'map',
                map: 'highlight_resize_geojson_other',
                data: [{ name: 'A', value: 10 }]
            }]
        });
        flushAnimation(chart);

        const elA = getSeriesItemEl(chart, 0, 0);
        expect(elA.hoverState || HOVER_STATE_NORMAL).toBe(HOVER_STATE_NORMAL);
        expect((elA as any).__highByOuter || 0).toBe(0);
        expect(getPrimaryDisplayable(elA).currentStates).toEqual([]);
    });

    it('should not restore emphasis if emphasis is disabled via setOption', function () {
        chart = createChart({ width: 400, height: 300 });
        chart.setOption({
            animation: false,
            series: [{
                type: 'map',
                map: 'highlight_resize_geojson',
                data: [{ name: 'A', value: 10 }, { name: 'B', value: 20 }]
            }]
        });

        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 0 });
        flushAnimation(chart);

        chart.setOption({
            series: [{
                emphasis: { disabled: true }
            }]
        });
        flushAnimation(chart);

        const elA = getSeriesItemEl(chart, 0, 0);
        expect(elA.hoverState || HOVER_STATE_NORMAL).toBe(HOVER_STATE_NORMAL);
        expect((elA as any).__highByOuter || 0).toBe(0);
        expect(getPrimaryDisplayable(elA).currentStates).toEqual([]);
    });

    it('should preserve legend symbol hoverState on GeoJSON map series with showLegendSymbol', function () {
        chart = createChart({ width: 400, height: 300 });
        chart.setOption({
            animation: false,
            legend: { show: true },
            series: [{
                name: 'S',
                type: 'map',
                map: 'highlight_resize_geojson',
                showLegendSymbol: true,
                data: [{ name: 'A', value: 10 }, { name: 'B', value: 20 }]
            }]
        });

        chart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: 0 });
        flushAnimation(chart);

        chart.resize({ width: 600, height: 500 });
        flushAnimation(chart);

        const elA = getSeriesItemEl(chart, 0, 0);
        expect(elA.hoverState).toBe(HOVER_STATE_EMPHASIS);
        const seriesModel = getECModel(chart).getSeriesByIndex(0);
        const mapView = (chart as any)._chartsMap[seriesModel.__viewId];
        const circles: ECElement[] = [];
        mapView.group.traverse((child: any) => {
            if (child.type === 'circle') {
                circles.push(child);
            }
        });
        expect(circles.length).toBeGreaterThan(0);
        expect(circles[0].hoverState).toBe(HOVER_STATE_EMPHASIS);
    });

    it('should preserve highlight across resize for pie, bar, line, scatter, and SVG map/geo', function () {
        const cases: Array<{ option: any; payload: any; isGeo?: boolean }> = [
            {
                option: {
                    animation: false,
                    series: [{
                        type: 'pie',
                        emphasis: { focus: 'self', itemStyle: { color: '#ff0000' } },
                        selectedMode: 'single',
                        data: [{ name: 'A', value: 10 }, { name: 'B', value: 20 }]
                    }]
                },
                payload: { type: 'highlight', seriesIndex: 0, dataIndex: 0 }
            },
            {
                option: {
                    animation: false,
                    xAxis: { type: 'category', data: ['A', 'B'] },
                    yAxis: { type: 'value' },
                    series: [{
                        type: 'bar',
                        emphasis: { focus: 'self', itemStyle: { color: '#ff0000' } },
                        selectedMode: 'single',
                        data: [10, 20]
                    }]
                },
                payload: { type: 'highlight', seriesIndex: 0, dataIndex: 0 }
            },
            {
                option: {
                    animation: false,
                    xAxis: { type: 'category', data: ['A', 'B'] },
                    yAxis: { type: 'value' },
                    series: [{
                        type: 'line',
                        emphasis: { focus: 'series', itemStyle: { color: '#ff0000' } },
                        data: [10, 20]
                    }]
                },
                payload: { type: 'highlight', seriesIndex: 0, dataIndex: 0 }
            },
            {
                option: {
                    animation: false,
                    xAxis: { type: 'value' },
                    yAxis: { type: 'value' },
                    series: [{
                        type: 'scatter',
                        emphasis: { focus: 'self', itemStyle: { color: '#ff0000' } },
                        selectedMode: 'single',
                        data: [[1, 10], [2, 20]]
                    }]
                },
                payload: { type: 'highlight', seriesIndex: 0, dataIndex: 0 }
            },
            {
                option: {
                    animation: false,
                    series: [{
                        type: 'map',
                        map: 'highlight_resize_svg',
                        emphasis: { focus: 'self', itemStyle: { areaColor: '#ff0000' } },
                        data: [{ name: 'A', value: 10 }, { name: 'B', value: 20 }]
                    }]
                },
                payload: { type: 'highlight', seriesIndex: 0, dataIndex: 0 }
            },
            {
                option: {
                    animation: false,
                    geo: {
                        map: 'highlight_resize_svg',
                        emphasis: { focus: 'self', itemStyle: { areaColor: '#ff0000' } }
                    }
                },
                payload: { type: 'highlight', geoIndex: 0, name: 'A' },
                isGeo: true
            }
        ];

        for (const c of cases) {
            chart = createChart({ width: 400, height: 300 });
            chart.setOption(c.option);
            chart.dispatchAction(c.payload);
            flushAnimation(chart);

            chart.resize({ width: 600, height: 500 });
            flushAnimation(chart);

            const elA = c.isGeo ? getGeoRegionEl(chart, 0, 'A') : getSeriesItemEl(chart, 0, 0);
            expect(getPrimaryDisplayable(elA).currentStates).toContain('emphasis');

            chart.dispose();
            chart = null;
        }
    });
});
