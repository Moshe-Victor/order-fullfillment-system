# Recipe: add a CRUD feature module

This is the backend recipe. It is the sequence used to build the `payments` module of the reference project (`clean-backend`). Every code block below is the **real file**, copied from a project that passes `npm test` and `npx tsc`. To build another module, keep the shape and rename `Payment`/`payment`/`payments`, then adapt the fields and rules. Section 11 covers the usual differences.

## Contents
1. Decide the open questions
2. Domain: entity
3. Domain: repository contract
4. Infrastructure: in-memory repository
5. Application: the five use cases
6. Presentation: schemas, controllers, router
7. Wiring (central root, per module, or switching between them)
8. READMEs
9. Tests
10. Verify
11. Variations

---

## 1. Decide the open questions

A half-written entity usually leaves these unresolved. Resolve each one before writing code. Ask the user when the answer changes behaviour, and otherwise pick the default and list it in the final report:

| Question | Default |
|---|---|
| Values of a status-like union that is referenced but not defined | A small lifecycle starting with `pending`; default to the first value |
| Which fields `update` may change | Everything except `id`, owner/foreign ids and `createdAt` |
| Timestamps | Only the ones the stub lists. `createdAt` only: `create()` takes `now`. With `updatedAt`, `update(changes, now)` also takes it and the update use case injects `Clock`. Neither: no `Clock` at all |
| Money (`amount`, `price`) | Finite and > 0 |
| Totals | Finite and >= 0 |
| Counts (`stock`, `quantity`) | `Number.isInteger` and >= 0 |
| Optional text (`description`) | Defaults to `''`, trimmed |
| List fields (`images[]`, `tags[]`) | Optional, default `[]`; validate each item; copy and freeze (see Variations); a PATCH replaces the whole list |
| Class name in the stub, e.g. `OrderEntity` | Rename to `Order` (no suffix) |
| Referenced id from another module (`userId`) | Check the UUID format only and mention the option of an existence check (see Variations) |
| Expose over HTTP? | Yes: full stack, with the router mounted by the project's wiring style (section 7) |

## 2. Domain: entity

Patterns to keep:
- A `const` array plus a derived union type instead of `enum`.
- `Create<X>Data` / `Update<X>Data` input interfaces, plus a private `<X>Props`.
- `create(input & {id, now})`: the caller supplies the id and the time.
- `update(changes, now)` returns a **new** instance built through the same private `build()`, so the validation runs once, in one place.
- `isUuid` comes from `shared/domain/validators`.

`src/payments/domain/entities/payment.entity.ts`

```ts
// Domain entity. Represents a payment made by a customer and the rules it must satisfy to be valid.
// Centralizes normalization and validation so every Payment in the system is guaranteed to be consistent.
// Without it, invalid amounts, statuses or references could be created and persisted from anywhere.

// The private constructor enforces object creation through `create()`, and `update()` returns a new instance.
// `readonly` prevents modifications at compile time in TypeScript, while `Object.freeze` prevents modifications at runtime.
// Ids and timestamps are supplied by the caller (via the `IdGenerator` and `Clock` contracts), so the entity stays independent of how they are produced.

import {ValidationError} from "../../../shared/domain/errors/domain.errors.ts";
import {isUuid} from "../../../shared/domain/validators/uuid.validator.ts";

const paymentStatuses = ['pending', 'completed', 'failed', 'refunded'] as const;

export type PaymentStatus = (typeof paymentStatuses)[number];

export interface CreatePaymentData {
    reference: string;
    amount: number;
    customerId: string;
    status?: PaymentStatus;
}

export interface UpdatePaymentData {
    reference?: string;
    amount?: number;
    status?: PaymentStatus;
}

interface PaymentProps {
    id: string;
    reference: string;
    amount: number;
    status: PaymentStatus;
    createdAt: Date;
    updatedAt: Date;
    customerId: string;
}

export class Payment {
    readonly id: string; // UUID
    readonly reference: string;
    readonly amount: number;
    readonly status: PaymentStatus;
    readonly createdAt: Date;
    readonly updatedAt: Date;
    readonly customerId: string;

    private constructor(payment: PaymentProps) {
        this.id = payment.id;
        this.reference = payment.reference;
        this.amount = payment.amount;
        this.status = payment.status;
        this.createdAt = payment.createdAt;
        this.updatedAt = payment.updatedAt;
        this.customerId = payment.customerId;

        Object.freeze(this);
    }

    static create(input: CreatePaymentData & { id: string; now: Date }): Payment {
        const {id, reference, amount, customerId, status = 'pending', now} = input;

        return Payment.build({
            id,
            reference,
            amount,
            status,
            customerId,
            createdAt: now,
            updatedAt: now,
        });
    }

    // Returns a new Payment with the given changes applied; id, customerId and createdAt never change.
    update(changes: UpdatePaymentData, now: Date): Payment {
        return Payment.build({
            id: this.id,
            customerId: this.customerId,
            createdAt: this.createdAt,
            reference: changes.reference ?? this.reference,
            amount: changes.amount ?? this.amount,
            status: changes.status ?? this.status,
            updatedAt: now,
        });
    }

    private static build(props: PaymentProps): Payment {
        const reference = props.reference.trim();

        if (!isUuid(props.id)) {
            throw new ValidationError('The id must be a valid UUID.');
        }
        if (!reference) {
            throw new ValidationError('The reference is required.');
        }
        if (!Number.isFinite(props.amount) || props.amount <= 0) {
            throw new ValidationError('The amount must be a positive number.');
        }
        if (!paymentStatuses.includes(props.status)) {
            throw new ValidationError(`The status ${props.status} is not valid.`);
        }
        if (!isUuid(props.customerId)) {
            throw new ValidationError('The customerId must be a valid UUID.');
        }

        return new Payment({...props, reference});
    }
}
```

