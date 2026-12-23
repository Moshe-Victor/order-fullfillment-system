import type { RequestHandler } from 'express';

// Checks the format before Express reads the request body.
export const requireJson: RequestHandler = (request, response, next) => {
    const contentType = request.headers['content-type']
        ?.split(';')[0]
        ?.trim()
        .toLowerCase();
    if (contentType !== 'application/json') {
        response.status(415).json({ error: 'Use `Content-Type: application/json`.' });
        return;
    }

    next();
};