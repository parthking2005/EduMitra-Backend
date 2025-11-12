/**
 * Indian School Standards and Subjects
 * Based on CBSE/State Board curriculum for Classes 1-12
 * For Classes 11-12, currently showing Commerce stream subjects
 * Can be extended later for Science and Arts streams
 */

const STANDARDS = [
  'Class 1',
  'Class 2',
  'Class 3',
  'Class 4',
  'Class 5',
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
];

// Common subjects for Classes 1-5 (Primary)
const PRIMARY_SUBJECTS = [
  'English',
  'Mathematics',
  'Environmental Studies (EVS)',
  'Hindi',
  'General Knowledge',
  'Art & Craft',
  'Physical Education',
  'Computer Science',
];

// Common subjects for Classes 6-8 (Middle School)
const MIDDLE_SCHOOL_SUBJECTS = [
  'English',
  'Mathematics',
  'Science',
  'Social Studies',
  'Hindi',
  'Sanskrit',
  'Computer Science',
  'Art Education',
  'Physical Education',
  'Music',
];

// Common subjects for Classes 9-10 (Secondary)
const SECONDARY_SUBJECTS = [
  'English',
  'Mathematics',
  'Science',
  'Social Studies',
  'Hindi',
  'Sanskrit',
  'Computer Science',
  'Physical Education',
  'Art Education',
  'Music',
];

// Commerce stream subjects for Classes 11-12
const COMMERCE_STREAM_SUBJECTS = [
  'English',
  'Accountancy',
  'Business Studies',
  'Economics',
  'Mathematics',
  'Entrepreneurship',
  'Informatics Practices',
  'Physical Education',
  'Applied Mathematics',
  'Computer Science',
];

// Map standards to their subjects
const STANDARD_SUBJECTS_MAP = {
  'Class 1': PRIMARY_SUBJECTS,
  'Class 2': PRIMARY_SUBJECTS,
  'Class 3': PRIMARY_SUBJECTS,
  'Class 4': PRIMARY_SUBJECTS,
  'Class 5': PRIMARY_SUBJECTS,
  'Class 6': MIDDLE_SCHOOL_SUBJECTS,
  'Class 7': MIDDLE_SCHOOL_SUBJECTS,
  'Class 8': MIDDLE_SCHOOL_SUBJECTS,
  'Class 9': SECONDARY_SUBJECTS,
  'Class 10': SECONDARY_SUBJECTS,
  'Class 11': COMMERCE_STREAM_SUBJECTS,
  'Class 12': COMMERCE_STREAM_SUBJECTS,
};

/**
 * Get all available standards
 * @returns {string[]} Array of standard names
 */
const getStandards = () => {
  return STANDARDS;
};

/**
 * Get subjects for a specific standard
 * @param {string} standard - The standard name (e.g., 'Class 1', 'Class 11')
 * @returns {string[]|null} Array of subjects for that standard, or null if standard doesn't exist
 */
const getSubjectsByStandard = (standard) => {
  if (!standard) {
    return null;
  }

  // Normalize the standard name (handle variations like 'Class 1', 'class 1', '1', etc.)
  const normalizedStandard = standard.trim();
  
  // Check if it's a direct match
  if (STANDARD_SUBJECTS_MAP[normalizedStandard]) {
    return STANDARD_SUBJECTS_MAP[normalizedStandard];
  }

  // Handle numeric input (e.g., '1' -> 'Class 1')
  const numericMatch = normalizedStandard.match(/^(\d+)$/);
  if (numericMatch) {
    const classNum = parseInt(numericMatch[1]);
    if (classNum >= 1 && classNum <= 12) {
      const standardKey = `Class ${classNum}`;
      return STANDARD_SUBJECTS_MAP[standardKey] || null;
    }
  }

  // Handle variations like 'Grade 1', 'Std 1', etc.
  const gradeMatch = normalizedStandard.match(/(?:grade|std|standard|class)\s*(\d+)/i);
  if (gradeMatch) {
    const classNum = parseInt(gradeMatch[1]);
    if (classNum >= 1 && classNum <= 12) {
      const standardKey = `Class ${classNum}`;
      return STANDARD_SUBJECTS_MAP[standardKey] || null;
    }
  }

  return null;
};

/**
 * Check if a standard exists
 * @param {string} standard - The standard name
 * @returns {boolean} True if standard exists
 */
const isValidStandard = (standard) => {
  return getSubjectsByStandard(standard) !== null;
};

module.exports = {
  STANDARDS,
  STANDARD_SUBJECTS_MAP,
  getStandards,
  getSubjectsByStandard,
  isValidStandard,
  // Export subject arrays for potential future use
  PRIMARY_SUBJECTS,
  MIDDLE_SCHOOL_SUBJECTS,
  SECONDARY_SUBJECTS,
  COMMERCE_STREAM_SUBJECTS,
};

