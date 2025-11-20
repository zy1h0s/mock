# build this

Build a complete real-time mock interview training platform where trainers control AI interviewer avatars to conduct practice interviews with candidates, with automatic recording, transcription, and AI-powered feedback generation.

## System Overview

Two-PC setup:
- **PC A (Admin/Trainer)**: Controls everything, types questions, sees live transcript, takes notes
- **PC B (Candidate)**: Joins via room code, sees/hears AI interviewer, gets interviewed
- **AI Interviewer Avatar**: Speaks whatever admin types using text-to-speech
- **Post-Interview**: Auto-generates detailed feedback using AI

## Tech Stack (100% FREE for Testing)

**Frontend:**
- React with Vite
- Tailwind CSS (black and white only, no emojis)
- WebRTC for video (peer-to-peer, no server costs)
- Zustand for state management
- Deploy on Vercel free tier

**Backend:**
- Python FastAPI
- WebSocket for real-time messaging
- SQLite for database (testing), PostgreSQL free tier (production)
- Deploy on Railway or Render free tier

**Key Services (All Free):**
- Text-to-Speech: Browser Web Speech API (built into browsers, zero cost)
- Speech-to-Text: Browser Web Speech API (real-time transcription, zero cost)
- AI Feedback: Groq API (completely free, fast inference)
- Video Storage: Cloudflare R2 (10GB free, no egress fees)

**Cost: $0 for testing, ~$0-1 per interview in production**

## Project Structure

```
mock-interview-system/
├── README.md
├── requirements.txt
├── package.json
├── backend/
│   ├── main.py
│   ├── config.py
│   ├── database.py
│   ├── models.py
│   ├── websocket_manager.py
│   ├── routes/
│   │   ├── auth.py
│   │   ├── interview.py
│   │   ├── feedback.py
│   │   └── questions.py
│   └── services/
│       ├── ai_feedback.py
│       └── recording_service.py
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── pages/
│   │   │   ├── AdminDashboard.jsx
│   │   │   ├── CandidateRoom.jsx
│   │   │   ├── FeedbackReport.jsx
│   │   │   └── QuestionBank.jsx
│   │   ├── components/
│   │   │   ├── VideoCall.jsx
│   │   │   ├── AIAvatar.jsx
│   │   │   ├── AdminControls.jsx
│   │   │   ├── TranscriptPanel.jsx
│   │   │   └── Timer.jsx
│   │   ├── hooks/
│   │   │   ├── useWebRTC.js
│   │   │   ├── useWebSocket.js
│   │   │   └── useTTS.js
│   │   └── services/
│   │       ├── api.js
│   │       └── webrtc.js
│   └── vite.config.js
└── tests/
```

## Core Features Implementation

### 1. Authentication & Sessions

**User Types:**
- Admin (trainer) - needs account with email/password
- Candidate - no account needed, just enters name and room code

**Session Management:**
- Generate unique 6-digit room codes (format: ABC-123)
- Room codes valid for 24 hours
- One admin, one candidate per session
- Session states: waiting, active, paused, completed

**Models:**
- User: id, email, password_hash, role, created_at
- InterviewSession: session_id, room_code, admin_id, candidate_name, status, started_at, ended_at, recording_url
- Question: id, category, difficulty, text, expected_points, tags
- Transcript: id, session_id, speaker, text, timestamp
- FeedbackReport: id, session_id, overall_score, strengths, improvements, detailed_feedback

### 2. Admin Dashboard (PC A)

**Interview Setup:**
- Create new interview button
- Select interview type: Technical, Behavioral, HR, System Design, Custom
- Choose from question bank or freestyle mode
- Set duration (30/45/60 minutes)
- Generate room code and share link
- Pre-interview checklist displayed

**Live Interview Controls:**
- Large text input field for typing questions
- "Speak" button to make AI avatar speak the typed text
- Quick response templates: "Please elaborate", "Can you explain that?", "Good answer", "Tell me more"
- Pre-loaded questions from question bank (click to auto-populate input)
- Live transcript panel showing conversation flow
- Timer showing elapsed time
- Rating buttons (1-5 stars) for each question
- Private notes field (not visible to candidate)
- Session controls: Pause, Resume, End Interview

