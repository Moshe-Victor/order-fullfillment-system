# Recipe: add a feature module to a frontend

This is the frontend recipe: React + Vite, with the same module and layer structure as the backend. Every code block below is the **real file** from a verified `products` module that passes `npx tsc`, `npm test` and `npm run build` in a project scaffolded from `assets/frontend-template`. To build another module, keep the shape, rename `Product`/`product`/`products`, and adapt the fields and rules.

## Contents
1. What changes compared with the backend
2. Decide the open questions
3. Domain: entity
4. Domain: repository contract
5. Infrastructure: HTTP and in-memory repositories
6. Application: use cases
7. Presentation (React): context, hook, components, page
8. Wiring (central root or per module)
9. READMEs
10. Tests
11. Verify
12. Variations and other frameworks

---

## 1. What changes compared with the backend

| | Backend | Frontend |
|---|---|---|
| Who assigns ids | The use case, through `IdGenerator` | The backend. `create()` receives the id from the API response, and `validateDraft()` validates form data that has no id yet |
| Main repository | `InMemory<X>Repository`, standing in for a database | `Http<X>Repository` (backend API, via `fetchJson`); `InMemory<X>Repository` for tests and offline work |
| Repository `create` | `save(entity)` | `create(draft)`, which returns the stored entity |
| Missing record on update/delete | The use case checks and throws `NotFoundError` | The repository throws `NotFoundError` (the backend answers 404) |
| Presentation | zod schemas, controllers, Express router | A React context that injects the use cases, hooks, components and pages |
| Composition returns | A `Router` | A React element (provider + page) |

The domain, application, naming, header comments, errors and testing rules are the same as in the backend.

## 2. Decide the open questions

Use the same defaults table as the backend recipe (statuses, numeric rules, optional text, list fields). Questions specific to the frontend:

| Question | Default |
|---|---|
| Endpoint path | `${VITE_API_URL}/<module plural>`, matching the backend module |
| Which screens | A list page with a create form and delete. Add detail/edit pages only when asked |
| Validate before sending? | Yes: the use case runs the entity rules first, and the backend validates again |
| UI library / styling | None. Plain elements, so the structure stays obvious; follow the project's library if it has one |
| Routing library | None for a single page. If the project uses a router, mount the page as a route in the composition |

## 3. Domain: entity

`src/products/domain/entities/product.entity.ts`

```ts
// Domain entity. Represents a catalogue product as the frontend understands it, with the rules it must satisfy to be valid.
// The same rules validate drafts before they are sent and the data that comes back from the API.
// Without it, the UI could submit invalid products or render malformed API responses without noticing.

// The private constructor enforces object creation through `create()`, and `update()` returns a new instance.
// `readonly` prevents modifications at compile time in TypeScript, while `Object.freeze` prevents modifications at runtime.
// The id is assigned by the backend; `create()` receives it when rebuilding a product from an API response.

import {ValidationError} from "../../../shared/domain/errors/domain.errors.ts";
import {isUuid} from "../../../shared/domain/validators/uuid.validator.ts";

export interface CreateProductData {
    name: string;
    price: number;
    stock: number;
    category: string;
    description?: string;
}

export interface UpdateProductData {
    name?: string;
    price?: number;
    stock?: number;
    category?: string;
    description?: string;
}

interface ProductFields {
    name: string;
    price: number;
    stock: number;
    description: string;
    category: string;
}

export class Product {
    readonly id: string; // UUID, assigned by the backend
    readonly name: string;
    readonly price: number;
    readonly stock: number;
    readonly description: string;
    readonly category: string;

    private constructor(id: string, fields: ProductFields) {
        this.id = id;
        this.name = fields.name;
        this.price = fields.price;
        this.stock = fields.stock;
        this.description = fields.description;
        this.category = fields.category;

        Object.freeze(this);
    }

    static create(input: CreateProductData & { id: string }): Product {
        if (!isUuid(input.id)) {
            throw new ValidationError('The id must be a valid UUID.');
        }

        return new Product(input.id, Product.validate(input));
    }

    // Validates and normalizes a draft before it is sent to the backend (which assigns the id).
    static validateDraft(input: CreateProductData): CreateProductData {
        return Product.validate(input);
    }

    // Returns a new Product with the given changes applied; the id never changes.
    update(changes: UpdateProductData): Product {
        return Product.create({
            id: this.id,
            name: changes.name ?? this.name,
            price: changes.price ?? this.price,
            stock: changes.stock ?? this.stock,
            description: changes.description ?? this.description,
            category: changes.category ?? this.category,
        });
    }

    private static validate(input: CreateProductData): ProductFields {
        const name = input.name.trim();
        const category = input.category.trim();
        const description = (input.description ?? '').trim();

        if (!name) {
            throw new ValidationError('The name is required.');
        }
        if (!Number.isFinite(input.price) || input.price <= 0) {
            throw new ValidationError('The price must be a positive number.');
        }
        if (!Number.isInteger(input.stock) || input.stock < 0) {
            throw new ValidationError('The stock must be a whole number of zero or more.');
        }
        if (!category) {
            throw new ValidationError('The category is required.');
        }

        return {name, price: input.price, stock: input.stock, description, category};
    }
}
```

