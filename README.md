# Metriczen — Vercel deployment

This is a Vercel-compatible export of the Metriczen digital-marketing mentorship site.

## Included
- Responsive landing page with your mentor photo
- Saturday/Sunday 45-minute slot availability in IST
- ₹99 UPI payment-reference workflow
- One active booking per email and phone
- One active booking per time slot
- Admin dashboard with password login, payment verification and meeting-link entry
- Privacy, terms, sitemap and robots.txt
- PostgreSQL schema and Vercel serverless API routes

## Important: external services
Vercel hosts the app and API, but it does not provide a PostgreSQL database. Use the free Neon PostgreSQL tier:
1. Create a Neon project.
2. Copy the pooled connection string.
3. Run `schema.sql` in the Neon SQL Editor.
4. Add the connection string as `DATABASE_URL` in Vercel.

## Deploy
1. Create a GitHub repository and upload this folder's contents.
2. In Vercel, choose **Add New → Project**, import the repository.
3. Framework preset: **Other**. Root directory: repository root.
4. Add these environment variables:
   - `DATABASE_URL`: Neon pooled connection string
   - `ADMIN_PASSWORD`: a strong unique admin password
   - `SESSION_SECRET`: random secret with at least 32 characters
   - `UPI_ID`: your real UPI ID
   - `UPI_PAYEE_NAME`: the name shown in UPI
5. Deploy.
6. Test `/`, `/api/availability`, `/admin.html`, and a test booking before going live.
7. Add `metriczen.in` under Vercel Project → Settings → Domains. Follow the exact DNS values Vercel shows. Do not guess or copy old hosting IPs.

## Admin
Open `/admin.html` and sign in with `ADMIN_PASSWORD`.

## Payment and email notes
This version uses UPI deep-link payment and manual UTR verification. It does not automatically verify bank payments and does not send confirmation emails. After you verify a payment, add the Google Meet/Zoom link in the admin dashboard. You can add an email provider later.

## Free-tier reality
Vercel and Neon offer free tiers, subject to changing limits and fair-use restrictions. A custom domain is not included as a free domain; you already own `metriczen.in` at GoDaddy. Vercel hosting can be free within its current plan limits, but production/business usage terms and quotas should be checked before launch.
