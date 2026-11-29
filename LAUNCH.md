# Launch checklist

What's left before real customers book. Roughly in order. Anything that costs
money, touches DNS, or texts or emails real people waits for your OK.

You do the sign-ups, payments and answers. Items marked **(me)** are mine: the
settings, code and tests, once you've made the account or given the answer.

## 1. Accounts

Use the business's own address (info@weatherblockroofingnc.com, on Google Workspace
since November 26) as the login where you can, then add each other, so the business
owns every account. Keys go in
Netlify's environment settings (and GitHub secrets for tests), never in the repo.
The full list of settings is in `.env.example`.

- [x] **GitHub**: the private repo `weatherblock` (done November 19, 2026).
  - [x] GitHub Actions is on (November 21, 2026), so the tests run on every pull request and on `main`.
- [x] **Netlify** (done November 20, 2026): the project `heartfelt-profiterole-59a6a3`, connected to the repo. Test site: https://heartfelt-profiterole-59a6a3.netlify.app. Booking checked end to end on it.
  - [x] Netlify builds from `main` (switched November 21, 2026, after all nine pull requests were merged). The redesign is live on the test site, and booking was checked end to end on it again: a time tapped on the home page, a made-up booking, then cancelled from its private link.
- [ ] **Supabase**: the project is WeatherBlock Roofing (`fsyrlkpzxljwhqpfxofh`). It signs owner logins with published keys (ES256), which the site checks, so no JWT secret is needed.
  - [x] Load the tables (done November 19, 2026), and the update for estimates, crews and roof jobs (done November 20, 2026).
  - [x] Load the update for estimate requests (done November 24, 2026). `npm run --silent db:setup-sql` prints every migration as one file to paste into the SQL Editor; `-- --after <version>` prints only the newer ones. Each runs as one transaction and ends with a summary line to check.
  - [x] Sign-ups off (done November 19, 2026).
  - [ ] With the Resend step: send sign-in email through Resend (Authentication, SMTP settings), then change the "Magic Link" email template to include the 6-digit code, for example `Your sign-in code: {{ .Token }}`. Supabase only allows template edits once custom SMTP is set up, and its built-in email is only for testing. Until then, owners can't sign in to the owner app.
  - [ ] If it's on the free plan, move it to Pro ($25 a month) before real bookings. Free projects have no daily backups and pause after a quiet week.
  - Deploy previews share this project until launch, so their test bookings land here too (cleared on launch day).
- [ ] **Resend** (free up to 100 emails a day, about 25 bookings): verify the domain, create an API key, then the Supabase sign-in email (above). Step by step: [`GO-LIVE.md`](GO-LIVE.md), steps 1 and 2.
- [ ] **Twilio**: buy a local 910 number, create a Messaging Service, and point incoming messages at `https://weatherblockroofingnc.com/api/twilio/sms`. Then 10DLC (section 2). Step by step: [`GO-LIVE.md`](GO-LIVE.md), step 4.
- [ ] **Google Cloud** (needs a card on file; this traffic stays inside the free monthly caps):
  - Turn on Places API (New), Maps Static API and Google Calendar API.
  - A server key limited to Places API (New).
  - A browser key limited to Maps Static API and the site's domains, plus a URL signing secret.
  - A service account for the calendar, in a project of its own under the business Gmail. Its key file goes into Netlify whole, as `GOOGLE_SERVICE_ACCOUNT_KEY`, and the calendar's ID as `GOOGLE_CALENDAR_ID` (or in the owner app, Availability). The calendar is shared with the service account's email ("Make changes to events"). Step by step: [`GO-LIVE.md`](GO-LIVE.md), step 5.
  - The roof measurement that comes with each estimate request: a second Google Cloud project with the Solar API turned on, and a key limited to it, as `GOOGLE_SOLAR_KEY`. Keeping it separate means that if Google ever objects to roofing use (its terms describe the Solar API for energy systems), booking's address search isn't touched; requests fall back to the free outlines on their own. 10,000 lookups a month are free.
  - The test site borrows keys from the StayOIB project (November 23, 2026). Before launch, make these three keys in a Google Cloud project that belongs to this business.
