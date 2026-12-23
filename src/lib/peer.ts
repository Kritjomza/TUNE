"use client";

import type Peer from "peerjs";
import type { DataConnection } from "peerjs";
import type {
  GameState,
  PeerAction,
  PeerBroadcast,
  ReactionId,
} from "@/types/game";
import { sanitizeStateForPlayer } from "@/lib/gameEngine";

const PEER_PREFIX = "wl-stationery-v1-";

export function roomCodeToPeerId(roomCode: string): string {
  return `${PEER_PREFIX}${roomCode.trim().toUpperCase()}`;
}

export class WavelengthPeerManager {
  private peer: Peer | null = null;
  private isHost = false;
  // Host tracks guest connections keyed by playerId
  private guestConnections = new Map<string, DataConnection>();
  // Guest tracks single connection to host
  private hostConnection: DataConnection | null = null;

  public async hostRoom(
    roomCode: string,
    callbacks: {
      onReady: () => void;
      onAction: (action: PeerAction) => void;
      onGuestDisconnect: (playerId: string) => void;
      onError: (message: string) => void;
    }
  ): Promise<void> {
    this.destroy();
    this.isHost = true;

    const { default: PeerCtor } = await import("peerjs");
    const peerId = roomCodeToPeerId(roomCode);

    return new Promise((resolve, reject) => {
      const peer = new PeerCtor(peerId, {
        debug: 0,
      });
      this.peer = peer;

      let opened = false;

      peer.on("open", () => {
        opened = true;
        callbacks.onReady();
        resolve();
      });

      peer.on("connection", (conn) => {
        let boundPlayerId: string | null = null;

        conn.on("data", (raw) => {
          const action = raw as PeerAction;
          if (!action || typeof action !== "object" || !("type" in action)) {
            return;
          }
          if (action.type === "JOIN") {
            boundPlayerId = action.player.id;
            this.guestConnections.set(action.player.id, conn);
          }
          callbacks.onAction(action);
        });

        conn.on("close", () => {
          if (boundPlayerId) {
            this.guestConnections.delete(boundPlayerId);
            callbacks.onGuestDisconnect(boundPlayerId);
          }
        });

        conn.on("error", () => {
          if (boundPlayerId) {
            this.guestConnections.delete(boundPlayerId);
            callbacks.onGuestDisconnect(boundPlayerId);
          }
        });
      });

      peer.on("error", (err) => {
        const msg = err?.message || "Connection error";
        callbacks.onError(msg);
        if (!opened) {
          reject(new Error(msg));
        }
      });
    });
  }

  public async joinRoom(
    roomCode: string,
    player: { id: string; name: string },
    callbacks: {
      onConnected: () => void;
      onStateSync: (state: GameState) => void;
      onDialPreview: (angle: number, playerId: string) => void;
      onReaction?: (reaction: ReactionId, senderName: string) => void;
      onDisconnect: () => void;
      onError: (message: string) => void;
    }
  ): Promise<void> {
    this.destroy();
    this.isHost = false;

    const { default: PeerCtor } = await import("peerjs");
    const targetPeerId = roomCodeToPeerId(roomCode);

    return new Promise((resolve, reject) => {
      const peer = new PeerCtor({ debug: 0 });
      this.peer = peer;

      let settled = false;
      const timeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          const msg = "Room not found or connection timed out.";
          callbacks.onError(msg);
          reject(new Error(msg));
        }
      }, 12000);

      peer.on("open", () => {
        const conn = peer.connect(targetPeerId, { reliable: true });
        this.hostConnection = conn;

        conn.on("open", () => {
          if (!settled) {
            settled = true;
            clearTimeout(timeout);
          }
          const joinAction: PeerAction = {
            type: "JOIN",
            player,
          };
          conn.send(joinAction);
          callbacks.onConnected();
          resolve();
        });

        conn.on("data", (raw) => {
          const msg = raw as PeerBroadcast;
          if (!msg || typeof msg !== "object" || !("type" in msg)) return;
          if (msg.type === "STATE_SYNC") {
            callbacks.onStateSync(msg.state);
          } else if (msg.type === "DIAL_PREVIEW") {
            callbacks.onDialPreview(msg.angle, msg.playerId);
          } else if (msg.type === "REACTION_EVENT") {
            callbacks.onReaction?.(msg.reaction, msg.senderName);
          } else if (msg.type === "ROOM_CLOSED") {
            callbacks.onDisconnect();
          } else if (msg.type === "ERROR") {
            callbacks.onError(msg.message);
          }
        });

        conn.on("close", () => {
          callbacks.onDisconnect();
        });

        conn.on("error", () => {
          callbacks.onDisconnect();
        });
      });

      peer.on("error", (err) => {
        if (!settled) {
          settled = true;
          clearTimeout(timeout);
          const msg =
            err?.type === "peer-unavailable"
              ? "Room code not found. Double-check the 4-character code."
              : err?.message || "Failed to connect to room.";
          callbacks.onError(msg);
          reject(new Error(msg));
        }
      });
    });
  }

  /** Host broadcasts sanitized state to every connected guest */
  public broadcastState(state: GameState): void {
    if (!this.isHost) return;
    this.guestConnections.forEach((conn, playerId) => {
      if (conn.open) {
        const payload: PeerBroadcast = {
          type: "STATE_SYNC",
          state: sanitizeStateForPlayer(state, playerId),
        };
        conn.send(payload);
      }
    });
  }

  /** Host broadcasts lightweight real-time dial angle while someone drags */
  public broadcastDialPreview(angle: number, playerId: string): void {
    if (!this.isHost) return;
    const payload: PeerBroadcast = {
      type: "DIAL_PREVIEW",
      angle,
      playerId,
    };
    this.guestConnections.forEach((conn, pid) => {
      if (conn.open && pid !== playerId) {
        conn.send(payload);
      }
    });
  }

  /** Host broadcasts a floating reaction sticker to all connected guests */
  public broadcastReaction(reaction: ReactionId, senderName: string): void {
    if (!this.isHost) return;
    const payload: PeerBroadcast = {
      type: "REACTION_EVENT",
      reaction,
      senderName,
    };
    this.guestConnections.forEach((conn) => {
      if (conn.open) {
        conn.send(payload);
      }
    });
  }

  /** Guest sends an action to the host */
  public sendAction(action: PeerAction): void {
    if (this.isHost) return;
    if (this.hostConnection && this.hostConnection.open) {
      this.hostConnection.send(action);
    }
  }

  public destroy(): void {
    if (this.isHost) {
      this.guestConnections.forEach((conn) => {
        try {
          if (conn.open) {
            const payload: PeerBroadcast = { type: "ROOM_CLOSED" };
            conn.send(payload);
          }
          conn.close();
        } catch {
          // ignore
        }
      });
      this.guestConnections.clear();
    }

    if (this.hostConnection) {
      try {
        this.hostConnection.close();
      } catch {
        // ignore
      }
      this.hostConnection = null;
    }

    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
  }
}