## 3. Domain: repository contract

`save` inserts or replaces by id. Add finders (`findByEmail`, `findByCustomerId`) only when a use case needs them.

`src/payments/domain/repositories/payment.repository.ts`

```ts
// Domain contract. Defines how to retrieve, persist and remove payments without specifying a storage technology.
// Inverts the dependency so that the payment use cases point towards an abstraction.
// Without it, the use cases would be tightly coupled to a concrete repository implementation.

import type {Payment} from "../entities/payment.entity.ts";

export interface PaymentRepository {
    findById(id: string): Promise<Payment | undefined>;
    findAll(): Promise<Payment[]>;
    // Inserts the payment, or replaces the stored one with the same id.
    save(payment: Payment): Promise<void>;
    delete(id: string): Promise<void>;
}
```

## 4. Infrastructure: in-memory repository

The file is named `in-memory.<entity>-repository.ts`; spell it `repository`, because the older users file `in-memory.user-respository.ts` has a typo you shouldn't copy.

`src/payments/infrastructure/repositories/in-memory.payment-repository.ts`

```ts
// Infrastructure implementation of the `PaymentRepository` domain contract that keeps payments in a Map, keyed by id.
// It lets the payment use cases run (and be tested) without a database.
// Without it, the domain contract would have no concrete implementation to inject into the use cases.

import type {PaymentRepository} from "../../domain/repositories/payment.repository.ts";
import type {Payment} from "../../domain/entities/payment.entity.ts";

export class InMemoryPaymentRepository implements PaymentRepository {
    private readonly payments = new Map<string, Payment>();

    async findById(id: string): Promise<Payment | undefined> {
        return this.payments.get(id);
    }

    async findAll(): Promise<Payment[]> {
        return [...this.payments.values()];
    }

    async save(payment: Payment): Promise<void> {
        this.payments.set(payment.id, payment);
    }

    async delete(id: string): Promise<void> {
        this.payments.delete(id);
    }
}
```

## 5. Application: use cases

There is one class per action, and each depends only on interfaces. A missing record throws `NotFoundError('<Entity> not found.')`.

Each use case constructor takes **one object** typed by an exported `<Action>Dependencies` interface (`CreatePaymentUseCase` → `CreatePaymentDependencies`) and destructures it; never positional parameters. Name each dependency after its contract in camelCase (`paymentRepository`, `idGenerator`, `clock`), and use the same names for the private fields. Call sites then read as named arguments (`new CreatePaymentUseCase({paymentRepository, idGenerator, clock})`), and adding a dependency changes one interface instead of the argument order at every `new`.

`src/payments/application/use-cases/create-payment.use-case.ts`

```ts
// Application use case that creates a payment with a generated id and the current time, then persists it.
// It makes payment creation reusable and independent of HTTP and specific storage implementations.
// Without it, id generation, timestamping and persistence would be scattered across adapters.

import {type CreatePaymentData, Payment} from "../../domain/entities/payment.entity.ts";
import type {PaymentRepository} from "../../domain/repositories/payment.repository.ts";
import type {IdGenerator} from "../../../shared/domain/services/id-generator.ts";
import type {Clock} from "../../../shared/domain/services/clock.ts";

export interface CreatePaymentDependencies {
    paymentRepository: PaymentRepository;
    idGenerator: IdGenerator;
    clock: Clock;
}

export class CreatePaymentUseCase {

    private readonly paymentRepository: PaymentRepository;
    private readonly idGenerator: IdGenerator;
    private readonly clock: Clock;

    constructor({
        paymentRepository,
        idGenerator,
        clock,
    }: CreatePaymentDependencies) {
        this.paymentRepository = paymentRepository;
        this.idGenerator = idGenerator;
        this.clock = clock;
    }

    async execute(input: CreatePaymentData): Promise<Payment> {
        const payment = Payment.create({
            ...input,
            id: this.idGenerator.generate(),
            now: this.clock.now(),
        });

        await this.paymentRepository.save(payment);

        return payment;
    }
}
```

`src/payments/application/use-cases/find-payment-by-id.use-case.ts`

```ts
// Application use case that retrieves a single payment by its id.
// It turns a missing payment into a `NotFoundError`, so every adapter reports it the same way.
// Without it, each adapter would have to query the repository and handle the missing case itself.

import type {Payment} from "../../domain/entities/payment.entity.ts";
import type {PaymentRepository} from "../../domain/repositories/payment.repository.ts";
import {NotFoundError} from "../../../shared/domain/errors/domain.errors.ts";

export interface FindPaymentByIdDependencies {
    paymentRepository: PaymentRepository;
}

export class FindPaymentByIdUseCase {

    private readonly paymentRepository: PaymentRepository;

    constructor({
        paymentRepository,
    }: FindPaymentByIdDependencies) {
        this.paymentRepository = paymentRepository;
    }

    async execute(id: string): Promise<Payment> {
        const payment = await this.paymentRepository.findById(id);

        if (!payment) {
            throw new NotFoundError('Payment not found.');
        }

        return payment;
    }
}
```

`src/payments/application/use-cases/list-payments.use-case.ts`

```ts
// Application use case that lists every stored payment.
// It gives adapters a single entry point for reading all payments, independent of the storage technology.
// Without it, adapters would depend on the repository directly and bypass the application layer.

import type {Payment} from "../../domain/entities/payment.entity.ts";
import type {PaymentRepository} from "../../domain/repositories/payment.repository.ts";

export interface ListPaymentsDependencies {
    paymentRepository: PaymentRepository;
}

export class ListPaymentsUseCase {

    private readonly paymentRepository: PaymentRepository;

    constructor({
        paymentRepository,
    }: ListPaymentsDependencies) {
        this.paymentRepository = paymentRepository;
    }

    async execute(): Promise<Payment[]> {
        return this.paymentRepository.findAll();
    }
}
```

