import {StrictMode} from "react";
import {createRoot} from "react-dom/client";
import {createApp} from "./app.composition.tsx";

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        {createApp()}
    </StrictMode>
);
