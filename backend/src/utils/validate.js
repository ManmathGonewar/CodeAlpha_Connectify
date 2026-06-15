const { validationResult } = require('express-validator');

/**
 * Checks express-validator results and returns 400 if any errors exist.
 * Call this at the top of each controller action that uses validation rules.
 */
const validate = (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array(),
    });
    return false;
  }
  return true;
};

module.exports = { validate };