- [ ] **Claude, for the assistant**: it already works on the test site through Netlify's built-in AI, billed to your Netlify credits, which all of your Netlify sites share. Before launch, add WeatherBlock's own Anthropic API key with a monthly spend limit as `ANTHROPIC_API_KEY` in Netlify (it takes over automatically), so its bill is separate and a busy month can't use up credits your other sites need. Also add it as a GitHub secret for the live assistant tests (step 5).
- [ ] **Netlify settings** (me, once the accounts above exist). In place now: the database, the Supabase keys, `APP_ENV=preview`, and the three random secrets.
  - At launch: `APP_ENV=production` and the live keys.
  - Deploy previews: `APP_ENV=preview`, the preview database and test keys (Twilio test credentials send nothing).
  - Netlify dropped its 4 KB limit on function variables in June 2026, so the Google key file (about 2.4 KB) fits.
- [ ] **Owners**: add yourselves in Supabase with the SQL in [`GO-LIVE.md`](GO-LIVE.md), step 3 (or send me your emails and mobiles, and I run `node scripts/add-owner.mjs <email> "<name>" <mobile>` once I can reach the database). Then sign in at `/app/`, check your alert settings, and add the app to your home screen.

## 2. Texts: carrier registration (A2P 10DLC)

US carriers block business texts from unregistered numbers. Registration takes
days to a few weeks and needs the live site, with its privacy and text message
pages, on the real domain. Until it's approved, texts are recorded in the owner
app and not sent; email works from day one. The form's boxes, ready to paste, are
in [`GO-LIVE.md`](GO-LIVE.md), step 4.

- [ ] **Brand**: WeatherBlock Roofing Incorporated, EIN, the principal office address on file with the state, website, contact.
- [ ] **Campaign**: "Low volume mixed" (about $1.50 a month), or "Customer care" if Twilio steers you there. One-time fees run about $20 (brand plus vetting).
  - Description: for customers who book a roof inspection online and opt in: appointment confirmations, reminders, "on my way", schedule changes, a note when their estimate is ready, and for roof work they agree to, the scheduled day, a reminder the day before and weather changes. No marketing.
  - Sample messages: copy them from `src/server/messaging/templates.ts` and `src/server/messaging/pipeline-templates.ts`.
  - How people opt in: an optional, unchecked box on step 4 of the booking form at `/book/`, with the exact wording shown there. Terms at `/text-messages/`, privacy at `/privacy/`.
  - Opt-out STOP, help HELP.

## 3. Facts (`facts.yaml`)

Each of these is blank or unconfirmed, and the site hides whatever depends on it.

