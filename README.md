# Martin Painting & Building website - step-by-step deployment

Static site (HTML, CSS, vanilla JS) + two Netlify Functions (`site.mjs`, `admin.mjs`) + **Netlify Blobs**, Netlify's built-in storage.
There is no database to create. Website content, enquiries and uploaded images are stored in Blobs and survive every redeploy.

You need: a free GitHub account and a free Netlify account. An email-alert service (Resend) is optional.

---
## Step 1 - Prepare the files
1. Download `martin-painting-building-website.zip` and unzip it.
2. Open the folder. You must see `public`, `netlify`, `netlify.toml`, `package.json`, `.env.example`, `README.md` directly inside it. (If you see one more folder called `mp`, open that one.)

## Step 2 - Put the project on GitHub
1. Go to https://github.com/new. Name the repository `martin-painting-building`, choose **Private**, leave every other box empty, click **Create repository**.
2. Click **uploading an existing file**.
3. Open the unzipped folder, select **everything inside it** (the `public` and `netlify` folders and the files), and drag it into the GitHub page. On a phone use the file picker and add the files folder by folder; hidden files such as `.gitignore` can be skipped.
4. Click **Commit changes**.
5. Check: the repository front page shows `public`, `netlify`, `netlify.toml` and `package.json`. If they are inside another folder, redo the upload.

## Step 3 - Create the Netlify site
1. Go to https://app.netlify.com and sign in (using GitHub is easiest).
2. **Add new site** > **Import an existing project** > **Deploy with GitHub**. Authorise Netlify and pick `martin-painting-building`.
3. Confirm the settings (they are read from `netlify.toml`):
   - Branch to deploy: `main`
   - Build command: leave **empty**
   - Publish directory: `public`
   - Functions directory: `netlify/functions`
4. Click **Deploy**. The first deploy will work for pages but admin will not work until Step 4 is done and you redeploy.

## Step 4 - Add the environment variables
1. In Netlify open your site > **Site configuration** > **Environment variables** > **Add a variable**.
2. Add `SESSION_SECRET`: any random text of 48+ characters. Easy way: type a long sentence of random words, numbers and symbols, or run `openssl rand -base64 48`.
3. Add `SETUP_TOKEN`: a different random text of 16+ characters. You will type it once when creating your admin account. Write it down.
4. Optional email alerts: create a free account at https://resend.com, make an API key, then add `RESEND_API_KEY` (the key), `NOTIFY_EMAIL` (where alerts should go) and `RESEND_FROM` (`Martin Painting & Building <onboarding@resend.dev>`). Until you verify your own domain at Resend, it only delivers to the email you signed up with. Enquiries are always saved in the dashboard either way.
5. Click **Save** on each.

## Step 5 - Redeploy so the variables take effect
**Deploys** tab > **Trigger deploy** > **Deploy site**. Wait until it says **Published** (about a minute).
Your address is shown at the top, like `https://something.netlify.app`. You can change it under **Domain management > Options > Edit site name**.

## Step 6 - Check the backend works
Replace `YOUR-SITE` with your address and open each link in a browser:
1. `https://YOUR-SITE.netlify.app/api/site/content` shows text starting with `{"site":` (JSON). The first load may take a few seconds while placeholder content is created.
2. `https://YOUR-SITE.netlify.app/sitemap.xml` lists five pages. `/robots.txt` shows a Sitemap line.
3. `https://YOUR-SITE.netlify.app/api/admin/bootstrap` shows `{"error":"Please sign in."}`. This is correct: it proves admin data is locked.
4. Open `https://YOUR-SITE.netlify.app/` - the home page with the placeholder services should display.
If any step fails, see Troubleshooting. Netlify: **Logs > Functions** shows errors.

## Step 7 - Create your admin account (once)
1. Open `https://YOUR-SITE.netlify.app/admin/`.
2. Click **First-time setup**.
3. Enter your email, a strong password (12+ characters) and the `SETUP_TOKEN` from Step 4. Click **Create account**.
4. You are now inside the dashboard. Setup is permanently closed after the first account is made.
5. **Keep `SETUP_TOKEN` in Netlify.** It is also your key for resetting a forgotten password (see below). Treat it like a password.
### If you forget your admin password (or email)
On the sign-in screen click **Forgot password?**, type a new password (12+ characters, and optionally a new email), enter your `SETUP_TOKEN` from Netlify (**Site configuration > Environment variables**, click the eye icon to reveal it), and click **Reset password**. You are signed in straight away and every old session is logged out. Only someone who controls your Netlify account can do this. If you lost the token, you can set a new `SETUP_TOKEN` value in Netlify, redeploy, then use it.

Sign out with the button at the bottom of the left menu. Sessions expire after 8 hours. Five wrong passwords from one connection block more tries for 15 minutes.

