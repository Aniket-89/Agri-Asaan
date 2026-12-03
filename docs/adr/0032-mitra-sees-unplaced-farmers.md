# 0032. Mitras see farmers waiting for a village in their region; staff record the address

- Status: Accepted (owner direction, 2026-12-02; revised 2026-12-03)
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
- **Fields and booking (revised 2026-12-03).** The same mitra may add and
  edit those farmers' fields (boundaries and soil tests included) and book
  for them (`can_work_on_farmer`, used by the `fields_insert` and
  `fields_update` policies, `can_edit_field` and `can_book_for_farmer`). As
  the requester they can cancel that booking while it is still requested.
- **Still with region managers.** Editing the farmer (`can_manage_farmer`),
  deleting fields, placing the farmer in a village, and confirming,
  rejecting, assigning or verifying bookings are unchanged. The app shows
  field and booking forms only to those who may use them
  (`canWorkOnFarmer`).
- **Placed farmers stay village-scoped.** Once a farmer is placed in a
  village, the usual rule applies: that village's mitras see and work on
  them, other mitras of the region do not. A mitra keeps seeing bookings
  they made themselves (the requester rule).
- **Staff registration records the address.** Mitras and admins give the
  same tehsil, PIN code, village or town and address line as a farmer's own
  sign-up, plus the village they cover. The address columns become
  insertable; the existing format checks and insert policy apply.

## Alternatives considered

- **Region-wide visibility** of every farmer and booking in the region:
  rejected by the owner; a mitra's own villages remain their scope.
- **View only** (the first version of this ADR): replaced on 2026-12-03 at
  the owner's request, because mitras book on farmers' behalf.
- **Book only, without adding fields:** rejected; a farmer who signed up
  without adding a field could not be booked for.
- **Let the mitra place the farmer in their own village:** not chosen;
  placement stays with regional admins.
- **Optional address on the staff form:** rejected; the owner wanted the
  same required fields as the sign-up.

## Consequences

- Mitras see the name, phone, address and fields of unplaced farmers in
  their region, and can add fields and request sprays for them. This widens
  access within the tenant and is covered by pgTAP allow and deny tests
  (`mitra_unplaced_farmers`, `mitra_works_unplaced_farmers`).
- Two mitras covering villages in the same region can both work on the same
  unplaced farmer until a regional admin places them.
- Farmers registered by staff before this change keep no address. The
  database lets their managers add one; there is no edit form for it yet.
- AGENTS.md describes the mitra scope as "assigned village clusters"; this
  ADR adds the exception for farmers waiting for a village.
