# BY KEJIAN

A minimalist photography / travel / journal website built with Next.js.

## Local run

```bash
npm install
npm run dev
```

Open http://localhost:3000

## Deploy to Vercel

1. Upload all files in this project to your GitHub repository `bykejian`.
2. In Vercel, click **Import** next to `kejian-v/bykejian`.
3. Vercel should detect **Next.js** automatically.
4. Click **Deploy**.
5. After deployment, open **Project → Settings → Domains** and add:
   - `bykejian.com`
   - `www.bykejian.com`
6. Vercel will show the exact DNS records to add at your domain registrar / Cloudflare.

## Replace photos

Search `app/page.js` for `images.unsplash.com` and replace each URL with your own image URL later.
