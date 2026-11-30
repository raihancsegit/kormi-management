# দেশব্যাপী কর্মী ব্যবস্থাপনা, সোশ্যাল নেটওয়ার্ক ও সাংগঠনিক ইন্টেলিজেন্স সিস্টেম
## (Nationwide Grassroots-to-Central Cadre Social OS, Web Command & Vigilance Intelligence Platform)

> **প্রকল্পের নাম:** কর্মী শক্তি ও সাংগঠনিক ওএস (KormiShakti OS / Cadre Management Platform)  
> **প্ল্যাটফর্ম:** React Native (iOS & Android Mobile App) + Next.js 15 (Super-Admin Web Command Dashboard)  
> **আওতা:** গ্রাম ➔ ইউনিয়ন ➔ উপজেলা/পৌরসভা ➔ জেলা/মহানগর ➔ বিভাগ ➔ কেন্দ্রীয় কমান্ড (সমগ্র দেশ)  
> **ভার্সন:** 3.0.0 (Master Enterprise & Intelligence Blueprint)  
> **তারিখ:** নভেম্বর ২০২৬

---

## ১. নির্বাহী সারসংক্ষেপ ও ভিশন (Executive Vision)

একটি জাতীয় রাজনৈতিক দল বা দেশব্যাপী সামাজিক সংগঠনের মূল চালিকাশক্তি হলো তৃণমূল কর্মী বাহিনী। তৃণমূল থেকে শীর্ষ নেতৃত্ব পর্যন্ত একটি শক্তিশালী, সুশৃঙ্খল ও আধুনিক সংগঠন গড়ে তুলতে এই সিস্টেমে ৩টি প্রধান স্তম্ভ একসাথে কাজ করবে:

1. **কর্মীদের নিজস্ব সোশ্যাল নেটওয়ার্ক (Cadre Social Network):** তৃণমূল কর্মীরা তাদের ফিল্ডের কাজের ছবি, ভিডিও ও আপডেট ফেসবুকের মতো পোস্ট করতে পারবেন; অন্য কর্মীরা লাইক, কমেন্ট ও সাধুবাদ জানাতে পারবেন। এটি কর্মীদের কাজের প্রবল উৎসাহ ও পারস্পরিক সংযোগ বৃদ্ধি করবে।
2. **কাউন্টার-ইন্টেলিজেন্স ও শৃঙ্খলাভঙ্গ ট্র্যাকার (Adversary Intelligence Dossier):** দলের অভ্যন্তরে কে গোপনে বিপক্ষের সাথে আঁতাত করছে, কে শৃঙ্খলাভঙ্গ করছে বা প্রতিপক্ষ কী চক্রান্ত করছে—তার সুনির্দিষ্ট অডিও, ভিডিও ও প্রমাণাদি সরাসরি জেলা ও কেন্দ্রীয় কমান্ডে সাবমিট করা।
3. **সেন্ট্রাল ওয়েব কমান্ড ড্যাশবোর্ড (Super-Admin & Leadership Web Portal):** শীর্ষ নেতৃত্ব ও অ্যাডমিনদের জন্য একটি সর্বাধুনিক ওয়েব পোর্টাল, যেখান থেকে পুরো দেশের ইউজার ম্যানেজমেন্ট, পদোন্নতি, শৃঙ্খলাভঙ্গ তদন্ত, লাইভ ম্যাপ এনালিটিক্স এবং সমস্ত সিস্টেম সেটিংস পরিচালিত হবে।

---

## ২. ৬ স্তরের দেশব্যাপী প্রশাসনিক ও সাংগঠনিক পিরামিড (6-Tier National Hierarchy)