## 4. Domain: repository contract

`src/products/domain/repositories/product.repository.ts`

```ts
// Domain contract. Defines how the frontend retrieves and changes products without saying where they live (HTTP API, memory, cache).
// Inverts the dependency so that the product use cases point towards an abstraction.
// Without it, the use cases would call `fetch` directly and could not run in tests or against another data source.

import type {CreateProductData, Product, UpdateProductData} from "../entities/product.entity.ts";

export interface ProductRepository {
    findAll(): Promise<Product[]>;
    findById(id: string): Promise<Product | undefined>;
    // The data source assigns the id and returns the stored product.
    create(data: CreateProductData): Promise<Product>;
    // Throws NotFoundError when the product does not exist.
    update(id: string, changes: UpdateProductData): Promise<Product>;
    // Throws NotFoundError when the product does not exist.
    delete(id: string): Promise<void>;
}
```

## 5. Infrastructure: repositories

`fetchJson` (in `src/shared/infrastructure/http/fetch-json.ts`, part of the template) maps 400/404/409 to `ValidationError` / `NotFoundError` / `ConflictError`, so use cases and hooks never see HTTP. Inject `fetchFn` instead of calling the global `fetch`, so tests can pass a fake.

`src/products/infrastructure/repositories/http.product-repository.ts`

```ts
// Infrastructure implementation of the `ProductRepository` domain contract that talks to the backend REST API.
// It maps JSON responses back into validated `Product` entities and HTTP errors into domain errors (via `fetchJson`).
// Without it, the domain contract would have no implementation that reaches the real backend.

import type {ProductRepository} from "../../domain/repositories/product.repository.ts";
import {type CreateProductData, Product, type UpdateProductData} from "../../domain/entities/product.entity.ts";
import {type FetchFn, fetchJson} from "../../../shared/infrastructure/http/fetch-json.ts";
import {NotFoundError} from "../../../shared/domain/errors/domain.errors.ts";

interface ProductDto {
    id: string;
    name: string;
    price: number;
    stock: number;
    description?: string;
    category: string;
}

export class HttpProductRepository implements ProductRepository {
    private readonly baseUrl: string;
    private readonly fetchFn: FetchFn;

    constructor(baseUrl: string, fetchFn: FetchFn) {
        this.baseUrl = baseUrl;
        this.fetchFn = fetchFn;
    }

    async findAll(): Promise<Product[]> {
        const dtos = await fetchJson<ProductDto[]>(this.fetchFn, this.baseUrl);
        return (dtos ?? []).map((dto) => Product.create(dto));
    }

    async findById(id: string): Promise<Product | undefined> {
        try {
            const dto = await fetchJson<ProductDto>(this.fetchFn, `${this.baseUrl}/${id}`);
            return dto && Product.create(dto);
        } catch (error) {
            if (error instanceof NotFoundError) return undefined;
            throw error;
        }
    }

    async create(data: CreateProductData): Promise<Product> {
        const dto = await fetchJson<ProductDto>(this.fetchFn, this.baseUrl, {method: 'POST', body: JSON.stringify(data)});
        return Product.create(dto!);
    }

    async update(id: string, changes: UpdateProductData): Promise<Product> {
        const dto = await fetchJson<ProductDto>(this.fetchFn, `${this.baseUrl}/${id}`, {method: 'PATCH', body: JSON.stringify(changes)});
        return Product.create(dto!);
    }

    async delete(id: string): Promise<void> {
        await fetchJson(this.fetchFn, `${this.baseUrl}/${id}`, {method: 'DELETE'});
    }
}
```

`src/products/infrastructure/repositories/in-memory.product-repository.ts`

