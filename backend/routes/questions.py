from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import List, Optional
from backend.database import get_db
from backend.models import Question

router = APIRouter(prefix="/api/questions", tags=["questions"])


class QuestionCreate(BaseModel):
    category: str
    difficulty: str
    text: str
    expected_points: Optional[str] = None
    time_allocation: Optional[int] = None
    tags: Optional[List[str]] = None


class QuestionResponse(BaseModel):
    id: int
    category: str
    difficulty: str
    text: str
    expected_points: Optional[str]
    time_allocation: Optional[int]
    tags: Optional[List[str]]

    class Config:
        from_attributes = True


@router.post("/", response_model=QuestionResponse)
async def create_question(
    question: QuestionCreate,
    db: AsyncSession = Depends(get_db)
):
    new_question = Question(
        category=question.category,
        difficulty=question.difficulty,
        text=question.text,
        expected_points=question.expected_points,
        time_allocation=question.time_allocation,
        tags=question.tags
    )
    db.add(new_question)
    await db.commit()
    await db.refresh(new_question)

    return new_question


@router.get("/", response_model=List[QuestionResponse])
async def get_questions(
    category: Optional[str] = None,
    difficulty: Optional[str] = None,
    db: AsyncSession = Depends(get_db)
):
    query = select(Question)

    if category:
        query = query.where(Question.category == category)
    if difficulty:
        query = query.where(Question.difficulty == difficulty)

    result = await db.execute(query)
    questions = result.scalars().all()

    return questions


@router.get("/templates")
async def get_question_templates():
    templates = {
        "Behavioral": [
            {
                "difficulty": "Medium",
                "text": "Tell me about a time when you had to deal with a difficult team member.",
                "expected_points": "STAR method, conflict resolution, communication skills",
                "time_allocation": 5
            },
            {
                "difficulty": "Medium",
                "text": "Describe a situation where you had to meet a tight deadline.",
                "expected_points": "Time management, prioritization, stress handling",
                "time_allocation": 5
            }
        ],
        "Technical": [
            {
                "difficulty": "Easy",
                "text": "What is the difference between let, const, and var in JavaScript?",
                "expected_points": "Scope, hoisting, reassignment, block scope vs function scope",
                "time_allocation": 3
            },
            {
                "difficulty": "Medium",
                "text": "Explain how React hooks work and when you would use useState vs useEffect.",
                "expected_points": "State management, side effects, component lifecycle, dependencies",
                "time_allocation": 5
            }
        ],
        "System Design": [
            {
                "difficulty": "Hard",
                "text": "Design a URL shortener service like bit.ly.",
                "expected_points": "Database design, hashing, scalability, caching, API design",
                "time_allocation": 15
            }
        ],
        "HR": [
            {
                "difficulty": "Easy",
                "text": "Why do you want to work for our company?",
                "expected_points": "Research, company values, personal alignment, specific examples",
                "time_allocation": 3
            }
        ]
    }
    return templates


@router.put("/{question_id}", response_model=QuestionResponse)
async def update_question(
    question_id: int,
    question: QuestionCreate,
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(select(Question).where(Question.id == question_id))
    existing_question = result.scalar_one_or_none()

    if not existing_question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found"
        )

    existing_question.category = question.category
    existing_question.difficulty = question.difficulty
    existing_question.text = question.text
    existing_question.expected_points = question.expected_points
    existing_question.time_allocation = question.time_allocation
    existing_question.tags = question.tags

    await db.commit()
    await db.refresh(existing_question)

    return existing_question


@router.delete("/{question_id}")
async def delete_question(question_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Question).where(Question.id == question_id))
    question = result.scalar_one_or_none()

    if not question:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Question not found"
        )

    await db.delete(question)
    await db.commit()

    return {"message": "Question deleted successfully"}
