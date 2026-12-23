import {Router} from "express";

export function createPublicRouter() {
    const router= Router();

    router.get('/', (_, response) => {
      response.json({
          message: 'Hello World'
      })
    });
    return router;
}