```ts
// Infrastructure implementation of the `ProductRepository` domain contract that keeps products in a Map.
// It lets the use cases be tested, and the UI run, without a backend.
// Without it, every test and offline demo would need a running API.

import type {ProductRepository} from "../../domain/repositories/product.repository.ts";
import {type CreateProductData, Product, type UpdateProductData} from "../../domain/entities/product.entity.ts";
import type {IdGenerator} from "../../../shared/domain/services/id-generator.ts";
import {NotFoundError} from "../../../shared/domain/errors/domain.errors.ts";

export class InMemoryProductRepository implements ProductRepository {
    private readonly products = new Map<string, Product>();
    private readonly idGenerator: IdGenerator;

    constructor(idGenerator: IdGenerator) {
        this.idGenerator = idGenerator;
    }

    async findAll(): Promise<Product[]> {
        return [...this.products.values()];
    }

    async findById(id: string): Promise<Product | undefined> {
        return this.products.get(id);
    }

    async create(data: CreateProductData): Promise<Product> {
        const product = Product.create({...data, id: this.idGenerator.generate()});
        this.products.set(product.id, product);
        return product;
    }

    async update(id: string, changes: UpdateProductData): Promise<Product> {
        const product = this.products.get(id);
        if (!product) throw new NotFoundError('Product not found.');
        const updated = product.update(changes);
        this.products.set(id, updated);
        return updated;
    }

    async delete(id: string): Promise<void> {
        if (!this.products.delete(id)) throw new NotFoundError('Product not found.');
    }
}
```

## 6. Application: use cases

One class per user action. Each depends only on the repository interface.

Each use case constructor takes **one object** typed by an exported `<Action>Dependencies` interface (`CreateProductUseCase` → `CreateProductDependencies`) and destructures it; never positional parameters. Name each dependency after its contract in camelCase (`productRepository`, `idGenerator`, `clock`), and use the same names for the private fields. Call sites then read as named arguments (`new ListProductsUseCase({productRepository})`), and adding a dependency changes one interface instead of the argument order at every `new`.

`src/products/application/use-cases/list-products.use-case.ts`

```ts
// Application use case that lists every product.
// It gives the UI a single entry point for reading products, independent of where they come from.
// Without it, components would depend on the repository (or `fetch`) directly.

import type {Product} from "../../domain/entities/product.entity.ts";
import type {ProductRepository} from "../../domain/repositories/product.repository.ts";

export interface ListProductsDependencies {
    productRepository: ProductRepository;
}

export class ListProductsUseCase {

    private readonly productRepository: ProductRepository;

    constructor({
        productRepository,
    }: ListProductsDependencies) {
        this.productRepository = productRepository;
    }

    async execute(): Promise<Product[]> {
        return this.productRepository.findAll();
    }
}
```

`src/products/application/use-cases/find-product-by-id.use-case.ts`

```ts
// Application use case that retrieves a single product by its id.
// It turns a missing product into a `NotFoundError`, so every screen reports it the same way.
// Without it, each component would have to handle the missing case itself.

import type {Product} from "../../domain/entities/product.entity.ts";
import type {ProductRepository} from "../../domain/repositories/product.repository.ts";
import {NotFoundError} from "../../../shared/domain/errors/domain.errors.ts";

export interface FindProductByIdDependencies {
    productRepository: ProductRepository;
}

export class FindProductByIdUseCase {

    private readonly productRepository: ProductRepository;

    constructor({
        productRepository,
    }: FindProductByIdDependencies) {
        this.productRepository = productRepository;
    }

    async execute(id: string): Promise<Product> {
        const product = await this.productRepository.findById(id);

        if (!product) {
            throw new NotFoundError('Product not found.');
        }

        return product;
    }
}
```

`src/products/application/use-cases/create-product.use-case.ts`

```ts
// Application use case that validates a product draft and asks the repository to create it.
// Validating first gives the user immediate feedback and avoids a round trip for data the backend would reject.
// Without it, components would send unvalidated drafts and duplicate the business rules.

import {type CreateProductData, Product} from "../../domain/entities/product.entity.ts";
import type {ProductRepository} from "../../domain/repositories/product.repository.ts";

export interface CreateProductDependencies {
    productRepository: ProductRepository;
}

export class CreateProductUseCase {

    private readonly productRepository: ProductRepository;

    constructor({
        productRepository,
    }: CreateProductDependencies) {
        this.productRepository = productRepository;
    }

    async execute(input: CreateProductData): Promise<Product> {
        const draft = Product.validateDraft(input);

        return this.productRepository.create(draft);
    }
}
```

`src/products/application/use-cases/update-product.use-case.ts`

