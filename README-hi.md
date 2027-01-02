# dsh-test-drive

**अस्थायी प्रोफ़ाइल के भीतर इंस्टॉल, बूट, सत्यापित, अनइंस्टॉल और साफ़ करें—"चलो देखते हैं इंस्टॉल होता है या नहीं" को पुनरुत्पादनीय पाइपलाइन में बदलें।**

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE) [![npm](https://img.shields.io/npm/v/dsh-test-drive?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-test-drive) [![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-test-drive/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-test-drive/actions/workflows/ci.yml) [![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-test-drive?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-test-drive?ref=badge) [![Gitee](https://img.shields.io/badge/Gitee-mirror-C71D23?style=flat-square&labelColor=2B3245&logo=gitee)](https://gitee.com/perrylink/dsh-test-drive)

![dsh-test-drive real tool-result card in DeepSeek Harness Web UI](docs/assets/dsh-test-drive-tool-card-2026-12-13.png)

*वास्तविक स्क्रीनशॉट (2026-12-13, DSH `dsh-v0.3.0-rc.1`): `test_drive` टूल कार्ड छह-चरणीय पाइपलाइन रिपोर्ट दिखाते हुए (`install` / `config` / `smoke` / `capability` / `uninstall` / `cleanup`, निर्णय `pass`)।*

## परिचय

`dsh-test-drive` DeepSeek Harness प्लगइन्स के लिए पृथक इंस्टॉल-एंड-स्मोक टेस्ट ड्राइव चलाता है। प्रत्येक लक्ष्य आपके वास्तविक `~/.dsh` को छुए बिना एक नए `mkdtemp` रूट (अस्थायी `DSH_HOME`, अस्थायी वर्कस्पेस, पुनर्निर्देशित pnpm स्टोर) में चलता है और डाउनस्ट्रीम टूल्स के लिए संरचित `schema: "dsh-test-drive/v1"` रिकॉर्ड जारी करता है।

## त्वरित शुरुआत

1. अपने DeepSeek Harness प्रोफ़ाइल में `dsh-test-drive` इंस्टॉल करें:

```sh
dsh plugin --profile web add dsh-test-drive
```

2. प्रोफ़ाइल रीलोड करें और पुष्टि करें कि प्लगइन माउंट हो गया है:

```sh
dsh --profile web --dump-config | grep -A3 'id: test-drive'
# Windows PowerShell
dsh --profile web --dump-config | Select-String 'id: test-drive'
```

3. किसी npm पैकेज, GitHub रिपो या स्थानीय निर्देशिका पर पृथक टेस्ट ड्राइव चलाएँ:

```text
test_drive({ target: "dsh-click" })
```

## मुख्य क्षमताएँ

- **छह-चरणीय नियतात्मक पाइपलाइन**: `install` (`dsh plugin add`) → `config` (`--dump-config` पैच सत्यापन) → `smoke` (हेडलेस बूट + लोडर त्रुटि स्कैन) → `capability` (वैकल्पिक टूल/कमांड सत्यापन) → `uninstall` (`dsh plugin remove`) → `cleanup` (ड्राई-रन → क्वारंटाइन नाम परिवर्तन → हटाना) चलाता है।
- **सिंगल-टारगेट और बैच मैट्रिक्स**: एकल रन के लिए `test_drive` (`background: true` समर्थित), बैच मैट्रिक्स के लिए `/testdrive <targets...>` (`tdm_...`), और संग्रहीत परिणाम देखने के लिए `drive_report` उपयोग करें।
- **मशीन-पठनीय अनुबंध**: `dsh-score` द्वारा उपभोग योग्य प्रति-चरण स्थिति, एग्जिट कोड, अवधि, संपादित आउटपुट टेल और निर्णय (`pass` / `fail` / `partial` / `unknown`) के साथ `dsh-test-drive/v1` रिकॉर्ड बनाता है।

## यह कैसे काम करता है

![dsh-test-drive isolated sandbox and six-stage pipeline diagram](docs/assets/dsh-test-drive-flow-v5-light.svg)

प्रत्येक रन सक्रिय स्वामित्व रजिस्ट्री में ट्रैक किया गया `dsh-test-drive-` अस्थायी रूट आवंटित करता है। उप-प्रक्रियाओं को क्रेडेंशियल-रहित वातावरण मिलता है (केवल `forwardEnv` में सूचीबद्ध वेरिएबल *नाम* अग्रेषित होते हैं), और `finally` हैंडलर सफलता, विफलता, टाइमआउट या रद्द होने पर स्वामित्व वाले अस्थायी निर्देशिकाओं को क्वारंटाइन करके हटाता है।

## कमांड, टूल्स और UI

| प्रविष्टि | प्रकार | विवरण |
| :--- | :--- | :--- |
| `test_drive` | मॉडल टूल | एक लक्ष्य पर छह-चरणीय पृथक पाइपलाइन चलाता है; `dsh-test-drive/v1` रिकॉर्ड या बैकग्राउंड `jobId` लौटाता है |
| `/testdrive <targets...>` | स्लैश कमांड | कई लक्ष्यों पर बैच टेस्ट चलाता है और मैट्रिक्स ID (`tdm_...`) लौटाता है |
| `drive_report` | मॉडल टूल | संग्रहीत रन (`tdr_...`), मैट्रिक्स (`tdm_...`), या नवीनतम मैट्रिक्स प्राप्त करता है |

## कॉन्फ़िगरेशन

सभी 19 कॉन्फ़िगरेशन कुंजियों और चरण टाइमआउट के लिए [docs/configuration.md](docs/configuration.md) देखें।

| कुंजी | डिफ़ॉल्ट | विवरण |
| :--- | :--- | :--- |
| `profileName` | `headless` | प्रत्येक अस्थायी `DSH_HOME` के भीतर प्रारंभ किया गया प्रोफ़ाइल टेम्पलेट |
| `dshBin` | `""` | `dsh` निष्पादन योग्य का स्पष्ट पथ (खाली होने पर `PATH` से स्वतः पता चलता है) |
| `headlessTask` | `"Reply with exactly: ok"` | हेडलेस बूट स्मोक के दौरान निष्पादित प्रॉम्प्ट (खाली होने पर छोड़ा जाता है) |
| `forwardEnv` | `[]` | चाइल्ड प्रक्रियाओं को अग्रेषित किए जाने वाले पर्यावरण वेरिएबल *नाम* (मान कभी लॉग नहीं होते) |
| `allowBuilds` | `true` | अस्थायी प्रोफ़ाइल में अवरुद्ध git `prepare` बिल्ड की अनुमति देता है और एक बार पुनः प्रयास करता है |
| `capability.enabled` | `false` | वैकल्पिक टूल/कमांड क्षमता सत्यापन चरण सक्षम करता है |
| `capability.expect` | `""` | देखे गए क्षमता आउटपुट में अपेक्षित केस-इनसेंसिटिव टेक्स्ट |
| `keepTempDirs` | `false` | जांच के लिए विफलता पर अस्थायी निर्देशिकाएँ सुरक्षित रखें (उपयोगकर्ता स्वयं हटाए) |

## सुरक्षा सीमाएँ, अनुमतियाँ और ज्ञात सीमाएँ

- **होस्ट प्रोफ़ाइल में शून्य बदलाव**: आपका वास्तविक `~/.dsh` कभी पढ़ा या लिखा नहीं जाता (`isolation.hostHomeTouched` हमेशा `false` रहता है); सफाई केवल `dsh-test-drive-` के तहत पंजीकृत निर्देशिकाओं को छूती है।
- **क्रेडेंशियल हटाना और संपादन**: चाइल्ड प्रक्रियाएँ साफ़ वातावरण प्राप्त करती हैं; रिपोर्ट में टोकन, URL क्रेडेंशियल और अस्थायी रूट पथ छिपाए जाते हैं।
- **डेस्कटॉप लॉन्चर नोट**: DSH Desktop का `dsh.CMD` दूसरा हेडलेस होस्ट शुरू करने से रोकता है; `dshBin` को npm/pnpm से इंस्टॉल किए गए `dsh` CLI पर इंगित करें।
- **घोषित अनुमतियाँ**: `fs:read`, `fs:write`, `subprocess:spawn`, `storage:read`, `storage:write`, `network:inherit`, `native-code:none`।

## संगतता

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` · Node `>=24.9.0 <25 || >=26.13.1` · अंतिम सत्यापन `dsh-v0.4.0-rc.1` पर (2026-12-24)
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **14,518** (2026-08-17 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-08-17:2026-12-21/dsh-test-drive); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

## एक्सटेंशन और उन्नत उपयोग

- किसी प्लगइन के टूल या स्लैश कमांड को स्थायी सेशन के भीतर एंड-टू-एंड सत्यापित करने के लिए `forwardEnv: [DEEPSEEK_API_KEY]` के साथ `capability.enabled: true` सक्षम करें।
- `dsh-score` के साथ एक प्रोफ़ाइल साझा करें ताकि वह अपने इंस्टॉल-सफलता आयाम के लिए `test_drive` रिकॉर्ड स्वतः ग्रहण करे।

## FAQ

- **क्या यह कभी मेरे वास्तविक `~/.dsh` को छूता है?** नहीं; प्रत्येक रन एक पृथक `mkdtemp` रूट का उपयोग करता है।
- **यदि `storageDomain` अनुपस्थित हो तो क्या होता है?** रन फिर भी सफल होते हैं और पूरा आउटपुट देते हैं, जबकि पर्सिस्टेंस साफ़ रूप से अक्षम रहती है।
- **क्या `DEEPSEEK_API_KEY` न होने पर रन विफल हो जाता है?** नहीं; `capability` चरण को `fail` के बजाय `skipped` चिह्नित किया जाता है।

## इकोसिस्टम और इंटरऑपरेबिलिटी

`dsh-test-drive` PerryLink DSH प्लगइन परिवार का हिस्सा है और `dsh-score` को सत्यापित इंस्टॉल साक्ष्य प्रदान करता है। पूरे 99-प्लगइन कैटलॉग के लिए [docs/family.md](docs/family.md) देखें।

## विकास और लाइसेंस

```sh
pnpm install
pnpm run check
```

लाइसेंस: [Apache-2.0](LICENSE)।

<!-- automd:footer -->
© PerryLink · [GitHub](https://github.com/PerryLink/dsh-test-drive) · [Gitee](https://gitee.com/perrylink/dsh-test-drive) · [npm](https://www.npmjs.com/package/dsh-test-drive)
<!-- /automd:footer -->
