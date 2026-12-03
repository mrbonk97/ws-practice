import {
  STATUS_CODES,
  ServerResponse,
  type IncomingMessage,
  type Server,
} from "node:http";
import type { Duplex } from "node:stream";
import type { Request, Response } from "express";
import { WebSocket, WebSocketServer } from "ws";
import { findParticipant, getRoomParticipants } from "./db.js";
import { parseChat } from "./lib/utils.js";
import { appSession } from "./session.js";
import type { User } from "./types.js";

export function attachWebSocketServer(server: Server) {
  const wss = new WebSocketServer({
    noServer: true,
    path: "/ws",
    maxPayload: 16 * 1024,
  });

  // 브라우저가 new WebSocket(...)을 호출하면 HTTP 서버에 upgrade 요청이 온다.
  server.on("upgrade", (request, socket, head) => {
    const closeOnError = () => socket.destroy();
    socket.once("error", closeOnError);

    readSessionRoomId(request, (error, roomId) => {
      if (socket.destroyed) return;
      if (error)
        return rejectUpgrade(
          socket,
          500,
          "세션을 확인하는 중 오류가 발생했습니다.",
        );
      if (!roomId)
        return rejectUpgrade(
          socket,
          401,
          "먼저 /join으로 채팅방에 입장해 주세요.",
        );

      // /join에서 받은 참가자 ID가 세션에 저장된 방에 속하는지 확인한다.
      const url = URL.parse(request.url ?? "", "http://localhost");
      const joinId = url?.searchParams.get("joinId");
      if (!joinId)
        return rejectUpgrade(
          socket,
          400,
          "연결 주소에 참가자 ID(joinId)를 넣어 주세요.",
        );

      const participant = findParticipant(roomId, joinId);
      if (!participant)
        return rejectUpgrade(
          socket,
          403,
          "이 방에 등록된 참가자 ID를 사용해 주세요.",
        );
      if (participant.socket)
        return rejectUpgrade(socket, 409, "이미 접속 중인 참가자입니다.");

      // ws가 여기서 연결을 수락한다. head에는 HTTP 헤더 뒤에 이미 도착한 데이터가 들어 있다.
      socket.off("error", closeOnError);
      wss.handleUpgrade(request, socket, head, (ws) => {
        participant.socket = ws;
        console.log(
          `[웹소켓 연결] ${participant.user.name} (${participant.user.id})`,
        );
        listenForChat(ws, participant.user, roomId);

        // 참가자 정보는 남겨서 같은 ID로 다시 접속할 수 있게 한다.
        ws.once("close", () => {
          participant.socket = null;
        });
      });
    });
  });
}

function listenForChat(ws: WebSocket, user: User, roomId: string) {
  ws.on("error", console.error);

  ws.on("message", (data, isBinary) => {
    if (isBinary) {
      ws.close(1003, "텍스트 메시지만 보낼 수 있습니다.");
      return;
    }
    const text = parseChat(data.toString(), user);
    if (text === null) {
      ws.send(
        JSON.stringify({
          type: "error",
          message:
            'type은 "chat", user는 /join 응답, text는 문자열로 보내세요.',
        }),
      );
      return;
    }
    if (!text) return;

    // 보낸 사람을 포함해 같은 방에 접속 중인 모든 사람에게 전달한다.
    const message = JSON.stringify({ type: "chat", user, text });
    console.log(message);
    for (const member of getRoomParticipants(roomId)) {
      if (member.socket?.readyState === WebSocket.OPEN) {
        member.socket.send(message);
      }
    }
  });
}

function readSessionRoomId(
  request: IncomingMessage,
  done: (error: unknown, roomId?: string) => void,
) {
  // upgrade 요청은 Express 라우터를 거치지 않는다. 세션 미들웨어에
  // 요청(req)과 응답 객체(res)를 직접 넘겨 쿠키에 해당하는 방 ID를 읽는다.
  const req = request as Request;
  const res = new ServerResponse(request) as Response;
  appSession(req, res, (error) => done(error, req.session?.roomId));
}

function rejectUpgrade(socket: Duplex, status: number, message: string) {
  // 연결 수락 전에는 HTTP 응답 본문에 한국어 사유를 보낸다.
  const response = [
    `HTTP/1.1 ${status} ${STATUS_CODES[status]}`,
    "Connection: close",
    "Content-Type: text/plain; charset=utf-8",
    `Content-Length: ${Buffer.byteLength(message)}`,
    "",
    message,
  ].join("\r\n");
  socket.end(response, () => socket.destroy());
}
