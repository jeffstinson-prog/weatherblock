# Going live, step by step

Do the steps in this order, on a computer. Some of these screens are hard to use on a phone.

Keys and passwords go into Netlify or Supabase, pasted in by you. Never paste them into our chat, a text or an email.

| Step | What it turns on | Time |
| --- | --- | --- |
| 0. Site address | Done November 24 | |
| 1. Email | Confirmations to customers, and an email to you for every booking and estimate request | 20 minutes, plus up to an hour for a check |
| 1b. Your own email | Mail you write from info@ reaches inboxes, not spam | 15 minutes |
| 2. Sign-in email | The 6-digit code you sign in to the owner app with | 10 minutes |
| 3. Owners | You and Justin in the owner app | 10 minutes |
| 4. Texts | Texts to customers who ask for them, and to you. Paused for now: email only | 45 minutes of forms, then up to a week for approval |
| 5. Calendar | Bookings on your Google Calendar, and anything busy there blocks those times | 20 minutes |
| 6. Open times | Your real hours, days off, and how many inspections at once | 10 minutes |
| 7. Go live | Production mode, test data cleared, search engines let in | 15 minutes |

Before the storm: 1, 2, 3, 5 and 6. Start the forms in step 4 the same day, because approval takes days. Until texts are approved, email tells you about every request.

## Where things stand

- The site is live at weatherblockroofingnc.com, and `SITE_URL` is set.
- It saves every booking and estimate request, but sends nothing yet. **Nobody hears about a booking until step 1 is done, so don't share the link before then.**
- Customers can pick any window Monday to Saturday, 8 am to 4 pm, for the next 3 weeks, Thanksgiving included. That's the starting schedule, with no calendar connected. Steps 5 and 6 replace it with yours.

## Step 1. Email (Resend)