`src/payments/application/use-cases/update-payment.use-case.ts`

```ts
// Application use case that applies changes (reference, amount, status) to an existing payment and persists the result.
// It coordinates loading, entity validation, timestamping via `Clock` and saving in a single action.
// Without it, partial updates could skip validation or forget to refresh `updatedAt`.

import type {Payment, UpdatePaymentData} from "../../domain/entities/payment.entity.ts";
import type {PaymentRepository} from "../../domain/repositories/payment.repository.ts";
import type {Clock} from "../../../shared/domain/services/clock.ts";
import {NotFoundError} from "../../../shared/domain/errors/domain.errors.ts";

export interface UpdatePaymentDependencies {
    paymentRepository: PaymentRepository;
    clock: Clock;
}

export class UpdatePaymentUseCase {

    private readonly paymentRepository: PaymentRepository;
    private readonly clock: Clock;

    constructor({
        paymentRepository,
        clock,
    }: UpdatePaymentDependencies) {
        this.paymentRepository = paymentRepository;
        this.clock = clock;
    }

    async execute(id: string, changes: UpdatePaymentData): Promise<Payment> {
        const payment = await this.paymentRepository.findById(id);

        if (!payment) {
            throw new NotFoundError('Payment not found.');
        }

        const updated = payment.update(changes, this.clock.now());

        await this.paymentRepository.save(updated);

        return updated;
    }
}
```

`src/payments/application/use-cases/delete-payment.use-case.ts`

```ts
// Application use case that removes an existing payment.
// It reports a missing payment as a `NotFoundError` instead of silently doing nothing.
// Without it, adapters would delete directly through the repository and could not tell whether anything was removed.

import type {PaymentRepository} from "../../domain/repositories/payment.repository.ts";
import {NotFoundError} from "../../../shared/domain/errors/domain.errors.ts";

export interface DeletePaymentDependencies {
    paymentRepository: PaymentRepository;
}

export class DeletePaymentUseCase {

    private readonly paymentRepository: PaymentRepository;

    constructor({
        paymentRepository,
    }: DeletePaymentDependencies) {
        this.paymentRepository = paymentRepository;
    }

    async execute(id: string): Promise<void> {
        const payment = await this.paymentRepository.findById(id);

        if (!payment) {
            throw new NotFoundError('Payment not found.');
        }

        await this.paymentRepository.delete(id);
    }
}
```

## 6. Presentation

The schemas check shape and types only; the entity enforces the business rules. The update schema requires at least one field.

`src/payments/presentation/schemas/create-payment.schema.ts`

```ts
import z from 'zod';

export const createPaymentSchema = z.object({
        reference: z.string({error: 'reference must be text'}),
        amount: z.number({error: 'amount must be a number'}),
        customerId: z.string({error: 'customerId must be text'}),
        status: z.enum(['pending', 'completed', 'failed', 'refunded'], {error: 'status must be one of pending, completed, failed, refunded'}).optional(),
    },
    {error: 'The body must be JSON'}
);

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
```

`src/payments/presentation/schemas/update-payment.schema.ts`

```ts
import z from 'zod';

export const updatePaymentSchema = z.object({
        reference: z.string({error: 'reference must be text'}).optional(),
        amount: z.number({error: 'amount must be a number'}).optional(),
        status: z.enum(['pending', 'completed', 'failed', 'refunded'], {error: 'status must be one of pending, completed, failed, refunded'}).optional(),
    },
    {error: 'The body must be JSON'}
).refine(
    (body) => body.reference !== undefined || body.amount !== undefined || body.status !== undefined,
    {error: 'At least one of reference, amount or status is required'}
);

export type UpdatePaymentInput = z.infer<typeof updatePaymentSchema>;
```

`src/payments/presentation/controllers/create-payment.controller.ts`

```ts
import type {CreatePaymentUseCase} from "../../application/use-cases/create-payment.use-case.ts";
import type {CreatePaymentInput} from "../schemas/create-payment.schema.ts";

export class CreatePaymentController {

    private readonly createPaymentUseCase: CreatePaymentUseCase;

    constructor(createPaymentUseCase: CreatePaymentUseCase) {
        this.createPaymentUseCase = createPaymentUseCase;
    }

    async handle(input: CreatePaymentInput) {
        return this.createPaymentUseCase.execute({
            reference: input.reference,
            amount: input.amount,
            customerId: input.customerId,
            status: input.status,
        });
    }
}
```

`src/payments/presentation/controllers/update-payment.controller.ts`

```ts
import type {UpdatePaymentUseCase} from "../../application/use-cases/update-payment.use-case.ts";
import type {UpdatePaymentInput} from "../schemas/update-payment.schema.ts";

export class UpdatePaymentController {

    private readonly updatePaymentUseCase: UpdatePaymentUseCase;

    constructor(updatePaymentUseCase: UpdatePaymentUseCase) {
        this.updatePaymentUseCase = updatePaymentUseCase;
    }

    async handle(id: string, input: UpdatePaymentInput) {
        return this.updatePaymentUseCase.execute(id, {
            reference: input.reference,
            amount: input.amount,
            status: input.status,
        });
    }
}
```

`src/payments/presentation/controllers/find-payment-by-id.controller.ts`