```ts
// Application use case that validates changes against the current product, then asks the repository to apply them.
// It coordinates loading, entity validation and saving in a single action.
// Without it, partial updates could skip validation or target products that no longer exist.

import type {Product, UpdateProductData} from "../../domain/entities/product.entity.ts";
import type {ProductRepository} from "../../domain/repositories/product.repository.ts";
import {NotFoundError} from "../../../shared/domain/errors/domain.errors.ts";

export interface UpdateProductDependencies {
    productRepository: ProductRepository;
}

export class UpdateProductUseCase {

    private readonly productRepository: ProductRepository;

    constructor({
        productRepository,
    }: UpdateProductDependencies) {
        this.productRepository = productRepository;
    }

    async execute(id: string, changes: UpdateProductData): Promise<Product> {
        const product = await this.productRepository.findById(id);

        if (!product) {
            throw new NotFoundError('Product not found.');
        }

        product.update(changes); // throws ValidationError before anything is sent

        return this.productRepository.update(id, changes);
    }
}
```

`src/products/application/use-cases/delete-product.use-case.ts`

```ts
// Application use case that removes a product.
// It keeps the UI unaware of how deletion happens; a missing product surfaces as `NotFoundError`.
// Without it, components would call the repository directly.

import type {ProductRepository} from "../../domain/repositories/product.repository.ts";

export interface DeleteProductDependencies {
    productRepository: ProductRepository;
}

export class DeleteProductUseCase {

    private readonly productRepository: ProductRepository;

    constructor({
        productRepository,
    }: DeleteProductDependencies) {
        this.productRepository = productRepository;
    }

    async execute(id: string): Promise<void> {
        await this.productRepository.delete(id);
    }
}
```

## 7. Presentation (React)

This is the only framework-specific layer:
- **Context** (`<module>.context.tsx`) carries the module's use cases. Components never construct them.
- **Hooks** (`hooks/use-<x>.hook.ts`) hold screen state, call use cases, and turn errors into a message.
- **Components** (`components/<x>.component.tsx`) only render props and raise events.
- **Pages** (`pages/<x>.page.tsx`) combine hooks and components.

`src/products/presentation/products.context.tsx`

```tsx
import {createContext, type ReactNode, useContext} from "react";
import type {ListProductsUseCase} from "../application/use-cases/list-products.use-case.ts";
import type {FindProductByIdUseCase} from "../application/use-cases/find-product-by-id.use-case.ts";
import type {CreateProductUseCase} from "../application/use-cases/create-product.use-case.ts";
import type {UpdateProductUseCase} from "../application/use-cases/update-product.use-case.ts";
import type {DeleteProductUseCase} from "../application/use-cases/delete-product.use-case.ts";

// The use cases this module's UI needs. They are created by the composition and injected through
// React context, so components never instantiate dependencies themselves.
export interface ProductsUseCases {
    list: ListProductsUseCase;
    findById: FindProductByIdUseCase;
    create: CreateProductUseCase;
    update: UpdateProductUseCase;
    delete: DeleteProductUseCase;
}

const ProductsContext = createContext<ProductsUseCases | undefined>(undefined);

export function ProductsProvider({useCases, children}: { useCases: ProductsUseCases; children: ReactNode }) {
    return <ProductsContext.Provider value={useCases}>{children}</ProductsContext.Provider>;
}

export function useProductsUseCases(): ProductsUseCases {
    const useCases = useContext(ProductsContext);
    if (!useCases) {
        throw new Error('useProductsUseCases must be used inside <ProductsProvider>.');
    }
    return useCases;
}
```

`src/products/presentation/hooks/use-products.hook.ts`

```ts
import {useCallback, useEffect, useState} from "react";
import type {CreateProductData, Product} from "../../domain/entities/product.entity.ts";
import {useProductsUseCases} from "../products.context.tsx";

// Screen state for the products list. Calls use cases only; turns their errors into a message for the UI.
export function useProducts() {
    const useCases = useProductsUseCases();
    const [products, setProducts] = useState<Product[]>([]);
    const [error, setError] = useState<string | undefined>();
    const [loading, setLoading] = useState(true);

    const run = useCallback(async (action: () => Promise<unknown>) => {
        setError(undefined);
        try {
            await action();
            setProducts(await useCases.list.execute());
        } catch (cause) {
            setError(cause instanceof Error ? cause.message : 'Something went wrong.');
        } finally {
            setLoading(false);
        }
    }, [useCases]);

    useEffect(() => {
        void run(async () => undefined);
    }, [run]);

    return {
        products,
        error,
        loading,
        create: (data: CreateProductData) => run(() => useCases.create.execute(data)),
        remove: (id: string) => run(() => useCases.delete.execute(id)),
    };
}
```

`src/products/presentation/components/product-form.component.tsx`