```mermaid
flowchart TD
    subgraph L6["স্তর ৬: কেন্দ্র / জাতীয় হাই-কমান্ড (National Central Command)"]
        C1["দলের শীর্ষ নেতৃত্ব (চেয়ারম্যান / সভাপতি / মহাসচিব / প্রেসিডিয়াম)"]
        C2["কেন্দ্রীয় ভিজিলেন্স ও ডিসিপ্লিনারি ট্রাইব্যুনাল (Vigilance Core)"]
        C3["কেন্দ্রীয় সাইবার ডিফেন্স ও মিডিয়া সেল (Public Media & Cyber Wing)"]
    end

    subgraph L5["স্তর ৫: বিভাগ / সাংগঠনিক অঞ্চল (Divisional Zone - ৮টি বিভাগ)"]
        DIV["বিভাগীয় সাংগঠনিক সম্পাদক ও মনিটরিং সেল"]
    end

    subgraph L4["স্তর ৪: জেলা / মহানগর (District / Metropolitan - ৬৪ জেলা)"]
        DIST["জেলা ও মহানগর সভাপতি / সাধারণ সম্পাদক / সমন্বয়ক"]
    end

    subgraph L3["স্তর ৩: উপজেলা / থানা / পৌরসভা (Upazila / Thana Level)"]
        UPZ["উপজেলা ও থানা নেতৃত্ব / ভেরিফিকেশন অফিসার"]
    end

    subgraph L2["স্তর ২: ইউনিয়ন / পৌর ওয়ার্ড (Union Parishad / Ward Level)"]
        UNI["ইউনিয়ন পরিষদ টিম / ওয়ার্ড সুপারভাইজার"]
    end

    subgraph L1["স্তর ১: গ্রাম / কেন্দ্র ইউনিট (Village / Polling Booth Level)"]
        VIL["গ্রাম কর্মী / বুথ কমিটি / পাতা প্রমুখ / সাধারণ সদস্য"]
    end

    subgraph WEB["💻 সেন্ট্রাল ওয়েব কমান্ড সেন্টার (Central Web Dashboard)"]
        W1["সুপার-অ্যাডমিন ও কেন্দ্রীয় কমান্ড কন্ট্রোল প্যানেল"]
    end

    subgraph MOB["📱 মোবাইল অ্যাপ ব্যবহারকারী (React Native Mobile App)"]
        M1["তৃণমূল কর্মী থেকে শুরু করে জেলা/বিভাগীয় সকল পর্যায়ের নেতাকর্মী"]
    end

    VIL -->|"সোশ্যাল পোস্ট, কাজের রিপোর্ট ও ভোটার তথ্য"| UNI
    UNI -->|"যাচাইকৃত রিপোর্ট ও অগ্রগতি"| UPZ
    UPZ -->|"উপজেলা মূল্যায়ন ও এলার্ট"| DIST
    DIST -->|"জেলা এনালিটিক্স"| DIV
    DIV -->|"বিভাগীয় সারসংক্ষেপ"| C1

    VIL -.->|"🚨 অতি-গোপন বিপক্ষের রিপোর্ট / অন্তর্ঘাত ডসিয়ার"| C2
    DIST -.->|"🚨 ইনভেস্টিগেশন কেস ফাইল"| C2

    W1 <-->|"সিস্টেম সেটিংস, ইউজার ম্যানেজমেন্ট ও লাইভ ট্র্যাকিং"| C1 & C2
    MOB <-->|"দৈনন্দিন মাঠের কাজ, সোশ্যাল ফিড ও এসওএস"| VIL & UNI & UPZ & DIST
```

---

## ৩. কর্মীদের সোশ্যাল নেটওয়ার্ক ও পিয়ার এনগেজমেন্ট (Cadre Social Media Feed)

> [!NOTE]
> রাজনৈতিক ও সাংগঠনিক কর্মীদের সবচেয়ে বড় অনুপ্রেরণা হলো তাদের কাজের স্বীকৃতি পাওয়া। কর্মীরা যখন দেখবে তাদের কাজের ছবি হাজার হাজার সহযোদ্ধা দেখছে এবং লাইক-কমেন্ট করছে, তখন তাদের কাজের গতি বহুগুণ বেড়ে যাবে।

```mermaid
flowchart TD
    K["তৃণমূল কর্মী (Field Cadre)"] -->|"ছবি / ভিডিও / বিবরণ আপলোড"| P["সোশ্যাল পোস্ট তৈরি (Social Post)"]
    P --> F1["আমার ইউনিয়ন ফিড (Union Feed)"]
    P --> F2["আমার উপজেলা ফিড (Upazila Feed)"]
    P --> F3["সমগ্র জেলা ফিড (District Feed)"]
    P --> F4["জাতীয় সেরা কাজের ফিড (National Featured)"]

    F1 & F2 & F3 & F4 --> O["অন্যান্য কর্মীরা লাইক, কমেন্ট ও সাধুবাদ দিচ্ছে"]
    O --> L["কর্মীর প্রোফাইলে সোশ্যাল রেপুটেশন পয়েন্ট যুক্ত হচ্ছে"]
```