```ts
import type {FindPaymentByIdUseCase} from "../../application/use-cases/find-payment-by-id.use-case.ts";

export class FindPaymentByIdController {

    private readonly findPaymentByIdUseCase: FindPaymentByIdUseCase;

    constructor(findPaymentByIdUseCase: FindPaymentByIdUseCase) {
        this.findPaymentByIdUseCase = findPaymentByIdUseCase;
    }

    async handle(id: string) {
        return this.findPaymentByIdUseCase.execute(id);
    }
}
```

`src/payments/presentation/routes/payment.routes.ts`

```ts
import {json, Router} from "express";
import {requireJson} from "../../../server/presentation/http/required-json.ts";
import {validateBody} from "../../../server/presentation/http/validate-body.ts";
import {createPaymentSchema} from "../schemas/create-payment.schema.ts";
import {updatePaymentSchema} from "../schemas/update-payment.schema.ts";
import type {CreatePaymentController} from "../controllers/create-payment.controller.ts";
import type {ListPaymentsController} from "../controllers/list-payments.controller.ts";
import type {FindPaymentByIdController} from "../controllers/find-payment-by-id.controller.ts";
import type {UpdatePaymentController} from "../controllers/update-payment.controller.ts";
import type {DeletePaymentController} from "../controllers/delete-payment.controller.ts";

export function createPaymentsRouter(
    createPaymentController: CreatePaymentController,
    listPaymentsController: ListPaymentsController,
    findPaymentByIdController: FindPaymentByIdController,
    updatePaymentController: UpdatePaymentController,
    deletePaymentController: DeletePaymentController,
) {
    const router = Router();

    router.post('/',
        requireJson,
        json({limit: '64kb'}),
        validateBody(createPaymentSchema),

        async (request, response) => {
            const payment = await createPaymentController.handle(request.body);

            response.status(201).json(payment);
        });

    router.get('/', async (_request, response) => {
        const payments = await listPaymentsController.handle();

        response.status(200).json(payments);
    });

    router.get('/:id', async (request, response) => {
        const payment = await findPaymentByIdController.handle(request.params.id);

        response.status(200).json(payment);
    });

    router.patch('/:id',
        requireJson,
        json({limit: '64kb'}),
        validateBody(updatePaymentSchema),

        async (request, response) => {
            const id = String(request.params.id);
            const payment = await updatePaymentController.handle(id, request.body);

            response.status(200).json(payment);
        });

    router.delete('/:id', async (request, response) => {
        await deletePaymentController.handle(request.params.id);

        response.status(204).end();
    });

    router.all('/', (_request, response) => {
        response.set('Allow', 'GET, POST')
            .status(405)// method not allowed.
            .json({
                error: 'Method not allowed'
            });
    });

    return router;
}
```

`list-payments.controller.ts` and `delete-payment.controller.ts` follow the same shape as `find-payment-by-id.controller.ts`: they store the use case in a field and `handle()` delegates to it.

Gotcha: when middlewares come before the handler (as in POST/PATCH), Express types `request.params.id` as `string | string[]`. Wrap it in `String(...)` or `npx tsc` fails.

## 7. Wiring

The composition root is **optional**. Check which style the project uses: a `src/app.composition.ts` file means the central style, `src/<module>/<module>.composition.ts` files mean the per-module style, and `AGENTS.md` usually says so. Follow it; don't mix the two.

### 7a. Central root (`src/app.composition.ts` exists)

Add the new lines to the existing sections (repositories, the use cases block for the module, controllers, routes) without restructuring the file. These are the payments lines in the reference project; the imports go at the top:

```ts
    const paymentRepository = new InMemoryPaymentRepository();
    //! payments cases
    const createPaymentUseCase = new CreatePaymentUseCase({paymentRepository, idGenerator, clock});
    const listPaymentsUseCase = new ListPaymentsUseCase({paymentRepository});
    const findPaymentByIdUseCase = new FindPaymentByIdUseCase({paymentRepository});
    const updatePaymentUseCase = new UpdatePaymentUseCase({paymentRepository, clock});
    const deletePaymentUseCase = new DeletePaymentUseCase({paymentRepository});
    const createPaymentController = new CreatePaymentController(createPaymentUseCase);
    const listPaymentsController = new ListPaymentsController(listPaymentsUseCase);
    const findPaymentByIdController = new FindPaymentByIdController(findPaymentByIdUseCase);
    const updatePaymentController = new UpdatePaymentController(updatePaymentUseCase);
    const deletePaymentController = new DeletePaymentController(deletePaymentUseCase);
    // payments
    router.use('/payments', createPaymentsRouter(
        createPaymentController,
        listPaymentsController,
        findPaymentByIdController,
        updatePaymentController,
        deletePaymentController,
```

`idGenerator` and `clock` are the shared `CryptoIdGenerator` / `SystemClock` instances created once under `//! Services`.

### 7b. Per module (no central root)

The module wires itself and returns its router. Shared services come in as parameters, so they are still created only once:

`src/payments/payments.composition.ts`