## Step 8 - Check and complete the details (in the admin dashboard)
The site is pre-filled from the flyer you supplied: the eight services, Brits and Pretoria as areas, and both phone numbers (Martin: 071 131 1422 and 076 021 2247). Work down the left menu and click **Save changes** on each page:
1. **Company and contact**: **no business name was given, so the site uses the working name "Martin Painting & Building".** Change **Business name** and **Short name** to your real name. Add an email address and opening hours if you want them shown.
2. **SEO**: update the page titles and descriptions with your real business name, and add suburbs or towns you serve.
3. **WhatsApp**: the number is 071 131 1422 (as `27711311422`). Change it if the other number should receive WhatsApp. Check the default message.
4. **Homepage** and **About page**: replace the bracketed company-story text with your own words.
5. **Services**: open each one, improve the description and upload a photo of your work.
6. **Projects**: delete the six "(placeholder)" samples and add real jobs with photos. Never add invented projects.
7. **Testimonials**: add only real customer comments (the section stays hidden until you do).
8. **Website settings**: your site URL. **Social media**: your pages.
Do not claim registrations or years of experience on the site unless they are real.
Changes appear on the live site within about a minute (hard-refresh if you still see old content).

## Step 9 - Test an enquiry end to end
1. Open the live **Contact** page, fill the form (try attaching a photo) and press **Request a Quote**. You should see a green confirmation.
2. In the dashboard open **Enquiries**: it appears with status New. Change the status, add a note, try the search and filters.
3. Tap the floating green WhatsApp button on a phone to confirm it opens your chat with the message filled in.
4. Delete the test enquiry (the dashboard asks you to confirm).

## Step 10 - Go public and get found
1. **Custom domain** (optional): Netlify > Domain management > Add a domain, follow the DNS instructions; HTTPS is automatic.
2. In the five `public/*.html` files and `404.html`, replace `https://YOUR-DOMAIN.netlify.app` with your real address (GitHub: open file > pencil icon > edit > commit).
3. Google Search Console: add your site and submit `https://YOUR-ADDRESS/sitemap.xml`.
4. Google Analytics: create a GA4 property, paste the `G-XXXXXXXXXX` ID into **SEO** in the dashboard.
5. Create a Google Business Profile using exactly the same name, address and phone as on the site.

---
## Troubleshooting
| Problem | Fix |
|---|---|
| Page shows only a heading or "Some content could not load" | Open `/api/site/content`. If it errors, check Logs > Functions. Make sure `netlify/functions/site.mjs` and `package.json` are in the GitHub repo root and redeploy |
| `/api/...` gives "Page not found" | Functions were not deployed. Confirm the Functions directory is `netlify/functions` and the folder is at the repo root, then redeploy |
| Logs say "SESSION_SECRET must be set" | Add it (32+ characters) and trigger a new deploy |
| Setup or reset says "Invalid ... token" | The token must exactly match `SETUP_TOKEN` (16+ characters). Redeploy after adding it |
| "Setup is already complete" | An admin already exists. Sign in instead |
| Forgot admin password | Use **Forgot password?** on the sign-in screen with your `SETUP_TOKEN` (see Step 7). If `SETUP_TOKEN` was deleted, add a new one in Netlify, redeploy, then reset |
| Blocked: "Too many failed attempts" | Wait 15 minutes |
| Images upload but do not show | Hard-refresh; check Logs > Functions for `blobs` errors; redeploy once |
| No email alerts | Check `RESEND_API_KEY` and `NOTIFY_EMAIL`. Until you verify a domain at Resend, mail only reaches your Resend sign-up address. Enquiries are always saved in the dashboard |
| Photo rejected | JPG, PNG or WebP only (checked by file contents). Large phone photos are shrunk automatically |

## Good to know
- **Storage:** all data lives in your Netlify site's Blobs. Deleting the Netlify site deletes the data, so do not delete it. Export important enquiries now and then.
- **Scale:** this setup suits a small business (hundreds of enquiries). Search and filters run on the latest 500 enquiries.
- **Run locally (optional):** install Node 20 and `npm i -g netlify-cli`, then `npm install && netlify dev` and open http://localhost:8888 (set `SESSION_SECRET` and `SETUP_TOKEN` in a `.env` file).

## Security summary
Passwords hashed with scrypt; HMAC-signed HttpOnly, Secure, SameSite=Strict session cookies expiring after 8 hours and invalidated on password change; every admin route authorised on the server; same-origin custom-header CSRF check; all text stripped of HTML and rendered with `textContent`; uploads validated by file signature and stored in Blobs, not the function filesystem; quote form honeypot plus 5 submissions per hour per IP (IPs stored only as hashes); strict Content-Security-Policy and `noindex` on the admin; no secrets in frontend code.