```tsx
import {type FormEvent, useState} from "react";
import type {CreateProductData} from "../../domain/entities/product.entity.ts";

// Collects raw input only. Business validation happens in the use case (through the entity),
// and its error message is shown by the page.
export function ProductForm({onSubmit}: { onSubmit: (data: CreateProductData) => void }) {
    const [name, setName] = useState('');
    const [price, setPrice] = useState('');
    const [stock, setStock] = useState('');
    const [category, setCategory] = useState('');

    const handleSubmit = (event: FormEvent) => {
        event.preventDefault();
        onSubmit({name, price: Number(price), stock: Number(stock), category});
    };

    return (
        <form onSubmit={handleSubmit}>
            <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)}/>
            <input placeholder="Price" type="number" step="0.01" value={price} onChange={(e) => setPrice(e.target.value)}/>
            <input placeholder="Stock" type="number" value={stock} onChange={(e) => setStock(e.target.value)}/>
            <input placeholder="Category" value={category} onChange={(e) => setCategory(e.target.value)}/>
            <button type="submit">Add product</button>
        </form>
    );
}
```

`src/products/presentation/components/product-list.component.tsx`

```tsx
import type {Product} from "../../domain/entities/product.entity.ts";

export function ProductList({products, onDelete}: { products: Product[]; onDelete: (id: string) => void }) {
    if (products.length === 0) {
        return <p>No products yet.</p>;
    }

    return (
        <ul>
            {products.map((product) => (
                <li key={product.id}>
                    <strong>{product.name}</strong> ({product.category}): {product.price.toFixed(2)}, {product.stock} in stock
                    <button type="button" onClick={() => onDelete(product.id)}>Delete</button>
                </li>
            ))}
        </ul>
    );
}
```

`src/products/presentation/pages/products.page.tsx`

```tsx
import {useProducts} from "../hooks/use-products.hook.ts";
import {ProductForm} from "../components/product-form.component.tsx";
import {ProductList} from "../components/product-list.component.tsx";

export function ProductsPage() {
    const {products, error, loading, create, remove} = useProducts();

    return (
        <section>
            <h2>Products</h2>
            <ProductForm onSubmit={create}/>
            {error && <p role="alert">{error}</p>}
            {loading ? <p>Loading…</p> : <ProductList products={products} onDelete={remove}/>}
        </section>
    );
}
```

## 8. Wiring

The composition root is **optional**. A `src/app.composition.tsx` file means the central style, and `src/<module>/<module>.composition.tsx` files mean the per-module style. Follow the project's style and don't mix the two.

### 8a. Central root (`src/app.composition.tsx` exists)

`src/app.composition.tsx`

```tsx
// Composition root. The only place where concrete implementations are created and injected into use cases,
// and where feature modules are plugged into the application shell.
// Keeping all wiring here lets every inner layer depend on interfaces only (Dependency Inversion).
// Without it, use cases would instantiate their own dependencies and could not be tested with fakes.

import {App} from "./ui/presentation/app.component.tsx";
import {CryptoIdGenerator} from "./shared/infrastructure/services/crypto.id-generator.ts";
import {SystemClock} from "./shared/infrastructure/services/system.clock.ts";
import {HttpProductRepository} from "./products/infrastructure/repositories/http.product-repository.ts";
import {ListProductsUseCase} from "./products/application/use-cases/list-products.use-case.ts";
import {FindProductByIdUseCase} from "./products/application/use-cases/find-product-by-id.use-case.ts";
import {CreateProductUseCase} from "./products/application/use-cases/create-product.use-case.ts";
import {UpdateProductUseCase} from "./products/application/use-cases/update-product.use-case.ts";
import {DeleteProductUseCase} from "./products/application/use-cases/delete-product.use-case.ts";
import {ProductsProvider} from "./products/presentation/products.context.tsx";
import {ProductsPage} from "./products/presentation/pages/products.page.tsx";

export function createApp() {
    const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

    //! Repositories
    const productRepository = new HttpProductRepository(`${apiUrl}/products`, fetch.bind(globalThis));

    //! Services
    const idGenerator = new CryptoIdGenerator();
    const clock = new SystemClock();

    //! products cases
    const productsUseCases = {
        list: new ListProductsUseCase({productRepository}),
        findById: new FindProductByIdUseCase({productRepository}),
        create: new CreateProductUseCase({productRepository}),
        update: new UpdateProductUseCase({productRepository}),
        delete: new DeleteProductUseCase({productRepository}),
    };


    return (
        <App>
            <ProductsProvider useCases={productsUseCases}>
                <ProductsPage/>
            </ProductsProvider>
        </App>
    );
}
```

`main.tsx` renders `createApp()` and stays unchanged.

### 8b. Per module (no central root)

`src/products/products.composition.tsx`

