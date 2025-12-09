/**
 * Authentication Routes
 * Handles OTP request and verification endpoints
 */
const express = require('express');
const Joi = require('joi');
const router = express.Router();

const { validate, schemas } = require('../middleware/validate');
const { generateOTP, verifyOTP } = require('../services/otpService');
const { generateToken, getRoutingDestination } = require('../services/tokenService');
const { findUserByIdentifier, createUser } = require('../services/userService');
const { authenticateStaff } = require('../services/staffService');
const { getInstance: getTwilioService } = require('../services/twilioService');

// Validation schemas
const requestOTPSchema = Joi.object({
  identifier: Joi.alternatives()
    .try(
      schemas.phone,
      schemas.email
    )
    .required()
    .messages({
      'alternatives.match': 'Please provide a valid phone number or email address'
    }),
  type: Joi.string()
    .valid('phone', 'email')
    .required()
    .messages({
      'any.only': 'Type must be either phone or email'
    })
});

const verifyOTPSchema = Joi.object({
  identifier: Joi.alternatives()
    .try(
      schemas.phone,
      schemas.email
    )
    .required()
    .messages({
      'alternatives.match': 'Please provide a valid phone number or email address'
    }),
  type: Joi.string()
    .valid('phone', 'email')
    .required()
    .messages({
      'any.only': 'Type must be either phone or email'
    }),
  otp: schemas.otp.required(),
  mode: Joi.string()
    .valid('passenger', 'driver')
    .optional()
    .default('passenger')
});

const staffLoginSchema = Joi.object({
  email: schemas.email.required(),
  password: Joi.string().required()
});


/**
 * POST /api/auth/request-otp
 * Request OTP for phone or email authentication
 * Requirements: 2.1, 2.2
 */
