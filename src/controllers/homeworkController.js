const HomeworkAnnouncement = require('../models/HomeworkAnnouncement');
const { validationResult } = require('express-validator');
const { sendBulkNotifications, sendHomeworkNotification } = require('../lib/notificationService');
const Student = require('../models/Student');

// Create homework/announcement
const createHomework = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { batchId, title, description, createdBy, sendNow } = req.body;

    // Validate batch exists
    const Batch = require('../models/Batch');
    const batch = await Batch.findById(batchId);
    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found',
      });
    }

    // If teacher, verify they have access to this batch
    // Teachers can access if they are the primary teacher (user_id) OR assigned in batch_teachers
    if (req.user.role === 'teacher') {
      const isPrimaryTeacher = batch.user_id === req.user.id;
      const isAssignedTeacher = batch.teachers && batch.teachers.some(teacher => teacher.id === req.user.id);
      
      if (!isPrimaryTeacher && !isAssignedTeacher) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to create homework for this batch',
        });
      }
    }

    // Use authenticated user if createdBy not provided
    const creatorId = createdBy || req.user.id;

    const homework = await HomeworkAnnouncement.create({
      batch_id: batchId,
      title,
      description,
      created_by: creatorId,
    });

    // Send WhatsApp notifications to all students in batch if sendNow is true
    let notificationResults = null;
    if (sendNow !== false) {
      try {
        // Get all students in the batch
        const students = await Student.findByBatchId(batchId);
        
        if (students.length > 0) {
          // Prepare notifications for all students
          const notifications = students
            .filter(student => student.parent_phone) // Only students with parent phone
            .map(student => ({
              phone_number: student.parent_phone,
              title: 'Homework/Notice',
              subject: title,
              message: `📚 Homework/Notice\n\n` +
                `Dear ${student.parent_name},\n\n` +
                `New homework/notice has been assigned for ${student.name}:\n\n` +
                `Title: ${title}\n` +
                `Description: ${description}\n\n` +
                `Please ensure your child completes it on time.\n\n` +
                `Thank you,\nEduMitra`,
              notification_type: 'homework',
              student_id: student.id,
              batch_id: batchId,
              metadata: {
                homework_id: homework.id,
                homework_title: title,
                homework_description: description,
                student_name: student.name,
                parent_name: student.parent_name,
              },
            }));

          if (notifications.length > 0) {
            notificationResults = await sendBulkNotifications(notifications);
            console.log(`Sent ${notificationResults.filter(r => r.success).length} homework notifications`);
          }
        }
      } catch (notificationError) {
        console.error('Error sending homework notifications:', notificationError);
        // Don't fail the request if notifications fail
      }
    }

    res.status(201).json({
      success: true,
      message: 'Homework/announcement created successfully',
      data: {
        homework,
        notifications: notificationResults ? {
          sent: notificationResults.filter(r => r.success).length,
          failed: notificationResults.filter(r => !r.success).length,
        } : null,
      },
    });
  } catch (error) {
    console.error('Create homework error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get homework by batch
const getHomeworkByBatch = async (req, res) => {
  try {
    const { batchId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const type = req.query.type || null;
    
    // Validate pagination parameters
    if (page < 1) {
      return res.status(400).json({
        success: false,
        message: 'Page must be greater than 0',
      });
    }
    if (limit < 1 || limit > 100) {
      return res.status(400).json({
        success: false,
        message: 'Limit must be between 1 and 100',
      });
    }
    
    // If teacher, verify they have access to this batch
    // Teachers can access if they are the primary teacher (user_id) OR assigned in batch_teachers
    if (req.user.role === 'teacher') {
      const Batch = require('../models/Batch');
      const batch = await Batch.findById(parseInt(batchId));
      if (!batch) {
        return res.status(404).json({
          success: false,
          message: 'Batch not found',
        });
      }
      
      const isPrimaryTeacher = batch.user_id === req.user.id;
      const isAssignedTeacher = batch.teachers && batch.teachers.some(teacher => teacher.id === req.user.id);
      
      if (!isPrimaryTeacher && !isAssignedTeacher) {
        return res.status(403).json({
          success: false,
          message: 'You do not have access to this batch',
        });
      }
    }
    
    const result = await HomeworkAnnouncement.findByBatchIdPaginated(parseInt(batchId), page, limit, type);
    const totalPages = Math.ceil(result.total / limit);

    res.status(200).json({
      success: true,
      data: {
        homework: result.homework,
        pagination: {
          page,
          limit,
          total: result.total,
          totalPages,
        },
      },
    });
  } catch (error) {
    console.error('Get homework error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get all homework/notices (for admin)
const getAllHomework = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const type = req.query.type || null;
    
    // Validate pagination parameters
    if (page < 1) {
      return res.status(400).json({
        success: false,
        message: 'Page must be greater than 0',
      });
    }
    if (limit < 1 || limit > 100) {
      return res.status(400).json({
        success: false,
        message: 'Limit must be between 1 and 100',
      });
    }
    
    const HomeworkAnnouncement = require('../models/HomeworkAnnouncement');
    const result = await HomeworkAnnouncement.getAllPaginated(page, limit, type);
    const totalPages = Math.ceil(result.total / limit);

    res.status(200).json({
      success: true,
      data: {
        homework: result.homework,
        pagination: {
          page,
          limit,
          total: result.total,
          totalPages,
        },
      },
    });
  } catch (error) {
    console.error('Get all homework error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get homework by ID
const getHomeworkById = async (req, res) => {
  try {
    const { id } = req.params;
    const homework = await HomeworkAnnouncement.findById(parseInt(id));

    if (!homework) {
      return res.status(404).json({
        success: false,
        message: 'Homework/announcement not found',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        homework,
      },
    });
  } catch (error) {
    console.error('Get homework error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Get all homework/notices for teacher
const getMyHomeworkAndNotices = async (req, res) => {
  try {
    const { type } = req.query; // 'homework', 'notice', or null for all
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    
    // Validate pagination parameters
    if (page < 1) {
      return res.status(400).json({
        success: false,
        message: 'Page must be greater than 0',
      });
    }
    if (limit < 1 || limit > 100) {
      return res.status(400).json({
        success: false,
        message: 'Limit must be between 1 and 100',
      });
    }
    
    const HomeworkAnnouncement = require('../models/HomeworkAnnouncement');
    const result = await HomeworkAnnouncement.getAllByTeacherPaginated(req.user.id, page, limit, type);

    const totalPages = Math.ceil(result.total / limit);

    res.status(200).json({
      success: true,
      data: {
        homework: result.homework,
        pagination: {
          page,
          limit,
          total: result.total,
          totalPages,
        },
      },
    });
  } catch (error) {
    console.error('Get my homework/notices error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Update homework/notice
const updateHomework = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { id } = req.params;
    
    // Validate ID parameter
    if (!id || isNaN(parseInt(id))) {
      return res.status(400).json({
        success: false,
        message: 'Invalid homework ID',
      });
    }
    
    const { title, description, batchId } = req.body;

    const HomeworkAnnouncement = require('../models/HomeworkAnnouncement');
    const homework = await HomeworkAnnouncement.findById(parseInt(id));
    
    if (!homework) {
      return res.status(404).json({
        success: false,
        message: 'Homework/notice not found',
      });
    }

    // Verify batch access for teachers
    // Teachers can access if they are the primary teacher (user_id) OR assigned in batch_teachers
    if (req.user.role === 'teacher') {
      const Batch = require('../models/Batch');
      const batch = await Batch.findById(homework.batch_id);
      if (!batch) {
        return res.status(404).json({
          success: false,
          message: 'Batch not found',
        });
      }
      
      const isPrimaryTeacher = batch.user_id === req.user.id;
      const isAssignedTeacher = batch.teachers && batch.teachers.some(teacher => teacher.id === req.user.id);
      
      if (!isPrimaryTeacher && !isAssignedTeacher) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to update this homework/notice',
        });
      }
    }

    const updateData = {};
    if (title !== undefined) updateData.title = title;
    if (description !== undefined) updateData.description = description;
    if (batchId !== undefined) updateData.batch_id = batchId;

    const updatedHomework = await HomeworkAnnouncement.update(parseInt(id), updateData);

    // Send notifications to all students in batch if homework was updated
    // This is optional - you can add a flag in the request body to control this
    if (title !== undefined || description !== undefined) {
      setImmediate(async () => {
        try {
          const students = await Student.findByBatchId(updatedHomework.batch_id);
          for (const student of students) {
            if (student.parent_phone) {
              await sendHomeworkNotification({
                student,
                title: updatedHomework.title,
                description: updatedHomework.description,
                type: updatedHomework.type || 'homework',
              });
            }
            await new Promise(resolve => setTimeout(resolve, 100));
          }
        } catch (error) {
          console.error('Error sending homework update notifications:', error);
        }
      });
    }

    res.status(200).json({
      success: true,
      message: 'Homework/notice updated successfully',
      data: {
        homework: updatedHomework,
      },
    });
  } catch (error) {
    console.error('Update homework error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

// Create general notice
const createNotice = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array(),
      });
    }

    const { batchId, title, description, sendNow, studentIds } = req.body;

    // Validate batch exists
    const Batch = require('../models/Batch');
    const batch = await Batch.findById(batchId);
    if (!batch) {
      return res.status(404).json({
        success: false,
        message: 'Batch not found',
      });
    }

    // If teacher, verify they have access to this batch
    // Teachers can access if they are the primary teacher (user_id) OR assigned in batch_teachers
    if (req.user.role === 'teacher') {
      const isPrimaryTeacher = batch.user_id === req.user.id;
      const isAssignedTeacher = batch.teachers && batch.teachers.some(teacher => teacher.id === req.user.id);
      
      if (!isPrimaryTeacher && !isAssignedTeacher) {
        return res.status(403).json({
          success: false,
          message: 'You do not have permission to create notices for this batch',
        });
      }
    }

    // Use authenticated user
    const creatorId = req.user.id;

    const HomeworkAnnouncement = require('../models/HomeworkAnnouncement');
    const notice = await HomeworkAnnouncement.create({
      batch_id: batchId,
      title,
      description,
      created_by: creatorId,
      type: 'notice',
    });

    // Send WhatsApp notifications to students if sendNow is true
    let notificationResults = null;
    if (sendNow !== false) {
      try {
        // Get students - either all in batch or selected ones
        let students;
        if (studentIds && Array.isArray(studentIds) && studentIds.length > 0) {
          // Get only selected students
          const allBatchStudents = await Student.findByBatchId(batchId);
          students = allBatchStudents.filter(student => 
            studentIds.includes(parseInt(student.id))
          );
        } else {
          // Get all students in the batch
          students = await Student.findByBatchId(batchId);
        }
        
        if (students.length > 0) {
          // Prepare notifications for selected students
          const notifications = students
            .filter(student => student.parent_phone) // Only students with parent phone
            .map(student => ({
              phone_number: student.parent_phone,
              title: 'Notice',
              subject: title,
              message: `📚 Notice\n\n` +
                `Dear ${student.parent_name},\n\n` +
                `New notice has been assigned for ${student.name}:\n\n` +
                `Title: ${title}\n` +
                `Description: ${description}\n\n` +
                `Thank you,\nEduMitra`,
              notification_type: 'notice',
              student_id: student.id,
              batch_id: batchId,
              metadata: {
                notice_id: notice.id,
                notice_title: title,
                notice_description: description,
                student_name: student.name,
                parent_name: student.parent_name,
              },
            }));

          if (notifications.length > 0) {
            notificationResults = await sendBulkNotifications(notifications);
            console.log(`Sent ${notificationResults.filter(r => r.success).length} notice notifications`);
          }
        }
      } catch (notificationError) {
        console.error('Error sending notice notifications:', notificationError);
        // Don't fail the request if notifications fail
      }
    }

    res.status(201).json({
      success: true,
      message: 'Notice created successfully',
      data: {
        notice,
        notifications: notificationResults ? {
          sent: notificationResults.filter(r => r.success).length,
          failed: notificationResults.filter(r => !r.success).length,
        } : null,
      },
    });
  } catch (error) {
    console.error('Create notice error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

module.exports = {
  createHomework,
  createNotice,
  getAllHomework,
  getHomeworkByBatch,
  getHomeworkById,
  getMyHomeworkAndNotices,
  updateHomework,
};

