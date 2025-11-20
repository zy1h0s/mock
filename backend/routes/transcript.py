from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import List
from datetime import datetime
from backend.database import get_db
from backend.models import Transcript

router = APIRouter(prefix="/api/transcript", tags=["transcript"])


class TranscriptEntry(BaseModel):
    session_id: str
    speaker: str
    text: str


class TranscriptResponse(BaseModel):
    id: int
    speaker: str
    text: str
    timestamp: datetime

    class Config:
        from_attributes = True


@router.post("/entry")
async def add_transcript_entry(
    entry: TranscriptEntry,
    db: AsyncSession = Depends(get_db)
):
    new_entry = Transcript(
        session_id=entry.session_id,
        speaker=entry.speaker,
        text=entry.text
    )
    db.add(new_entry)
    await db.commit()
    await db.refresh(new_entry)

    return {
        "id": new_entry.id,
        "speaker": new_entry.speaker,
        "text": new_entry.text,
        "timestamp": new_entry.timestamp
    }


@router.get("/{session_id}", response_model=List[TranscriptResponse])
async def get_transcript(session_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Transcript).where(
            Transcript.session_id == session_id
        ).order_by(Transcript.timestamp)
    )
    transcripts = result.scalars().all()

    return transcripts
