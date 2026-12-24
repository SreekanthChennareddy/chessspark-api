import "dotenv/config";
import { createApp } from "./app.js";

const PORT = Number(process.env.PORT) || 3000;
const app = createApp();

app.listen(PORT, () => {
  console.log(`ChessSpark API running on http://localhost:${PORT}`);
});
