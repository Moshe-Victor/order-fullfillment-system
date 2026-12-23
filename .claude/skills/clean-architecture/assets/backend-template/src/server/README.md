# Server

This folder holds the HTTP delivery mechanism shared by every module: the Express app setup, request middlewares (JSON content type, body validation), the error handler that maps domain errors to status codes, and the public routes.

Feature modules plug their routers into it from the composition root; nothing in a domain or application layer imports from here.
