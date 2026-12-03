import express from "express";
import { router } from "./route.js";
import { appSession } from "./session.js";
import { attachWebSocketServer } from "./websocket.js";

const app = express();

app.use(appSession);
app.use(express.json());
app.use(router);

export const server = app.listen(3001, () => {
  console.log("http://localhost:3001");
});

attachWebSocketServer(server);
