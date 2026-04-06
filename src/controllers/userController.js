const { StatusCodes } = require('http-status-codes');
const catchAsync = require('../utils/catchAsync');
const userService = require('../services/user.service');

exports.listUsers = catchAsync(async (req, res) => {
  const result = await userService.listUsers(req.user.role, req.query);
  res.status(StatusCodes.OK).json({ status: 'success', data: result });
});

exports.getUser = catchAsync(async (req, res) => {
  const user = await userService.getUserById(req.user.role, req.params.id);
  res.status(StatusCodes.OK).json({ status: 'success', data: { user } });
});

exports.createUser = catchAsync(async (req, res) => {
  const user = await userService.createUser(req.user.role, req.body);
  res.status(StatusCodes.CREATED).json({ status: 'success', data: { user } });
});

exports.updateUser = catchAsync(async (req, res) => {
  const user = await userService.updateUser(req.user.role, req.params.id, req.body);
  res.status(StatusCodes.OK).json({ status: 'success', data: { user } });
});

exports.deleteUser = catchAsync(async (req, res) => {
  const user = await userService.softDeleteUser(req.user.role, req.params.id);
  res.status(StatusCodes.OK).json({ status: 'success', data: { user } });
});

exports.updateUserStatus = catchAsync(async (req, res) => {
  const user = await userService.updateUserStatusWithAudit(
    req.user.role,
    req.user.id,
    req.params.id,
    req.body.isActive,
  );
  res.status(StatusCodes.OK).json({ status: 'success', data: { user } });
});
