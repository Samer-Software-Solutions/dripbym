// People sign in to the admin panel with a username. Supabase accounts need an email address, so the
// username "sam" belongs to the account "sam@dripbym.qa". No mail is ever sent to these addresses.
// Passwords are only stored in Supabase: anything in this code can be read by every visitor.
const ACCOUNT_DOMAIN = '@dripbym.qa'

/** The account address for a username, or null when it can't be a username (an email address, spaces…). */
export function accountEmail(username: string): string | null {
  const name = username.trim().toLowerCase()
  return /^[a-z0-9._-]+$/.test(name) ? name + ACCOUNT_DOMAIN : null
}

/** What to show for a signed-in account: the username, or the full address for any other account. */
export const accountName = (email: string | undefined) =>
  email?.endsWith(ACCOUNT_DOMAIN) ? email.slice(0, -ACCOUNT_DOMAIN.length) : (email ?? '')
