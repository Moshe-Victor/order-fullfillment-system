import {Router} from "express";
import {createExpressApp} from "./server/presentation/config/express.config.ts";
import {createPublicRouter} from "./server/presentation/routes/public.routes.ts";
import {CryptoIdGenerator} from "./shared/infrastructure/services/crypto.id-generator.ts";
import {SystemClock} from "./shared/infrastructure/services/system.clock.ts";

// Without a central composition root, each module wires itself in `<module>/<module>.composition.ts`
// and its router is mounted here. Shared services, and shared infrastructure such as a database connection,
// are created once here and passed in. A module never creates its own.
const idGenerator = new CryptoIdGenerator();
const clock = new SystemClock();

const router = Router();

// root
router.use('/', createPublicRouter());

// Feature modules are mounted here, e.g.:
// router.use('/payments', createPaymentsModule({idGenerator, clock}));
// With a database: router.use('/payments', createPaymentsModule({db, idGenerator, clock}));

const port = Number(process.env.PORT ?? 3000);

const server = createExpressApp(router).listen(port, () => {
    console.log(`API available at http://localhost:${port}`);
});

server.on('error', (error) => {
    console.error('Failed to start the API.', error.message);
    process.exitCode = 1;
});
