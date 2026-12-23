import type {ReactNode} from "react";

// Application shell: layout shared by every feature module. Modules are passed in as children
// by the composition, so the shell never imports a feature module.
export function App({children}: { children?: ReactNode }) {
    return (
        <main>
            <h1>__PROJECT_NAME__</h1>
            {children}
        </main>
    );
}
