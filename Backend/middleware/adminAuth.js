const UserModel = require("../models/UserModel");

/**
 * Platform Admin Authorization Middleware
 *
 * Must be placed after verifyToken. Verifies against the database that the
 * authenticated user currently holds the "admin" role.
 */
const verifyAdmin = async (req, res, next) => {
  try {
    if (!req.user?._id) {
      return res.status(401).json({ message: "Unauthorized: Missing user context." });
    }

    const user = await UserModel.findById(req.user._id).select("-password");
    if (!user) {
      return res.status(401).json({ message: "Unauthorized: User account not found." });
    }

    if (user.role !== "admin") {
      return res.status(403).json({
        message: "Forbidden: Platform administrator privileges are required.",
      });
    }

    req.adminUser = user;
    next();
  } catch (err) {
    console.error("Error verifying admin role:", err);
    return res.status(500).json({ message: "Failed to verify admin privileges." });
  }
};

module.exports = verifyAdmin;