### প্রধান ফিচারসমূহ:
1. **কাজের ফটো ও ভিডিও শেয়ারিং:**
   - উঠান বৈঠক, গণসংযোগ, লিফলেট বিতরণ বা জনসেবামূলক কাজের ৩-৫টি ছবি বা ছোট ভিডিও ক্লিপ দিয়ে স্ট্যাটাস পোস্ট করা।
   - পোস্টের সাথে স্বয়ংক্রিয়ভাবে কর্মীর পদবী, গ্রাম ও ইউনিয়নের নাম ব্যাজ হিসেবে যুক্ত থাকবে।
2. **লাইক, কমেন্ট ও অনুপ্রেরণামূলক রিঅ্যাকশন:**
   - সাধারণ লাইকের পাশাপাশি বিশেষ দলীয় রিঅ্যাকশন: 👍 **লাইক**, ✊ **সংগ্রামী অভিনন্দন**, ❤️ **ভালোবাসা**, 🔥 **উদ্যমী কাজ**।
   - কমেন্ট সেকশনে সহযোদ্ধাদের সাথে কাজের আলোচনা ও টিপস আদান-প্রদান।
3. **স্মার্ট ফিড ফিল্টারিং (Geo-Scoped Feeds):**
   - **আমার ইউনিয়ন ফিড:** নিজের ইউনিয়নের সহকর্মীরা কী কাজ করছে তা দেখা।
   - **উপজেলা ও জেলা ফিড:** বৃহত্তর এলাকার কাজের প্রতিযোগিতা ও অগ্রগতি পর্যবেক্ষণ।
   - **জাতীয় সেরা ফিড (National Spotlight):** কেন্দ্রের অনুমোদনে দেশের সবচেয়ে চমৎকার কাজগুলো পুরো বাংলাদেশের সব কর্মীর হোম স্ক্রিনে পিন করে রাখা।
4. **কনটেন্ট মডারেশন শিল্ড:**
   - কোনো কর্মী যেন অশালীন বা বিতর্কিত কিছু পোস্ট করতে না পারে, সেজন্য এআই ফিল্টার এবং ইউনিয়ন/উপজেলা অ্যাডমিনের প্রি-অ্যাপ্রুভাল বা রিপোর্ট ফ্ল্যাগিং ব্যবস্থা।

---

## ৪. বিপক্ষের কার্যকলাপ ও অভ্যন্তরীণ অন্তর্ঘাত ডসিয়ার (Counter-Intelligence Dossier)

> [!CAUTION]
> এই মডিউলটি সাধারণ সোশ্যাল পোস্টের সম্পূর্ণ বিপরীত—এটি অতি-গোপনীয়, অ্যান্ড-টু-অ্যান্ড এনক্রিপ্টেড এবং সংবেদনশীল তদন্তের জন্য প্রস্তুত।

```mermaid
sequenceDiagram
    autonumber
    actor Cadre as গ্রাম / ওয়ার্ড কর্মী
    participant App as মোবাইল অ্যাপ (E2EE)
    participant Cloud as সিকিউর ক্লাউড প্রসেসর
    actor District as জেলা মনিটরিং সেল
    actor Center as কেন্দ্রীয় ভিজিলেন্স ট্রাইব্যুনাল
    participant Web as সেন্ট্রাল ওয়েব ড্যাশবোর্ড

    Cadre->>App: বিপক্ষের কাজ / অন্তর্ঘাতের বিস্তারিত ডসিয়ার তৈরি
    Note over App: প্রমাণের ধরন: অডিও রেকর্ড, ভিডিও, চ্যাট স্ক্রিনশট, সাক্ষীর নাম
    Cadre->>App: সিকিউর সাবমিট (নাম প্রকাশহীন অথবা এনক্রিপ্টেড মোড)
    App->>Cloud: বাইপাস প্রোটোকলে সরাসরি জেলা ও কেন্দ্রীয় ডাটাবেজে প্রেরণ
    
    Cloud->>Web: ভিজিলেন্স কানবান বোর্ডে নতুন কেস তৈরি (#CASE-894)
    Web->>District: জেলা কমান্ডে ইনভেস্টিগেশন নোটিফিকেশন
    District->>Web: প্রাথমিক সত্যতা যাচাই ও গোপন তদন্ত নোট যুক্ত
    
    alt গুরুতর দেশদ্রোহী বা দলীয় অন্তর্ঘাত (Critical Red Alert)
        Web->>Center: কেন্দ্রীয় হাই-কমান্ডের কাছে চূড়ান্ত শাস্তির সুপারিশ
        Center->>Web: ১-ক্লিকে পদ স্থগিত / স্থায়ী বহিষ্কার আদেশ জারি
        Web->>App: কর্মীর ডিজিটাল স্মার্ট আইডি কার্ড তাৎক্ষণিক বাতিল (INVALID)
    end
```

