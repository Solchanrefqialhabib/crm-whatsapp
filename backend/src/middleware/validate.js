function validateBody(validator) {
  return (req, res, next) => {
    const message = validator(req.body || {});
    if (message) {
      return res.status(400).json({
        success: false,
        message,
      });
    }
    next();
  };
}

module.exports = {
  validateBody,
};
