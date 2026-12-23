import express from 'express';
import type {Router} from "express";
import {errorHandler} from "../http/error-handler.ts";

export function createExpressApp(router: Router) {
    const app = express();

    app.disable('x-powered-by'); // deactivate headers

    app.use(router);

    app.use((_, response) => {
        response.status(404).json({
            error: 'Route not found.'
        });
    });

    // Maps domain errors to HTTP responses; must be registered last.
    app.use(errorHandler);

    return app;
}