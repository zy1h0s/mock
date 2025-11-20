from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Float, JSON
from sqlalchemy.sql import func
from backend.database import Base
import secrets
import string


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(String, default="admin")
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class InterviewSession(Base):
    __tablename__ = "interview_sessions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, unique=True, index=True, nullable=False)
    room_code = Column(String, unique=True, index=True, nullable=False)
    admin_id = Column(Integer, ForeignKey("users.id"))
    candidate_name = Column(String)
    status = Column(String, default="waiting")
    interview_type = Column(String)
    started_at = Column(DateTime(timezone=True))
    ended_at = Column(DateTime(timezone=True))
    duration = Column(Integer)
    recording_url = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    @staticmethod
    def generate_room_code():
        chars = string.ascii_uppercase + string.digits
        code = ''.join(secrets.choice(chars) for _ in range(3))
        code += '-'
        code += ''.join(secrets.choice(chars) for _ in range(3))
        return code

    @staticmethod
    def generate_session_id():
        return secrets.token_urlsafe(16)


class Question(Base):
    __tablename__ = "questions"

    id = Column(Integer, primary_key=True, index=True)
    category = Column(String, nullable=False)
    difficulty = Column(String, nullable=False)
    text = Column(Text, nullable=False)
    expected_points = Column(Text)
    time_allocation = Column(Integer)
    tags = Column(JSON)
    created_by = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime(timezone=True), server_default=func.now())


class InterviewQuestion(Base):
    __tablename__ = "interview_questions"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, ForeignKey("interview_sessions.session_id"))
    question_id = Column(Integer, ForeignKey("questions.id"), nullable=True)
    question_text = Column(Text, nullable=False)
    asked_at = Column(DateTime(timezone=True), server_default=func.now())
    response_text = Column(Text)
    response_duration = Column(Integer)
    admin_rating = Column(Integer)
    admin_notes = Column(Text)


class Transcript(Base):
    __tablename__ = "transcripts"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, ForeignKey("interview_sessions.session_id"))
    speaker = Column(String, nullable=False)
    text = Column(Text, nullable=False)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())


class FeedbackReport(Base):
    __tablename__ = "feedback_reports"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, ForeignKey("interview_sessions.session_id"), unique=True)
    overall_score = Column(Integer)
    dimension_scores = Column(JSON)
    strengths = Column(JSON)
    improvements = Column(JSON)
    detailed_feedback = Column(Text)
    recommendations = Column(JSON)
    generated_at = Column(DateTime(timezone=True), server_default=func.now())
