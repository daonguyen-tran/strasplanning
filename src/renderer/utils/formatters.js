/**
 * Utility functions for formatting names and other data
 */

/**
 * Format a first name with first letter capitalized
 * @param {string} name - The first name to format
 * @returns {string} - Formatted first name (e.g., "Jean")
 */
export const formatFirstName = (name) => {
  if (!name) return "";
  return name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();
};

/**
 * Format a last name in uppercase
 * @param {string} name - The last name to format
 * @returns {string} - Formatted last name (e.g., "DUPONT")
 */
export const formatLastName = (name) => {
  if (!name) return "";
  return name.toUpperCase();
};

/**
 * Format a full name with first name capitalized and last name in uppercase
 * @param {string} firstName - The first name
 * @param {string} lastName - The last name
 * @returns {string} - Formatted full name (e.g., "Jean DUPONT")
 */
export const formatFullName = (firstName, lastName) => {
  return `${formatFirstName(firstName)} ${formatLastName(lastName)}`;
};