```tsx
// Module composition. Creates this module's concrete dependencies and use cases and returns the wired UI.
// It replaces a central composition root: each module wires itself, and `main.tsx` only mounts the modules.
// Without it (or a central root), components would have to create their own repositories and use cases.

import {HttpProductRepository} from "./infrastructure/repositories/http.product-repository.ts";
import {ListProductsUseCase} from "./application/use-cases/list-products.use-case.ts";
import {FindProductByIdUseCase} from "./application/use-cases/find-product-by-id.use-case.ts";
import {CreateProductUseCase} from "./application/use-cases/create-product.use-case.ts";
import {UpdateProductUseCase} from "./application/use-cases/update-product.use-case.ts";
import {DeleteProductUseCase} from "./application/use-cases/delete-product.use-case.ts";
import {ProductsProvider} from "./presentation/products.context.tsx";
import {ProductsPage} from "./presentation/pages/products.page.tsx";
import type {FetchFn} from "../shared/infrastructure/http/fetch-json.ts";

export function createProductsModule(config: { apiUrl: string; fetchFn: FetchFn }) {
    const repository = new HttpProductRepository(`${config.apiUrl}/products`, config.fetchFn);

    const useCases = {
        list: new ListProductsUseCase({productRepository: repository}),
        findById: new FindProductByIdUseCase({productRepository: repository}),
        create: new CreateProductUseCase({productRepository: repository}),
        update: new UpdateProductUseCase({productRepository: repository}),
        delete: new DeleteProductUseCase({productRepository: repository}),
    };

    return (
        <ProductsProvider useCases={useCases}>
            <ProductsPage/>
        </ProductsProvider>
    );
}
```

`src/main.tsx`

```tsx
import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {App} from "./ui/presentation/app.component.tsx";
import {createProductsModule} from "./products/products.composition.tsx";

// Without a central composition root, each module wires itself in `<module>/<module>.composition.tsx`
// and is mounted here. Shared configuration and services are created once and passed in.
const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
const fetchFn = fetch.bind(globalThis);

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <App>
            {createProductsModule({apiUrl, fetchFn})}
        </App>
    </StrictMode>
);
```

## 9. READMEs

Add a short README to each new folder, matching the backend style. For presentation, say that it is the only React-aware part of the module.

## 10. Tests

Test files mirror `src/` under `tests/<module>/...`. Write tests for the entity, both repositories (the HTTP one against a fake `fetchFn`) and each use case (against the in-memory repository). Presentation is covered by `npm run build` and by running the app.

`tests/products/domain/entities/product.entity.test.ts`

```ts
import {describe, expect, test} from "vitest";
import {Product} from "../../../../src/products/domain/entities/product.entity.ts";
import {ValidationError} from "../../../../src/shared/domain/errors/domain.errors.ts";

const id = '11111111-1111-4111-8111-111111111111';
const draft = {name: 'Mouse', price: 20, stock: 5, category: 'Peripherals'};

describe('Product Entity', () => {
    test('creates a product from API data with normalized text fields', () => {
        const product = Product.create({id, ...draft, name: '  Mouse ', category: ' Peripherals ', description: ' Wireless '});

        expect(product).toBeInstanceOf(Product);
        expect(product.id).toBe(id);
        expect(product.name).toBe('Mouse');
        expect(product.category).toBe('Peripherals');
        expect(product.description).toBe('Wireless');
    });

    test('validateDraft normalizes a draft without an id', () => {
        expect(Product.validateDraft({...draft, name: ' Mouse '})).toEqual({...draft, description: ''});
    });

    test.each(['', '   '])('rejects empty name %j', (name) => {
        expect(() => Product.validateDraft({...draft, name})).toThrow(new ValidationError('The name is required.'));
    });

    test.each([0, -1, NaN])('rejects invalid price %j', (price) => {
        expect(() => Product.validateDraft({...draft, price})).toThrow(
            new ValidationError('The price must be a positive number.')
        );
    });

    test.each([-1, 1.5])('rejects invalid stock %j', (stock) => {
        expect(() => Product.validateDraft({...draft, stock})).toThrow(
            new ValidationError('The stock must be a whole number of zero or more.')
        );
    });

    test('rejects an empty category', () => {
        expect(() => Product.validateDraft({...draft, category: ' '})).toThrow(
            new ValidationError('The category is required.')
        );
    });

    test('rejects an invalid id coming from the API', () => {
        expect(() => Product.create({id: 'abc', ...draft})).toThrow(new ValidationError('The id must be a valid UUID.'));
    });

    test('update returns a new validated product and keeps the id', () => {
        const product = Product.create({id, ...draft});

        const updated = product.update({stock: 2});

        expect(updated).not.toBe(product);
        expect(updated.id).toBe(id);
        expect(updated.stock).toBe(2);
        expect(() => product.update({price: 0})).toThrow(new ValidationError('The price must be a positive number.'));
    });

    test('prevents product data from being modified at runtime', () => {
        const product = Product.create({id, ...draft});

        expect(Reflect.set(product, 'price', 1)).toBe(false);
        expect(product.price).toBe(20);
    });
});
```

