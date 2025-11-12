const {
  getStandards,
  getSubjectsByStandard,
  isValidStandard,
} = require('../constants/standards');

/**
 * Get all available standards
 * GET /api/standards
 */
const getAllStandards = async (req, res) => {
  try {
    const standards = getStandards();

    res.status(200).json({
      success: true,
      data: {
        standards,
        count: standards.length,
      },
    });
  } catch (error) {
    console.error('Get standards error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Get subjects for a specific standard
 * GET /api/subjects/:standard
 */
const getSubjects = async (req, res) => {
  try {
    const { standard } = req.params;

    if (!standard) {
      return res.status(400).json({
        success: false,
        message: 'Standard parameter is required',
      });
    }

    const subjects = getSubjectsByStandard(standard);

    if (subjects === null) {
      return res.status(404).json({
        success: false,
        message: `Standard "${standard}" not found. Available standards are: Class 1-12`,
      });
    }

    res.status(200).json({
      success: true,
      data: {
        standard,
        subjects,
        count: subjects.length,
      },
    });
  } catch (error) {
    console.error('Get subjects error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

module.exports = {
  getAllStandards,
  getSubjects,
};

