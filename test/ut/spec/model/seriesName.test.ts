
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

import { EChartsType } from '@/src/echarts';
import { BarSeriesOption, EChartsOption } from '@/src/export/option';
import LegendModel from '@/src/component/legend/LegendModel';
import { createChart, getECModel, getViewGroup } from '../../core/utHelper';

describe('automatic series names', function () {
    let chart: EChartsType;

    const first = [['product', '2023', '2024'], ['Tea', 1, 2], ['Milk', 3, 4]];
    const next = [['product', '2024', '2025'], ['Tea', 10, 20], ['Milk', 30, 40]];
    const option = (source = first): EChartsOption => ({
        animation: false,
        dataset: {source},
        legend: {},
        xAxis: {type: 'category'},
        yAxis: {},
        series: [{type: 'bar', id: 'a'}, {type: 'bar', id: 'b'}]
    });

    function names() {
        return getECModel(chart).getSeries().map(series => series.name);
    }

    function legendNames() {
        const legend = getECModel(chart).getComponent('legend') as LegendModel;
        return legend.getData().map(item => item.get('name'));
    }

    beforeEach(function () {
        chart = createChart({opts: {renderer: 'svg', ssr: true}});
    });

    afterEach(function () {
        chart.dispose();
    });

    it.each([false, true])('refreshes derived names on merge (full option: %s)', function (full) {
        chart.setOption(option());
        const models = getECModel(chart).getSeries().slice();
        const views = models.map(model => model.__viewId);
        expect(names()).toEqual(['2023', '2024']);
        chart.dispatchAction({type: 'legendUnSelect', name: '2024'});

        chart.setOption(full ? option(next) : {dataset: {source: next}});

        expect(names()).toEqual(['2024', '2025']);
        expect(legendNames()).toEqual(['2024', '2025']);
        expect(getECModel(chart).getCurrentSeriesIndices()).toEqual([1]);
        getECModel(chart).getSeries().forEach((model, index) => {
            expect(model).toBe(models[index]);
            expect(model.__viewId).toBe(views[index]);
            expect(model.option.name).toBeUndefined();
        });
        expect(chart.renderToSVGString()).toContain('>2025</text>');
    });

    it('allows matching by the current derived name and by id before renaming', function () {
        chart.setOption(option());
        chart.setOption({dataset: {source: next}});
        const models = getECModel(chart).getSeries().slice();

        chart.setOption({series: [{name: '2025'}]});
        expect(names()).toEqual(['2024', '2025']);
        expect(models[1].option.name).toBe('2025');

        chart.setOption({
            dataset: {source: first},
            series: [{id: 'a', name: 0}]
        });

        expect(names()).toEqual(['0', '2025']);
        expect(getECModel(chart).getSeries()[0]).toBe(models[0]);
        expect(getECModel(chart).getSeries()[1]).toBe(models[1]);

        chart.setOption({dataset: {source: next}});
        expect(names()).toEqual(['0', '2025']);
        expect(legendNames()).toEqual(['0', '2025']);
    });

    it('preserves the name explicitly supplied on an earlier merge', function () {
        chart.setOption(option());
        chart.setOption({series: [{id: 'a', name: '2023'}]});
        chart.setOption({dataset: {source: next}});
        expect(names()).toEqual(['2023', '2025']);
    });

    it('retains the previous names without headers and can derive names again', function () {
        const noHeader = {sourceHeader: false, source: [['Tea', 1, 2], ['Milk', 3, 4]]};
        chart.setOption(option());
        chart.setOption({dataset: noHeader});
        expect(names()).toEqual(['2023', '2024']);
        expect(legendNames()).toEqual(['2023', '2024']);

        chart.setOption({dataset: {sourceHeader: true, source: next}});
        expect(names()).toEqual(['2024', '2025']);
        chart.setOption({dataset: {sourceHeader: true, source: next}});
        expect(names()).toEqual(['2024', '2025']);
    });

    it('refreshes names for retained ids in replaceMerge and for a new series type', function () {
        chart.setOption(option());
        const model = getECModel(chart).getSeries()[0];

        chart.setOption({
            dataset: {source: next},
            series: [{type: 'bar', id: 'a'}, {type: 'line', id: 'c'}]
        }, {replaceMerge: ['series']});
        expect(names()).toEqual(['2024', '2025']);
        expect(getECModel(chart).getSeries()[0]).toBe(model);

        chart.setOption({
            dataset: {source: first},
            series: [{type: 'line', id: 'a'}]
        });
        expect(names()).toEqual(['2023', '2024']);
    });

    it('reuses the view and data elements with animation enabled', function () {
        chart.setOption({...option(), animation: true});
        const model = getECModel(chart).getSeries()[0];
        const view = getViewGroup(chart, 'series', 0);
        const element = model.getData().getItemGraphicEl(0);

        chart.setOption({dataset: {source: next}});

        expect(names()).toEqual(['2024', '2025']);
        expect(getECModel(chart).getSeries()[0]).toBe(model);
        expect(getViewGroup(chart, 'series', 0)).toBe(view);
        expect(model.getData().getItemGraphicEl(0)).toBe(element);
    });

    it('updates names when the seriesName encoding changes', function () {
        chart.setOption({
            ...option(),
            series: [{type: 'bar', encode: {x: 0, y: 1, seriesName: [1, 2]}}]
        });
        expect(names()).toEqual(['2023 2024']);
        chart.setOption({series: [{encode: {seriesName: 2}}]});
        expect(names()).toEqual(['2024']);
        chart.setOption({dataset: {source: next}});
        expect(names()).toEqual(['2025']);
    });

    it('updates names on timeline changes', function () {
        const timelineOption: EChartsOption = {
            baseOption: {
                ...option(),
                timeline: {axisType: 'category', data: ['first', 'next']}
            },
            options: [{dataset: {source: first}}, {dataset: {source: next}}]
        };
        chart.setOption(timelineOption);
        expect(names()).toEqual(['2023', '2024']);
        chart.dispatchAction({type: 'timelineChange', currentIndex: 1});
        expect(names()).toEqual(['2024', '2025']);
        expect(legendNames()).toEqual(['2024', '2025']);
        chart.dispatchAction({type: 'timelineChange', currentIndex: 0});
        expect(names()).toEqual(['2023', '2024']);
    });

    it('keeps names, legend selection and name matching for data-only rows', function () {
        chart.setOption(option());
        const models = getECModel(chart).getSeries().slice();
        chart.dispatchAction({type: 'legendUnSelect', name: '2023'});
        chart.setOption({dataset: {source: [['Tea', 10, 20], ['Milk', 30, 40]]}});
        expect(names()).toEqual(['2023', '2024']);
        expect(legendNames()).toEqual(['2023', '2024']);
        expect(getECModel(chart).getCurrentSeriesIndices()).toEqual([1]);
        expect(models[1].getDataParams(0).seriesName).toBe('2024');
        chart.setOption({series: [{name: '2024', itemStyle: {color: 'red'}}]});
        expect(names()).toEqual(['2023', '2024']);
        expect((models[1].option as BarSeriesOption).itemStyle.color).toBe('red');
        expect((models[0].option as BarSeriesOption).itemStyle?.color).not.toBe('red');
        expect(chart.renderToSVGString()).toContain('>2024</text>');
    });

    it.each([
        ['series data', {series: [{data: [10, 30]}, {data: [20, 40]}]}],
        ['empty array source', {dataset: {source: []}}],
        ['data rows and a type change', {
            dataset: {source: [['Tea', 10, 20], ['Milk', 30, 40]]},
            series: [{id: 'a', type: 'line'}]
        }],
        ['encode without seriesName', {
            series: [{encode: {x: 0, y: 2}}, {encode: {x: 0, y: 1}}]
        }],
        ['disabled seriesName', {
            series: [{encode: {x: 0, y: 1, seriesName: -1}}, {encode: {x: 0, y: 2, seriesName: -1}}]
        }],
        ['empty dimensions metadata', {
            dataset: {sourceHeader: false, source: [['Tea', 10, 20], ['Milk', 30, 40]],
                dimensions: ['product', '', '']}
        }]
    ] as [string, EChartsOption][])('keeps derived names after %s', function (desc, update) {
        chart.setOption(option());
        chart.setOption(update);
        expect(names()).toEqual(['2023', '2024']);
        expect(legendNames()).toEqual(['2023', '2024']);
        chart.setOption(update);
        expect(names()).toEqual(['2023', '2024']);
    });

    it('keeps names when object rows become empty and refreshes when they return', function () {
        chart.setOption({...option(), dataset: {source: [
            {product: 'Tea', '2023 sales': 1, '2024 sales': 2},
            {product: 'Milk', '2023 sales': 3, '2024 sales': 4}
        ]}});
        expect(names()).toEqual(['2023 sales', '2024 sales']);
        chart.setOption({dataset: {source: []}});
        expect(names()).toEqual(['2023 sales', '2024 sales']);
        chart.setOption({dataset: {source: [
            {product: 'Tea', '2024 sales': 10, '2025 sales': 20},
            {product: 'Milk', '2024 sales': 30, '2025 sales': 40}
        ]}});
        expect(names()).toEqual(['2024 sales', '2025 sales']);
    });

    it('only changes the name for a column with a usable header', function () {
        chart.setOption(option());
        chart.setOption({dataset: {source: [['product', '', '2025'], ['Tea', 10, 20], ['Milk', 30, 40]]}});
        expect(names()).toEqual(['2023', '2025']);
        expect(legendNames()).toEqual(['2023', '2025']);
    });

    it('honors explicit names on type changes and later merges', function () {
        chart.setOption(option());
        chart.setOption({
            dataset: {source: next},
            series: [{id: 'a', type: 'line', name: 'Mine'}, {id: 'b', type: 'line', name: 0}]
        });
        expect(names()).toEqual(['Mine', '0']);
        chart.setOption({series: [{id: 'a', type: 'bar'}, {id: 'b', type: 'bar'}]});
        chart.setOption({dataset: {source: first}});
        expect(names()).toEqual(['Mine', '0']);
    });

    it('keeps never-named series unnamed across a type change', function () {
        chart.setOption({
            ...option(),
            dataset: {sourceHeader: false, source: [['Tea', 1, 2], ['Milk', 3, 4]]}
        });
        const initialNames = names();
        chart.setOption({series: [{id: 'a', type: 'line'}]});
        expect(names()).toEqual(initialNames);
        expect(legendNames()).toEqual([]);
        chart.setOption({dataset: {sourceHeader: true, source: next}});
        expect(names()).toEqual(['2024', '2025']);
    });

    it('keeps derived names when switching to a dataset without headers', function () {
        chart.setOption({...option(), dataset: [{source: first}, {
            sourceHeader: false, source: [['Tea', 10, 20], ['Milk', 30, 40]]
        }]});
        chart.setOption({series: [{id: 'a', datasetIndex: 1}, {id: 'b', datasetIndex: 1}]});
        expect(names()).toEqual(['2023', '2024']);
        expect(legendNames()).toEqual(['2023', '2024']);
        chart.setOption({dataset: [{}, {sourceHeader: true, source: next}]});
        expect(names()).toEqual(['2024', '2025']);
    });

    it('preserves an earlier explicit name when an update supplies null', function () {
        chart.setOption({...option(), series: [{type: 'bar', id: 'a', name: 'Mine'}, {type: 'bar', id: 'b'}]});
        chart.setOption({series: [{id: 'a', name: null}], dataset: {source: first}});
        chart.setOption({dataset: {source: first}});
        expect(names()).toEqual(['Mine', '2024']);
    });
});
