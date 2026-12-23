// Composition root. The only place where concrete implementations are created and injected into use cases,
// and where feature modules are plugged into the application shell.
// Keeping all wiring here lets every inner layer depend on interfaces only (Dependency Inversion).
// Without it, use cases would instantiate their own dependencies and could not be tested with fakes.

import {App} from "./ui/presentation/app.component.tsx";
import {CryptoIdGenerator} from "./shared/infrastructure/services/crypto.id-generator.ts";
import {SystemClock} from "./shared/infrastructure/services/system.clock.ts";

export function createApp() {
    const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';

    //! Repositories, e.g.:
    // const productRepository = new HttpProductRepository(`${apiUrl}/products`, fetch.bind(globalThis));

    //! Services
    const idGenerator = new CryptoIdGenerator();
    const clock = new SystemClock();

    //! Use cases (one block per module), e.g.:
    // const listProductsUseCase = new ListProductsUseCase({productRepository});


    return (
        <App>
            {/* Feature modules are mounted here, e.g.:
                <ProductsProvider useCases={{...}}><ProductsPage/></ProductsProvider> */}
        </App>
    );
}
