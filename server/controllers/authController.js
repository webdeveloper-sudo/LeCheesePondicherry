const bcrypt = require("bcryptjs");
const User = require("../models/User");
const OTP = require("../models/OTP");
const { generateToken } = require("../utils/generateToken");
const { sendOTPEmail, sendWelcomeEmail } = require("../utils/emailService");
const { OAuth2Client } = require("google-auth-library");
const { normalizeMobile, isValidMobile } = require("../utils/phone");


/**
 * @desc    Send OTP to email for signup
 * @route   POST /api/auth/send-otp
 * @access  Public
 */
const sendOTP = async (req, res) => {
  try {
    const { email, purpose = "signup" } = req.body;

    // Check if email already exists for signup
    if (purpose === "signup") {
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (existingUser && existingUser.hashedPassword) {
        return res.status(400).json({
          success: false,
          message:
            "An account with this email already exists. Please login instead.",
        });
      }
    }

    // For password reset, check if user exists
    if (purpose === "reset-password") {
      const existingUser = await User.findOne({ email: email.toLowerCase() });
      if (!existingUser) {
        return res.status(404).json({
          success: false,
          message: "No account found with this email address.",
        });
      }
    }

    // Delete any existing unused OTPs for this email and purpose
    await OTP.deleteMany({
      email: email.toLowerCase(),
      purpose,
      isUsed: false,
    });

    // Generate new OTP
    const otp = OTP.generateOTP(6);

    // Save OTP to database
    await OTP.create({
      email: email.toLowerCase(),
      otp,
      purpose,
      expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
    });

    // Send OTP via email
    const emailSent = await sendOTPEmail(email, otp, purpose);

    if (!emailSent) {
      // Clean up the OTP we just saved — can't use it without the email
      await OTP.deleteMany({ email: email.toLowerCase(), purpose, isUsed: false });
      return res.status(500).json({
        success: false,
        message:
          "Failed to send OTP email. Please try again later or contact support.",
      });
    }

    res.status(200).json({
      success: true,
      message: `OTP sent successfully to ${email}`,
    });
  } catch (error) {
    console.error("Send OTP error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to send OTP. Please try again.",
    });
  }
};

/**
 * @desc    Verify OTP
 * @route   POST /api/auth/verify-otp
 * @access  Public
 */
const verifyOTP = async (req, res) => {
  try {
    const { email, otp, purpose = "signup" } = req.body;

    // Find the OTP record
    const otpRecord = await OTP.findOne({
      email: email.toLowerCase(),
      purpose,
      isUsed: false,
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return res.status(400).json({
        success: false,
        message: "OTP not found or already used. Please request a new OTP.",
      });
    }

    // Check if OTP is still valid
    if (!otpRecord.isValid()) {
      return res.status(400).json({
        success: false,
        message:
          "OTP has expired or too many attempts. Please request a new OTP.",
      });
    }

    // Verify OTP
    if (otpRecord.otp !== otp) {
      // Increment attempts
      otpRecord.attempts += 1;
      await otpRecord.save();

      return res.status(400).json({
        success: false,
        message: "Invalid OTP. Please try again.",
        attemptsRemaining: 5 - otpRecord.attempts,
      });
    }

    // Mark OTP as used
    otpRecord.isUsed = true;
    await otpRecord.save();

    // Generate a temporary token for setting password (valid for 15 minutes)
    const tempToken = generateToken(
      { email: email.toLowerCase(), purpose, verified: true },
      "15m",
    );

    res.status(200).json({
      success: true,
      message: "OTP verified successfully",
      tempToken,
    });
  } catch (error) {
    console.error("Verify OTP error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to verify OTP. Please try again.",
    });
  }
};

/**
 * @desc    Set password after OTP verification
 * @route   POST /api/auth/set-password
 * @access  Public (with temp token)
 */
