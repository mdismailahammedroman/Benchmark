import swaggerJSDoc  from 'swagger-jsdoc';
export const swaggerSpec = swaggerJSDoc({
  definition: {
    openapi: "3.0.0",
    info: {
      title: "Kick 360 API",
      version: "1.0.0"
    },
    servers: [
      {
        url: "https://kick-360-app-backend.vercel.app/api"
      }
    ]
  },
  apis: ["./src/routes/*.ts"]
});