/*
# Add creator username for profile setup

1. Modified Tables
- `creator_profile`
- Adds `username` (text, default empty string) so the creator can choose the
  public username shown below the profile form and used as their profile slug.

2. Security
- The existing RLS policies on `creator_profile` remain unchanged.
- The existing anon and authenticated SELECT/UPDATE grants already cover this
  additional profile field.

3. Important Notes
- The change is additive and preserves all existing profile data.
- The default keeps existing creator profiles readable until a username is
  selected in the new profile setup screen.
*/

ALTER TABLE creator_profile
ADD COLUMN IF NOT EXISTS username text NOT NULL DEFAULT '';
