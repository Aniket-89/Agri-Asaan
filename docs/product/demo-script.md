# Demo script

A 15–20 minute walk-through of one spray job from request to verification,
for client meetings. All data is fake.

## Before the meeting

- **Feature switches.** Sign in as the platform owner, open the
  organization in the platform back office and check that **drone spraying**
  (and **drone scan**, if you will show it) is on. Migration
  `20261204130000_drone_booking_feature_flags` switched both off for every
  organization; without them the farmer has no "Book a spray" button.
- **A job for today.** The pilot can only start a job on its own date. Check
  that the pilot's "Today" tab has an assigned job; if not, assign one for
  today as the regional admin before the meeting (step 3).
- **Open fields.** Every demo field may already be in an open booking. The
  mitra step below adds a fresh field, so this is fine; the farmer's own
  "Book a spray" form needs a field without an open booking.
- **Two browsers or windows** (one normal, one private) make switching roles
  quicker than signing out each time.
- Show it on a phone, or with the browser narrowed to phone width: the app
  is built for phones first.

## Accounts

| Role               | AgriAsaan (`agriasaan.test`) | Smart Crop Doctor (`smartcropdoctor.test`) |
| ------------------ | ---------------------------- | ------------------------------------------ |
| Organization admin | `orgadmin@`                  | `orgadmin@`                                |
| Regional admin     | `regional@`                  | `regional@`                                |
| Mitra              | `mitra@`                     | `mitra@`                                   |
| Pilot              | `pilot@`                     | `pilot@`                                   |
| Farmer             | `farmer@`                    | `farmer@`                                  |

Use each company's accounts only on that company's own site (ADR 0036).

## The walk-through

1. **Farmer** (2 min). The home screen: open bookings, crop health per
   field, "Book a spray". Switch to हिंदी with the language toggle to show
   Hindi. Open a field: weather, sowing details, satellite crop health.
2. **Mitra** (4 min). Farmers → pick a farmer → **Add a field** (name, crop,
   acres, pin on the map) → **Book spraying**: the form opens on the first
   date with a free slot; pick a slot and the field → Request. Point out that
   a mitra books on behalf of farmers without smartphones.
3. **Regional admin** (4 min). Bookings inbox → the new request → **Confirm
   booking** → choose a pilot and drone → **Assign**. The database refuses
   a pilot or drone that is already busy in that slot. Show the field map
   and the pilots and drones pages.
4. **Pilot** (3 min). My jobs → Today: call the farmer, open the field in
   maps, **Start job**, enter actual acres → **Mark job complete**.
5. **Regional or organization admin** (2 min). Open the completed booking
   → **Verify job**. The history lists who did each step and when.
6. **White label** (2 min). Open the Smart Crop Doctor site: same product,
   their name, logo and colours, their own data.

## Questions to expect

- **"Can farmers sign in with their phone?"** Phone OTP sign-in is the next
  planned step; the demo uses email accounts.
- **"Is the crop health a diagnosis?"** No. It shows how green and well
  watered a field looks from satellite images, with the scan date.
- **"Can we have our own brand and web address?"** Yes: one organization
  per company, with its own name, logo, colours and web address.