**Layout:**
- Top: Candidate video (large), AI avatar visualization (medium), Admin video (small)
- Bottom: Control panel with all admin tools
- Right sidebar: Live transcript
- Clean black and white design, no colors

### 3. Candidate Interface (PC B)

**Join Flow:**
- Enter room code on landing page
- Enter full name
- Test microphone and camera (show preview)
- Click "Join Interview" button
- Wait in waiting room until admin starts

**During Interview:**
- See AI interviewer avatar (animated waveform during speech)
- Hear AI interviewer asking questions via text-to-speech
- Candidate video shown (self-view, small)
- Timer visible showing elapsed time
- Simple, distraction-free interface
- Recording indicator when active
- No controls except mute/unmute and camera on/off

### 4. WebRTC Video Connection

**Implementation:**
- Establish peer-to-peer WebRTC connection between admin and candidate
- Use free STUN servers (Google's stun.l.google.com:19302)
- WebSocket for signaling (ICE candidate exchange)
- Stream admin video to candidate (small view)
- Stream candidate video to admin (large view)
- Audio channels for both directions
- Handle connection failures gracefully with retry logic

**Features:**
- Auto-reconnect on disconnect
- Bandwidth adaptation for poor connections
- Audio-only fallback if video fails
- Echo cancellation enabled
- Noise suppression enabled

### 5. AI Interviewer Avatar (Free Implementation)

**Audio-Based Avatar:**
- Use browser's built-in Web Speech API for text-to-speech (completely free)
- Select voice: male/female options from browser voices
- Animated circular waveform that pulses with speech
- Professional interviewer image displayed (static, royalty-free)
- Voice speaks at 0.9x speed for clarity

**How It Works:**
- Admin types question in input field
- Admin clicks "Speak" button
- Text sent via WebSocket to candidate's browser
- Candidate's browser uses speechSynthesis.speak() to generate audio
- Waveform animation syncs with audio output
- Audio plays through candidate's speakers
- Zero cost, works offline, instant response

**Voice Settings:**
- Let admin select from available system voices before interview
- Adjust speech rate (0.8-1.2x)
- Adjust pitch if needed
- Remember voice selection for admin

### 6. Real-Time Communication (WebSocket)

**WebSocket Manager:**
- Maintain persistent connections for each session
- Admin and candidate each have WebSocket connection
- Message types: admin_question, candidate_response, session_control, transcript_update, rating_update

**Message Flow:**
- Admin types question → WebSocket to backend → Forwarded to candidate → TTS plays
- Candidate speaks → Browser STT → WebSocket to backend → Update transcript → Show to admin
- Admin clicks pause → WebSocket to candidate → Interview pauses
- Admin clicks end → WebSocket to both → Session ends → Process recording

**Connection Management:**
- Auto-reconnect on disconnect with exponential backoff
- Queue messages during disconnect
- Show connection status indicator
- Handle multiple disconnects gracefully

### 7. Text-to-Speech (Free Implementation)

**Browser Web Speech API:**
- Use window.speechSynthesis for all TTS
- No server-side processing needed
- No API costs
- Works in Chrome, Edge, Safari, Firefox
- Multiple voices available (varies by OS)

**Implementation Requirements:**
- List available voices on page load
- Let admin preview voices
- Handle long text (chunk into sentences if >500 characters)
- Cancel previous speech if new question typed
- Queue management to prevent overlapping speech
- Fallback to text display if TTS unavailable

### 8. Speech-to-Text (Free Implementation)

**Real-Time Transcription:**
- Use browser's Web Speech API (webkitSpeechRecognition)
- Continuous recognition during interview
- Show interim results (updating as candidate speaks)
- Finalize transcript when candidate finishes speaking
- Display live transcript to admin in real-time
- Zero cost, decent accuracy (~85-90%)

**Transcript Format:**
- Timestamp every entry
- Speaker label (Interviewer/Candidate)
- Scrollable panel
- Auto-scroll to latest message
- Search functionality
- Export as text file

### 9. Recording System

**What to Record:**
- Candidate's audio and video stream
- AI interviewer's audio (TTS output)
- Timestamps for each question and answer

**Recording Process:**
- Use MediaRecorder API in candidate's browser
- Record candidate stream as WebM
- Record admin's questions as separate audio track
- Upload in chunks or at end of interview
- Store in Cloudflare R2 (10GB free)

**Privacy:**
- Show clear recording indicator
- Get consent before recording starts
- Auto-delete after 30 days
- Encrypted storage

### 10. Question Bank System

**Question Categories:**
- Behavioral (STAR method questions)
- Technical (technology-specific)
- System Design (architecture questions)
- HR/Culture Fit
- Custom (admin-created)

**Features:**
- Pre-built question templates for each category
- Search questions by keyword
- Filter by difficulty (Easy/Medium/Hard)
- Tag system (React, Python, Leadership, Communication)
- Create custom questions
- Import/export question sets (JSON)
- Suggested follow-up questions
- Expected key points for each question

**Question Structure:**
- Question text
- Category and difficulty
- Time allocation suggestion
- Expected key points (for AI feedback comparison)
- Follow-up questions
- Tags

### 11. Live Transcript Panel

**Display Format:**
```
[10:00] Interviewer: Tell me about yourself
[10:15] Candidate: I have 5 years of experience...
[10:45] Interviewer: What technologies have you worked with?
[11:00] Candidate: Primarily React and Node.js...
```

**Features:**
- Real-time updates as conversation happens
- Auto-scroll to latest message
- Highlight current speaker
- Admin can add inline notes (marked with star icon)
- Search within transcript
- Color-free design (black text on white)
- Export full transcript as text file
- Timestamp precision to seconds

### 12. Timer and Session Controls

**Timer Features:**
- Count-up timer from interview start (MM:SS format)
- Visual warning at 5 minutes remaining if time limit set
- Pause/resume capability
- Track time spent per question
- Show total elapsed time

**Session Controls:**
- Start Interview (begins recording, timer, enables all features)
- Pause Interview (freezes timer, mutes candidate mic temporarily)
- Resume Interview (continues everything)
- End Interview (stops recording, triggers feedback generation, shows summary)
- Emergency Stop (immediate shutdown, saves current state)

### 13. AI-Powered Feedback Generation (Groq)

**Use Groq API (Free, Fast):**
- Model: llama-3.1-70b-versatile or mixtral-8x7b
- Completely free, no rate limits currently
- Fast inference (1-2 seconds response time)

**Input to AI:**
- Full transcript (questions and answers)
- Interview type and target role
- Admin's ratings for each question (1-5 stars)
- Admin's private notes
- Expected key points from question bank
- Time taken per question

**AI Analysis Tasks:**
- Overall performance score (0-100)
- Dimension scores: communication, technical_knowledge, problem_solving, confidence
- Identify 3-5 strengths with specific examples from interview
- Identify 3-5 areas for improvement with actionable suggestions
- Compare answers to expected key points
- Evaluate STAR method usage (for behavioral questions)
- Assess clarity and structure of responses
- Note any red flags or excellent moments

**Prompt Structure for Groq:**
```
You are an experienced technical interview coach analyzing a mock interview.

Interview Details:
- Position: {role}
- Interview Type: {type}
- Duration: {duration} minutes
- Questions Asked: {num_questions}

Full Transcript:
{transcript}

Admin Ratings:
{ratings_per_question}

Expected Key Points:
{expected_points}

Analyze the candidate's performance and provide:
1. Overall score (0-100)
2. Dimension scores for: communication, technical_knowledge, problem_solving, confidence
3. Top 3-5 strengths with specific examples from the transcript
4. Top 3-5 areas for improvement with actionable advice
5. Detailed analysis paragraph (150-200 words)
6. Specific recommendations for next steps

Return as JSON with this structure:
{
  "overall_score": 75,
  "dimension_scores": {
    "communication": 80,
    "technical_knowledge": 70,
    "problem_solving": 75,
    "confidence": 78
  },
  "strengths": ["Clear communication...", "Good examples...", ...],
  "improvements": ["Should provide metrics...", "Practice system design...", ...],
  "detailed_feedback": "The candidate demonstrated...",
  "recommendations": ["Practice more system design...", ...]
}
```

### 14. Feedback Report Page

**Display Format (Black and White):**

Simple, clean layout:
- Header: Candidate name, position, date, duration
- Overall Score: Large number (75/100) with horizontal bar
- Dimension Scores: Four bars showing communication, technical, problem-solving, confidence
- Strengths Section: Bullet list with 3-5 points
- Improvements Section: Bullet list with 3-5 actionable items
- Detailed Feedback: Paragraph analysis
- Recommendations: Next steps for improvement
- Actions: Download PDF, View Transcript, Watch Recording (if available)

**Features:**
- Print-friendly layout
- Export as PDF
- Share via link (with expiration)
- Timestamp links to specific moments in recording
- Clean, professional appearance

### 15. Database Schema

**Tables:**
- users: id, email, password_hash, role, created_at
- interview_sessions: session_id, room_code, admin_id, candidate_name, status, interview_type, started_at, ended_at, duration, recording_url
- questions: id, category, difficulty, text, expected_points, time_allocation, tags, created_by
- interview_questions: id, session_id, question_id, question_text, asked_at, response_text, response_duration, admin_rating, admin_notes
- transcripts: id, session_id, speaker, text, timestamp
- feedback_reports: id, session_id, overall_score, dimension_scores, strengths, improvements, detailed_feedback, generated_at

**Use SQLite for testing, PostgreSQL for production**

### 16. API Endpoints

**Authentication:**
- POST /api/auth/register (admin registration)
- POST /api/auth/login (admin login)
- POST /api/auth/verify (verify JWT token)

**Interview Management:**
- POST /api/interview/create (create new session, generate room code)
- GET /api/interview/:session_id (get session details)
- POST /api/interview/join (candidate joins with room code)
- POST /api/interview/start (admin starts interview)
- POST /api/interview/pause (pause interview)
- POST /api/interview/resume (resume interview)
- POST /api/interview/end (end interview, trigger feedback)
- DELETE /api/interview/:session_id (delete session)

**Question Bank:**
- GET /api/questions (get all questions, with filters)
- POST /api/questions (create new question)
- PUT /api/questions/:id (update question)
- DELETE /api/questions/:id (delete question)
- GET /api/questions/templates (get pre-built templates)

**Feedback:**
- POST /api/feedback/generate (generate AI feedback using Groq)
- GET /api/feedback/:session_id (get feedback report)
- GET /api/feedback/download/:session_id (download PDF)

**Transcript:**
- GET /api/transcript/:session_id (get full transcript)
- POST /api/transcript/entry (add transcript entry)

**Recording:**
- POST /api/recording/upload (upload recording chunks)
- GET /api/recording/:session_id (get recording URL)

**WebSocket:**
- WS /ws/:session_id/:role (WebSocket connection for admin or candidate)

### 17. Error Handling & Edge Cases

**Connection Failures:**
- WebRTC fails to connect → Show error, try audio-only mode
- WebSocket disconnects → Auto-reconnect with exponential backoff (1s, 2s, 4s, 8s)
- Admin disconnects mid-interview → Pause interview, save state, allow rejoin
- Candidate disconnects → Notify admin, wait 2 minutes, then offer to end
- Both disconnect → Auto-save current state

**Audio/Video Issues:**
- TTS unavailable → Show text questions to candidate instead
- STT fails → Show "Transcription unavailable" warning, continue interview
- Microphone blocked → Clear instructions to allow mic access
- Camera blocked → Offer audio-only interview option
- Echo/feedback → Enable echo cancellation, suggest headphones

**Recording Issues:**
- Recording fails to start → Show warning, continue interview without recording
- Upload fails → Retry 3 times with exponential backoff, then save locally
- Storage full → Auto-delete recordings older than 30 days

**Session Issues:**
- Invalid room code → "Room not found" error
- Room code expired → "Session expired" error
- Multiple candidates try to join → Only first candidate allowed
- Multiple admins try to join → Block second admin
- Session already completed → Show "Interview already ended" message

**Performance Issues:**
- Large transcript (1000+ lines) → Paginate display, load more on scroll
- Slow feedback generation → Show progress indicator, timeout after 3 minutes
- Video lag → Reduce quality or switch to audio-only

### 18. UI Design Guidelines (Black & White Only)

**Design System:**
- Background: Pure white (#FFFFFF)
- Text: Pure black (#000000)
- Secondary text: Dark gray (#333333)
- Borders: Medium gray (#CCCCCC)
- Disabled text: Light gray (#999999)
- Hover state: Light gray background (#F5F5F5)
- No colors except black, white, and grays
- No emojis anywhere in the interface

**Typography:**
- Font: System font stack (Inter, -apple-system, BlinkMacSystemFont, Segoe UI)
- Headers: Bold, larger size
- Body: Regular weight
- Buttons: Medium weight, uppercase for primary actions

**Layout:**
- Generous whitespace
- Clear visual hierarchy with size and weight
- Simple rectangular borders (no rounded corners unless subtle)
- Grid-based layout
- Responsive design (mobile-friendly)

**Components:**
- Buttons: Black background, white text OR white background, black text with border
- Inputs: White background, black border, black text
- Cards: White background, thin black border
- Progress bars: Black fill on light gray background
- Loading spinner: Simple rotating border (black)

**No animations except:**
- Loading spinners
- Fade in/out for modals
- Smooth scroll for transcript

### 19. Deployment Setup

**Frontend (Vercel - Free):**
- Push code to GitHub repository
- Connect Vercel to repo
- Set build command: npm run build
- Set output directory: dist
- Environment variables: VITE_API_URL, VITE_WS_URL
- Deploy automatically on push to main branch
- Custom domain supported (optional)

**Backend (Railway - Free 500 hours/month):**
- Create Railway account
- Connect GitHub repository
- Set start command: uvicorn main:app --host 0.0.0.0 --port $PORT
- Environment variables: DATABASE_URL, JWT_SECRET, GROQ_API_KEY, ALLOWED_ORIGINS
- Automatic deployments on push
- Generates public URL

**Database:**
- Testing: SQLite file stored with backend code
- Production: Neon PostgreSQL free tier (0.5GB storage, free forever)

**Storage (Cloudflare R2 - Free 10GB):**
- Create R2 bucket for recordings
- Configure CORS for upload
- Generate access credentials
- Set retention policy (auto-delete after 30 days)

**Total Monthly Cost: $0 for testing, $0-5 for production**

### 20. Testing Requirements

**Manual Testing Checklist:**
- Admin can register and login
- Admin can create interview session
- Room code generates correctly (6 characters, unique)
- Candidate can join with valid room code
- Invalid room code shows error
- WebRTC connection establishes between admin and candidate
- Admin video appears in candidate view (small)
- Candidate video appears in admin view (large)
- Admin can type questions
- TTS works when "Speak" button clicked
- Candidate hears TTS audio clearly
- Candidate's speech captured by STT
- Live transcript updates in real-time for admin
- Transcript entries have correct timestamps
- Admin can rate questions (1-5 stars)
- Admin can add private notes
- Timer counts up correctly
- Pause/resume works
- Recording starts when interview starts
- Interview end triggers feedback generation
- Groq API returns feedback successfully
- Feedback displays in report page
- PDF download works
- Transcript export works
- Reconnection works after disconnect

**Automated Tests:**
- Test question CRUD operations
- Test session creation and room code generation
- Test JWT authentication flow
- Test WebSocket message routing
- Test Groq API integration
- Test transcript storage and retrieval
- Test feedback generation with mock transcript

### 21. Security Measures

**Authentication:**
- Hash passwords with bcrypt (cost factor 12)
- Use JWT tokens with 24-hour expiration
- Refresh tokens stored securely
- No sensitive data in JWT payload

**Input Validation:**
- Sanitize all text inputs (prevent XSS)
- Validate room codes server-side
- Rate limit API endpoints (10 requests/minute per IP)
- Validate file uploads (type, size)

**WebSocket Security:**
- Verify JWT token on WebSocket connection
- Validate session_id exists and user has access
- Rate limit messages (no spam)

**Storage Security:**
- Recordings encrypted at rest
- Access URLs signed with expiration
- No public access to raw storage

**Production Requirements:**
- HTTPS only (no HTTP)
- Secure WebSocket (WSS)
- CORS configured properly
- Environment variables for secrets
- No sensitive data in logs

### 22. README Documentation

**Structure:**

```
# Mock Interview Training System

Real-time mock interview platform with AI interviewer and automated feedback.

## Features
- Live video interviews with AI text-to-speech interviewer
- Real-time transcription
- Question bank with templates
- AI-powered performance feedback using Groq
- Recording and playback
- 100% free for testing

## Quick Start

### Prerequisites
- Python 3.10+
- Node.js 18+
- Modern browser (Chrome recommended)

### Backend Setup
1. Clone repository
2. Navigate to backend directory
3. Create virtual environment
4. Install dependencies: pip install -r requirements.txt
5. Create .env file with required variables
6. Run: python main.py

### Frontend Setup
1. Navigate to frontend directory
2. Install dependencies: npm install
3. Create .env file with backend URL
4. Run: npm run dev

### Environment Variables

Backend .env:
- DATABASE_URL=sqlite:///./interviews.db
- JWT_SECRET=your_secret_key_here
- GROQ_API_KEY=your_groq_api_key
- ALLOWED_ORIGINS=http://localhost:5173

Frontend .env:
- VITE_API_URL=http://localhost:8000
- VITE_WS_URL=ws://localhost:8000

## Usage

### For Trainers:
1. Create account and login
2. Click "New Interview"
3. Select interview type
4. Choose questions or use freestyle
5. Share room code with candidate
6. Start interview when ready
7. Type questions and click "Speak"
8. Take notes and rate responses
9. End interview to generate feedback

### For Candidates:
1. Receive room code from trainer
2. Enter code and name
3. Test camera and microphone
4. Join interview
5. Answer questions from AI interviewer
6. Receive feedback after completion

## Tech Stack
- Frontend: React + Vite + Tailwind
- Backend: FastAPI + WebSocket
- Database: SQLite / PostgreSQL
- Video: WebRTC (peer-to-peer)
- TTS: Browser Web Speech API (free)
- STT: Browser Web Speech API (free)
- AI: Groq API (free)
- Storage: Cloudflare R2 (free 10GB)

## Cost
- Testing: $0 (everything is free)
- Production: $0-5/month (storage and compute)

## Deployment
- Frontend: Vercel (free)
- Backend: Railway (free 500 hours)
- Database: Neon PostgreSQL (free tier)
- Storage: Cloudflare R2 (free 10GB)

## Architecture
Two-PC system with WebRTC peer-to-peer video, WebSocket signaling, browser-based TTS/STT, and Groq AI feedback.

## Future Enhancements
- Screen sharing for technical interviews
- Code editor integration
- Calendar scheduling
- Email notifications
- Mobile app
- Premium AI avatars
```

## Implementation Priority

**Phase 1 (MVP - Week 1):**
1. Basic auth (admin login)
2. Session creation with room codes
3. Simple join flow for candidates
4. WebRTC video connection
5. Text input for admin
6. Browser TTS for AI interviewer

**Phase 2 (Core Features - Week 2):**
7. WebSocket real-time messaging
8. Browser STT for live transcript
9. Question bank CRUD
10. Timer and session controls
11. Recording with MediaRecorder API

**Phase 3 (AI & Polish - Week 3):**
12. Groq API integration for feedback
13. Feedback report page
14. PDF export
15. Transcript export
16. UI polish and testing

**Phase 4 (Deployment - Week 4):**
17. Vercel frontend deployment
18. Railway backend deployment
19. Neon PostgreSQL setup
20. Cloudflare R2 storage
21. Production testing

## Critical Requirements

**Code Quality:**
- Production-ready code with proper error handling
- Descriptive variable names (interview_session_manager not ism)
- No comments explaining obvious code
- Type hints in Python, JSDoc in critical JS functions
- Follow PEP 8 and Airbnb style guides
- Security best practices
- Input validation everywhere

**User Experience:**
- Fast load times
- Responsive design
- Clear error messages
- Intuitive navigation
- No lag in video/audio
- Smooth reconnection on disconnect

**Reliability:**
- Handle all edge cases gracefully
- Never crash (catch all exceptions)
- Save state frequently
- Auto-recovery from failures
- Comprehensive logging

**Extensibility:**
- Modular architecture
- Easy to add new interview types
- Easy to add new AI models
- Easy to add new features
- Well-documented APIs

## Success Criteria

System must:
- Connect admin and candidate via video reliably
- Generate speech from text without delays
- Transcribe candidate speech in real-time
- Save recordings successfully
- Generate accurate feedback using Groq
- Handle 10+ concurrent interviews
- Cost $0 for first 100 interviews
- Deploy in under 1 hour

Start with authentication and session management, then WebRTC video, then TTS/STT, then AI feedback, then polish and deploy.