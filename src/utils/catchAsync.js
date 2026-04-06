/**
 * Wraps an async Express handler so rejections propagate to the global error middleware.
 * @template {import('express').Request} TReq
 * @template {import('express').Response} TRes
 * @param {(req: TReq, res: TRes, next: import('express').NextFunction) => Promise<unknown>} fn
 */
function catchAsync(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = catchAsync;