`tests/products/infrastructure/repositories/http.product-repository.test.ts`

```ts
import {describe, expect, test} from "vitest";
import {HttpProductRepository} from "../../../../src/products/infrastructure/repositories/http.product-repository.ts";
import {Product} from "../../../../src/products/domain/entities/product.entity.ts";
import {NotFoundError, ValidationError} from "../../../../src/shared/domain/errors/domain.errors.ts";
import type {FetchFn} from "../../../../src/shared/infrastructure/http/fetch-json.ts";

const baseUrl = 'http://api.test/products';
const dto = {id: '11111111-1111-4111-8111-111111111111', name: 'Mouse', price: 20, stock: 5, category: 'Peripherals', description: ''};

// Fake fetch that records requests and replies with a fixed status and body.
function fakeFetch(status: number, body?: unknown) {
    const requests: { url: string; init?: RequestInit }[] = [];
    const fetchFn: FetchFn = async (url, init) => {
        requests.push({url, init});
        return new Response(body === undefined ? null : JSON.stringify(body), {status});
    };
    return {fetchFn, requests};
}

describe('HttpProductRepository', () => {
    test('findAll maps the response into Product entities', async () => {
        const {fetchFn, requests} = fakeFetch(200, [dto]);

        const products = await new HttpProductRepository(baseUrl, fetchFn).findAll();

        expect(requests[0].url).toBe(baseUrl);
        expect(products).toHaveLength(1);
        expect(products[0]).toBeInstanceOf(Product);
        expect(products[0].name).toBe('Mouse');
    });

    test('findById returns undefined on 404', async () => {
        const {fetchFn} = fakeFetch(404, {error: 'Product not found.'});

        await expect(new HttpProductRepository(baseUrl, fetchFn).findById(dto.id)).resolves.toBeUndefined();
    });

    test('create POSTs the draft and returns the stored product', async () => {
        const {fetchFn, requests} = fakeFetch(201, dto);

        const product = await new HttpProductRepository(baseUrl, fetchFn)
            .create({name: 'Mouse', price: 20, stock: 5, category: 'Peripherals'});

        expect(requests[0].init?.method).toBe('POST');
        expect(JSON.parse(String(requests[0].init?.body))).toEqual({name: 'Mouse', price: 20, stock: 5, category: 'Peripherals'});
        expect(product.id).toBe(dto.id);
    });

    test('update PATCHes the changes', async () => {
        const {fetchFn, requests} = fakeFetch(200, {...dto, stock: 1});

        const product = await new HttpProductRepository(baseUrl, fetchFn).update(dto.id, {stock: 1});

        expect(requests[0].url).toBe(`${baseUrl}/${dto.id}`);
        expect(requests[0].init?.method).toBe('PATCH');
        expect(product.stock).toBe(1);
    });

    test('delete sends DELETE and propagates NotFoundError', async () => {
        const {fetchFn, requests} = fakeFetch(404, {error: 'Product not found.'});

        await expect(new HttpProductRepository(baseUrl, fetchFn).delete(dto.id)).rejects.toThrow(
            new NotFoundError('Product not found.')
        );
        expect(requests[0].init?.method).toBe('DELETE');
    });

    test('surfaces backend validation errors as ValidationError', async () => {
        const {fetchFn} = fakeFetch(400, {error: 'The price must be a positive number.'});

        await expect(new HttpProductRepository(baseUrl, fetchFn).create({name: 'X', price: 1, stock: 1, category: 'c'}))
            .rejects.toThrow(new ValidationError('The price must be a positive number.'));
    });
});
```

`tests/products/application/use-cases/create-product.use-case.test.ts`

