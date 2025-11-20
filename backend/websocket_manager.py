from fastapi import WebSocket
from typing import Dict, List
import json
import logging

logger = logging.getLogger(__name__)


class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, Dict[str, WebSocket]] = {}

    async def connect(self, websocket: WebSocket, session_id: str, role: str):
        await websocket.accept()
        if session_id not in self.active_connections:
            self.active_connections[session_id] = {}
        self.active_connections[session_id][role] = websocket
        logger.info(f"Connected: session={session_id}, role={role}")

    def disconnect(self, session_id: str, role: str):
        if session_id in self.active_connections:
            if role in self.active_connections[session_id]:
                del self.active_connections[session_id][role]
            if not self.active_connections[session_id]:
                del self.active_connections[session_id]
        logger.info(f"Disconnected: session={session_id}, role={role}")

    async def send_to_role(self, session_id: str, role: str, message: dict):
        if session_id in self.active_connections:
            if role in self.active_connections[session_id]:
                try:
                    await self.active_connections[session_id][role].send_text(
                        json.dumps(message)
                    )
                except Exception as e:
                    logger.error(f"Error sending to {role}: {e}")

    async def broadcast_to_session(self, session_id: str, message: dict):
        if session_id in self.active_connections:
            for role, websocket in self.active_connections[session_id].items():
                try:
                    await websocket.send_text(json.dumps(message))
                except Exception as e:
                    logger.error(f"Error broadcasting to {role}: {e}")


connection_manager = ConnectionManager()
