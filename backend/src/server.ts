import { createApp } from "./app";
import { validateConfig } from "./config/env";

const config = validateConfig();
const app = createApp(config.CORS_ORIGIN);

app.listen(config.PORT, () => {
  console.log(`Express gateway listening on port ${config.PORT}`);
});
