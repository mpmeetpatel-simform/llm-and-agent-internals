import { createSingleToolWeatherServer, startMcpStdioServer } from "./index.ts";

await startMcpStdioServer(createSingleToolWeatherServer());
