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
 * Language: Georgian.
 */

export default {
    time: {
        month: [
            'იანვარი', 'თებერვალი', 'მარტი', 'აპრილი', 'მაისი', 'ივნისი',
            'ივლისი', 'აგვისტო', 'სექტემბერი', 'ოქტომბერი', 'ნოემბერი', 'დეკემბერი'
        ],
        monthAbbr: [
            'იან', 'თებ', 'მარ', 'აპრ', 'მაი', 'ივნ',
            'ივლ', 'აგვ', 'სექ', 'ოქტ', 'ნოე', 'დეკ'
        ],
        dayOfWeek: [
            'კვირა', 'ორშაბათი', 'სამშაბათი', 'ოთხშაბათი', 'ხუთშაბათი', 'პარასკევი', 'შაბათი'
        ],
        dayOfWeekAbbr: [
            'კვი', 'ორშ', 'სამ', 'ოთხ', 'ხუთ', 'პარ', 'შაბ'
        ]
    },
    legend: {
        selector: {
            all: 'ყველა',
            inverse: 'შებრუნება'
        }
    },
    toolbox: {
        brush: {
            title: {
                rect: 'მართკუთხედით მონიშვნა',
                polygon: 'ლასოთი მონიშვნა',
                lineX: 'ჰორიზონტალურად მონიშვნა',
                lineY: 'ვერტიკალურად მონიშვნა',
                keep: 'მონიშვნების დატოვება',
                clear: 'მონიშვნების გასუფთავება'
            }
        },
        dataView: {
            title: 'მონაცემების ნახვა',
            lang: ['მონაცემების ნახვა', 'დახურვა', 'განახლება']
        },
        dataZoom: {
            title: {
                zoom: 'მასშტაბი',
                back: 'წინა მასშტაბზე დაბრუნება'
            }
        },
        magicType: {
            title: {
                line: 'ხაზოვან დიაგრამაზე გადართვა',
                bar: 'სვეტოვან დიაგრამაზე გადართვა',
                stack: 'დაგროვებით ჩვენება',
                tiled: 'ცალ-ცალკე ჩვენება'
            }
        },
        restore: {
            title: 'აღდგენა'
        },
        saveAsImage: {
            title: 'შენახვა როგორც სურათი',
            lang: ['მარჯვენა კლიკით შეინახეთ სურათი']
        }
    },
    series: {
        typeNames: {
            pie: 'წრიული დიაგრამა',
            bar: 'სვეტოვანი დიაგრამა',
            line: 'ხაზოვანი დიაგრამა',
            scatter: 'გაფანტვის დიაგრამა',
            effectScatter: 'გაფანტვის დიაგრამა პულსაციის ეფექტით',
            radar: 'რადარული დიაგრამა',
            tree: 'ხე',
            treemap: 'ხის დიაგრამა',
            boxplot: 'ყუთის დიაგრამა',
            candlestick: 'იაპონური სანთლების დიაგრამა',
            k: 'იაპონური სანთლების დიაგრამა',
            heatmap: 'სითბური რუკა',
            map: 'რუკა',
            parallel: 'პარალელური კოორდინატების დიაგრამა',
            lines: 'დამაკავშირებელი ხაზები',
            graph: 'კავშირების გრაფი',
            sankey: 'სანკის დიაგრამა',
            funnel: 'ძაბრისებრი დიაგრამა',
            gauge: 'საზომი ინდიკატორი',
            pictorialBar: 'პიქტოგრამებიანი სვეტოვანი დიაგრამა',
            themeRiver: 'თემატური ნაკადების დიაგრამა',
            sunburst: 'იერარქიული რგოლოვანი დიაგრამა',
            custom: 'მორგებული დიაგრამა',
            chart: 'დიაგრამა'
        }
    },
    aria: {
        general: {
            withTitle: 'დიაგრამის სათაურია "{title}"',
            withoutTitle: 'ეს არის დიაგრამა'
        },
        series: {
            single: {
                prefix: '.',
                withName: ' სერიის ტიპი - {seriesType}, სახელწოდება - {seriesName}.',
                withoutName: ' ტიპი - {seriesType}.'
            },
            multiple: {
                prefix: '. დიაგრამაზე ჩანს {seriesCount} სერია.',
                withName: ' სერია {seriesId} - {seriesType}, სახელწოდება - {seriesName}.',
                withoutName: ' სერია {seriesId}, ტიპი - {seriesType}.',
                separator: {
                    middle: '',
                    end: ''
                }
            }
        },
        data: {
            allData: ' მონაცემები შედგენილია შემდეგი სახით: ',
            partialData: ' პირველი {displayCnt} მონაცემია: ',
            withName: '{name} - {value}',
            withoutName: '{value}',
            separator: {
                middle: ', ',
                end: '.'
            }
        }
    }
};