```ts
// Module composition. Creates this module's concrete dependencies, use cases and controllers, and returns its router.
// It replaces a central composition root: each module wires itself, and `main.ts` only mounts the routers.
// Without it (or a central root), use cases would have to instantiate their own dependencies.

import type {Router} from "express";
import type {IdGenerator} from "../shared/domain/services/id-generator.ts";
import type {Clock} from "../shared/domain/services/clock.ts";
import {InMemoryPaymentRepository} from "./infrastructure/repositories/in-memory.payment-repository.ts";
import {CreatePaymentUseCase} from "./application/use-cases/create-payment.use-case.ts";
import {ListPaymentsUseCase} from "./application/use-cases/list-payments.use-case.ts";
import {FindPaymentByIdUseCase} from "./application/use-cases/find-payment-by-id.use-case.ts";
import {UpdatePaymentUseCase} from "./application/use-cases/update-payment.use-case.ts";
import {DeletePaymentUseCase} from "./application/use-cases/delete-payment.use-case.ts";
import {CreatePaymentController} from "./presentation/controllers/create-payment.controller.ts";
import {ListPaymentsController} from "./presentation/controllers/list-payments.controller.ts";
import {FindPaymentByIdController} from "./presentation/controllers/find-payment-by-id.controller.ts";
import {UpdatePaymentController} from "./presentation/controllers/update-payment.controller.ts";
import {DeletePaymentController} from "./presentation/controllers/delete-payment.controller.ts";
import {createPaymentsRouter} from "./presentation/routes/payment.routes.ts";

export function createPaymentsModule(services: { idGenerator: IdGenerator; clock: Clock }): Router {
    const paymentRepository = new InMemoryPaymentRepository();
    const {idGenerator, clock} = services;

    return createPaymentsRouter(
        new CreatePaymentController(new CreatePaymentUseCase({paymentRepository, idGenerator, clock})),
        new ListPaymentsController(new ListPaymentsUseCase({paymentRepository})),
        new FindPaymentByIdController(new FindPaymentByIdUseCase({paymentRepository})),
        new UpdatePaymentController(new UpdatePaymentUseCase({paymentRepository, clock})),
        new DeletePaymentController(new DeletePaymentUseCase({paymentRepository})),
    );
}
```

`src/main.ts` creates the shared services and mounts the module:

```ts
import {Router} from "express";
import {createExpressApp} from "./server/presentation/config/express.config.ts";
import {createPublicRouter} from "./server/presentation/routes/public.routes.ts";
import {CryptoIdGenerator} from "./shared/infrastructure/services/crypto.id-generator.ts";
import {SystemClock} from "./shared/infrastructure/services/system.clock.ts";
import {createPaymentsModule} from "./payments/payments.composition.ts";

// Without a central composition root, each module wires itself in `<module>/<module>.composition.ts`
// and its router is mounted here. Shared services are created once and passed in.
const idGenerator = new CryptoIdGenerator();
const clock = new SystemClock();

const router = Router();

// root
router.use('/', createPublicRouter());

// payments
router.use('/payments', createPaymentsModule({idGenerator, clock}));

const port = Number(process.env.PORT ?? 3000);

const server = createExpressApp(router).listen(port, () => {
    console.log(`API available at http://localhost:${port}`);
});

server.on('error', (error) => {
    console.error('Failed to start the API.', error.message);
    process.exitCode = 1;
});
```

If a project has neither style yet (for example, a minimal project whose `main.ts` builds everything), ask which style to use, or default to per-module wiring for a single module.

#### Shared infrastructure (e.g. a database connection)

Anything that must exist **once** for the whole process, such as a SQLite `Database` connection, is created in `main.ts` and passed in through `deps`, exactly like `idGenerator` and `clock`. A module composition never opens its own connection: that would give each module its own database or file handle. `deps` lists only what that module uses, so a module without timestamps doesn't take a `clock`. This is the real `clean-backend` version, after it moved to SQLite:

`src/payments/payments.composition.ts`

```ts
import type {Router} from "express";
import type Database from "better-sqlite3";
import type {IdGenerator} from "../shared/domain/services/id-generator.ts";
import type {Clock} from "../shared/domain/services/clock.ts";
import {SQLitePaymentRepository} from "./infrastructure/repositories/sqlite.payment-repository.ts";
// ...use cases, controllers and createPaymentsRouter as above

export function createPaymentsModule(deps: { db: Database.Database; idGenerator: IdGenerator; clock: Clock }): Router {
    // For a quick run without SQLite: new InMemoryPaymentRepository() (./infrastructure/repositories/in-memory.payment-repository.ts)
    const paymentRepository = new SQLitePaymentRepository(deps.db);
    const {idGenerator, clock} = deps;

    return createPaymentsRouter(
        new CreatePaymentController(new CreatePaymentUseCase({paymentRepository, idGenerator, clock})),
        // ...the other four controllers, as above
    );
}
```

`src/main.ts` owns the connection's lifecycle:

```ts
import Database from 'better-sqlite3';
import {fileURLToPath} from "node:url";
// ...

//! Database
// Resolved from this file, not from the working directory, so the database always lands in <project>/data.
// Every module receives this same connection, so all of them live in the same database file.
const databasePath = fileURLToPath(new URL('../data/clean-database.db', import.meta.url));
const db = new Database(databasePath);
db.pragma('journal_mode = WAL');

//! Services
const idGenerator = new CryptoIdGenerator();
const clock = new SystemClock();

