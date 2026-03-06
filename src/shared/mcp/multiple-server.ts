import { createMultiToolWeatherServer, startMcpStdioServer } from "./index.ts";

await startMcpStdioServer(createMultiToolWeatherServer());