const setPassword = async (req, res) => {
  try {
    const { email, password, tempToken, guestCart, guestWishlist, mobile } =
      req.body;

    // Verify temp token
    const jwt = require("jsonwebtoken");
    let decoded;
    try {
      decoded = jwt.verify(tempToken, process.env.JWT_SECRET);
    } catch (error) {
      return res.status(401).json({
        success: false,
        message: "Session expired. Please verify your email again.",
      });
    }

    if (decoded.email !== email.toLowerCase() || !decoded.verified) {
      return res.status(401).json({
        success: false,
        message: "Invalid session. Please verify your email again.",
      });
    }

    // Hash password
    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create or update user
    let user = await User.findOne({ email: email.toLowerCase() });

    if (user) {
      // Update existing user (for password reset)
      user.hashedPassword = hashedPassword;
      user.isEmailVerified = true;
    } else {
      // A mobile number is mandatory when creating an account with email
      if (!isValidMobile(mobile)) {
        return res.status(400).json({
          success: false,
          message: "A valid mobile number is required to create an account",
        });
      }
      user = new User({
        email: email.toLowerCase(),
        hashedPassword,
        isEmailVerified: true,
        cart: [],
        wishlist: [],
      });
    }

    if (isValidMobile(mobile) && (decoded.purpose !== "reset-password" || !user.mobile)) {
      user.mobile = normalizeMobile(mobile);
    }

    // Merge guest cart items
    if (guestCart && Array.isArray(guestCart)) {
      for (const guestItem of guestCart) {
        const existingItem = user.cart.find(
          (item) => item.productId === guestItem.productId && item.weight === guestItem.weight
        );
        if (existingItem) {
          existingItem.quantity += guestItem.quantity;
        } else {
          user.cart.push({
            productId: guestItem.productId,
            quantity: guestItem.quantity,
            weight: guestItem.weight || "200g",
            price: guestItem.price || 0,
            addedAt: new Date(),
          });
        }
      }
    }

    // Merge guest wishlist items
    if (guestWishlist && Array.isArray(guestWishlist)) {
      for (const guestId of guestWishlist) {
        const exists = user.wishlist.some((item) => item.productId === guestId);
        if (!exists) {
          user.wishlist.push({
            productId: guestId,
            addedAt: new Date(),
          });
        }
      }
    }

    await user.save();

    // Generate auth token
    const token = generateToken({
      id: user._id,
      email: user.email,
      role: user.role,
    });

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        cartItemCount: user.getCartItemCount(),
        wishlistCount: user.wishlist?.length || 0,
        wishlistIds: user.wishlist?.map((item) => item.productId) || [],
        preferences: user.preferences || [],
      },
    });
  } catch (error) {
    console.error("Set password error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to set password. Please try again.",
    });
  }
};

/**
 * @desc    Complete user profile after signup
 * @route   POST /api/auth/complete-profile
 * @access  Private
 */
const completeProfile = async (req, res) => {
  try {
    const { name, mobile, address, pincode, city, state, countryCode } =
      req.body;
    const userId = req.user._id;

    if (!mobile || !/^\d{7,15}$/.test(String(mobile))) {
      return res.status(400).json({
        success: false,
        message: "A valid mobile number is required",
      });
    }

    const updateData = {};
    if (name) updateData.name = name;
    if (mobile) updateData.mobile = mobile;
    if (countryCode) updateData.countryCode = countryCode;

    // Add initial address if provided
    if (address && pincode) {
      updateData.$push = {
        addresses: {
          type: "home",
          addressLine1: address,
          pincode,
          city: city || "",
          state: state || "",
          countryCode: countryCode || "+91",
          mobile: mobile,
          isDefault: true,
        },
      };
    }

    const user = await User.findByIdAndUpdate(userId, updateData, {
      new: true,
      runValidators: true,
    }).select("-hashedPassword");

    // Send welcome email
    await sendWelcomeEmail(user.email, user.name);

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        mobile: user.mobile,
        countryCode: user.countryCode,
        role: user.role,
        addresses: user.addresses,
        preferences: user.preferences || [],
      },
    });
  } catch (error) {
    console.error("Complete profile error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update profile. Please try again.",
    });
  }
};

