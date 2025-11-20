from groq import Groq
from backend.config import settings
import json
import logging

logger = logging.getLogger(__name__)


class AIFeedbackService:
    def __init__(self):
        self.client = Groq(api_key=settings.GROQ_API_KEY) if settings.GROQ_API_KEY else None

    async def generate_feedback(
        self,
        transcript: str,
        interview_type: str,
        duration: int,
        num_questions: int,
        ratings: dict,
        expected_points: str = ""
    ) -> dict:
        if not self.client:
            logger.warning("Groq API key not configured, returning mock feedback")
            return self._generate_mock_feedback()

        prompt = f"""You are an experienced technical interview coach analyzing a mock interview.

Interview Details:
- Interview Type: {interview_type}
- Duration: {duration} minutes
- Questions Asked: {num_questions}

Full Transcript:
{transcript}

Admin Ratings:
{json.dumps(ratings, indent=2)}

Expected Key Points:
{expected_points}

Analyze the candidate's performance and provide:
1. Overall score (0-100)
2. Dimension scores for: communication, technical_knowledge, problem_solving, confidence
3. Top 3-5 strengths with specific examples from the transcript
4. Top 3-5 areas for improvement with actionable advice
5. Detailed analysis paragraph (150-200 words)
6. Specific recommendations for next steps

Return ONLY a valid JSON object with this exact structure:
{{
  "overall_score": 75,
  "dimension_scores": {{
    "communication": 80,
    "technical_knowledge": 70,
    "problem_solving": 75,
    "confidence": 78
  }},
  "strengths": ["Clear communication...", "Good examples...", "..."],
  "improvements": ["Should provide metrics...", "Practice system design...", "..."],
  "detailed_feedback": "The candidate demonstrated...",
  "recommendations": ["Practice more system design...", "..."]
}}"""

        try:
            chat_completion = self.client.chat.completions.create(
                messages=[
                    {
                        "role": "system",
                        "content": "You are an expert interview coach. Always respond with valid JSON only."
                    },
                    {
                        "role": "user",
                        "content": prompt
                    }
                ],
                model="llama-3.1-70b-versatile",
                temperature=0.7,
                max_tokens=2000
            )

            response_text = chat_completion.choices[0].message.content.strip()

            if response_text.startswith("```json"):
                response_text = response_text[7:]
            if response_text.startswith("```"):
                response_text = response_text[3:]
            if response_text.endswith("```"):
                response_text = response_text[:-3]
            response_text = response_text.strip()

            feedback = json.loads(response_text)
            return feedback

        except Exception as e:
            logger.error(f"Error generating AI feedback: {e}")
            return self._generate_mock_feedback()

    def _generate_mock_feedback(self) -> dict:
        return {
            "overall_score": 75,
            "dimension_scores": {
                "communication": 80,
                "technical_knowledge": 70,
                "problem_solving": 75,
                "confidence": 78
            },
            "strengths": [
                "Demonstrated clear communication skills throughout the interview",
                "Provided structured responses using the STAR method",
                "Showed good understanding of fundamental concepts"
            ],
            "improvements": [
                "Could provide more specific metrics and quantifiable results",
                "Practice explaining technical concepts in simpler terms",
                "Work on asking clarifying questions before answering"
            ],
            "detailed_feedback": "The candidate showed solid performance overall with clear communication and structured responses. Technical knowledge was adequate but could be deeper in certain areas. Problem-solving approach was logical and methodical. Confidence level was appropriate, showing self-awareness without being overly assertive or timid.",
            "recommendations": [
                "Practice more technical interview questions in your target domain",
                "Work on providing specific examples with measurable outcomes",
                "Consider mock interviews with peers to build confidence"
            ]
        }


ai_feedback_service = AIFeedbackService()
