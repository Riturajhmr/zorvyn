const { StatusCodes } = require('http-status-codes');
const catchAsync = require('../utils/catchAsync');
const financeService = require('../services/finance.service');

exports.listRecords = catchAsync(async (req, res) => {
  const data = await financeService.listRecords(req.user, req.query);
  res.status(StatusCodes.OK).json({ status: 'success', data });
});

exports.getRecord = catchAsync(async (req, res) => {
  const record = await financeService.getRecordById(req.user, req.params.id);
  res.status(StatusCodes.OK).json({ status: 'success', data: { record } });
});

exports.createRecord = catchAsync(async (req, res) => {
  const record = await financeService.createRecord(req.user, req.body);
  res.status(StatusCodes.CREATED).json({ status: 'success', data: { record } });
});

exports.updateRecord = catchAsync(async (req, res) => {
  const record = await financeService.updateRecord(req.user, req.params.id, req.body);
  res.status(StatusCodes.OK).json({ status: 'success', data: { record } });
});

exports.deleteRecord = catchAsync(async (req, res) => {
  await financeService.deleteRecord(req.user, req.params.id);
  res.status(StatusCodes.NO_CONTENT).send();
});

exports.dashboardSummary = catchAsync(async (req, res) => {
  const summary = await financeService.dashboardSummary(req.user, req.query);
  res.status(StatusCodes.OK).json({ status: 'success', data: { summary } });
});

exports.monthlyTrends = catchAsync(async (req, res) => {
  const trends = await financeService.monthlyTrends(req.user, req.query);
  res.status(StatusCodes.OK).json({ status: 'success', data: { trends } });
});