//! Routes
const router = Router();
router.use('/', createPublicRouter());
router.use('/users', createUsersModule({db, idGenerator}));
router.use('/payments', createPaymentsModule({db, idGenerator, clock}));
router.use('/products', createProductsModule({db, idGenerator}));
```

### 7c. Switching from a central root to per-module wiring

A central `app.composition.ts` grows by about ten lines and ten imports per CRUD module, and past two or three modules it becomes hard to read. When the user asks to slim it down, move to per-module wiring rather than mixing styles or splitting the central file into helpers. This is how `clean-backend` made the switch. Behaviour doesn't change, and no domain, application, infrastructure or presentation file is touched:

1. **One composition per module.** For each module in the central root, create `src/<module>/<module>.composition.ts` as in 7b. Move that module's imports into it and inline the `new` chain (`new XController(new XUseCase({xRepository, ...}))`). Keep the repository the central root actually used (SQLite, in-memory, ...), with a one-line comment naming the alternative.
2. **Shared things go to `main.ts`.** The database connection (path, pragmas), `CryptoIdGenerator`, `SystemClock` and anything else the central root created once move to `main.ts`, together with the router mounts and `createPublicRouter()`. Keep the path the same: `main.ts` and `app.composition.ts` both live in `src/`, so `new URL('../data/...', import.meta.url)` still resolves to the same file.
3. **Delete `src/app.composition.ts`.** First grep that only `main.ts` imports `createApp`.
4. **Update `AGENTS.md`:** the folder structure (`main.ts`, `<module>/<module>.composition.ts`), a **Wiring** section saying the style is per-module, and every sentence that named `app.composition.ts` as the owner of wiring or of the database connection.
5. **Verify** as in section 10, including a smoke run. The `/` route and an unknown path (404) prove `main.ts` mounts correctly. One route per module proves each composition is wired.

## 8. READMEs

Add a short README to each new folder: `<module>/domain`, `domain/entities`, `domain/repositories`, `application`, `application/use-cases`, `infrastructure`, `infrastructure/repositories`, `presentation`. Use one heading and one or two sentences, matching the existing ones. For example:

`src/payments/application/use-cases/README.md`

```md
# Use Cases

Each file represents a concrete payment action of the application: create, list, find by id, update and delete a payment. It exists only to gather all the steps that are necessary to make that action.
```

## 9. Tests

Test files mirror `src/` under `tests/<module>/...`. Write tests for the entity, the repository and each use case. Controllers and routes are covered by the manual HTTP check instead.

`tests/payments/domain/entities/payment.entity.test.ts`

```ts
import {describe, expect, test} from "vitest";
import {Payment, type PaymentStatus} from "../../../../src/payments/domain/entities/payment.entity.ts";
import {ValidationError} from "../../../../src/shared/domain/errors/domain.errors.ts";

const id = '11111111-1111-4111-8111-111111111111';
const customerId = '22222222-2222-4222-8222-222222222222';
const createdAt = new Date('2026-01-01T10:00:00.000Z');
const later = new Date('2026-01-02T10:00:00.000Z');

const validInput = {id, reference: 'INV-001', amount: 100, customerId, now: createdAt};

describe('Payment Entity', () => {
    test('creates a pending payment with normalized reference and timestamps set to now', () => {
        const payment = Payment.create({...validInput, reference: '   INV-001  '});

        expect(payment).toBeInstanceOf(Payment);
        expect(payment.id).toBe(id);
        expect(payment.reference).toBe('INV-001');
        expect(payment.amount).toBe(100);
        expect(payment.customerId).toBe(customerId);
        expect(payment.status).toBe('pending');
        expect(payment.createdAt).toBe(createdAt);
        expect(payment.updatedAt).toBe(createdAt);
    });

    test('creates a payment with an explicit status', () => {
        expect(Payment.create({...validInput, status: 'completed'}).status).toBe('completed');
    });

    test.each(['', '   ', '\t\n'])('rejects empty reference %j', (reference) => {
        expect(() => Payment.create({...validInput, reference})).toThrow(
            new ValidationError('The reference is required.')
        );
    });

    test.each([0, -1, NaN, Infinity])('rejects invalid amount %j', (amount) => {
        expect(() => Payment.create({...validInput, amount})).toThrow(
            new ValidationError('The amount must be a positive number.')
        );
    });

    test('rejects an unknown status', () => {
        expect(() => Payment.create({...validInput, status: 'paid' as PaymentStatus})).toThrow(
            new ValidationError('The status paid is not valid.')
        );
    });

    test.each(['', 'abc', '11111111111141118111111111111111'])('rejects invalid id %j', (invalidId) => {
        expect(() => Payment.create({...validInput, id: invalidId})).toThrow(
            new ValidationError('The id must be a valid UUID.')
        );
    });

    test.each(['', 'customer-1'])('rejects invalid customerId %j', (invalidCustomerId) => {
        expect(() => Payment.create({...validInput, customerId: invalidCustomerId})).toThrow(
            new ValidationError('The customerId must be a valid UUID.')
        );
    });

    test('update returns a new payment with the changes and a refreshed updatedAt', () => {
        const payment = Payment.create(validInput);

        const updated = payment.update({reference: ' INV-002 ', amount: 250, status: 'completed'}, later);

        expect(updated).not.toBe(payment);
        expect(updated.reference).toBe('INV-002');
        expect(updated.amount).toBe(250);
        expect(updated.status).toBe('completed');
        expect(updated.updatedAt).toBe(later);
        expect(updated.id).toBe(id);
        expect(updated.customerId).toBe(customerId);
        expect(updated.createdAt).toBe(createdAt);
        expect(payment.status).toBe('pending');
    });

    test('update keeps fields that are not provided', () => {
        const updated = Payment.create(validInput).update({status: 'failed'}, later);

        expect(updated.reference).toBe('INV-001');
        expect(updated.amount).toBe(100);
        expect(updated.status).toBe('failed');
    });

    test('update validates the changes', () => {
        const payment = Payment.create(validInput);

        expect(() => payment.update({amount: -5}, later)).toThrow(
            new ValidationError('The amount must be a positive number.')
        );
    });

    test('prevents payment data from being modified at runtime', () => {
        const payment = Payment.create(validInput);

        expect(Reflect.set(payment, 'amount', 1)).toBe(false);
        expect(Reflect.set(payment, 'status', 'refunded')).toBe(false);
        expect(payment.amount).toBe(100);
        expect(payment.status).toBe('pending');
    });
});
```

`tests/payments/infrastructure/repositories/in-memory.payment-repository.test.ts`

```ts
import {beforeEach, describe, expect, test} from "vitest";
import {InMemoryPaymentRepository} from "../../../../src/payments/infrastructure/repositories/in-memory.payment-repository.ts";
import {Payment} from "../../../../src/payments/domain/entities/payment.entity.ts";