1. Go to **resend.com** and sign in (WeatherBlock is in your existing Resend account, next to StayOIB).
2. In Resend, click **Domains** on the left, then **Add domain**.
3. Type `weatherblockroofingnc.com`. Region: **North Virginia (us-east-1)**. Click **Add** (it may say **Add domain**).
4. Resend shows a list of DNS records. Keep this tab open.
5. In a new tab, go to **app.netlify.com**. In the left menu, click **Domains** (the team's list, not inside the project). Click **weatherblockroofingnc.com**.
6. Find **DNS records** and click **Add new record**. Add each record from Resend's list, one at a time:
   - **Record type**: the type Resend shows (MX or TXT).
   - **Name**: only the first part. For `send.weatherblockroofingnc.com`, type `send`. For `resend._domainkey.weatherblockroofingnc.com`, type `resend._domainkey`.
   - **Value**: click Resend's copy button, then paste. Don't retype it.
   - **Priority** (MX only): the number Resend shows, usually `10`.
   - Leave **TTL** as it is, and click **Save**.

   Resend's list is usually these three:

   | Type | Name | Value | Priority |
   | --- | --- | --- | --- |
   | MX | `send` | like `feedback-smtp.us-east-1.amazonses.com` | 10 |
   | TXT | `send` | like `v=spf1 include:amazonses.com ~all` | |
   | TXT | `resend._domainkey` | a long key starting `p=` | |

   If yours shows other records, add those the same way.
7. Add one more record the same way, for Gmail and Yahoo: **Record type** `TXT`, **Name** `_dmarc`, **Value** `v=DMARC1; p=none;`.
8. Back in Resend, click **Verify DNS Records** (it may just say **Verify**). It usually turns green within 15 minutes. Carry on meanwhile.
9. In Resend, click **API Keys** on the left, then **Create API Key**.
   - Name: `website`
   - Permission: **Sending access**
   - Domain: `weatherblockroofingnc.com`

   Click **Add**. Copy the key (it starts with `re_`). Resend shows it only once.
10. In Netlify, open the project **heartfelt-profiterole-59a6a3**. Click **Project configuration** (it may say **Site configuration**), then **Environment variables**, then **Add a variable**, then **Add a single variable**.
    - **Key**: `RESEND_API_KEY`
    - Tick **Contains secret values**.
    - Choose **Different value for each deploy context**. Paste the key into **Production** only, and leave the rest empty. Test copies of the site then stay quiet.
    - Click **Create variable**.
11. Click **Deploys** in the left menu, then **Trigger deploy**, then **Deploy project** (it may say **Deploy site**). Wait about 2 minutes, until it says **Published**.
12. Test it once Resend shows the domain as verified. On your phone, book a made-up inspection at weatherblockroofingnc.com/book/ with your real mobile and email. Within a minute you get the confirmation, and the business inbox gets the new booking alert. Cancel it from the link in the confirmation.

Good to know:

- Emails come from "WeatherBlock Roofing" at bookings@weatherblockroofingnc.com. Replies go to info@weatherblockroofingnc.com.
- From now on the site emails whatever address is typed. When you test, use your own.
- Resend's free plan sends 100 emails a day. A booking uses about 4 (the confirmation, an alert to each of you, a reminder), so that covers about 25 bookings a day. If the storm brings more, upgrade to Resend's Pro plan before it hits (about $20 a month; check the price in Resend). Once the day's 100 are used, nothing is emailed until the next day.

## Step 1b. Email you write from info@, so it doesn't land in spam (15 minutes)

Step 1 covers the emails the website sends. This covers the ones you and Justin write from info@weatherblockroofingnc.com in Google Workspace. Checked November 29: the domain has no record saying Google may send its mail, and no signature. Gmail, Yahoo and Outlook treat mail like that as suspect. Two records fix it.

**Record 1: SPF (says Google may send mail for the domain)**

1. Go to **app.netlify.com**. In the left menu, click **Domains**, then **weatherblockroofingnc.com**.
2. Find **DNS records** and click **Add new record**.
   - **Record type**: `TXT`
   - **Name**: `@`
   - **Value**: `v=spf1 include:_spf.google.com ~all`
   - Leave **TTL** as it is, and click **Save**.

   Leave the other records alone, including the one that starts `google-site-verification`.

**Record 2: DKIM (signs each email, so nobody can fake your address)**

3. Go to **admin.google.com** and sign in as info@weatherblockroofingnc.com.
4. Open the menu (top left), then **Apps**, **Google Workspace**, **Gmail**, **Authenticate email**.
5. Pick `weatherblockroofingnc.com`, click **Generate new record**, choose **2048** and leave the prefix as `google`. Click **Generate**.
6. Google shows a name (`google._domainkey`) and a long value that starts `v=DKIM1`. Keep the tab open.
7. Back in Netlify's **DNS records**, click **Add new record**.
   - **Record type**: `TXT`
   - **Name**: `google._domainkey`
   - **Value**: copy Google's whole value and paste it. Don't retype it.
   - Click **Save**. If Netlify won't take a value that long, go back to Google, generate a **1024** record instead, and paste that one.
8. Wait 10 minutes. In the Google tab, click **Start authentication**. It should change to "Authenticating email with DKIM". If it says the record isn't there yet, wait an hour and click again.

**Check it**

9. From info@, send an email to a personal Gmail address. Open it there, tap the three dots, then **Show original**. SPF, DKIM and DMARC should each say **PASS**.

Good to know:

- Only one SPF record can sit at `@`. If you later send from another service at this address, its name is added inside this record, not as a second one.
- After a couple of weeks of PASS, the `_dmarc` record can go from `p=none` to `p=quarantine`, which tells other mail systems to distrust anything faking your address. I'll remind you.
- Records aside: write from info@ the way you would to a neighbor. Mail people asked for, short, with your name and phone number at the bottom, and no link shorteners. That, and people replying to you, is what keeps an address out of spam.

## Step 2. The owner app's sign-in email (10 minutes, after step 1)

1. In Resend, **API Keys**, **Create API Key**. Name: `supabase sign-in`. Permission: **Sending access**. Domain: `weatherblockroofingnc.com`. Click **Add**, and copy it.
2. Go to **supabase.com/dashboard** and open the project **WeatherBlock Roofing**.
3. Click **Authentication** in the left menu, then **Emails**, then the **SMTP Settings** tab.
4. Turn on **Enable Custom SMTP**, and fill in:
   - **Sender email**: `signin@weatherblockroofingnc.com`
   - **Sender name**: `WeatherBlock Roofing`
   - **Host**: `smtp.resend.com`
   - **Port number**: `465`
   - **Username**: `resend`
   - **Password**: the key from 1

   Click **Save changes**.
5. Click the **Templates** tab, then **Magic Link**. Replace what's there:
   - **Subject**: `Your sign-in code`
   - **Body**: `Your sign-in code is {{ .Token }}. If you didn't ask for it, ignore this email.`

   Click **Save changes**.

## Step 3. You, Justin and the office as owners (10 minutes, after step 2)

1. In Supabase, click **Authentication**, then **Users**. Click **Add user**, then **Create new user**. Type your email and any password (you won't use it), tick **Auto Confirm User**, and click **Create user**. Do the same for Justin, and for `info@weatherblockroofingnc.com` (the office login: whoever reads that inbox can sign in, and it gets a copy of every alert).
2. Click **SQL Editor** in the left menu, then **New query**. Paste this, put in your two emails and mobiles, and click **Run**.

   ```sql
   insert into wb.owners (user_id, name, email, mobile)
   select u.id, o.name, u.email, o.mobile
   from (values
     ('JT Stinson',          'JT-EMAIL-HERE',                  '+19100000000'),
     ('Justin Coffey',       'JUSTIN-EMAIL-HERE',              '+19100000000'),
     ('WeatherBlock office', 'info@weatherblockroofingnc.com', null)
   ) as o (name, email, mobile)
   join auth.users u on lower(u.email) = lower(o.email)
   on conflict (user_id) do update set name = excluded.name, mobile = excluded.mobile, active = true;
   ```

   Write mobiles as +1 and ten digits, no spaces or dashes. The office has none, so it never gets texts. It should say 3 rows. If it says fewer, an email doesn't match a user from 1. Running it again is safe.
3. On your phone, open **weatherblockroofingnc.com/app/**. Type your email, tap **Email me a code**, and type the code from the email.
4. In the app, tap **More** and scroll to **Your alerts**. Check your mobile, and that **Email me too** is ticked. Tap **Save alerts**.
5. Add the app to your home screen. iPhone, in Safari: tap the Share button, then **Add to Home Screen**. Android, in Chrome: tap the menu, then **Add to Home screen**.
6. In the app on your Home Screen, tap **Turn on notifications** on the home screen. Your phone then gets a ping for every new lead and booking, even before texts are approved.

From here on, alerts go to each owner login's email: yours, Justin's and info@.

If the code doesn't arrive within a minute, check spam. Still nothing: in Supabase, change the port in step 2 to `587` and try again.

## Step 4. Texts (Twilio)

**Paused (November 30): the site is email only** until the Twilio account is upgraded. Nobody is offered texts, and everything goes by email. When you're ready, do 4a to 4e, then ask me to turn texts on (`texts.on: true` in `facts.yaml`) before 4f, so the reviewers see the checkbox on the booking form.

Twilio's screens and fees, checked in Twilio's help pages on November 30. New accounts get the new Twilio Console: the menu is down the left side, starting with **Communications**. If a menu name differs, type it into the Console's search bar.

Costs: the number about $1.15 a month (the first month is free); registration $19.50 once ($4.50 for the brand, $15 for the campaign review, and the $15 isn't refunded if the review fails); the campaign $1.50 a month; each text about a cent.

Order: 4a to 4f now (about 45 minutes in all), then wait for approval (up to a week), then 4g and 4h.

### 4a. Upgrade

Have the IRS letter with the company's EIN on it (CP 575 or 147C) next to you. Twilio checks the name and number against the IRS, so type them exactly as the letter has them.

1. Click the **Trial** badge at the top of the page, then **Upgrade**, then **Upgrade account**.
2. **Business**. Legal name and tax address exactly as on the EIN letter. **Next**.
3. Starting balance **$20**. Auto-recharge on: add $20 when the balance drops below $10, so texts never stop because the balance ran out. **Next**.
4. Card details, **Upgrade**, then **Finish**.

### 4b. Business profile (Twilio approves it in up to 3 days; carry on meanwhile)

1. **Communications**, **Trust Hub**, **Profiles**. Open the **Primary Profile** tab and click **Get Started** under **Business Profile**. (Older screens: **Account**, **Trust Hub**, **Customer Profile**, then **Business**.)
2. General information: legal name and address exactly as on the EIN letter.
3. Business information:
   - Business type: **Corporation**. Industry: **Construction**.
   - Registration ID: **USA: Employer Identification Number (EIN)**, and the number as `00-0000000`.
   - Regions of operation: **USA and Canada**.
   - Website: `https://weatherblockroofingnc.com`
4. Authorized representative: you. First and last name, email `info@weatherblockroofingnc.com`, your title (for example Owner), job position **Other** (or the closest), and a phone number Twilio can call you on.
5. Notifications: email `info@weatherblockroofingnc.com`. Accept the terms and submit.

### 4c. The number for automatic texts

This is a second number, only for the site's automatic texts. Your (910) 444-1849 stays as it is. Replies to the new number come to you: they show in the owner app and are forwarded to your phone and email.

1. **Communications**, **Numbers & senders**, **Set up a new phone number** (it may say **Buy a number**).
2. United States, area code `910`, with **SMS**. Pick one and buy it. If Twilio asks for a compliance profile, pick the business profile from 4b.
3. If Twilio then shows a **Finish setting up your number** checklist, it walks through 4d to 4f below in the same order. Either way works.

### 4d. The Messaging Service

1. **Communications**, **Messaging**, **Services**, **Create a Messaging Service**.
2. Name: `WeatherBlock texts`. What it's for: **Notify my users** (or the closest). **Create**.
3. **Senders** tab: **Add Senders**, **Phone Number**, tick the new number, **Add Senders**.
4. **Settings** tab, **Inbound messages**: **Send a webhook**. Request URL `https://weatherblockroofingnc.com/api/twilio/sms`, method **HTTP Post**. **Save**.
5. **Opt-Out** tab: turn on **Advanced Opt-Out**, click the pencil, and set the three replies. Keep the keywords Twilio lists. **Save**.
   - Opt-out: `WeatherBlock Roofing: you won't get any more texts from us. Reply START to get them again.`
   - Opt-in: `WeatherBlock Roofing: texts are back on. Up to 12 msgs per booking. Msg & data rates may apply. Reply HELP for help, STOP to opt out.`
   - Help: `WeatherBlock Roofing appointment texts. Help: call (910) 444-1849 or email info@weatherblockroofingnc.com. Msg & data rates may apply. Reply STOP to opt out.`

### 4e. The brand

1. **Communications**, **Trust Hub**, **Registrations**, the **A2P Brands** tab, **Create A2P Brand**.
2. Use the business profile from 4b. Brand type: **Low-Volume Standard** (under 6,000 texts a day, no $41.50 vetting fee).
3. If it asks for a brand contact email: `info@weatherblockroofingnc.com`.
4. Submit. The check usually takes minutes, and Twilio emails the result. If it fails, send me the reason before resubmitting: it is nearly always the name or EIN not matching the IRS letter character for character.

### 4f. The campaign (only after the brand is approved)

1. **Communications**, **Trust Hub**, **Registrations**, the **A2P Campaigns** tab, **Create A2P Campaign**.
2. Brand: WeatherBlock's. Messaging Service: **WeatherBlock texts**. Accept the fees, **Get started**.
3. Choose **Guided Form**, not AI-Generated. **Get started**.
4. Use case: **Low Volume Mixed**. If it asks which kinds of messages, pick **Customer Care** and **Account Notifications**.
5. Paste these. They match the site word for word, which is what the reviewers check.

**Campaign description**
> Messages are sent by WeatherBlock Roofing, a roofing company in Ocean Isle Beach, NC, to customers who book a roof inspection on our website and check the box to get texts. The messages are about their own appointment and job: a booking confirmation, reminders the day before and the morning of, an "on my way" note, schedule changes, a thank-you after the inspection, a note when their estimate is ready, and, for roof work they go ahead with, the scheduled day, a reminder and weather changes. Our own staff also get alerts about new bookings and estimate requests on their phones. No marketing.

**Message flow (how people opt in)**
> Customers opt in on our booking form at https://weatherblockroofingnc.com/book/. On step 4, "Your details", there is an optional checkbox that is unchecked by default; booking works without it. The words next to the checkbox: "Text me about my inspection, my estimate and any roof work I go ahead with. WeatherBlock Roofing will send confirmations, reminders and updates, up to 12 messages per booking. Message and data rates may apply. Reply STOP to opt out, HELP for help. Texting is optional." Links to our terms and privacy policy are right under the checkbox. A screenshot of this step and the same words are on our terms page, https://weatherblockroofingnc.com/text-messages/ (screenshot: https://weatherblockroofingnc.com/sms/opt-in.png). Terms and Conditions: https://weatherblockroofingnc.com/text-messages/. Privacy Policy: https://weatherblockroofingnc.com/privacy/. Our staff turn on alerts for their own phones in our staff app. We never buy, sell or share phone numbers.

If there are separate boxes for them, Privacy Policy URL `https://weatherblockroofingnc.com/privacy/` and Terms and Conditions URL `https://weatherblockroofingnc.com/text-messages/`.

**Sample messages** (these are the site's own texts)
> WeatherBlock Roofing: you're booked for Tue, Dec 8, 8 to 10 am. Ref K7M-3QX. Change or cancel: https://weatherblockroofingnc.com/b/#Q8xT2mVb7Lp4Kc9RzW1yNf3HdJ6sAe0GuTqXo5iYkE8 Reply STOP to opt out.

> WeatherBlock Roofing: reminder, we'll be at your home tomorrow between 8 and 10 am. Change or cancel: https://weatherblockroofingnc.com/b/#Q8xT2mVb7Lp4Kc9RzW1yNf3HdJ6sAe0GuTqXo5iYkE8

> WeatherBlock Roofing: Justin is on the way. About 20 minutes.

> WeatherBlock Roofing: your estimate is ready. See it and let us know what you'd like to do: https://weatherblockroofingnc.com/b/#Q8xT2mVb7Lp4Kc9RzW1yNf3HdJ6sAe0GuTqXo5iYkE8

> WeatherBlock Roofing: your roof job is set for Tue, Dec 15. We'll text you the day before. Questions: (910) 444-1849.

**The rest**
- Opt-in keywords `START`, opt-out keywords `STOP`, help keywords `HELP`, with the same three replies as 4d, step 5.
- Embedded links: **Yes**. Embedded phone numbers: **Yes**. Age-gated content: **No**. Direct lending: **No**.

6. Submit. The review takes up to 5 business days, and Twilio emails the result. If it's rejected, send me the reason before resubmitting; each review costs $15.

### 4g. Netlify, after the campaign is approved

Add three variables in Netlify, **Production** only, then **Trigger deploy**. Don't add them before approval: carriers block texts from numbers that aren't registered.

- `TWILIO_ACCOUNT_SID`: on the Twilio Console's home page under **Account Info** (or **Account**, **API keys & tokens**). It starts with `AC`.
- `TWILIO_AUTH_TOKEN`: next to it. Tick **Contains secret values**.
- `TWILIO_MESSAGING_SERVICE_SID`: on the **WeatherBlock texts** service's page. It starts with `MG`.

### 4h. Test

In the owner app, **More**, **Your alerts**, tick **Text me when a booking comes in or changes**, and tap **Save alerts**. Send an estimate request on the site with your own name and number. A text reaches you within a minute. Reply to it: your reply shows in the owner app and comes back to you by email.

## Step 5. The calendar: info@weatherblockroofingnc.com

What it does: every booking shows up on info@'s Google Calendar, and anything marked busy on that calendar blocks those times on the site. The site checks the calendar every 15 minutes. The site is already set to use info@'s main calendar (`GOOGLE_CALENDAR_ID` in Netlify).

**A. Let the site change info@'s calendar** (Google Admin, signed in as info@)

1. Go to **admin.google.com**, signed in as info@weatherblockroofingnc.com.
2. In the left menu: **Apps**, **Google Workspace**, **Calendar**. Click **Sharing settings**.
3. Under **External sharing options for primary calendars**, choose **Share all information, and outside users can change calendars**. Click **Save**.

   The site's key counts as an outside user. Without this, Google only lets the site see when you're busy, and it can't add bookings. It can take a few minutes to apply.

**B. A key for the site** (Google Cloud, signed in as weatherblockroofing@gmail.com, not info@)

Use the Gmail here: a project made with info@ belongs to your Workspace, and Google blocks key files there.

4. Go to **console.cloud.google.com** and sign in with weatherblockroofing@gmail.com. Agree to the terms if asked. No card is needed for this.
5. At the top, click the project list (it may say **Select a project**), then **New project**. Name: `WeatherBlock calendar`. Location: **No organization**. Click **Create**. When it's done, pick it in the project list.
6. In the search box at the top, type `Google Calendar API`. Open it and click **Enable**.
7. In the search box, type `Service accounts` and open it. Click **Create service account**. Name: `website calendar`. Click **Create and continue**, then **Done**. Skip the optional steps.
8. Click the new service account in the list. Open the **Keys** tab. Click **Add key**, then **Create new key**. Choose **JSON** and click **Create**. A file downloads. Treat it like a password.

   If Google says key creation is disabled, the project belongs to an organization that blocks keys. Go back to 5, signed in as weatherblockroofing@gmail.com, and pick **No organization**.

**C. Give the key to the site** (Netlify)

9. Open the downloaded file in a text editor: Notepad on Windows, TextEdit on a Mac. Select all, and copy.
10. In Netlify, the project, **Project configuration**, **Environment variables**, **Add a variable**, **Add a single variable**:
    - **Key**: `GOOGLE_SERVICE_ACCOUNT_KEY`
    - Tick **Contains secret values**.
    - Choose **Different value for each deploy context**, and paste the whole file into **Production** only.
    - Click **Create variable**.
11. **Deploys**, **Trigger deploy**, **Deploy project**.
12. In the file, find the line with `"client_email"`. Copy the address after it, between the quotes. It ends in `iam.gserviceaccount.com`.

**D. Share info@'s calendar** (Google Calendar on a computer, signed in as info@)

13. Go to **calendar.google.com**. On the left, under **My calendars**, point at the calendar, click its three dots, then **Settings and sharing**.
14. Under **Share with specific people or groups**, click **Add people and groups**. Paste the address from 12. Permissions: **Make changes to events**. Click **Send**.

    Google only lets you change sharing on a computer, not in the phone app.
15. Check it: in the owner app, **More**, **Inspection availability**. Under Google Calendar, tap **Sync the calendar now**. The status should say **Connected**. If it says **Problem**, the message under it says what to fix. Without the app: put a busy event on the calendar for tomorrow at 10 am, wait 15 minutes, and the 10 to 12 window is gone from the booking page. Then delete the event.

How it works from here:

- Each booking appears on the calendar within 15 minutes, with the address, the customer's name and number, why they booked, and a link to it in the owner app.
- Anything marked **Busy** blocks the windows it overlaps. Anything marked **Free** doesn't, and neither does a meeting you said no to.
- All-day events start as **Free** in Google Calendar. To block a whole day, change the event to **Busy**, or add a day off in step 6.
- Move or cancel bookings in the owner app, not in Google Calendar. The app is what tells the customer. A booking moved or deleted in Google is put back.
- With one inspector, a busy event closes those windows. With two, it takes one of the two.
- So you and Justin see bookings on your phones, share info@'s calendar with your own Google accounts the same way (**See all event details** is enough), then turn it on in the Google Calendar app.

## Step 6. Open times

In the owner app (after step 3): **More**, then **Inspection availability**.

- **Inspectors**: how many inspections can happen in the same window. With 1, each window takes one booking. If you both inspect during the storm, set 2.
- **Minimum notice, in hours**: how soon someone can book. It's 12 now. If you can get out the same day, lower it (3, say).
- **How far ahead people can book**: 21 days now.
- **Windows**: the two-hour arrival windows for each weekday. Remove the ones you don't work, or add some (Sundays, say).
- Tap **Save availability**.
- **Days off**: pick a date, add a note, and tap **Add day off**. Thanksgiving, Thursday November 26, is open right now.

Before step 3 works, you can do the same in Supabase: **SQL Editor**, **New query**, paste the lines you want, and click **Run**.

```sql
-- Thanksgiving off (change the date and note for any other day off)
insert into wb.days_off (day, note) values ('2026-11-26', 'Thanksgiving')
on conflict (day) do update set note = excluded.note;

-- Two inspections at once
update wb.settings set inspectors = 2 where id = 1;

-- Bookable as little as 3 hours ahead
update wb.settings set min_notice_hours = 3 where id = 1;

-- Sundays, 10 am to 4 pm (0 is Sunday, 1 Monday, up to 6 for Saturday)
insert into wb.weekly_windows (weekday, start_time, end_time)
values (0, '10:00', '12:00'), (0, '12:00', '14:00'), (0, '14:00', '16:00')
on conflict (weekday, start_time) do nothing;
```

The site uses each change at once. Bookings already made stay as they are.

## Step 7. Go live

1. **Production mode.** In Netlify, **Environment variables**, click **APP_ENV**, then **Edit** (it may be under the three dots, **Options**). Choose **Different value for each deploy context**. Production: `production`. The others: `preview`. Save, then **Trigger deploy**.
2. **Clear the test data.** In Supabase, **SQL Editor**, **New query**. First, see what would go:

   ```sql
   select 'booking' as kind, ref, name, email, mobile, status, created_at
   from wb.bookings
   where email ilike '%@example.com' or mobile ~ '^\+1[0-9]{3}555' or name ilike '%(test)%'
   union all
   select 'request', ref, name, email, mobile, status, created_at
   from wb.estimate_requests
   where email ilike '%@example.com' or mobile ~ '^\+1[0-9]{3}555' or name ilike '%(test)%'
   order by created_at;
   ```

   That lists the made-up bookings and requests: emails at example.com, 555 numbers, names with "(test)". Your own test bookings from step 1 are real-looking, so cancel those from their links instead. If the list is only test entries, run this to delete them and their messages:

   ```sql
   with test_bookings as (
     select id from wb.bookings
     where email ilike '%@example.com' or mobile ~ '^\+1[0-9]{3}555' or name ilike '%(test)%'
   ), test_requests as (
     select id from wb.estimate_requests
     where email ilike '%@example.com' or mobile ~ '^\+1[0-9]{3}555' or name ilike '%(test)%'
   ), gone_messages as (
     delete from wb.messages
     where booking_id in (select id from test_bookings) or request_id in (select id from test_requests)
     returning 1
   ), gone_requests as (
     delete from wb.estimate_requests where id in (select id from test_requests) returning 1
   ), gone_bookings as (
     delete from wb.bookings where id in (select id from test_bookings) returning 1
   )
   select (select count(*) from gone_bookings) as bookings_deleted,
          (select count(*) from gone_requests) as requests_deleted,
          (select count(*) from gone_messages) as messages_deleted;
   ```

   Run the first one again: it should list nothing.
3. **Supabase plan.** The free plan pauses a project after a quiet week and keeps no daily backups. Before you rely on it, move to Pro (about $25 a month): Supabase, your organization, **Billing**.
4. **Search engines.** Tell me "launch". I switch on search engines (a one-line change) and it goes live when you say merge.
5. **Your Google Business Profile.** Set its website to `https://weatherblockroofingnc.com/?utm_source=google&utm_medium=gbp`, so those bookings show where they came from.
6. **One last check.** Book a real inspection on your phone. You get the email (and the text, once step 4 is approved), it's in the owner app and on the calendar. Then reschedule and cancel it from the link.

Tell me after each step and I'll check it from my side.