### ডসিয়ারে কী কী তথ্য সাবমিট করা যাবে:
1. **টার্গেট ব্যক্তির বিস্তারিত:** অভিযুক্ত ব্যক্তি দলের ভেতরের কেউ হলে তার নাম, পদবী, ইউনিট; অথবা বিপক্ষ দলের বহিরাগত চক্রান্তকারী।
2. **ঘটনার বিস্তারিত বিবরণ:** ঠিক কোন তারিখে, কোন স্থানে, কী উদ্দেশ্যে মিটিং বা আঁতাত হয়েছে।
3. **মাল্টিমিডিয়া প্রমাণাদি (Forensic Evidence):**
   - গোপন অডিও রেকর্ডিং (ক্যাসেট আইকন দিয়ে সুরক্ষিত)।
   - ভিডিও ফুটেজ বা ফটো।
   - হোয়াটসঅ্যাপ বা ফেসবুক চ্যাটের স্ক্রিনশট।
   - আর্থিক লেনদেন বা ব্যাংক/বিকাশ স্টেটমেন্টের প্রুফ।
4. **সাক্ষীদের তালিকা:** স্থানীয় কারা কারা ঘটনাটি প্রত্যক্ষ করেছে।
5. **হুইসেলব্লোয়ার নিরাপত্তা (Whistleblower Protection):** তথ্যদাতার নাম স্বয়ংক্রিয়ভাবে হ্যাশ অ্যালগরিদমে এনক্রিপ্ট হয়ে যাবে, স্থানীয় কোনো নেতা তা জানতে পারবে না।

---

## ৫. সেন্ট্রাল ওয়েব কমান্ড ড্যাশবোর্ড (Super-Admin & Executive Web Portal)

> [!IMPORTANT]
> মাঠের কর্মীরা ব্যবহার করবেন **মোবাইল অ্যাপ**, আর দলের শীর্ষ নেতৃত্ব, ডাটা এনালিস্ট এবং অ্যাডমিনরা ব্যবহার করবেন একটি আধুনিক, বড় স্ক্রিনের **ওয়েব কমান্ড সেন্টার** (Next.js 15 এ নির্মিত)।

```mermaid
flowchart TD
    subgraph WEB_DASHBOARD["💻 সেন্ট্রাল ওয়েব কমান্ড সেন্টার (Desktop / Laptop View)"]
        direction TB
        W1["👥 সমগ্র দেশের ইউজার ও কর্মী ম্যানেজমেন্ট"]
        W2["🛡️ শৃঙ্খলাভঙ্গ ও ভিজিলেন্স কানবান ইনভেস্টিগেশন বোর্ড"]
        W3["🗺️ রিয়েল-টাইম জিও-এনালিটিক্স ও জেলাভিত্তিক হিটম্যাপ"]
        W4["📢 পাবলিক প্রেস রিলিজ ও সিটিজেন কমপ্লেইন্ট কনসোল"]
        W5["🗳️ নির্বাচনী ওয়ার-রুম ও লাইভ বুথ টার্নআউট মনিটরিং"]
        W6["⚙️ সিস্টেম সেটিংস, পারমিশন রোলস ও অডিট লগ"]
    end
```

### ৫.১. ইউজার ও মেম্বারশিপ কন্ট্রোল সেন্টার (User Management)
- **দেশব্যাপী মেম্বার ডিরেক্টরি:** ৬৪ জেলা, ৪৯৫ উপজেলা এবং ৪,৫৭৮ ইউনিয়নের যেকোনো কর্মীকে নাম, ফোন নম্বর বা ভোটার আইডি দিয়ে তাৎক্ষণিক খুঁজে বের করা।
- **পদোন্নতি ও কমিটি অনুমোদন:** ইউনিয়ন বা উপজেলা কমিটির নতুন পদাধিকারীদের ১-ক্লিকে অনুমোদন দেওয়া বা কমিটি পুনর্গঠন করা।
- **ডিজিটাল আইডি কার্ড কার্ড জেনারেটর:** স্বয়ংক্রিয়ভাবে কিউআর কোডযুক্ত প্লাস্টিক/ডিজিটাল আইডি কার্ড বাল্ক প্রিন্ট ও অনুমোদন।
- **বহিষ্কার ও ব্লকলিস্ট:** শৃঙ্খলাভঙ্গকারীদের ১-ক্লিকে দল থেকে বহিষ্কার এবং অ্যাপে তাদের লগইন ও মেম্বারশিপ ব্লক করে দেওয়া।

