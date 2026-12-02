# 0032. Mitras see farmers waiting for a village in their region; staff record the address

- Status: Accepted (owner direction, 2026-12-02)
- Date: 2026-12-02
- Amends: ADR 0021 (visibility of farmers with no village; staff registration)

## Context

Farmers who sign up themselves give an address, and often no village
(ADR 0021). They get a region from their tehsil or PIN code and can book
at once. Until a regional admin places them in a village, only region
managers saw them and their bookings. Mitras of the region never learned
that a farmer near them had booked a spray.

At the same time the form mitras and admins use to register a farmer still
asked only for name, phone and village. Farmers registered that way had no
address, unlike every self-registered farmer.

The owner asked that mitras see bookings made by farmers in their area, and
that the staff registration form match the farmer's own sign-up.

## Decision

- **Visibility (view only).** A mitra with at least one assigned village in
  a region may view farmers of that region who have **no village yet**,
  their fields, and their bookings that have no village
  (`is_mitra_in_region`, used by `can_view_farmer`, `can_view_booking` and
  the `farmers_select` policy).
- **No new powers.** `can_manage_farmer`, field writes, `create_booking`,
  `set_booking_status` and assignment are unchanged: only region managers
  manage these farmers and act on these bookings. The app hides edit,
  booking and boundary controls for read-only viewers (`canManageFarmer`).
- **Placed farmers stay village-scoped.** Once a farmer is placed in a
  village, the usual rule applies: that village's mitras see them, other
  mitras of the region do not.
- **Staff registration records the address.** Mitras and admins give the
  same tehsil, PIN code, village or town and address line as a farmer's own
  sign-up, plus the village they cover. The address columns become
  insertable; the existing format checks and insert policy apply.

## Alternatives considered

- **Region-wide visibility** of every farmer and booking in the region:
  rejected by the owner; a mitra's own villages remain their scope.
- **Mitras may act** (cancel, book) on these bookings: rejected; view only
  keeps the decision with region managers.
- **Optional address on the staff form:** rejected; the owner wanted the
  same required fields as the sign-up.

## Consequences

- Mitras see the name, phone, address and fields of unplaced farmers in
  their region. This widens access to personal data within the tenant and
  is covered by pgTAP allow and deny tests (`mitra_unplaced_farmers`).
- Farmers registered by staff before this change keep no address. The
  database lets their managers add one; there is no edit form for it yet.
- AGENTS.md describes the mitra scope as "assigned village clusters"; this
  ADR adds the read-only exception for farmers waiting for a village.