```ts
import {beforeEach, describe, expect, test} from "vitest";
import {CreateProductUseCase} from "../../../../src/products/application/use-cases/create-product.use-case.ts";
import {InMemoryProductRepository} from "../../../../src/products/infrastructure/repositories/in-memory.product-repository.ts";
import {ValidationError} from "../../../../src/shared/domain/errors/domain.errors.ts";
import type {IdGenerator} from "../../../../src/shared/domain/services/id-generator.ts";

const fixedId = '11111111-1111-4111-8111-111111111111';

class FixedIdGenerator implements IdGenerator {
    generate(): string {
        return fixedId;
    }
}

describe('CreateProductUseCase', () => {
    let repository: InMemoryProductRepository;
    let useCase: CreateProductUseCase;

    beforeEach(() => {
        repository = new InMemoryProductRepository(new FixedIdGenerator());
        useCase = new CreateProductUseCase({productRepository: repository});
    });

    test('validates the draft and creates the product', async () => {
        const product = await useCase.execute({name: ' Mouse ', price: 20, stock: 5, category: 'Peripherals'});

        expect(product.id).toBe(fixedId);
        expect(product.name).toBe('Mouse');
        await expect(repository.findAll()).resolves.toEqual([product]);
    });

    test('rejects an invalid draft without calling the repository', async () => {
        await expect(useCase.execute({name: 'Mouse', price: 0, stock: 5, category: 'Peripherals'})).rejects.toThrow(
            new ValidationError('The price must be a positive number.')
        );
        await expect(repository.findAll()).resolves.toEqual([]);
    });
});
```

`tests/products/application/use-cases/update-product.use-case.test.ts`

```ts
import {beforeEach, describe, expect, test} from "vitest";
import {UpdateProductUseCase} from "../../../../src/products/application/use-cases/update-product.use-case.ts";
import {InMemoryProductRepository} from "../../../../src/products/infrastructure/repositories/in-memory.product-repository.ts";
import {CryptoIdGenerator} from "../../../../src/shared/infrastructure/services/crypto.id-generator.ts";
import type {Product} from "../../../../src/products/domain/entities/product.entity.ts";
import {NotFoundError, ValidationError} from "../../../../src/shared/domain/errors/domain.errors.ts";

describe('UpdateProductUseCase', () => {
    let repository: InMemoryProductRepository;
    let useCase: UpdateProductUseCase;
    let original: Product;

    beforeEach(async () => {
        repository = new InMemoryProductRepository(new CryptoIdGenerator());
        useCase = new UpdateProductUseCase({productRepository: repository});
        original = await repository.create({name: 'Mouse', price: 20, stock: 5, category: 'Peripherals'});
    });

    test('applies valid changes', async () => {
        const updated = await useCase.execute(original.id, {price: 25});

        expect(updated.price).toBe(25);
        await expect(repository.findById(original.id)).resolves.toBe(updated);
    });

    test('rejects invalid changes before saving', async () => {
        await expect(useCase.execute(original.id, {stock: -1})).rejects.toThrow(
            new ValidationError('The stock must be a whole number of zero or more.')
        );
        await expect(repository.findById(original.id)).resolves.toBe(original);
    });

    test('rejects when the product does not exist', async () => {
        await expect(useCase.execute('11111111-1111-4111-8111-111111111111', {stock: 1}))
            .rejects.toThrow(new NotFoundError('Product not found.'));
    });
});
```

The in-memory repository test covers: create + find, undefined when missing, update + delete, and `NotFoundError` for a missing record. The list, find and delete use-case tests follow the same pattern as the create and update tests above.

## 11. Verify

1. `npx tsc`: no errors.
2. `npm test`: everything green.
3. `npm run build`: the production build succeeds. This is the presentation check.
4. `node .claude/skills/clean-architecture/scripts/check-architecture.mjs .`: no violations.
5. If a matching backend is available, set `VITE_API_URL`, run `npm run dev`, and click through create, list and delete. The backend must allow the dev origin (CORS); if it doesn't, say so rather than working around it in the frontend. Otherwise, wire `InMemoryProductRepository` temporarily (with `new CryptoIdGenerator()`) to try the UI offline.

## 12. Variations and other frameworks

- **Detail or edit page**: add a `use-product.hook.ts` that calls `findById` / `update`, a `product-detail.page.tsx`, and mount it from the composition (or as a route if the project uses a router).
- **Caching or offline**: add a `CachedProductRepository` in infrastructure that wraps the HTTP one and implements the same interface. Use cases don't change.
- **Auth headers**: wrap `fetchFn` in the composition (`(url, init) => fetch(url, {...init, headers: {...init?.headers, Authorization: ...}})`). Repositories and use cases stay unaware of auth.
- **Lists in entities, whole-number rules, uniqueness, cross-module lookups**: same as the backend recipe's Variations section.
- **Another framework** (Angular, Vue, Svelte): only `presentation/` and the composition change. Domain, application, infrastructure and their tests stay identical. Map the React pieces to the framework's own tools:
  - Context: Angular providers or injection tokens, Vue `provide`/`inject`.
  - Hooks: Angular services or signals, Vue composables (`use-x.composable.ts`).
  - Components and pages: the framework's components.
  Keep the same file suffixes and rules: presentation calls use cases only, and the composition creates them.
