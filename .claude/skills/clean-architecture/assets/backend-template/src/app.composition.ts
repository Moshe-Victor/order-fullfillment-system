// Composition root. The only place where concrete implementations are created and injected into use cases and controllers.
// Keeping all wiring here lets every inner layer depend on interfaces only (Dependency Inversion).
// Without it, use cases would instantiate their own dependencies and could not be tested with fakes.

import {Router} from "express";
import {createExpressApp} from "./server/presentation/config/express.config.ts";
import {createPublicRouter} from "./server/presentation/routes/public.routes.ts";
import {CryptoIdGenerator} from "./shared/infrastructure/services/crypto.id-generator.ts";
import {SystemClock} from "./shared/infrastructure/services/system.clock.ts";

export function createApp() {

    //! Repositories

    //! Services
    const idGenerator = new CryptoIdGenerator();
    const clock = new SystemClock();

    //! Use cases (one block per module), e.g.:
    // const createPaymentUseCase = new CreatePaymentUseCase({paymentRepository, idGenerator, clock});

    //! Controllers

    // Application Routes
    const router = Router();

    // root
    router.use('/', createPublicRouter());

    // Feature module routers are mounted here, e.g.:
    // router.use('/payments', createPaymentsRouter(createPaymentController, ...));

    return createExpressApp(router);
}
