# Vercel receiver — শুধু "ফর্ম থেকে মেসেজ গ্রহণ"

```
ইউজারের সাইটের ফর্ম ──► Vercel (এই ফোল্ডার) ──► MongoDB (pending) ──► 202
                              └─ response এর পরে ──► PythonAnywhere ──► Gmail
OTP / notification / বাকি ইমেইল: Render ──► PythonAnywhere ──► Gmail (আগের মতোই)
```

## Vercel সেটিং
- **Root Directory = `vercel-receiver`**
- Application Preset = **Other** (build `echo skip` vercel.json এ দেওয়া আছে)
- Environment Variables (Render এর মানগুলোই হুবহু):
  `MONGODB_URI`, `MAIL_PROVIDER=relay`, `MAIL_RELAY_URL`, `MAIL_RELAY_SECRET`,
  **`SYNC_API_KEY`** (+ ঐচ্ছিক `SYNC_API_URL`) — এটা না দিলে ফর্মের মেইল এলে Sync DM যায় না।
  Vercel আর Render এর environment আলাদা, তাই এটা এখানেও আলাদা করে বসাতে হবে।
  (ফোনের notification চাইলে `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`)

## পরীক্ষা
`https://YOUR.vercel.app/api/v1/mail/ping` → খালি পেজ (204)

## মনে রাখো
- `src/` এর ফাইলগুলো `backend/src/` থেকে কপি করা (models, mail service)। backend এ এগুলো বদলালে এখানেও একই বদল করো।
- Rate limit DB ভিত্তিক (প্রতি IP+key প্রতি মিনিটে ২০); Kill switch চালু থাকলে 503।
- Vercel Hobby plan শুধু non-commercial কাজের জন্য।
- ইউজারের ফর্মের ঠিকানা: `https://YOUR.vercel.app/api/v1/mail/send`
