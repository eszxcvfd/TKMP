export const apiGatewayApp = {
  name: "api-gateway",
  responsibilities: [
    "http-entrypoint",
    "request-validation",
    "application-service-orchestration"
  ],
  healthcheckPath: "/health"
} as const;
