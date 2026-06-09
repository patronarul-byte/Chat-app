class ApiResponse {
  /**
   * Send a successful response.
   * @param {Response} res
   * @param {number}   statusCode
   * @param {string}   message
   * @param {*}        data
   * @param {object}   meta        - Optional pagination / extra info
   */
  static success(res, statusCode = 200, message = 'Success', data = null, meta = null) {
    const payload = { success: true, message };
    if (data !== null) payload.data = data;
    if (meta !== null) payload.meta = meta;
    return res.status(statusCode).json(payload);
  }

  /** 201 Created */
  static created(res, message = 'Created successfully', data = null) {
    return ApiResponse.success(res, 201, message, data);
  }

  /** 204 No Content */
  static noContent(res) {
    return res.status(204).send();
  }

  /**
   * Send an error response.
   */
  static error(res, statusCode = 500, message = 'An error occurred', errors = []) {
    const payload = { success: false, message };
    if (errors.length) payload.errors = errors;
    return res.status(statusCode).json(payload);
  }

  /** Paginated list helper */
  static paginated(res, message, data, { page, limit, total }) {
    const totalPages = Math.ceil(total / limit);
    return ApiResponse.success(res, 200, message, data, {
      pagination: { page, limit, total, totalPages, hasNext: page < totalPages, hasPrev: page > 1 },
    });
  }
}

module.exports = ApiResponse;
