const categoryModel = require('../models/categoryModel');

async function listCategories(_req, res, next) {
  try {
    const categories = await categoryModel.listAll();
    return res.json({
      success: true,
      data: { categories },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listCategories };
