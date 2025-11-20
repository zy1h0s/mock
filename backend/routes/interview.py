from fastapi import APIRouter, Depends, HTTPException, status, WebSocket, WebSocketDisconnect
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from datetime import datetime
from typing import Optional
import json
from backend.database import get_db
from backend.models import InterviewSession, Transcript, InterviewQuestion
from backend.websocket_manager import connection_manager

router = APIRouter(prefix="/api/interview", tags=["interview"])


class CreateInterviewRequest(BaseModel):
    interview_type: str
    duration: Optional[int] = 60


class CreateInterviewResponse(BaseModel):
    session_id: str
    room_code: str


class JoinInterviewRequest(BaseModel):
    room_code: str
    candidate_name: str


class JoinInterviewResponse(BaseModel):
    session_id: str
    candidate_name: str


class SessionControlRequest(BaseModel):
    session_id: str


@router.post("/create", response_model=CreateInterviewResponse)
async def create_interview(
    request: CreateInterviewRequest,
    db: AsyncSession = Depends(get_db)
):
    session_id = InterviewSession.generate_session_id()
    room_code = InterviewSession.generate_room_code()

    while True:
        result = await db.execute(
            select(InterviewSession).where(InterviewSession.room_code == room_code)
        )
        existing = result.scalar_one_or_none()
        if not existing:
            break
        room_code = InterviewSession.generate_room_code()

    new_session = InterviewSession(
        session_id=session_id,
        room_code=room_code,
        interview_type=request.interview_type,
        status="waiting",
        duration=request.duration
    )

    db.add(new_session)
    await db.commit()

    return CreateInterviewResponse(session_id=session_id, room_code=room_code)


@router.post("/join", response_model=JoinInterviewResponse)
async def join_interview(
    request: JoinInterviewRequest,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(InterviewSession).where(InterviewSession.room_code == request.room_code)
    )
    session = result.scalar_one_or_none()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Room not found"
        )

    if session.status == "completed":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Interview already completed"
        )

    if session.candidate_name and session.candidate_name != request.candidate_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Another candidate already joined this session"
        )

    session.candidate_name = request.candidate_name
    await db.commit()

    return JoinInterviewResponse(
        session_id=session.session_id,
        candidate_name=request.candidate_name
    )


@router.get("/{session_id}")
async def get_interview(session_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(InterviewSession).where(InterviewSession.session_id == session_id)
    )
    session = result.scalar_one_or_none()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )

    return {
        "session_id": session.session_id,
        "room_code": session.room_code,
        "candidate_name": session.candidate_name,
        "status": session.status,
        "interview_type": session.interview_type,
        "started_at": session.started_at,
        "ended_at": session.ended_at,
        "duration": session.duration
    }


@router.post("/start")
async def start_interview(
    request: SessionControlRequest,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(InterviewSession).where(
            InterviewSession.session_id == request.session_id
        )
    )
    session = result.scalar_one_or_none()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )

    session.status = "active"
    session.started_at = datetime.utcnow()
    await db.commit()

    await connection_manager.broadcast_to_session(
        request.session_id,
        {"type": "session_started", "started_at": session.started_at.isoformat()}
    )

    return {"status": "started"}


@router.post("/pause")
async def pause_interview(
    request: SessionControlRequest,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(InterviewSession).where(
            InterviewSession.session_id == request.session_id
        )
    )
    session = result.scalar_one_or_none()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )

    session.status = "paused"
    await db.commit()

    await connection_manager.broadcast_to_session(
        request.session_id,
        {"type": "session_paused"}
    )

    return {"status": "paused"}


@router.post("/resume")
async def resume_interview(
    request: SessionControlRequest,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(InterviewSession).where(
            InterviewSession.session_id == request.session_id
        )
    )
    session = result.scalar_one_or_none()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )

    session.status = "active"
    await db.commit()

    await connection_manager.broadcast_to_session(
        request.session_id,
        {"type": "session_resumed"}
    )

    return {"status": "resumed"}


@router.post("/end")
async def end_interview(
    request: SessionControlRequest,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(InterviewSession).where(
            InterviewSession.session_id == request.session_id
        )
    )
    session = result.scalar_one_or_none()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )

    session.status = "completed"
    session.ended_at = datetime.utcnow()
    await db.commit()

    await connection_manager.broadcast_to_session(
        request.session_id,
        {"type": "session_ended", "ended_at": session.ended_at.isoformat()}
    )

    return {"status": "completed"}


@router.websocket("/ws/{session_id}/{role}")
async def websocket_endpoint(websocket: WebSocket, session_id: str, role: str):
    await connection_manager.connect(websocket, session_id, role)
    try:
        while True:
            data = await websocket.receive_text()
            message = json.loads(data)

            if message["type"] == "admin_question":
                await connection_manager.send_to_role(
                    session_id, "candidate", message
                )
            elif message["type"] == "candidate_response":
                await connection_manager.send_to_role(
                    session_id, "admin", message
                )
            elif message["type"] == "transcript_update":
                await connection_manager.broadcast_to_session(
                    session_id, message
                )
            elif message["type"] == "webrtc_signal":
                target_role = "candidate" if role == "admin" else "admin"
                await connection_manager.send_to_role(
                    session_id, target_role, message
                )

    except WebSocketDisconnect:
        connection_manager.disconnect(session_id, role)
