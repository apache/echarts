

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


/**
 * AUTO-GENERATED FILE. DO NOT MODIFY.
 */
(function(root, factory) {
    if (typeof define === 'function' && define.amd) {
        // AMD. Register as an anonymous module.
        define(['exports'], factory);
    } else if (
        typeof exports === 'object' &&
        typeof exports.nodeName !== 'string'
    ) {
        // CommonJS
        factory(exports);
    } else {
        // Browser globals
        factory({});
    }
})(this, function(exports) {


/**
 * Language: Basque.
 */

var localeObj = {
    time: {
        month: [
            'urtarrila', 'otsaila', 'martxoa', 'apirila', 'maiatza', 'ekaina',
            'uztaila', 'abuztua', 'iraila', 'urria', 'azaroa', 'abendua'
        ],
        monthAbbr: [
            'urt.', 'ots.', 'mar.', 'api.', 'mai.', 'eka.',
            'uzt.', 'abu.', 'ira.', 'urr.', 'aza.', 'abe.'
        ],
        dayOfWeek: [
            'igandea', 'astelehena', 'asteartea', 'asteazkena', 'osteguna', 'ostirala', 'larunbata'
        ],
        dayOfWeekAbbr: [
            'ig.', 'al.', 'ar.', 'az.', 'og.', 'or.', 'lr.'
        ]
    },
    legend: {
        selector: {
            all: 'Guztiak',
            inverse: 'Alderantzikatu'
        }
    },
    toolbox: {
        brush: {
            title: {
                rect: 'Laukizuzen bidezko hautapena',
                polygon: 'Laso bidezko hautapena',
                lineX: 'Hautapen horizontala',
                lineY: 'Hautapen bertikala',
                keep: 'Mantendu hautapenak',
                clear: 'Garbitu hautapenak'
            }
        },
        dataView: {
            title: 'Datu-ikuspegia',
            lang: ['Datu-ikuspegia', 'Itxi', 'Freskatu']
        },
        dataZoom: {
            title: {
                zoom: 'Zooma',
                back: 'Berrezarri zooma'
            }
        },
        magicType: {
            title: {
                line: 'Aldatu lerro-grafikora',
                bar: 'Aldatu barra-grafikora',
                stack: 'Pilatu',
                tiled: 'Alboz albo'
            }
        },
        restore: {
            title: 'Berrezarri'
        },
        saveAsImage: {
            title: 'Gorde irudi gisa',
            lang: ['Egin eskuineko klik irudia gordetzeko']
        }
    },
    series: {
        typeNames: {
            pie: 'Grafiko zirkularra',
            bar: 'Barra-grafikoa',
            line: 'Lerro-grafikoa',
            scatter: 'Puntu-grafikoa',
            effectScatter: 'Uhin-efektuko puntu-grafikoa',
            radar: 'Radar-grafikoa',
            tree: 'Zuhaitza',
            treemap: 'Zuhaitz-mapa',
            boxplot: 'Kaxa-diagrama',
            candlestick: 'Kandela-grafikoa',
            k: 'K lerro-grafikoa',
            heatmap: 'Bero-mapa',
            map: 'Mapa',
            parallel: 'Koordenatu paraleloen mapa',
            lines: 'Lerro-diagrama',
            graph: 'Harreman-grafoa',
            sankey: 'Sankey diagrama',
            funnel: 'Inbutu-grafikoa',
            gauge: 'Neurgailua',
            pictorialBar: 'Barra piktografikoa',
            themeRiver: 'Gai-ibaiaren mapa',
            sunburst: 'Eguzki-leherketa diagrama',
            custom: 'Grafiko pertsonalizatua',
            chart: 'Grafikoa'
        }
    },
    aria: {
        general: {
            withTitle: 'Hau "{title}" grafikoa da',
            withoutTitle: 'Hau grafiko bat da'
        },
        series: {
            single: {
                prefix: '',
                withName: '. Mota: {seriesType}. Izena: {seriesName}. ',
                withoutName: '. Mota: {seriesType}. '
            },
            multiple: {
                prefix: '. {seriesCount} serie ditu.',
                withName: ' {seriesId} seriea: {seriesType}, izena: {seriesName}. ',
                withoutName: ' {seriesId} seriea: {seriesType}. ',
                separator: {
                    middle: '',
                    end: ''
                }
            }
        },
        data: {
            allData: 'Datuak hauek dira: ',
            partialData: 'Lehen {displayCnt} elementuak hauek dira: ',
            withName: '{name}: {value}',
            withoutName: '{value}',
            separator: {
                middle: ', ',
                end: '. '
            }
        }
    }
};

    for (var key in localeObj) {
        if (localeObj.hasOwnProperty(key)) {
            exports[key] = localeObj[key];
        }
    }
        
});