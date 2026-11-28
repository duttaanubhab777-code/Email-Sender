# Vercel — শুধু "ফর্ম থেকে মেসেজ গ্রহণ" (Render ঘুমালেও দেরি নেই)

```
ফর্ম ──► Vercel (api/v1/mail/send.js) ──► MongoDB (pending সেভ) ──► 202 সাড়া (সাথে সাথে)
                    └─ response এর পরে ──► PythonAnywhere relay ──► Gmail
Render: dashboard, login, OTP — আগের মতোই। পাঠাতে ব্যর্থ মেইল জাগলে/cron এ আবার যায়।
```

## Deploy
1. Vercel → Add New → Project → এই repo। **Root Directory = repo এর root** (বদলিও না)।
   `vercel.json` build skip করে দেয়, তাই frontend build হবে না।
2. Environment Variables (Render এর মানগুলোই হুবহু):

| নাম | মান |
|---|---|
| `MONGODB_URI` | Render এ যেটা আছে সেটাই |
| `MAIL_PROVIDER` | `relay` |
| `MAIL_RELAY_URL` | `https://USERNAME.pythonanywhere.com/send` |
| `MAIL_RELAY_SECRET` | Render এর মতোই |
| `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT` | ফোনের notification চাইলে (Render এর মতোই) |

3. Deploy শেষে পরীক্ষা: `https://YOUR.vercel.app/api/v1/mail/ping` → খালি পেজ (204)।
4. Render এর Environment এ `VITE_MAIL_URL=https://YOUR.vercel.app/api/v1` দিয়ে আবার build করলে
   Dashboard এর ফর্ম snippet গুলো Vercel এর ঠিকানা দেখাবে। (আগে বানানো ফর্মের action হাতে বদলাতে হবে।)

## মনে রাখো
- Rate limit এখন DB ভিত্তিক (প্রতি IP+key প্রতি মিনিটে ২০)।
- Kill switch চালু হলে Vercel ও 503 দেয় (DB থেকে দেখে)।
- Vercel Hobby plan শুধু non-commercial কাজের জন্য।
