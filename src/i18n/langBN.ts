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
 * Language: Bangla.
 */

export default {
    time: {
        month: [
            'জানুয়ারি', 'ফেব্রুয়ারি', 'মার্চ', 'এপ্রিল', 'মে', 'জুন',
            'জুলাই', 'আগস্ট', 'সেপ্টেম্বর', 'অক্টোবর', 'নভেম্বর', 'ডিসেম্বর'
        ],
        monthAbbr: [
            'জানু', 'ফেব্রু', 'মার্চ', 'এপ্রি', 'মে', 'জুন',
            'জুলা', 'আগ', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'
        ],
        dayOfWeek: [
            'রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'
        ],
        dayOfWeekAbbr: [
            'রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'
        ]
    },
    legend: {
        selector: {
            all: 'সব',
            inverse: 'বিপরীত'
        }
    },
    toolbox: {
        brush: {
            title: {
                rect: 'বাক্স নির্বাচন',
                polygon: 'বহুভুজ নির্বাচন',
                lineX: 'অনুভূমিকভাবে নির্বাচন করুন',
                lineY: 'উল্লম্বভাবে নির্বাচন করুন',
                keep: 'নির্বাচন রাখুন',
                clear: 'নির্বাচন মুছুন'
            }
        },
        dataView: {
            title: 'তথ্য দেখুন',
            lang: ['তথ্য দেখুন', 'বন্ধ করুন', 'রিফ্রেশ করুন']
        },
        dataZoom: {
            title: {
                zoom: 'জুম',
                back: 'জুম রিসেট'
            }
        },
        magicType: {
            title: {
                line: 'লাইন চার্টে যান',
                bar: 'বার চার্টে যান',
                stack: 'স্তূপ',
                tiled: 'টাইল'
            }
        },
        restore: {
            title: 'পুনরুদ্ধার করুন'
        },
        saveAsImage: {
            title: 'ছবি হিসেবে সংরক্ষণ করুন',
            lang: ['ছবি সংরক্ষণ করতে ডান ক্লিক করুন']
        }
    },
    series: {
        typeNames: {
            pie: 'পাই চার্ট',
            bar: 'বার চার্ট',
            line: 'লাইন চার্ট',
            scatter: 'স্ক্যাটার প্লট',
            effectScatter: 'ঢেউ স্ক্যাটার প্লট',
            radar: 'রাডার চার্ট',
            tree: 'ট্রি',
            treemap: 'ট্রিম্যাপ',
            boxplot: 'বক্সপ্লট',
            candlestick: 'ক্যান্ডেলস্টিক',
            k: 'কে লাইন চার্ট',
            heatmap: 'হিট ম্যাপ',
            map: 'ম্যাপ',
            parallel: 'সমান্তরাল স্থানাঙ্ক ম্যাপ',
            lines: 'লাইন গ্রাফ',
            graph: 'সম্পর্ক গ্রাফ',
            sankey: 'স্যাংকি ডায়াগ্রাম',
            funnel: 'ফানেল চার্ট',
            gauge: 'গেজ',
            pictorialBar: 'চিত্রময় বার',
            themeRiver: 'থিম রিভার ম্যাপ',
            sunburst: 'সানবার্স্ট',
            custom: 'কাস্টম চার্ট',
            chart: 'চার্ট'
        }
    },
    aria: {
        general: {
            withTitle: 'এটি "{title}" সম্পর্কে একটি চার্ট',
            withoutTitle: 'এটি একটি চার্ট'
        },
        series: {
            single: {
                prefix: '',
                withName: ' যার ধরন {seriesType} এবং নাম {seriesName}।',
                withoutName: ' যার ধরন {seriesType}।'
            },
            multiple: {
                prefix: '। এতে {seriesCount}টি সিরিজ আছে।',
                withName: ' {seriesId} নম্বর সিরিজটি {seriesType} ধরনের, যা {seriesName} নির্দেশ করে।',
                withoutName: ' {seriesId} নম্বর সিরিজটি {seriesType} ধরনের।',
                separator: {
                    middle: '',
                    end: ''
                }
            }
        },
        data: {
            allData: 'তথ্য নিচে দেওয়া হলো: ',
            partialData: 'প্রথম {displayCnt}টি হলো: ',
            withName: '{name}-এর তথ্য হলো {value}',
            withoutName: '{value}',
            separator: {
                middle: ', ',
                end: '। '
            }
        }
    }
};
