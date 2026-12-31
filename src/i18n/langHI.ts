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
 * Language: Hindi.
 */

export default {
    time: {
        month: [
            'जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
            'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'
        ],
        monthAbbr: [
            'जन॰', 'फ़र॰', 'मार्च', 'अप्रैल', 'मई', 'जून',
            'जुल॰', 'अग॰', 'सित॰', 'अक्टू॰', 'नव॰', 'दिस॰'
        ],
        dayOfWeek: [
            'रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'
        ],
        dayOfWeekAbbr: [
            'रवि', 'सोम', 'मंगल', 'बुध', 'गुरु', 'शुक्र', 'शनि'
        ]
    },
    legend: {
        selector: {
            all: 'सभी',
            inverse: 'चयन उलटें'
        }
    },
    toolbox: {
        brush: {
            title: {
                rect: 'बॉक्स बनाकर चुनें',
                polygon: 'घेरा बनाकर चुनें',
                lineX: 'क्षैतिज दिशा में चुनें',
                lineY: 'लंबवत दिशा में चुनें',
                keep: 'चयन बनाए रखें',
                clear: 'चयन हटाएँ'
            }
        },
        dataView: {
            title: 'डेटा देखें',
            lang: ['डेटा देखें', 'बंद करें', 'रीफ़्रेश करें']
        },
        dataZoom: {
            title: {
                zoom: 'ज़ूम करें',
                back: 'ज़ूम रीसेट करें'
            }
        },
        magicType: {
            title: {
                line: 'लाइन चार्ट में बदलें',
                bar: 'बार चार्ट में बदलें',
                stack: 'एक के ऊपर एक रखें',
                tiled: 'अगल-बगल रखें'
            }
        },
        restore: {
            title: 'पहले जैसा करें'
        },
        saveAsImage: {
            title: 'इमेज के रूप में सेव करें',
            lang: ['इमेज सेव करने के लिए राइट क्लिक करें']
        }
    },
    series: {
        typeNames: {
            pie: 'पाई चार्ट',
            bar: 'बार चार्ट',
            line: 'लाइन चार्ट',
            scatter: 'स्कैटर प्लॉट',
            effectScatter: 'रिपल स्कैटर प्लॉट',
            radar: 'रडार चार्ट',
            tree: 'ट्री डायग्राम',
            treemap: 'ट्रीमैप',
            boxplot: 'बॉक्स प्लॉट',
            candlestick: 'कैंडलस्टिक चार्ट',
            k: 'K लाइन चार्ट',
            heatmap: 'हीट मैप',
            map: 'मैप',
            parallel: 'पैरेलल कोऑर्डिनेट चार्ट',
            lines: 'लाइन ग्राफ़',
            graph: 'संबंधों का ग्राफ़',
            sankey: 'सैंकी डायग्राम',
            funnel: 'फ़नल चार्ट',
            gauge: 'गेज',
            pictorialBar: 'चित्र वाला बार चार्ट',
            themeRiver: 'थीम रिवर चार्ट',
            sunburst: 'सनबर्स्ट चार्ट',
            custom: 'कस्टम चार्ट',
            chart: 'चार्ट'
        }
    },
    aria: {
        general: {
            withTitle: 'यह "{title}" का चार्ट है।',
            withoutTitle: 'यह एक चार्ट है।'
        },
        series: {
            single: {
                prefix: '',
                withName: ' प्रकार: {seriesType}। नाम: {seriesName}।',
                withoutName: ' प्रकार: {seriesType}।'
            },
            multiple: {
                prefix: ' इसमें {seriesCount} सीरीज़ हैं।',
                withName: ' सीरीज़ {seriesId} का प्रकार {seriesType} है और नाम {seriesName} है।',
                withoutName: ' सीरीज़ {seriesId} का प्रकार {seriesType} है।',
                separator: {
                    middle: '',
                    end: ''
                }
            }
        },
        data: {
            allData: ' डेटा इस प्रकार है: ',
            partialData: ' पहले {displayCnt} आइटम ये हैं: ',
            withName: '{name}: {value}',
            withoutName: '{value}',
            separator: {
                middle: ', ',
                end: '।'
            }
        }
    }
};
