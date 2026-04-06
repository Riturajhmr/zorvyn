const catchAsync = require('../utils/catchAsync');
const authService = require('../services/auth.service');

exports.login = catchAsync(async (req, res) => {
  const { token, user } = await authService.login(req.body.email, req.body.password);
  res.status(200).json({ status: 'success', data: { token, user } });
});
