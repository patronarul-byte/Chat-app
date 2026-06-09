const swaggerJsdoc = require('swagger-jsdoc');
const config = require('../config');

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'RealTime Chat App API',
      version: '1.0.0',
      description:
        'Enterprise-grade Real-Time Chat Application REST API — Built with Node.js, Express, Socket.IO, and MySQL.',
      contact: { name: 'Arul', email: 'arul@chatapp.com', url: 'https://github.com/arulpatron' },
      license: { name: 'MIT' },
    },
    servers: [
      { url: `${config.appUrl}/api/v1`, description: 'Development Server' },
      { url: 'https://chatapp.yourdomain.com/api/v1', description: 'Production Server' },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT access token',
        },
      },
      schemas: {
        // ── Success ──────────────────────────────────────────────
        SuccessResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'Operation successful' },
            data: { type: 'object' },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'Validation failed' },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string' },
                  message: { type: 'string' },
                },
              },
            },
          },
        },
        PaginationMeta: {
          type: 'object',
          properties: {
            pagination: {
              type: 'object',
              properties: {
                page: { type: 'integer', example: 1 },
                limit: { type: 'integer', example: 20 },
                total: { type: 'integer', example: 100 },
                totalPages: { type: 'integer', example: 5 },
                hasNext: { type: 'boolean', example: true },
                hasPrev: { type: 'boolean', example: false },
              },
            },
          },
        },
        // ── User ─────────────────────────────────────────────────
        User: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            username: { type: 'string', example: 'arulpatron' },
            email: { type: 'string', format: 'email' },
            full_name: { type: 'string', example: 'Arul Kumar' },
            avatar: { type: 'string', nullable: true },
            bio: { type: 'string', nullable: true },
            phone: { type: 'string', nullable: true },
            role: { type: 'string', enum: ['USER', 'MODERATOR', 'ADMIN'] },
            status: { type: 'string', enum: ['ACTIVE', 'INACTIVE', 'BANNED'] },
            is_online: { type: 'boolean' },
            last_seen: { type: 'string', format: 'date-time', nullable: true },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        // ── Auth ─────────────────────────────────────────────────
        RegisterRequest: {
          type: 'object',
          required: ['username', 'email', 'password', 'full_name'],
          properties: {
            username: { type: 'string', minLength: 3, maxLength: 50, example: 'arulpatron' },
            email: { type: 'string', format: 'email', example: 'arul@example.com' },
            password: { type: 'string', minLength: 8, example: 'SecurePass@123' },
            full_name: { type: 'string', example: 'Arul Kumar' },
            phone: { type: 'string', example: '+919876543210' },
          },
        },
        LoginRequest: {
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email', example: 'arul@example.com' },
            password: { type: 'string', example: 'SecurePass@123' },
          },
        },
        AuthTokens: {
          type: 'object',
          properties: {
            accessToken: { type: 'string' },
            refreshToken: { type: 'string' },
            user: { $ref: '#/components/schemas/User' },
          },
        },
        // ── Message ──────────────────────────────────────────────
        Message: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            sender_id: { type: 'string', format: 'uuid' },
            chat_id: { type: 'string', format: 'uuid', nullable: true },
            group_id: { type: 'string', format: 'uuid', nullable: true },
            type: { type: 'string', enum: ['TEXT', 'IMAGE', 'VIDEO', 'AUDIO', 'DOCUMENT'] },
            content: { type: 'string', nullable: true },
            media_url: { type: 'string', nullable: true },
            is_edited: { type: 'boolean' },
            is_deleted: { type: 'boolean' },
            created_at: { type: 'string', format: 'date-time' },
            Sender: { $ref: '#/components/schemas/User' },
          },
        },
        // ── Group ────────────────────────────────────────────────
        Group: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string', example: 'Dev Team' },
            description: { type: 'string', nullable: true },
            avatar: { type: 'string', nullable: true },
            created_by: { type: 'string', format: 'uuid' },
            max_members: { type: 'integer', example: 256 },
            is_public: { type: 'boolean' },
            invite_link: { type: 'string' },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
    security: [{ BearerAuth: [] }],
    tags: [
      { name: 'Authentication', description: 'Register, login, token management' },
      { name: 'Users', description: 'Profile, search, block management' },
      { name: 'Chats', description: 'One-to-one conversations' },
      { name: 'Groups', description: 'Group chat management' },
      { name: 'Messages', description: 'Send, receive, delete messages' },
      { name: 'Notifications', description: 'In-app notifications' },
      { name: 'Admin', description: 'Admin panel endpoints' },
    ],
  },
  apis: ['./src/modules/**/routes/*.js', './src/docs/swagger.paths.js'],
};

const swaggerSpec = swaggerJsdoc(options);
module.exports = swaggerSpec;
