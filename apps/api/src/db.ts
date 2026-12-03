import type { WebSocket } from "ws";
import type { User } from "./types.js";

type Participant = {
  user: User;
  socket: WebSocket | null;
};

// 방마다 참가자 목록을 보관한다. 접속 전이거나 연결이 끊기면 socket은 null이다.
const rooms = new Map<string, Participant[]>();

export function getRoomParticipants(roomId: string) {
  return rooms.get(roomId) ?? [];
}

export function joinRoom(roomId: string, user: User) {
  const participants = getRoomParticipants(roomId);
  participants.push({ user, socket: null });
  rooms.set(roomId, participants);
}

export function findParticipant(roomId: string, id: string) {
  return getRoomParticipants(roomId).find((member) => member.user.id === id);
}
