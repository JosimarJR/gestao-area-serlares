const uploadService = require('../services/upload.service');

async function preview(req, res, next) {
  try {
    const data = await uploadService.previewSalesPdf(req.file);
    res.json(data);
  } catch (error) {
    next(error);
  }
}

async function confirm(req, res, next) {
  try {
    const data = await uploadService.confirmSalesPdf(req.body);
    res.status(201).json(data);
  } catch (error) {
    next(error);
  }
}

module.exports = { preview, confirm };
