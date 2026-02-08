/**
 * Menu controller — thin HTTP boundary for menu item operations.
 *
 * Endpoints:
 *   GET    /api/v1/vendors/:vendorId/menu  — Browse vendor's available menu (public)
 *   GET    /api/v1/menu/mine               — Vendor gets own full menu
 *   POST   /api/v1/menu                    — Vendor adds menu item
 *   PUT    /api/v1/menu/:itemId            — Vendor updates menu item
 *   DELETE /api/v1/menu/:itemId            — Vendor deletes menu item
 */

const menuService = require('../services/menuService');
const { toMenuItemDTO, toMenuListDTO } = require('../dto/menu.dto');
const { sendSuccess } = require('../utils/responseHelper');
const { HTTP_STATUS } = require('../constants');

/**
 * GET /api/v1/vendors/:vendorId/menu
 * Public: browse a vendor's available (active) menu items.
 */
const getVendorMenu = async (req, res, next) => {
  try {
    const items = await menuService.getAvailableMenu(req.params.vendorId);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Menu retrieved',
      data: toMenuListDTO(items),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/v1/menu/mine
 * Vendor: get own full menu (includes unavailable items).
 */
const getOwnMenu = async (req, res, next) => {
  try {
    const items = await menuService.getOwnMenu(req.user.userId);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Own menu retrieved',
      data: { items: items.map(toMenuItemDTO) },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/v1/menu
 * Vendor: add a new menu item.
 */
const addMenuItem = async (req, res, next) => {
  try {
    const item = await menuService.addMenuItem(req.user.userId, req.body);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.CREATED,
      message: 'Menu item added',
      data: toMenuItemDTO(item),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/v1/menu/:itemId
 * Vendor: update an existing menu item.
 */
const updateMenuItem = async (req, res, next) => {
  try {
    const item = await menuService.updateMenuItem(
      req.user.userId,
      req.params.itemId,
      req.body
    );
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Menu item updated',
      data: toMenuItemDTO(item),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/v1/menu/:itemId
 * Vendor: delete a menu item.
 */
const deleteMenuItem = async (req, res, next) => {
  try {
    await menuService.deleteMenuItem(req.user.userId, req.params.itemId);
    return sendSuccess(res, {
      statusCode: HTTP_STATUS.OK,
      message: 'Menu item deleted',
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getVendorMenu,
  getOwnMenu,
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
};
