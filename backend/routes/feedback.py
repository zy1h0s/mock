from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Dict, List
from backend.database import get_db
from backend.models import FeedbackReport, InterviewSession, Transcript, InterviewQuestion
from backend.services.ai_feedback import ai_feedback_service

router = APIRouter(prefix="/api/feedback", tags=["feedback"])


class GenerateFeedbackRequest(BaseModel):
    session_id: str


class FeedbackResponse(BaseModel):
    session_id: str
    overall_score: int
    dimension_scores: Dict[str, int]
    strengths: List[str]
    improvements: List[str]
    detailed_feedback: str
    recommendations: List[str]


@router.post("/generate", response_model=FeedbackResponse)
async def generate_feedback(
    request: GenerateFeedbackRequest,
    db: AsyncSession = Depends(get_db)
):
    session_result = await db.execute(
        select(InterviewSession).where(
            InterviewSession.session_id == request.session_id
        )
    )
    session = session_result.scalar_one_or_none()

    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found"
        )

    transcript_result = await db.execute(
        select(Transcript).where(
            Transcript.session_id == request.session_id
        ).order_by(Transcript.timestamp)
    )
    transcripts = transcript_result.scalars().all()

    transcript_text = "\n".join([
        f"[{t.timestamp.strftime('%H:%M:%S')}] {t.speaker}: {t.text}"
        for t in transcripts
    ])

    questions_result = await db.execute(
        select(InterviewQuestion).where(
            InterviewQuestion.session_id == request.session_id
        )
    )
    questions = questions_result.scalars().all()

    ratings = {
        f"Question {i+1}": q.admin_rating or 0
        for i, q in enumerate(questions)
    }

    expected_points = "\n".join([
        f"Q{i+1}: {q.expected_points or 'N/A'}"
        for i, q in enumerate(questions)
    ])

    duration = session.duration or 60
    num_questions = len(questions)

    feedback_data = await ai_feedback_service.generate_feedback(
        transcript=transcript_text,
        interview_type=session.interview_type or "General",
        duration=duration,
        num_questions=num_questions,
        ratings=ratings,
        expected_points=expected_points
    )

    existing_feedback_result = await db.execute(
        select(FeedbackReport).where(
            FeedbackReport.session_id == request.session_id
        )
    )
    existing_feedback = existing_feedback_result.scalar_one_or_none()

    if existing_feedback:
        existing_feedback.overall_score = feedback_data["overall_score"]
        existing_feedback.dimension_scores = feedback_data["dimension_scores"]
        existing_feedback.strengths = feedback_data["strengths"]
        existing_feedback.improvements = feedback_data["improvements"]
        existing_feedback.detailed_feedback = feedback_data["detailed_feedback"]
        existing_feedback.recommendations = feedback_data.get("recommendations", [])
    else:
        new_feedback = FeedbackReport(
            session_id=request.session_id,
            overall_score=feedback_data["overall_score"],
            dimension_scores=feedback_data["dimension_scores"],
            strengths=feedback_data["strengths"],
            improvements=feedback_data["improvements"],
            detailed_feedback=feedback_data["detailed_feedback"],
            recommendations=feedback_data.get("recommendations", [])
        )
        db.add(new_feedback)

    await db.commit()

    return FeedbackResponse(
        session_id=request.session_id,
        overall_score=feedback_data["overall_score"],
        dimension_scores=feedback_data["dimension_scores"],
        strengths=feedback_data["strengths"],
        improvements=feedback_data["improvements"],
        detailed_feedback=feedback_data["detailed_feedback"],
        recommendations=feedback_data.get("recommendations", [])
    )


@router.get("/{session_id}", response_model=FeedbackResponse)
async def get_feedback(session_id: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(FeedbackReport).where(FeedbackReport.session_id == session_id)
    )
    feedback = result.scalar_one_or_none()

    if not feedback:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Feedback not found for this session"
        )

    return FeedbackResponse(
        session_id=feedback.session_id,
        overall_score=feedback.overall_score,
        dimension_scores=feedback.dimension_scores,
        strengths=feedback.strengths,
        improvements=feedback.improvements,
        detailed_feedback=feedback.detailed_feedback,
        recommendations=feedback.recommendations or []
    )