- [ ] A mailing address for the business (`business.mailingAddress`). A P.O. box works. Follow-up and review emails print it at the bottom, as the CAN-SPAM Act requires, and wait until it's set.
- [x] The Google review link (`pipeline.reviewUrl`): set from the listing on November 29. It opens Google's "write a review" box for WeatherBlock Roofing.
- [ ] When estimates are usually ready (`pipeline.estimateTurnaround`), for example "within 2 business days". It finishes the sentence in the thank-you after each visit.
- [ ] Getting ready for a roof job (`pipeline.jobDayPrep`): the short lines the customer's page shows before the job's day. It starts with two (cars out of the driveway, pets inside); add one only if every crew does it, like covering plants. And the working hours to mention (`pipeline.jobHours`), for example "7 am to 5 pm", or leave it blank.
- [x] How fast you call back an estimate request (`estimate.callback`): "within one business hour" (JT, November 24). The estimate page, the customer's email, the help answer and the assistant say it, and your alerts show what was promised. The site nudges you once if nobody has called after half an hour.
- [ ] Justin: is $450 per square for the roof as measured, or with waste added? The ballpark you get with each estimate request runs from Google's measured roof to 15% more for waste (`measuredRange`). Customers don't see it. Also check the crews in the owner app (Jobs, Crews): names and jobs a day.
- [ ] Decide once more, when you run ads: keep prices off the site (`estimate.showBallpark: false`, the page is "Free estimate"), or show a rough range after someone sends their name and number (`true`, and the page becomes "Instant estimate"). Either is honest. A page called "instant estimate" that gives no estimate is not, and ad platforms reject it.
- [ ] Phone hours (`contact.hours`). The Google listing says "Open 24 hours": see section 3c.
- [ ] NC license number, and whose name it's under.
- [ ] Liability insurance (carrier and limit), workers' comp.
- [ ] Workmanship warranty.
- [x] Grants and certifications: off the site (JT, November 29). No help answers about roof grants or FORTIFIED, no certification claims, and the assistant sends those questions to a phone call. `credentials.certifications` stays empty.
- [ ] Who flies the drone, and their FAA Part 107 certificate.
- [ ] How long a visit takes.
- [ ] Confirm nobody needs to be home for a drone inspection. The site says so now (`inspection.homeNotRequired`).
- [x] Who is behind the company (`business.about`): "owned and operated by a respected local builder and development company with a combined 25 years of experience" (JT, November 29). The about page, the ad landing pages, the help center and the assistant say that sentence and name nobody. The 25 is the only number of years the site may state, and only as experience (`business.experienceYears`).
- [x] Names (`business.team`): Justin Coffey is the only person the site and its messages name to a customer (JT, November 29). To name someone else to customers, add them to that list.
- [ ] The Google rating: 5.0 from 11 reviews, checked November 29. Update `reviews.google` and its date when it changes. Five of the reviews are quoted on the site (`reviews.google.quotes`); when a new one comes in that you like, tell me and I'll add it, word for word.
- [ ] Job photos, each with the homeowner's OK. Five from the Google listing are on the site (November 29, on JT's word): the beach house during and after, the porch house with tarps over the shrubs, the new build and the green roof. Confirm each homeowner is fine with their house on the website, or tell me which to pull. Send more whenever you have them: a finished roof, and the same roof before, is the pair that sells.
- [ ] Logo vector files (SVG, AI, EPS or PDF).
- [ ] Availability in the owner app: real windows, inspectors, notice and days off (Thanksgiving is open now). The starting point is Monday to Saturday, four 2-hour windows from 8 am, one inspector, 12 hours' notice. [`GO-LIVE.md`](GO-LIVE.md), step 6, has the same as SQL for before the app's sign-in works.
- [ ] Acorn: their dealer agreement asks contractors to clear financing wording with them. Send them `/financing/`, and confirm the `d=QP3YO` link is yours.
- [ ] Read every page and help answer once. Justin especially: materials, repair or replace, storm damage.
- [ ] Have your attorney read `/privacy/` and `/terms/`.

## 3b. Estimate requests and ads

Each ad gets its own landing page at `/lp/...`: the ad's promise as the headline, the form on the first screen, no menu, a phone number, and every request lands with you first. Four are ready: a free roof inspection, a new roof, storm damage and roof repair. The links to give each ad are in the owner app: More, Ad links.

- [ ] Alerts: email (Resend) is on and you're both added as owners. Texts wait on Twilio (section 2). Until then, alerts come by email and by phone notification from the owner app.
- [ ] Decide who calls, and how fast. A request nobody has called gets one reminder after half an hour, between 8 am and 8 pm.
- [ ] Point each ad at its landing page, using the link from the owner app (More, Ad links). The link carries a tag, so every request and booking shows which campaign it came from, for example `https://weatherblockroofingnc.com/lp/storm-damage/?utm_source=google&utm_medium=cpc&utm_campaign=storm-damage`. Google also adds its own click number to every ad click; the site keeps it with the lead.
- [ ] Ad wording that matches the page, so Google and Facebook approve it and people get what they were promised. Use the page's own headline: "Free roof inspection in Brunswick County", "Need a new roof? Start with a free estimate.", "Storm damage? Get your roof checked, free.", "Roof leak or missing shingles? We'll take a look, free." Leave out "instant", "price in seconds" and anything about insurance paying.
- [ ] The facts that make an ad page convince: the NC license number, liability insurance and a workmanship warranty (section 3). Each one appears on the pages the day it's in `facts.yaml`. Reviews in customers' own words and photos of a real job are on every landing page now (November 29).
- [ ] Watch what the ads bring: Reports in the owner app lists leads, booked visits, won jobs and money won for each source and campaign.
- [ ] Counting results inside Google Ads or Facebook itself (so their systems can aim for leads, not clicks) takes their tracking code on the site. The site has none today, and the privacy page says so. Tell me when you have the ad accounts and want it: the privacy page and the site's security settings change with it.

## 3c. The Google listing (Google Business Profile)

Checked November 29. The listing is where the site's review count, quotes and first photos come from, and it's what people see before they see the site. Only the listing's owner can change it: sign in at business.google.com with the account that owns it.

