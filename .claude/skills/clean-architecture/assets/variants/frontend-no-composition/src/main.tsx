import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {App} from "./ui/presentation/app.component.tsx";

// Without a central composition root, each module wires itself in `<module>/<module>.composition.tsx`
// and is mounted here. Shared configuration and services are created once and passed in.
const apiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
const fetchFn = fetch.bind(globalThis);

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        <App>
            {/* Feature modules are mounted here, e.g.:
                {createProductsModule({apiUrl, fetchFn})} */}
        </App>
    </StrictMode>
);
