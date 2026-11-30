# CricBuddy on Vercel

The Vercel project is `cricbuddy` in the `ayushants-projects` team. The source is deployed from this local folder, not linked to Git. Vercel runs `npm run build`, serves `public/`, and runs `api/*.js` as Node functions. Node is pinned to 24.x. Deployment protection is enabled for Vercel domains.

## Add the AI key after local test approval

1. Open the `cricbuddy` project in Vercel, then **Settings → Environment Variables**.
2. Add `OPENROUTER_API_KEY` with a **rotated** key as a **Secret / encrypted** variable. Select **Production** and **Preview** if both deployments should use AI. Do not use a `VITE_` or `NEXT_PUBLIC_` prefix. Configure a per-key credit limit in OpenRouter. The server uses OpenRouter first when this variable is present; `GEMINI_API_KEY` remains the fallback when it is absent.
3. Save it, then **redeploy** the latest deployment. Environment changes only apply to new deployments.
4. Open `/api/config` on the new deployment. It should report `aiEnabled`, `voiceEnabled`, and `authEnabled` as `true`. Then test one signed-in coaching exchange and one microphone recording.

## Sign-in and daily limit

The production project has `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` set. The public key is safe to send to the browser. The database migration in `docs/supabase-quota.sql` provides an atomic per-user limit: 50 coach questions, 60 transcriptions, and 100 speech requests per UTC day. AI requests fail closed if authentication or the quota service is unavailable. A Vercel Firewall rule limits `/api/` to 20 requests per minute per IP.

Supabase Auth's Site URL is `https://cricbuddy-ayushants-projects.vercel.app` and its redirect allowlist includes that URL and `http://localhost:4173/`. Email magic links work only for project team addresses until custom SMTP is configured. Google sign-in is disabled until you create a Google OAuth client and enter its client ID and secret in **Supabase → Authentication → Sign In / Providers → Google**. Register `https://mkbqymmyhjfeyhjymfoj.supabase.co/auth/v1/callback` as the Google authorized redirect URI, then set `GOOGLE_AUTH_ENABLED=true` in Vercel and redeploy. Do not put the Google client secret in source code or a public environment variable.

The old key in `.env.local` is local only and was not uploaded. Do not paste keys into source code, Git, or a browser URL. Rotate any key previously shared in chat before using it for production.

## Release checks

- `npm test` and `npm run build` pass locally.
- The Vercel deployment is **READY** and `/`, `/main.js`, and `/api/config` return HTTP 200.
- The coach replies, transcribes, and speaks for a signed-in player on the deployed HTTPS page. An unsigned request to `/api/quota` returns HTTP 401.
- Before opening the site publicly, complete Google OAuth or custom SMTP, test sign-in end to end, add a provider budget alert, and verify the real Gemini rate limits. Local demo credits are not a production quota.

## Local development

Keep a local key only in `.env.local` (ignored by Git). `npm start` runs the local Node server. The Vercel deployment reads its own Environment Variables; it does not read this file.