### ৫.২. শৃঙ্খলাভঙ্গ তদন্ত কানবান বোর্ড (Vigilance Investigation Board)
- ফিল্ড থেকে আসা সকল গোপন ডসিয়ার ট্রেলো/জিরার মতো কানবান বোর্ডে কলাম আকারে থাকবে:
  - `নতুন অভিযোগ (New Submissions)` ➔ `তদন্তাধীন (Under Investigation)` ➔ `কারণ দর্শানোর নোটিশ (Show Cause Issued)` ➔ `শাস্তিমূলক ব্যবস্থা (Action Taken)` ➔ `মিথ্যা অভিযোগ/ক্লোজড (Dismissed)`.
- প্রতিটি কেসে সিনিয়র নেতারা গোপন অডিট নোট লিখতে পারবেন।

### ৫.৩. রিয়েল-টাইম জিআইএস হিটম্যাপ (GIS Interactive Heatmap)
- বাংলাদেশের মানচিত্রে জেলা, উপজেলা ও ইউনিয়ন অনুযায়ী কালার-কোডেড ভিজ্যুয়ালাইজেশন:
  - 🟢 **সবুজ:** সংগঠন অত্যন্ত শক্তিশালী, কর্মীদের দৈনন্দিন অ্যাক্টিভিটি লক্ষ্যমাত্রার চেয়ে বেশি।
  - 🟡 **হলুদ:** মাঝারি সক্রিয়তা, আরও বেশি মনোযোগ প্রয়োজন।
  - 🔴 **লাল:** সংগঠন দুর্বল বা বিপক্ষ দল বেশি সক্রিয়, দ্রুত কেন্দ্রীয় টিম পাঠানো দরকার।

### ৫.৪. সিস্টেম ও গ্লোবাল সেটিংস (System Settings)
- স্তরভিত্তিক নোটিফিকেশন সেটিংস ও এসএমএস গেটওয়ে কনফিগারেশন।
- পাবলিক নিউজফিড মডারেশন পলিসি ও স্বয়ংক্রিয় ফিল্টারিং রুলস।
- অ্যাপের ভার্সন কন্ট্রোল ও ম্যান্ডেটরি আপডেট ফোর্স করা।

---

## ৬. সেরা প্রোগ্রামিং ল্যাঙ্গুয়েজ ও সিকিউরিটি টেক স্ট্যাক (Technology & Security Architecture)

> [!TIP]
> জাতীয় পর্যায়ের একটি সংবেদনশীল পলিটিক্যাল ও অর্গানাইজেশনাল প্ল্যাটফর্মের জন্য সাধারণ ওয়েব স্ট্যাক যথেষ্ট নয়। এখানে প্রয়োজন **মিলিটারি-গ্রেড সিকিউরিটি, উচ্চ গতিসম্পন্ন রিয়েল-টাইম প্রসেসিং এবং অফলাইন নেটওয়ার্ক রেসিলিয়েন্স**।

```mermaid
flowchart TD
    subgraph CLIENT["ক্লায়েন্ট লেয়ার (User Interfaces)"]
        RN["📱 React Native (Expo SDK 52 + TypeScript) - মোবাইল অ্যাপ"]
        NEXT["💻 Next.js 15 (React 19 + TypeScript + Tailwind) - ওয়েব কমান্ড"]
    end

    subgraph API_GATEWAY["গেটওয়ে ও এপিআই লেয়ার (High-Throughput Gateway)"]
        CF["Cloudflare Enterprise WAF (DDoS Shield & Bot Management)"]
        NODE["Node.js (NestJS / TypeScript) - কোর বিজনেস লজিক ও REST API"]
        GO["Go (Golang) - রিয়েল-টাইম ওয়াকি-টকি অডিও ও ইমার্জেন্সি এসওএস ইঞ্জিন"]
    end

    subgraph STORAGE["ডাটাবেজ ও পারসিস্টেন্স লেয়ার (Data Layer)"]
        PG[(PostgreSQL 16 + PostGIS - জিওগ্রাফিক কোয়ারি ও কোর ডাটা)]
        REDIS[(Redis Cluster - লাইভ সেশন, ওয়াকি-টকি কিউ ও পুশ রেট-লিমিট)]
        R2["Cloudflare R2 - এন্ড-টু-এন্ড এনক্রিপ্টেড মিডিয়া ও ডসিয়ার স্টোরেজ"]
    end

    subgraph SECURITY["সিকিউরিটি ও এনক্রিপশন লেয়ার (Defense Architecture)"]
        RUST["Rust / WebCrypto (AES-256-GCM + Ed25519) - ক্রিপ্টোগ্রাফিক ইঞ্জিন"]
        VAULT["HashiCorp Vault / KMS - সিক্রেট এনক্রিপশন কি ম্যানেজমেন্ট"]
    end

    CLIENT --> CF
    CF --> NODE & GO
    NODE & GO --> PG & REDIS & R2
    NODE & GO <--> RUST & VAULT
```

