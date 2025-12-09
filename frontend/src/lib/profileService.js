/**
 * Profile Completion Service
 * Validates profile completeness and required fields
 * Requirements: 3.1, 3.4, 3.5
 */

/**
 * Required fields for profile completion
 * A profile is considered complete when all these fields are present and valid
 */
const REQUIRED_FIELDS = {
  name: {
    label: 'Name',
    validate: (value) => value && typeof value === 'string' && value.trim().length > 0,
    message: 'Name is required'
  },
  emergencyContacts: {
    label: 'Emergency Contacts',
    validate: (value) => Array.isArray(value) && value.length > 0,
    message: 'At least one emergency contact is required'
  }
};

/**
 * Checks if a user profile is complete
 * @param {Object} profile - The user profile object to validate
 * @returns {{ isComplete: boolean, issues: string[] }} Completion status and list of missing field issues
 * 
 * Requirements:
 * - 3.1: Check if profile is complete before allowing booking
 * - 3.4: Return isComplete boolean and list of missing field issues
 * - 3.5: Block booking submission for incomplete profiles
 */
export function checkCompletion(profile) {
  const issues = [];

  // Handle null/undefined profile
  if (!profile || typeof profile !== 'object') {
    return {
      isComplete: false,
      issues: Object.values(REQUIRED_FIELDS).map(field => field.message)
    };
  }

  // Check each required field
  for (const [fieldName, fieldConfig] of Object.entries(REQUIRED_FIELDS)) {
    const value = profile[fieldName];
    if (!fieldConfig.validate(value)) {
      issues.push(fieldConfig.message);
    }
  }

  return {
    isComplete: issues.length === 0,
    issues
  };
}

/**
 * Gets the list of required fields for profile completion
 * @returns {string[]} Array of required field names
 */
export function getRequiredFields() {
  return Object.keys(REQUIRED_FIELDS);
}

/**
 * Gets detailed information about required fields
 * @returns {Object} Object with field names as keys and field config as values
 */
export function getRequiredFieldsInfo() {
  return { ...REQUIRED_FIELDS };
}

/**
 * Default export for convenience
 */
export const profileService = {
  checkCompletion,
  getRequiredFields,
  getRequiredFieldsInfo
};

export default profileService;