/**
 * @desc    Login user with email and password
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = async (req, res) => {
  try {
    const { email, password, guestCart, guestWishlist } = req.body;

    // Find user by email
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!user.hashedPassword) {
      return res.status(401).json({
        success: false,
        message: "Please complete your registration first",
      });
    }

    if (!user.isActive) {
      return res.status(401).json({
        success: false,
        message: "Your account has been deactivated. Please contact support.",
      });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.hashedPassword);

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Merge guest cart items
    if (guestCart && Array.isArray(guestCart)) {
      for (const guestItem of guestCart) {
        const existingItem = user.cart.find(
          (item) => item.productId === guestItem.productId && item.weight === guestItem.weight
        );
        if (existingItem) {
          existingItem.quantity += guestItem.quantity;
        } else {
          user.cart.push({
            productId: guestItem.productId,
            quantity: guestItem.quantity,
            weight: guestItem.weight || "200g",
            price: guestItem.price || 0,
            addedAt: new Date(),
          });
        }
      }
    }

    // Merge guest wishlist items
    if (guestWishlist && Array.isArray(guestWishlist)) {
      for (const guestId of guestWishlist) {
        const exists = user.wishlist.some((item) => item.productId === guestId);
        if (!exists) {
          user.wishlist.push({
            productId: guestId,
            addedAt: new Date(),
          });
        }
      }
    }

    // Update last login
    user.lastLoginAt = new Date();
    user.loginCount = (user.loginCount || 0) + 1;
    await user.save();

    // Generate token
    const token = generateToken({
      id: user._id,
      email: user.email,
      role: user.role,
    });

    res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        mobile: user.mobile,
        profilePhoto: user.profilePhoto,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        cartItemCount: user.getCartItemCount(),
        wishlistCount: user.wishlist?.length || 0,
        wishlistIds: user.wishlist?.map((item) => item.productId) || [],
        preferences: user.preferences || [],
      },
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({
      success: false,
      message: "Login failed. Please try again.",
    });
  }
};

/**
 * @desc    Get current logged in user
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-hashedPassword");

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        mobile: user.mobile,
        profilePhoto: user.profilePhoto,
        role: user.role,
        addresses: user.addresses,
        isEmailVerified: user.isEmailVerified,
        loyaltyPoints: user.loyaltyPoints,
        cartItemCount: user.getCartItemCount(),
        wishlistCount: user.wishlist?.length || 0,
        wishlistIds: user.wishlist?.map((item) => item.productId) || [],
        preferences: user.preferences || [],
      },
    });
  } catch (error) {
    console.error("Get me error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to get user info",
    });
  }
};

/**
 * @desc    Authenticate or register user with Google OAuth
 * @route   POST /api/auth/google
 * @access  Public
 */