### কেন এই ল্যাঙ্গুয়েজ ও ফ্রেমওয়ার্কগুলো সবচেয়ে সেরা?

| কম্পোনেন্ট | নির্বাচিত প্রযুক্তি | কেন এটি সেরা এবং বিকল্পের চেয়ে উন্নত? |
| :--- | :--- | :--- |
| **মোবাইল অ্যাপ** | **React Native (Expo SDK 52, TypeScript)** | একক কোডবেস দিয়ে Android ও iOS উভয়ের জন্য ফ্লুইড নেটিভ অ্যাপ তৈরি হয়। ক্যামেরা, ব্যাকগ্রাউন্ড জিপিএস, এনএফসি ও লোকাল স্টোরেজ অ্যাক্সেস সবচেয়ে নিখুঁত। |
| **ওয়েব কমান্ড সেন্টার** | **Next.js 15 (App Router, Tailwind CSS, Shadcn UI)** | সুপার-ফাস্ট সার্ভার কম্পোনেন্টস (RSC), হাই-লেভেল সিকিউরিটি, বড় স্ক্রিনে দ্রুত এনালিটিক্স চার্ট ও ডেটা টেবিল রেন্ডারিংয়ের জন্য আন্তর্জাতিক স্ট্যান্ডার্ড। |
| **কোর ব্যাকএন্ড এপিআই** | **Node.js (NestJS / TypeScript)** | স্ট্রাকচার্ড এন্টারপ্রাইজ আর্কিটেকচার, দ্রুত এপিআই ডেভেলপমেন্ট এবং টাইপ-সেফটি নিশ্চিত করে। |
| **রিয়েল-টাইম ওয়াকি-টকি ইঞ্জিন** | **Go (Golang)** | সিগন্যালিং, লাইভ অডিও স্ট্রিমিং এবং লক্ষ লক্ষ কর্মীর এককালীন এসওএস এলার্ট প্রসেস করার জন্য Go-এর গোরুটিন (Concurrency) বিশ্বের সবচেয়ে দ্রুত ও হালকা। |
| **ডাটাবেজ ও জিআইএস** | **PostgreSQL 16 + PostGIS** | রিলেশনাল ডাটা, রো-লেভেল সিকিউরিটি (RLS) এবং মানচিত্রভিত্তিক জিও-ফেন্সিং ও হিটম্যাপের জন্য এর চেয়ে শক্তিশালী ডাটাবেজ পৃথিবীতে নেই। |
| **ক্যাশিং ও লাইভ স্টেট** | **Redis Cluster** | কোন নেতা এই মুহূর্তে অনলাইনে আছেন, কার কাছে ওয়াকি-টকি কল যাবে এবং প্রতি সেকেন্ডের পুশ নোটিফিকেশন নিয়ন্ত্রণ করতে মিলিসেকেন্ড গতি দেয়। |
| **এনক্রিপশন ও সাইবার সিকিউরিটি** | **Rust / Libsodium (AES-256-GCM)** | অতি-সংবেদনশীল বিপক্ষের ডসিয়ার ও হুইসেলব্লোয়ার তথ্য হার্ডওয়্যার লেভেলে এনক্রিপ্ট করার জন্য মেমোরি-সেফ ল্যাঙ্গুয়েজ হিসেবে Rust ব্যবহৃত হবে। |

---

## ৭. সম্পূর্ণ ডেটাবেজ স্কিমা (Comprehensive PostgreSQL Architecture)

