# ২৪/৭ স্থায়ী ক্লাউড ডিপ্লয়মেন্ট ও প্রোডাকশন APK গাইড (বাংলায়)

এই প্রজেক্টটি **১-ক্লিকে ২৪/৭ ক্লাউডে ডিপ্লয়** করার জন্য সম্পূর্ণভাবে প্রস্তুত করা হয়েছে।

## ১. ব্যাকএন্ড + ওয়েব অ্যাডমিন ২৪/৭ ডিপ্লয় (Render Blueprint)
1. `E:\Project\kormi-management` প্রজেক্টটি আপনার GitHub রিপোজিটরিতে Push করুন।
2. [Render.com](https://render.com) এ লগইন করে **New → Blueprint** সিলেক্ট করে রিপোজিটরি দিন।
3. রুটে থাকা `render.yaml` অটো-ডিটেক্ট হবে এবং সাথে সাথে ২টি লাইভ সার্ভিস তৈরি হবে:
   - `awami-league-kormi-api` (`https://your-api.onrender.com`)
   - `awami-league-kormi-admin` (`https://your-admin.onrender.com`)
4. **জরুরি:** ব্যাকএন্ডে এনক্রিপ্টেড ফাইল ও দৈনিক ব্যাকআপ স্থায়ী রাখতে Render-এ একটি Persistent Disk (`/app/apps/backend`) মাউন্ট করুন অথবা Supabase এনভায়রনমেন্ট ভ্যারিয়েবল দিন।

## ২. ফ্রি আনলিমিটেড প্রোডাকশন Android APK বিল্ড (GitHub Actions)
1. `E:\Project\kormi-mobile-apk` ফোল্ডারটি GitHub-এ Push করুন।
2. GitHub রিপোজিটরিতে **Actions → Build Free Android APK → Run workflow** চাপুন।
3. `api_url` বক্সে আপনার স্থায়ী ব্যাকএন্ড URL (যেমন: `https://your-api.onrender.com/api`) বসান।
4. ৫–৭ মিনিট পর **AwamiLeague-Kormi-App-v1.0.0-APK** জিপ ডাউনলোড করে কর্মীদের মাঝে বিতরণ করুন!