const googleAuth = async (req, res) => {
  try {
    const { credential, guestCart, guestWishlist } = req.body;

    if (!credential) {
      return res.status(400).json({
        success: false,
        message: "Google credential token is required.",
      });
    }

    const googleClientId =
      process.env.GOOGLE_CLIENT_ID ||
      "855738841830-anvbvghgd6cvrb3tpqd5sostuoro5dc1.apps.googleusercontent.com";
    const client = new OAuth2Client(googleClientId);


    let ticket;
    try {
      ticket = await client.verifyIdToken({
        idToken: credential,
        audience: googleClientId,
      });
    } catch (verifyError) {

      console.error("Google token verification failed:", verifyError);
      return res.status(401).json({
        success: false,
        message: "Google authentication failed. Invalid token.",
      });
    }

    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      return res.status(400).json({
        success: false,
        message: "Unable to retrieve email from Google profile.",
      });
    }

    const googleEmail = payload.email.toLowerCase();
    const googleSub = payload.sub;
    const googleName = payload.name || "";
    const googlePicture = payload.picture || "";

    // Find existing user by googleId or email
    let user = await User.findOne({
      $or: [{ googleId: googleSub }, { email: googleEmail }],
    });

    if (user) {
      // Check if user is deactivated
      if (!user.isActive) {
        return res.status(401).json({
          success: false,
          message:
            "Your account has been deactivated. Please contact support.",
        });
      }

      // Link googleId and sync details if needed
      if (!user.googleId) {
        user.googleId = googleSub;
      }
      user.isEmailVerified = true;
      if (!user.profilePhoto && googlePicture) {
        user.profilePhoto = googlePicture;
      }
      if (!user.name && googleName) {
        user.name = googleName;
      }
    } else {
      // Create new user for first-time Google signin
      user = new User({
        email: googleEmail,
        name: googleName,
        profilePhoto: googlePicture,
        googleId: googleSub,
        authProvider: "google",
        isEmailVerified: true,
        cart: [],
        wishlist: [],
      });
    }

    // Ensure cart and wishlist arrays exist
    if (!user.cart) user.cart = [];
    if (!user.wishlist) user.wishlist = [];

    // Merge guest cart items safely
    if (guestCart && Array.isArray(guestCart)) {
      for (const guestItem of guestCart) {
        if (!guestItem || !guestItem.productId) continue;
        const itemWeight = guestItem.weight || "200g";
        const existingItem = user.cart.find(
          (item) =>
            item &&
            String(item.productId) === String(guestItem.productId) &&
            item.weight === itemWeight,
        );
        if (existingItem) {
          existingItem.quantity = (existingItem.quantity || 0) + (Number(guestItem.quantity) || 1);
        } else {
          user.cart.push({
            productId: String(guestItem.productId),
            quantity: Number(guestItem.quantity) || 1,
            weight: itemWeight,
            price: Number(guestItem.price) || 0,
            addedAt: new Date(),
          });
        }
      }
    }

    // Merge guest wishlist items safely
    if (guestWishlist && Array.isArray(guestWishlist)) {
      for (const guestId of guestWishlist) {
        if (!guestId) continue;
        const idStr = typeof guestId === "object" ? String(guestId.productId || "") : String(guestId);
        if (!idStr) continue;
        const exists = user.wishlist.some(
          (item) => item && String(item.productId) === idStr
        );
        if (!exists) {
          user.wishlist.push({
            productId: idStr,
            addedAt: new Date(),
          });
        }
      }
    }

    // Update login tracking
    user.lastLoginAt = new Date();
    user.loginCount = (user.loginCount || 0) + 1;
    await user.save();

    // Generate JWT token
    const token = generateToken({
      id: user._id,
      email: user.email,
      role: user.role,
    });

    return res.status(200).json({
      success: true,
      message: "Google login successful",
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        mobile: user.mobile,
        profilePhoto: user.profilePhoto,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        cartItemCount: typeof user.getCartItemCount === "function" ? user.getCartItemCount() : (user.cart?.length || 0),
        wishlistCount: user.wishlist?.length || 0,
        wishlistIds: user.wishlist?.map((item) => item.productId) || [],
        preferences: user.preferences || [],
      },
    });
  } catch (error) {
    console.error("Google Auth error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to sign in with Google. Please try again.",
    });
  }
};

/**
 * @desc    Logout user (client-side token removal)
 * @route   POST /api/auth/logout
 * @access  Private
 */
const logout = async (req, res) => {
  // For JWT-based auth, logout is handled client-side by removing the token
  // This endpoint can be used for logging or analytics
  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

module.exports = {
  sendOTP,
  verifyOTP,
  setPassword,
  completeProfile,
  login,
  googleAuth,
  getMe,
  logout,
};