```sql
-- ১. ভৌগোলিক ও প্রশাসনিক স্তর
CREATE TYPE unit_level AS ENUM ('NATIONAL', 'DIVISION', 'DISTRICT', 'UPAZILA', 'UNION', 'VILLAGE');

CREATE TABLE geo_units (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) NOT NULL,
    bn_name VARCHAR(150) NOT NULL,
    level unit_level NOT NULL,
    parent_id UUID REFERENCES geo_units(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ২. ইউজার ও পদমর্যাদা
CREATE TYPE user_role AS ENUM (
    'PUBLIC_CITIZEN',
    'CADRE_VILLAGE',
    'PAGE_PRAMUKH',
    'LEADER_UNION',
    'LEADER_UPAZILA',
    'LEADER_DISTRICT',
    'LEADER_DIVISION',
    'HIGH_COMMAND_CENTRAL'
);

CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name VARCHAR(200) NOT NULL,
    phone VARCHAR(20) UNIQUE NOT NULL,
    nid_number VARCHAR(30),
    avatar_url TEXT,
    blood_group VARCHAR(5),
    role user_role DEFAULT 'CADRE_VILLAGE',
    unit_id UUID REFERENCES geo_units(id),
    is_verified BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    loyalty_points INT DEFAULT 100,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ৩. কর্মীদের সোশ্যাল পোস্ট (Cadre Social Media Posts)
CREATE TYPE feed_scope AS ENUM ('UNION', 'UPAZILA', 'DISTRICT', 'NATIONAL_FEATURED');

CREATE TABLE social_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    author_id UUID REFERENCES users(id) ON DELETE CASCADE,
    unit_id UUID REFERENCES geo_units(id),
    caption TEXT NOT NULL,
    media_urls TEXT[],
    scope feed_scope DEFAULT 'UNION',
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    likes_count INT DEFAULT 0,
    comments_count INT DEFAULT 0,
    is_approved BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ৪. পোস্ট রিঅ্যাকশন ও কমেন্টস
CREATE TYPE reaction_type AS ENUM ('LIKE', 'SALUTE', 'LOVE', 'FIRE');

CREATE TABLE post_reactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID REFERENCES social_posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    type reaction_type DEFAULT 'LIKE',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(post_id, user_id)
);

CREATE TABLE post_comments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    post_id UUID REFERENCES social_posts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    comment TEXT NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ৫. বিপক্ষের কার্যকলাপ ও অভ্যন্তরীণ অন্তর্ঘাত ডসিয়ার
CREATE TYPE adverse_severity AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL_EMERGENCY');
CREATE TYPE case_status AS ENUM ('NEW', 'UNDER_INVESTIGATION', 'SHOW_CAUSE_ISSUED', 'ACTION_TAKEN', 'DISMISSED');

CREATE TABLE adverse_dossiers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    case_number VARCHAR(50) UNIQUE NOT NULL,
    reporter_id UUID REFERENCES users(id),
    unit_id UUID REFERENCES geo_units(id),
    accused_person_name VARCHAR(200) NOT NULL,
    accused_person_role VARCHAR(150),
    incident_type VARCHAR(100) NOT NULL,
    incident_location TEXT,
    incident_date DATE,
    description TEXT NOT NULL,
    evidence_urls TEXT[],
    witness_info TEXT,
    severity adverse_severity DEFAULT 'MEDIUM',
    is_anonymous BOOLEAN DEFAULT TRUE,
    status case_status DEFAULT 'NEW',
    internal_notes TEXT,
    resolved_by UUID REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

---

## ৮. মোবাইল অ্যাপ স্ক্রিন ও নেভিগেশন স্ট্রাকচার (Mobile Navigation)

```text
kormi-management-app/
├── 🏠 Bottom Tab 1: সোশ্যাল ফিড (Social Feed)
│   ├── ফিল্টার: আমার ইউনিয়ন | আমার উপজেলা | সমগ্র জেলা | জাতীয় সেরা
│   ├── পোস্ট তৈরি (ফটো/ভিডিও, ক্যাপশন, অটো-লোকেশন ট্যাগ)
│   ├── লাইক, সংগ্রামী স্যালুট ও কমেন্ট সেকশন
│   └── শেয়ার ও হোয়াটসঅ্যাপ স্ট্যাটাস পুশ
│
├── 📝 Bottom Tab 2: ফিল্ড অ্যাক্টিভিটি ও রিপোর্ট (Field Tasks)
│   ├── ক্যামেরা দিয়ে লাইভ কাজের রিপোর্ট সাবমিশন (জিপিএস ভেরিফাইড)
│   ├── উঠান বৈঠক ও উপস্থিতির সংখ্যা এন্ট্রি
│   └── পাতা প্রমুখ ভোটার ডোর-টু-ডোর মার্কিং
│
├── 🚨 Bottom Tab 3: সিক্রেট ভিজিলেন্স ডসিয়ার (Vigilance Dossier)
│   ├── বিপক্ষের কাজ ও অন্তর্ঘাতের অভিযোগ ফর্ম
│   ├── অডিও, ভিডিও ও চ্যাট স্ক্রিনশট এনক্রিপ্টেড আপলোডার
│   └── আমার সাবমিট করা কেসের অগ্রগতি ট্র্যাকার
│
├── 📻 Bottom Tab 4: ওয়াকি-টকি ও ব্রডকাস্ট (Walkie-Talkie & Notices)
│   ├── পুশ-টু-টক লাইভ অডিও চ্যানেল
│   ├── স্তরভিত্তিক অফিসিয়াল সার্কুলার ও নোটিশ
│   └── রিড-রিসিট কনফার্মেশন
│
└── 👤 Bottom Tab 5: আমার প্রোফাইল ও কল্যাণ (Profile & Welfare)
    ├── ডিজিটাল মেম্বারশিপ স্মার্ট কার্ড (ডায়নামিক QR কোড)
    ├── পয়েন্ট ও পারফরম্যান্স র‍্যাঙ্কিং ব্যাজ
    ├── জরুরি ব্লাড ব্যাংক ও লিগ্যাল এইড আইনজীবী প্যানেল
    └── 🚨 ৩-সেকেন্ড এসওএস ইমার্জেন্সি প্যানিক বাটন
