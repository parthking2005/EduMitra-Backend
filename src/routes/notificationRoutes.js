const express = require('express');
const router = express.Router();
const { runDueFeeChecker, sendFeeSummary } = require('../lib/reminderService');
const notificationController = require('../controllers/notificationController');
const { authenticate, authorize } = require('../middleware/auth');

// Manual trigger for fee reminders (for testing)
router.post(
  '/trigger',
  authenticate,
  authorize('admin', 'owner'),
  async (req, res) => {
    try {
      const result = await runDueFeeChecker();
      res.status(200).json({
        success: true,
        message: 'Fee reminder checker executed',
        data: result,
      });
    } catch (error) {
      console.error('Trigger fee reminder error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  }
);

// Send fee summary to parent
router.post(
  '/fee-summary/:studentId',
  authenticate,
  authorize('admin', 'owner', 'teacher'),
  async (req, res) => {
    try {
      const { studentId } = req.params;
      const result = await sendFeeSummary(parseInt(studentId));

      if (result.success) {
        res.status(200).json({
          success: true,
          message: 'Fee summary sent successfully',
          data: {
            messageId: result.messageId,
          },
        });
      } else {
        res.status(400).json({
          success: false,
          message: result.error || 'Failed to send fee summary',
        });
      }
    } catch (error) {
      console.error('Send fee summary error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }
  }
);

// Get all notifications (for admin)
router.get(
  '/',
  authenticate,
  authorize('admin', 'owner'),
  notificationController.getAllNotifications
);

// Get notifications by student ID (must come before /:id)
router.get(
  '/student/:studentId',
  authenticate,
  authorize('admin', 'owner'),
  notificationController.getNotificationsByStudent
);

// Get notifications by batch ID (must come before /:id)
router.get(
  '/batch/:batchId',
  authenticate,
  authorize('admin', 'owner'),
  notificationController.getNotificationsByBatch
);

// Get notification by ID (must come last)
router.get(
  '/:id',
  authenticate,
  authorize('admin', 'owner'),
  notificationController.getNotificationById
);

module.exports = router;

