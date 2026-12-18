# Project memory

## Product intent & audience

- Creator booking platform ("Creators.app"): a single creator's public profile where fans book calls — no fan accounts or fan registration.
- Two experiences: public visitor flow (landing → profile → availability → duration → booking form → confirmation) and creator dashboard (behind auth).
- Booking form fields: Full Name, Email, Phone Number, Date, Available Time, Call Duration, optional Booking Purpose.
- Post-login profile setup step ("Complete your profile") gates entry to the dashboard for both email and mobile login.

## Brand personality & voice

- Minimal, modern, premium; black-and-white theme maintained throughout.

## Visual design & UX direction

- Framework: Vite + React with Tailwind, lucide-react icons, `@/` path alias.
- Auth is a centered white card popup: soft blurred backdrop, rounded corners, subtle shadow, checkerboard circular avatar placeholder, compact email/mobile method switch aligned right, disabled-style Continue button until input valid, full-width stacked Google and Apple buttons, Sign In / Sign Up toggle below the form.
- Email path branches after Continue by account status: new users → "Create a password"; existing users → "Enter your password" (email summary with Edit, eye toggle, Forgot password? link).
- Forgot password flow: "Reset your password" → Send Reset Link → "Check your inbox" with Back to Log In and Resend.
- Mobile sign-in → six OTP boxes (auto-advance, paste-all, Verify, Resend with 30s countdown).
- Profile setup (post-login): First Name, Last Name, Username with profile URL preview, circular image upload → crop screen (drag repositioning, zoom slider, circular crop guide, Cancel / Save Photo).
- Dashboard sidebar (from a reference screenshot): grouped Overview, Main, More sections; per-entry icons; selected-row highlight; notification badge; bottom creator profile card; responsive mobile behavior. Pages: Dashboard, My Profile, Availability, Bookings, Calendar, Pricing, Earnings, Settings, Logout.
- Availability page follows a reference screenshot: two-column layout with weekly hours per day, timezone control, save controls, plus Unavailable Days and Booking Rules cards.
- Copy-hours dialog: copy one day's hours to multiple selected days.
- Unavailable-days dialog: calendar-based date-range selection with booked-call conflict warnings; list supports adding/removing ranges.

## Decisions, constraints & rationale

- One role: creator is the sole dashboard user; visitors stay anonymous.
- Passwords stored hashed; never store or display actual credentials/tokens in memory or code comments.
- Google/Apple sign-in buttons are UI placeholders only.
- Email password recovery is visual demo only; demo mode accepts any OTP until real delivery is integrated.
- Profile image upload: JPG/JPEG/PNG/WEBP, 5 MB max with visible error, preview + crop before save.
- Data (availability, bookings, pricing, earnings, settings, profile) persists via Supabase; slot visibility excludes booked times, blocked dates, buffer windows, past hours. A Supabase connection failure was observed in preview and may block live data until connected.
- Availability data model: weekly days with multiple time slots, blocked/unavailable date ranges, call durations, buffer time, timezone. New availability UI was built to preserve existing Supabase data.
- Unavailable date ranges persist to Supabase and reflect in the dashboard sidebar card; the dialog's optional note field is visual only and not stored.
- Booking lifecycle: creator can accept/reject, reschedule, cancel, mark completed.
- Sidebar entries Messages, DM Automation, and Learn & Earn (from the reference) have no dedicated pages; they route to the nearest existing dashboard area.

## Open questions & assumptions

- Assumed single creator (no multi-tenant support yet).
- Google/Apple OAuth and payment processing for earnings not yet integrated.
- New-vs-existing email detection is demo-level; account distinction once Supabase auth is wired needs confirmation.
- Timezone handling relies on creator-configured timezone; visitor timezone conversion not confirmed.
- Whether profile setup is skippable or mandatory on every login (vs only first-time) not specified.
- Whether Messages, DM Automation, and Learn & Earn need real pages or should be removed from the sidebar.
- Whether the unavailable-days note field should be persisted.