const customerId = '22222222-2222-4222-8222-222222222222';
const now = new Date('2026-01-01T10:00:00.000Z');

const makePayment = (id: string, reference = 'INV-001') =>
    Payment.create({id, reference, amount: 100, customerId, now});

describe('InMemoryPaymentRepository', () => {
    let repository: InMemoryPaymentRepository;

    beforeEach(() => {
        repository = new InMemoryPaymentRepository();
    });

    test('returns undefined when the payment does not exist', async () => {
        await expect(repository.findById('11111111-1111-4111-8111-111111111111')).resolves.toBeUndefined();
    });

    test('saves a payment and finds it by id', async () => {
        const payment = makePayment('11111111-1111-4111-8111-111111111111');

        await repository.save(payment);

        await expect(repository.findById(payment.id)).resolves.toBe(payment);
    });

    test('save replaces a stored payment with the same id', async () => {
        const original = makePayment('11111111-1111-4111-8111-111111111111');
        await repository.save(original);
        const updated = original.update({status: 'completed'}, now);

        await repository.save(updated);

        await expect(repository.findById(original.id)).resolves.toBe(updated);
        await expect(repository.findAll()).resolves.toHaveLength(1);
    });

    test('lists all stored payments', async () => {
        const first = makePayment('11111111-1111-4111-8111-111111111111');
        const second = makePayment('33333333-3333-4333-8333-333333333333', 'INV-002');
        await repository.save(first);
        await repository.save(second);

        await expect(repository.findAll()).resolves.toEqual([first, second]);
    });

    test('deletes a payment', async () => {
        const payment = makePayment('11111111-1111-4111-8111-111111111111');
        await repository.save(payment);

        await repository.delete(payment.id);

        await expect(repository.findById(payment.id)).resolves.toBeUndefined();
    });
});
```

`tests/payments/application/use-cases/create-payment.use-case.test.ts`

```ts
import {beforeEach, describe, expect, test} from "vitest";
import {CreatePaymentUseCase} from "../../../../src/payments/application/use-cases/create-payment.use-case.ts";
import {InMemoryPaymentRepository} from "../../../../src/payments/infrastructure/repositories/in-memory.payment-repository.ts";
import {Payment} from "../../../../src/payments/domain/entities/payment.entity.ts";
import {ValidationError} from "../../../../src/shared/domain/errors/domain.errors.ts";
import type {IdGenerator} from "../../../../src/shared/domain/services/id-generator.ts";
import type {Clock} from "../../../../src/shared/domain/services/clock.ts";

const fixedId = '11111111-1111-4111-8111-111111111111';
const fixedNow = new Date('2026-01-01T10:00:00.000Z');
const customerId = '22222222-2222-4222-8222-222222222222';

class FixedIdGenerator implements IdGenerator {
    generate(): string {
        return fixedId;
    }
}

class FixedClock implements Clock {
    now(): Date {
        return fixedNow;
    }
}

describe('CreatePaymentUseCase', () => {
    let repository: InMemoryPaymentRepository;
    let useCase: CreatePaymentUseCase;

    beforeEach(() => {
        repository = new InMemoryPaymentRepository();
        useCase = new CreatePaymentUseCase({
            paymentRepository: repository,
            idGenerator: new FixedIdGenerator(),
            clock: new FixedClock(),
        });
    });

    test('creates a payment with a generated id and the current time, and persists it', async () => {
        const payment = await useCase.execute({reference: ' INV-001 ', amount: 100, customerId});

        expect(payment).toBeInstanceOf(Payment);
        expect(payment.id).toBe(fixedId);
        expect(payment.reference).toBe('INV-001');
        expect(payment.status).toBe('pending');
        expect(payment.createdAt).toBe(fixedNow);
        expect(payment.updatedAt).toBe(fixedNow);
        await expect(repository.findById(fixedId)).resolves.toBe(payment);
    });

    test('rejects invalid data and persists nothing', async () => {
        await expect(useCase.execute({reference: 'INV-001', amount: 0, customerId})).rejects.toThrow(
            new ValidationError('The amount must be a positive number.')
        );
        await expect(repository.findAll()).resolves.toEqual([]);
    });
});
```

`tests/payments/application/use-cases/update-payment.use-case.test.ts`

```ts
import {beforeEach, describe, expect, test} from "vitest";
import {UpdatePaymentUseCase} from "../../../../src/payments/application/use-cases/update-payment.use-case.ts";
import {InMemoryPaymentRepository} from "../../../../src/payments/infrastructure/repositories/in-memory.payment-repository.ts";
import {Payment} from "../../../../src/payments/domain/entities/payment.entity.ts";
import {NotFoundError, ValidationError} from "../../../../src/shared/domain/errors/domain.errors.ts";
import type {Clock} from "../../../../src/shared/domain/services/clock.ts";

const id = '11111111-1111-4111-8111-111111111111';
const createdAt = new Date('2026-01-01T10:00:00.000Z');
const fixedNow = new Date('2026-01-02T10:00:00.000Z');

class FixedClock implements Clock {
    now(): Date {
        return fixedNow;
    }
}

