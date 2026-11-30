// Email only (texts.on: false in facts.yaml, JT's call on November 30, 2026, until the
// Twilio account is registered): nobody is signed up for texts, no text is sent or
// recorded, and every customer still hears everything important by email.
import { execFileSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { TZ } from '../../src/booking/format';
import { facts } from '../../src/facts';
import { createBooking, openSlots } from '../../src/server/booking';
import { asService, closeDatabase, db, useDatabase } from '../../src/server/db';
import { handleInbound } from '../../src/server/messaging/inbound';
import { send } from '../../src/server/messaging/send';
import { bookingChanged, bookingCreated } from '../../src/server/notify';
import * as o from '../../src/server/owner';
import { runReminders } from '../../src/server/reminders';
import type { Owner } from '../../src/server/auth';

const url = process.env.DATABASE_URL ?? 'postgres://postgres:postgres@127.0.0.1:5432/wb_test';
const textsWere = facts.texts.on;
let owner: Owner;

beforeAll(async () => {
  facts.texts.on = false;
  execFileSync('bash', ['scripts/db-local.sh'], { env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe' });
  useDatabase(url);
  const id = randomUUID();
  await db()`insert into auth.users (id, email) values (${id}, 'justin@example.com')`;
  await asService((tx) => tx`insert into wb.owners (user_id, name, email, mobile) values (${id}, 'Justin Coffey', 'justin@example.com', '+19105550101')`);
  owner = { userId: id, email: 'justin@example.com' };
});
afterAll(async () => {
  facts.texts.on = textsWere;
  await closeDatabase();
});
beforeEach(async () => {
  await asService(async (tx) => {
    await tx`delete from wb.messages`;
    await tx`delete from wb.sms_optouts`;
    await tx`delete from wb.booking_events`;
    await tx`delete from wb.booking_photos`;
    await tx`delete from wb.bookings`;
  });
});

let n = 7000;
const localHour = (iso: string) => Number(new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', hourCycle: 'h23' }).format(new Date(iso)));

/** A booking where the person ticked "text me", as an old page or a crafted request could. */
async function book(hour = 8) {
  const slot = (await openSlots()).filter((s) => Date.parse(s.startsAt) > Date.now() + 2 * 86_400_000 && localHour(s.startsAt) === hour)[0]!;
  const r = await createBooking({
    draftKey: randomUUID(),
    startedAt: Date.now() - 60_000,
    address: { text: '101 Test Beach Dr W, Ocean Isle Beach, NC 28469', typed: true },
    relationship: 'owner',
    roof: { material: 'shingle', age: '10-15', reason: 'leak', notes: '' },
    slotId: slot.id,
    visit: { someoneHome: 'no', gateCode: '', pets: '' },
    contact: { name: 'Pat Tester', mobile: `910555${++n}`, email: 'pat@example.com', smsConsent: true },
  });
  if (!r.ok) throw new Error(r.message);
  return { ...r, slot };
}

const messages = () => asService((tx) => tx`select channel, audience, kind, to_addr from wb.messages order by created_at, kind, channel`);

describe('email only', () => {
  it('nobody is signed up for texts, whatever the form sends', async () => {
    const r = await book();
    const [row] = await asService((tx) => tx`select sms_consent, sms_consent_text from wb.bookings where id = ${r.booking.id}`);
    expect(row).toMatchObject({ sms_consent: false, sms_consent_text: null });
    expect(r.booking.smsConsent).toBe(false);
  });

  it('a new booking: the customer gets the confirmation email, the owners an email, and no texts', async () => {
    const r = await book();
    const notified = await bookingCreated(r.booking, r.manageUrl);
    expect(notified.sms).toBe(false);
    const m = await messages();
    expect(m.map((x) => `${x.audience}:${x.channel}:${x.kind}`).sort()).toEqual(['customer:email:confirmation', 'owner:email:owner_new']);
    expect(m.some((x) => x.channel === 'sms')).toBe(false);
  });

  it('a change of time or a cancellation comes by email', async () => {
    const r = await book();
    await bookingChanged(r.booking, 'cancelled');
    expect((await messages()).map((x) => `${x.audience}:${x.channel}:${x.kind}`).sort()).toEqual(['customer:email:cancelled', 'owner:email:owner_cancelled']);
  });

  it('the reminder the evening before comes by email, even for a booking made when texts were on', async () => {
    const r = await book(8);
    // As if they'd signed up for texts before texts were turned off.
    await asService((tx) => tx`update wb.bookings set sms_consent = true, sms_consent_text = 'Text me', sms_consent_at = now() where id = ${r.booking.id}`);
    const eve = new Date(Date.parse(r.slot.startsAt) - 13.5 * 3_600_000);
    expect(await runReminders(eve)).toBe(1);
    expect((await messages()).filter((x) => x.kind === 'remind_eve').map((x) => x.channel)).toEqual(['email']);
  });

  it('no text goes out or is recorded, to anyone', async () => {
    expect(await send({ channel: 'sms', audience: 'customer', kind: 'test', to: '+19105550199', text: 'hi' })).toBe('no_recipient');
    expect(await send({ channel: 'sms', audience: 'owner', kind: 'test', to: '+19105550101', text: 'hi' })).toBe('no_recipient');
    expect(await messages()).toEqual([]);
  });

  it('"on my way" says texts are off, and sends nothing', async () => {
    const r = await book();
    const res = await o.sendOnMyWay(owner, r.booking.id, 20);
    expect(res).toMatchObject({ ok: false, status: 409, message: 'Texts are off for now. Call or text them from your phone instead.' });
    expect(await messages()).toEqual([]);
  });

  it('a text someone sends our number still reaches the owners, by email', async () => {
    const r = await book();
    const out = await handleInbound({ from: r.mobile, to: '+19105550000', body: 'Running late?', sid: 'SM9' });
    expect(out.forwarded).toBe(1);
    expect((await messages()).filter((x) => x.kind === 'forward').map((x) => x.channel)).toEqual(['email']);
  });
});