```

---

## ৯. পর্যায়ক্রমিক বাস্তবায়ন পরিকল্পনা (6-Sprint Implementation Plan)

```mermaid
gantt
    title কর্মী ব্যবস্থাপনা ও ভিজিলেন্স সিস্টেম বাস্তবায়ন রোডম্যাপ
    dateFormat  YYYY-MM-DD
    section স্প্রিন্ট ১: ফাউন্ডেশন
    ডাটাবেজ স্কিমা ও ভৌগোলিক মডেলিং       :a1, 2026-12-01, 7d
    React Native ও Next.js সেটআপ        :a2, after a1, 7d
    section স্প্রিন্ট ২: সোশ্যাল ফিড
    পোস্ট ক্রিয়েশন, লাইক ও কমেন্টস        :b1, after a2, 7d
    জিও-স্কোপড ফিড ফিল্টারিং            :b2, after b1, 7d
    section স্প্রিন্ট ৩: ভিজিলেন্স সেল
    বিপক্ষের কার্যকলাপ সিক্রেট ডসিয়ার     :c1, after b2, 7d
    ওয়েব ড্যাশবোর্ডে ইনভেস্টিগেশন বোর্ড  :c2, after c1, 7d
    section স্প্রিন্ট ৪: ওয়েব অ্যাডমিন
    ইউজার ম্যানেজমেন্ট ও সেটিংস প্যানেল   :d1, after c2, 7d
    জিআইএস লাইভ ম্যাপ ও পারফরম্যান্স     :d2, after d1, 7d
    section স্প্রিন্ট ৫: নির্বাচনী ও ক্রাইসিস
    পাতা প্রমুখ ভোটার ম্যাপিং             :e1, after d2, 7d
    এসওএস ও ওয়াকি-টকি অডিও ইঞ্জিন       :e2, after e1, 7d
    section স্প্রিন্ট ৬: সিকিউরিটি ও রিলিজ
    ওয়াটারমার্ক অ্যান্টি-লিক ও টেস্টিং    :f1, after e2, 7d
    প্রোডাকশন টেস্ট ও APK রিলিজ          :f2, after f1, 7d
```

---

## ১০. পরবর্তী পদক্ষেপ (Next Steps)

এই পূর্ণাঙ্গ ব্লুপ্রিন্ট অনুমোদিত হলে আমরা অবিলম্বে:
1. **প্রজেক্টের ওয়ার্কস্পেস তৈরি:** `E:\Project\kormi-management` এর ভেতরে মনোরিপো আকারে দুটি প্যাকেজ সেটআপ করা:
   - `apps/mobile` ➔ **React Native (Expo SDK 52, TypeScript, Tailwind/NativeWind)**
   - `apps/web` ➔ **Next.js 15 (Super-Admin Web Dashboard, Tailwind, Shadcn)**
   - `apps/backend` ➔ **Node.js (NestJS / TypeScript) + Go Real-Time Service**
2. **ডাটাবেজ মাইগ্রেশন ও সিডার:** বাংলাদেশের ৮টি বিভাগ, ৬৪টি জেলা ও ৪৯৫টি উপজেলার পূর্ণাঙ্গ প্রশাসনিক ডাটাবেজ তৈরি।
3. **সোশ্যাল ফিড ও ডসিয়ার এন্ট্রি স্ক্রিনের প্রথম বিল্ড তৈরি শুরু করা।**
