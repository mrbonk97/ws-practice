import { Router } from "express";
import { randomUUID } from "node:crypto";
import { createName } from "./lib/utils.js";
import { joinRoom } from "./db.js";
import { User } from "./types.js";

export const router = Router();

router.get("/", (_req, res) => {
  res.send("웹소켓 테스트");
});

router.get("/join", (req, res) => {
  // 채팅방이 없으면 만든다.
  if (!req.session.roomId) {
    req.session.roomId = randomUUID();
    console.log(`채팅방 생성: roomId=${req.sessionID}`);
  }

  const user: User = {
    id: randomUUID(),
    name: createName(),
  };

  console.log(`사용자 참가: user=${JSON.stringify(user)}`);
  joinRoom(req.session.roomId, user);

  res.set("Cache-Control", "no-store").json(user);
});