router.post('/request-otp', validate(requestOTPSchema), async (req, res, next) => {
  try {
    const { identifier, type } = req.body;
    
    // Generate and store OTP
    const { otp, expiresAt } = await generateOTP(identifier, type);
    
    // Send OTP via SMS for phone type
    let smsSent = false;
    let smsError = null;
    
    if (type === 'phone') {
      try {
        const twilioService = getTwilioService();
        const messageBody = `${otp} is your HushRyd verification code. Valid for 5 minutes. Do not share this code with anyone.`;
        
        await twilioService.send(identifier, { body: messageBody });
        smsSent = true;
        console.log(`[OTP] SMS sent successfully to ${identifier}`);
      } catch (error) {
        smsError = error.message;
        console.error(`[OTP] Failed to send SMS to ${identifier}:`, error.message);
      }
    }
    
    // Log OTP in development for debugging
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[DEV] ========================================`);
      console.log(`[DEV] OTP for ${identifier}: ${otp}`);
      console.log(`[DEV] Or use demo OTP: 123456 (bypasses verification)`);
      console.log(`[DEV] ========================================`);
    }
    
    // Build response
    const response = {
      success: true,
      message: smsSent ? `OTP sent to your ${type}` : `OTP generated for your ${type}`,
      expiresAt: expiresAt.toISOString()
    };
    
    // Include OTP in response for development/testing (NOT for production!)
    if (process.env.NODE_ENV !== 'production') {
      response.devOtp = otp;
      response.devMessage = 'OTP included for testing only - will not be sent in production';
      if (smsError) {
        response.smsError = smsError;
      }
    }
    
    res.json(response);
  } catch (error) {
    next(error);
  }
});

// Demo OTP for development/testing - allows bypass with "123456"
// Can be enabled in production by setting ENABLE_DEMO_OTP=true
const DEMO_OTP = '123456';
const DEMO_OTP_ENABLED = process.env.NODE_ENV !== 'production' || process.env.ENABLE_DEMO_OTP === 'true';

/**
 * POST /api/auth/verify-otp
 * Verify OTP and authenticate user
 * Requirements: 2.3, 2.4, 2.5, 2.6, 2.7
 */
router.post('/verify-otp', validate(verifyOTPSchema), async (req, res, next) => {
  try {
    const { identifier, type, otp, mode } = req.body;
    
    // Allow demo OTP "123456" to bypass verification (for testing)
    let verifyResult;
    if (DEMO_OTP_ENABLED && otp === DEMO_OTP) {
      console.log(`[DEMO] Demo OTP used for ${identifier} - bypassing verification`);
      verifyResult = { success: true };
    } else {
      // Verify OTP normally
      verifyResult = await verifyOTP(identifier, type, otp);
    }
    
    if (!verifyResult.success) {
      return res.status(401).json({
        success: false,
        error: verifyResult.error,
        errorCode: verifyResult.errorCode
      });
    }
    
    // Find or create user
    let user = await findUserByIdentifier(identifier);
    let isNewUser = false;
    
    if (!user) {
      // Create new user with role based on mode
      const userData = type === 'phone' 
        ? { phone: identifier }
        : { email: identifier };
      
      // Set role based on login mode
      if (mode === 'driver') {
        userData.role = 'driver';
      }
      
      user = await createUser(userData);
      isNewUser = true;
    } else if (mode === 'driver' && user.role === 'passenger') {
      // Existing passenger wants to become a driver - update role
      user.role = 'driver';
      await user.save();
    }
    
    // Generate JWT token
    const { token, expiresIn } = generateToken(user, isNewUser);
    
    // Determine routing destination based on role and new user status
    let redirectTo;
    if (isNewUser) {
      redirectTo = '/profile/setup';
    } else if (user.role === 'driver') {
      redirectTo = '/driver/dashboard';
    } else if (user.role === 'admin' || user.role === 'operations' || user.role === 'super_admin') {
      redirectTo = '/admin';
    } else {
      redirectTo = '/search';
    }
    
    res.json({
      success: true,
      token,
      expiresIn,
      user: {
        id: user._id,
        phone: user.phone,
        email: user.email,
        name: user.name,
        role: user.role
      },
      isNewUser,
      redirectTo
    });
  } catch (error) {
    next(error);
  }
});

/**
 * POST /api/auth/staff-login
 * Staff login with email/password authentication
 * 
 * Requirements: 6.1, 6.2, 6.3, 6.4
 * - Validates credentials against bcrypt hash
 * - Includes role and permissions in JWT payload
 * - Checks isActive status before allowing login
 * - Returns same generic error for wrong email or password
 */
router.post('/staff-login', validate(staffLoginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    // Authenticate staff member
    const { staff } = await authenticateStaff(email, password);
    
    // Generate JWT token with role and permissions (Requirements 6.4)
    const { token, expiresIn } = generateToken(staff, false);
    
    // Determine redirect based on role
    let redirectTo = '/admin';
    if (staff.role === 'operations') {
      redirectTo = '/admin/documents';
    } else if (staff.role === 'customer_support') {
      redirectTo = '/admin/support';
    } else if (staff.role === 'finance') {
      redirectTo = '/admin/payments';
    } else if (staff.role === 'super_admin') {
      redirectTo = '/admin/super';
    }
    
    res.json({
      success: true,
      token,
      expiresIn,
      user: {
        id: staff._id,
        email: staff.email,
        name: staff.name,
        role: staff.role,
        permissions: staff.permissions
      },
      isNewUser: false,
      redirectTo
    });
  } catch (error) {
    // Handle specific error codes
    if (error.code === 'INVALID_CREDENTIALS') {
      return res.status(401).json({
        success: false,
        error: error.message,
        code: error.code
      });
    }
    
    if (error.code === 'ACCOUNT_DEACTIVATED') {
      return res.status(403).json({
        success: false,
        error: error.message,
        code: error.code
      });
    }
    
    next(error);
  }
});

/**
 * POST /api/auth/admin-login
 * Legacy admin login endpoint - redirects to staff-login
 * @deprecated Use /api/auth/staff-login instead
 */
router.post('/admin-login', validate(staffLoginSchema), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    
    // Authenticate staff member using the same logic
    const { staff } = await authenticateStaff(email, password);
    
    // Generate JWT token with role and permissions
    const { token, expiresIn } = generateToken(staff, false);
    
    // Determine redirect based on role
    let redirectTo = '/admin';
    if (staff.role === 'operations') {
      redirectTo = '/admin/documents';
    } else if (staff.role === 'customer_support') {
      redirectTo = '/admin/support';
    } else if (staff.role === 'finance') {
      redirectTo = '/admin/payments';
    } else if (staff.role === 'super_admin') {
      redirectTo = '/admin/super';
    }
    
    res.json({
      success: true,
      token,
      expiresIn,
      user: {
        id: staff._id,
        email: staff.email,
        name: staff.name,
        role: staff.role,
        permissions: staff.permissions
      },
      isNewUser: false,
      redirectTo
    });
  } catch (error) {
    // Handle specific error codes
    if (error.code === 'INVALID_CREDENTIALS') {
      return res.status(401).json({
        success: false,
        error: error.message,
        code: error.code
      });
    }
    
    if (error.code === 'ACCOUNT_DEACTIVATED') {
      return res.status(403).json({
        success: false,
        error: error.message,
        code: error.code
      });
    }
    
    next(error);
  }
});

module.exports = router;
