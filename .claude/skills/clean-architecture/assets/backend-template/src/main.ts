import {createApp} from "./app.composition.ts";

const port = Number(process.env.PORT ?? 3000);

const server = createApp().listen(port, () => {
    console.log(`API available at http://localhost:${port}`);
});

server.on('error', (error) => {
    console.error('Failed to start the API.', error.message);
    process.exitCode = 1;
});