describe('UpdatePaymentUseCase', () => {
    let repository: InMemoryPaymentRepository;
    let useCase: UpdatePaymentUseCase;
    let original: Payment;

    beforeEach(async () => {
        repository = new InMemoryPaymentRepository();
        useCase = new UpdatePaymentUseCase({paymentRepository: repository, clock: new FixedClock()});
        original = Payment.create({
            id, reference: 'INV-001', amount: 100,
            customerId: '22222222-2222-4222-8222-222222222222', now: createdAt,
        });
        await repository.save(original);
    });

    test('applies the changes, refreshes updatedAt and persists the result', async () => {
        const updated = await useCase.execute(id, {amount: 150, status: 'completed'});

        expect(updated.amount).toBe(150);
        expect(updated.status).toBe('completed');
        expect(updated.reference).toBe('INV-001');
        expect(updated.createdAt).toBe(createdAt);
        expect(updated.updatedAt).toBe(fixedNow);
        await expect(repository.findById(id)).resolves.toBe(updated);
    });

    test('rejects when the payment does not exist', async () => {
        await expect(useCase.execute('33333333-3333-4333-8333-333333333333', {status: 'completed'}))
            .rejects.toThrow(new NotFoundError('Payment not found.'));
    });

    test('rejects invalid changes and keeps the stored payment', async () => {
        await expect(useCase.execute(id, {reference: '  '})).rejects.toThrow(
            new ValidationError('The reference is required.')
        );
        await expect(repository.findById(id)).resolves.toBe(original);
    });
});
```

`tests/payments/application/use-cases/delete-payment.use-case.test.ts`

```ts
import {beforeEach, describe, expect, test} from "vitest";
import {DeletePaymentUseCase} from "../../../../src/payments/application/use-cases/delete-payment.use-case.ts";
import {InMemoryPaymentRepository} from "../../../../src/payments/infrastructure/repositories/in-memory.payment-repository.ts";
import {Payment} from "../../../../src/payments/domain/entities/payment.entity.ts";
import {NotFoundError} from "../../../../src/shared/domain/errors/domain.errors.ts";

const id = '11111111-1111-4111-8111-111111111111';

describe('DeletePaymentUseCase', () => {
    let repository: InMemoryPaymentRepository;
    let useCase: DeletePaymentUseCase;

    beforeEach(() => {
        repository = new InMemoryPaymentRepository();
        useCase = new DeletePaymentUseCase({paymentRepository: repository});
    });

    test('deletes an existing payment', async () => {
        await repository.save(Payment.create({
            id, reference: 'INV-001', amount: 100,
            customerId: '22222222-2222-4222-8222-222222222222', now: new Date(),
        }));

        await useCase.execute(id);

        await expect(repository.findById(id)).resolves.toBeUndefined();
    });

    test('rejects when the payment does not exist', async () => {
        await expect(useCase.execute(id)).rejects.toThrow(new NotFoundError('Payment not found.'));
    });
});
```

The find and list use-case tests follow the same pattern: a happy path, plus `NotFoundError` for find.

## 10. Verify

1. `npx tsc`: no errors.
2. `npm test`: everything green.
3. `node .claude/skills/clean-architecture/scripts/check-architecture.mjs .`: no violations.
4. Start the server on a spare port (`PORT=3917 node src/main.ts &`, note the PID) and curl each route: POST 201, GET list 200, GET by id 200, PATCH 200, PATCH `{}` 400, invalid field 400, DELETE 204, GET after delete 404, PUT on the collection 405. Stop the server by its PID.

## 11. Variations

- **No timestamps** (e.g. a product with only id/name/price/...): `create(input & {id})`; `update(changes)` takes no `now`; neither use case injects `Clock`. Only `CreateXUseCase` injects `IdGenerator`.
- **Only `createdAt`**: `create` takes `now`; `update(changes)` keeps `createdAt` and takes no `now`; `UpdateXUseCase({xRepository})` has no `clock`.
- **Uniqueness rule** (the users module does this for email): the use case checks the finder first and throws `ConflictError('...')`; the in-memory repository guards it as well.
- **Normalization shared with lookups**: put it in `create()` and expose a static helper (`User.normalizeEmail`) so use cases normalize search input the same way.
- **List fields**: freeze them too, or `Object.freeze(this)` would still allow `product.images.push(...)`. Trim each item, validate it, then store a frozen copy, so the caller's array can't change the entity afterwards either:
  ```ts
  const images = props.images.map((image) => image.trim());
  for (const image of images) {
      if (!Product.isHttpUrl(image)) throw new ValidationError(`The image ${image} must be a valid http(s) URL.`);
  }
  return new Product({...props, images: Object.freeze(images)});

  private static isHttpUrl(value: string): boolean {
      if (!URL.canParse(value)) return false;
      const {protocol} = new URL(value);
      return protocol === 'http:' || protocol === 'https:';
  }
  ```
  Type the field `readonly string[]`. In zod use `z.array(z.string({error: '...'}), {error: '<field> must be a list of ...'}).optional()`. Test it with `expect(() => (product.images as string[]).push('x')).toThrow(TypeError)`.
- **Whole-number rules**: `if (!Number.isInteger(props.stock) || props.stock < 0) throw new ValidationError('The stock must be a whole number of zero or more.');`
- **Update schema with many optional fields**: `.refine((body) => Object.values(body).some((v) => v !== undefined), {error: 'At least one of ... is required'})`.
- **Referencing another module** (e.g. checking that a `customerId` exists): never import the other module. Define an interface such as `CustomerExistenceChecker` in `<module>/domain/services/`, implement it in `<module>/infrastructure/` on top of the other module's repository, and inject it from the composition (central root, or `main.ts` passing it into `create<Module>Module`). Add READMEs for the new folders.
- **Duplicated helper across modules** (a regex, a validator): move it to `src/shared/domain/validators/` with a README, a test, and an entry in the `AGENTS.md` folder tree. This is how `isUuid` came about.
- **New error kind**: add the class to `domain.errors.ts`, map it in `error-handler.ts` with a `return;` at the end of the branch, and assert it in tests by class and message.
