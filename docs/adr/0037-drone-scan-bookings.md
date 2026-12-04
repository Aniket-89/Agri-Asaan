# 0037. Drone scan bookings

- Status: Accepted
- Date: 2026-12-04

## Context

Farmers need to request a pilot-operated multispectral drone survey of a field,
separate from the existing on-demand spraying request. The project already has
a transactional booking, slot, assignment, status, and pilot-job workflow.
Creating a parallel domain would duplicate authorization, RLS, status history,
and conflict prevention.

## Decision

- Model the service as `service_type` on `public.bookings`, with values `spray`
  and `drone_scan`. Existing bookings default to `spray`.
- Reuse the existing booking RPC, statuses, booking lines, slots, assignments,
  pilot job list, and append-only status history.
- Add `p_service_type` to `create_booking`. Keep a legacy six-argument RPC
  wrapper that creates a `spray` booking for existing clients and tests.
- For `drone_scan`, the RPC requires at least one field boundary and prevents
  another open drone-scan booking for the same field. Spray and scan bookings
  may remain distinct open requests for the same field.
- Show separate "Book a spray" and "Book a drone scan" actions on the farmer
  homepage only when `drone_spraying` or `drone_scan` is enabled for that
  organization, respectively. These switches are independent of
  `crop_monitoring`, which controls satellite health presentation. The booking page uses the same
  date, slot, field, notes, and retry behavior for both services.
- Authorized Mitras and staff receive the same scan booking form on their
  farmer workflow. The pilot and regional-admin assignment workflow remains
  shared.

## Alternatives

- A separate `scan_bookings` table and status machine: rejected. It would
  duplicate transaction, RLS, history, and assignment rules without a current
  independent deployment or scaling need.
- One spray-style booking with unstructured notes: rejected. The database needs
  a first-class service value for filtering, conflict rules, capacity, and UI
  semantics.
- Booking any field without a boundary: rejected. A boundary is the minimum
  operational area a multispectral pilot needs for an MVP field scan.

## Consequences

- One migration adds the enum and column and replaces the create RPC while
  preserving an explicit spray wrapper. A second migration adds
  `drone_spraying` and `drone_scan` organization feature rows with `false`
  as the default.
- Existing spray slot capacity is shared between spray and scan requests.
  Separate operational capacity is a later configuration decision.
- This ADR does not add survey storage or farmer-visible stored scan reports.
  It creates the operational request and assignment flow; stored survey delivery
  remains out of scope until its own ADR and data model are approved.
