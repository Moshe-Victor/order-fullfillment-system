import type { ErrorRequestHandler } from 'express';
import {
    ConflictError, NotFoundError,
    ValidationError,
} from '../../../shared/domain/errors/domain.errors.ts';

// Maps application errors to HTTP responses.
export const errorHandler: ErrorRequestHandler = (
    error: unknown,
    _request,
    response,
    next,
) => {
    if (response.headersSent) {
        // If the headers have already been sent, pass the error to the next middleware.
        next(error);
        return;
    }

    if (error instanceof ValidationError) {
        response.status(400).json({ error: error.message });
        return;
    }

    if (error instanceof NotFoundError) {
        response.status(404).json({ error: error.message });
        return;
    }

    if (error instanceof ConflictError) {
        response.status(409).json({ error: error.message });
        return;
    }

    // Express identifies JSON parsing errors through the `type` property.
    if (error instanceof Error && 'type' in error) {
        switch (error.type) {
            case 'entity.parse.failed':
                response
                    .status(400)
                    .json({ error: 'The request body must contain a valid JSON object.' });
                return;
            case 'entity.too.large':
                response
                    .status(413)
                    .json({ error: 'The request body exceeds the 64 KiB limit.' });
                return;
            case 'charset.unsupported':
            case 'encoding.unsupported':
                response
                    .status(415)
                    .json({ error: 'Unsupported request body encoding.' });
                return;
        }
    }

    console.error(error);
    response.status(500).json({ error: 'Internal Server Error' });
};