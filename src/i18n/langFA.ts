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
 * Language: Persian.
 */

export default {
    time: {
        month: [
            'ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن',
            'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'
        ],
        monthAbbr: [
            'ژانویه', 'فوریه', 'مارس', 'آوریل', 'مه', 'ژوئن',
            'ژوئیه', 'اوت', 'سپتامبر', 'اکتبر', 'نوامبر', 'دسامبر'
        ],
        dayOfWeek: [
            'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه', 'شنبه'
        ],
        dayOfWeekAbbr: [
            'ی', 'د', 'س', 'چ', 'پ', 'ج', 'ش'
        ]
    },
    legend: {
        selector: {
            all: 'همه',
            inverse: 'وارونه'
        }
    },
    toolbox: {
        brush: {
            title: {
                rect: 'انتخاب مستطیلی',
                polygon: 'انتخاب کمندی',
                lineX: 'انتخاب افقی',
                lineY: 'انتخاب عمودی',
                keep: 'حفظ انتخاب‌ها',
                clear: 'پاک کردن انتخاب‌ها'
            }
        },
        dataView: {
            title: 'نمایش داده‌ها',
            lang: ['نمایش داده‌ها', 'بستن', 'تازه‌سازی']
        },
        dataZoom: {
            title: {
                zoom: 'بزرگ‌نمایی',
                back: 'بازنشانی بزرگ‌نمایی'
            }
        },
        magicType: {
            title: {
                line: 'نمودار خطی',
                bar: 'نمودار میله‌ای',
                stack: 'انباشته',
                tiled: 'کنار هم'
            }
        },
        restore: {
            title: 'بازگردانی'
        },
        saveAsImage: {
            title: 'ذخیره به‌صورت تصویر',
            lang: ['برای ذخیره‌ی تصویر، راست‌کلیک کنید']
        }
    },
    series: {
        typeNames: {
            pie: 'نمودار دایره‌ای',
            bar: 'نمودار میله‌ای',
            line: 'نمودار خطی',
            scatter: 'نمودار پراکندگی',
            effectScatter: 'نمودار پراکندگی موج‌دار',
            radar: 'نمودار راداری',
            tree: 'درخت',
            treemap: 'نقشه‌ی درختی',
            boxplot: 'نمودار جعبه‌ای',
            candlestick: 'نمودار شمعی',
            k: 'نمودار K-line',
            heatmap: 'نقشه‌ی حرارتی',
            map: 'نقشه',
            parallel: 'مختصات موازی',
            lines: 'گراف خطی',
            graph: 'گراف روابط',
            sankey: 'نمودار سنکی',
            funnel: 'نمودار قیفی',
            gauge: 'نمودار عقربه‌ای',
            pictorialBar: 'نمودار میله‌ای تصویری',
            themeRiver: 'نمودار رودخانه‌ی موضوعی',
            sunburst: 'نمودار خورشیدی',
            custom: 'نمودار سفارشی',
            chart: 'نمودار'
        }
    },
    aria: {
        general: {
            withTitle: 'نمودار «{title}»',
            withoutTitle: 'یک نمودار'
        },
        series: {
            single: {
                prefix: '',
                withName: ' از نوع {seriesType} با نام {seriesName}. ',
                withoutName: ' از نوع {seriesType}. '
            },
            multiple: {
                prefix: ' شامل {seriesCount} سری. ',
                withName: 'سری {seriesId} از نوع {seriesType} است و {seriesName} را نشان می‌دهد. ',
                withoutName: 'سری {seriesId} از نوع {seriesType} است. ',
                separator: {
                    middle: '',
                    end: ''
                }
            }
        },
        data: {
            allData: 'داده‌ها به این شرح است: ',
            partialData: 'نخستین {displayCnt} مورد به این شرح است: ',
            withName: 'مقدار {name} برابر {value}',
            withoutName: '{value}',
            separator: {
                middle: '، ',
                end: '. '
            }
        }
    }
};
