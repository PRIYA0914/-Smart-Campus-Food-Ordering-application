const { ROLES, ROLE_LIST } = require('./roles');
const { ORDER_STATUS, ORDER_TRANSITIONS } = require('./orderStatus');
const { HTTP_STATUS } = require('./httpStatus');
const { TOKEN_TYPES } = require('./tokenTypes');
const {
  FORECAST,
  CAPACITY_LEVEL,
  CAPACITY_THRESHOLDS,
  PEAK_DETECTION,
  TREND,
} = require('./demandConfig');

module.exports = {
  ROLES,
  ROLE_LIST,
  ORDER_STATUS,
  ORDER_TRANSITIONS,
  HTTP_STATUS,
  TOKEN_TYPES,
  FORECAST,
  CAPACITY_LEVEL,
  CAPACITY_THRESHOLDS,
  PEAK_DETECTION,
  TREND,
};
