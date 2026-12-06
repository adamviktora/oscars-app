export const REGISTRATION_OPEN = true; // Set to false to disable new user registrations
export const CANDIDATE_VOTING_ENABLED = false; // Set to true to show candidate voting on the home page
export const SEASON_SURVEY_REQUIRED_FROM_YEAR = 2027;

export const ORDERING_PAGE_LABEL = 'Seřadit TOP filmy';

// Admin emails - only these users can access admin pages
export const ADMIN_EMAILS = [
  'dr.sz@email.cz',
  'viktora.adam@gmail.com',
  'robinzon@skaut.cz',
];

export function isAdmin(email?: string): boolean {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email);
}