- [ ] **Phone.** The listing shows (910) 209-5275. The site, the texts and the ads use (910) 444-1849. Put the new number on the listing, so calls and the site agree.
- [ ] **Hours.** It says "Open 24 hours". Set the hours someone answers the phone, then tell me, and the site will say the same.
- [ ] **Website link.** Use `https://weatherblockroofingnc.com/?utm_source=google&utm_medium=gbp`. Leads from the listing then show as "Google Business Profile" in the owner app's Reports.
- [ ] **Description.** It's empty. A draft from the facts (Google allows 750 characters and no links):

  > WeatherBlock Roofing is a roofing company in Ocean Isle Beach, owned and operated by a respected local builder and development company with a combined 25 years of experience. We repair and replace roofs across Brunswick County, North Carolina. Every job starts with a free roof inspection. We inspect by drone, so there's no foot traffic on your shingles until repairs or a replacement call for it, and you don't have to be home. You get photos and a written estimate. For storm damage, we document it with photos and a written estimate, and you file the claim with your insurance company. Book a two-hour inspection window on our website in about a minute, or call us.

- [ ] **Services.** None listed. Add roof replacement, roof repair, roof inspection and storm damage repair.
- [ ] **Booking link.** Add `https://weatherblockroofingnc.com/book/?utm_source=google&utm_medium=gbp` as the appointment link, if the listing offers one.
- [ ] **Photos.** Eight, all from spring 2025. Add a few from every job: the roof before, the work, the finished roof. Leave house numbers and license plates out of the frame.
- [ ] **Reviews.** Eleven, all five stars, all about a year old. Ask every customer from here on (the site does it by email after each roof job once the mailing address is set). Recent reviews count for more than old ones, with people and with Google.

## 4. Moving the domain off the temp site (DNS: I'll ask before each change)

`weatherblockroofingnc.com` is registered at Namecheap. By November 24 its DNS
had moved to Netlify, it's this site's main address, and HTTPS works. Namecheap's
email forwarding ended with the move: the domain has no mail records now.

- [x] In Netlify, add the custom domain, with Netlify's DNS (by November 24).
- [x] Netlify's HTTPS certificate (working November 24: every page, www to the main address, the roof pictures).
- [x] Set `SITE_URL=https://weatherblockroofingnc.com` (JT, November 25). It takes effect with the next deploy.
- [ ] Add Resend's DNS records in Netlify ([`GO-LIVE.md`](GO-LIVE.md), step 1).
- [ ] If anyone used an @weatherblockroofingnc.com address: set up forwarding again (one more record in Netlify).
- [ ] Remove the domain from the temp site's builder, and stop paying for it.
- [ ] Point the Google Business Profile's website link at `https://weatherblockroofingnc.com/?utm_source=google&utm_medium=gbp`, so those bookings show where they came from.

## 5. Launch day

- [ ] Clear the test bookings and requests out of the database: the look-first and delete SQL is in [`GO-LIVE.md`](GO-LIVE.md), step 7 (rehearsed on a copy).
- [ ] Set `web.launched: true` in `facts.yaml` (me). Search engines are kept out until then.
- [ ] `APP_ENV=production` for Production in Netlify ([`GO-LIVE.md`](GO-LIVE.md), step 7).
- [ ] On your phone, book a real inspection. Get the text and the email, see it in the owner app and on the calendar, then reschedule and cancel from the link.
- [ ] Run `npm run test:assistant`, read the answers, and fix any help answer it stumbles on (me).
- [ ] Add the site to Google Search Console and submit `/sitemap-index.xml`.

## Monthly cost, roughly

| | |
| --- | --- |
| Netlify | in your Pro team, no new plan |
| Supabase | $0 on the free plan while testing; $25 on Pro from launch |
| Twilio | about $12 at 100 bookings a month |
| Resend | $0 (free up to 100 a day; $20 if a storm rush goes past that) |
| Google Maps and Calendar | $0 under the free caps |
| Roof measurements for estimate requests and bookings (Google, first 10,000 a month; then 1 cent each) | $0 |
| Claude API (the assistant) | about 10 cents a conversation on Opus 5.5; on Netlify's built-in AI until you add your own key |

## Reviews, from day one

- Ask every customer for a Google review, the same way, whether the job went perfectly or not. Never offer anything for one. Google's rules forbid both incentives and asking only the happy customers.
- Answer each review yourself, in your own words.

## After launch (from the brief)

- Inspection report: the inspector uploads photos and findings from a phone, and the customer gets a private link.
- Opt-in storm alerts by text.
