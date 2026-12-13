# AI Conversation History (`prompts/`)

Per the Incubyte assessment AI Usage Policy, this directory stores the complete, unedited AI chat histories used during the development of this project (exported in original format such as `.md`, `.json`, `.jsonl`, or `.txt` files, or as public share links).

---

## AI Sessions Used

1. **ChatGPT (Planning & Initial Prompting):**
   - Public Share Link: https://chatgpt.com/share/6b1e57fd-0bd0-83ec-8bfc-826cef66214d
2. **Antigravity / Gemini (Full-Stack Implementation, Testing & Refinement):**
   - Raw Transcript Export (`.jsonl`, credentials and local file paths redacted): [`antigravity-session.jsonl`](./antigravity-session.jsonl)

---

## Prompt Log

### Session 1 — Initial Setup and Architecture Prompt

```markdown
# Project: Event Ticket Booking System – Initial Setup and Architecture

Act as a Senior Full-Stack Software Engineer and Technical Architect.

Help me build a complete Event Ticket Booking System based on the attached Incubyte assessment PDF.

## 1. Technology Stack (Strictly Follow)

### Frontend
- React.js
- TypeScript (mandatory, not JavaScript)
- Vite
- HTML5
- CSS3
- Tailwind CSS
- React Router
- Axios for API communication

### Backend
- Python
- FastAPI
- Pydantic
- REST APIs
- JWT Authentication

### Database
- MongoDB Atlas
- PyMongo (use an appropriate async or synchronous implementation consistently)

### Development Tools
- Git
- GitHub


Do not replace these technologies.

## 2. Application Requirements

Carefully inspect the attached Incubyte assessment PDF and identify every functional requirement, API requirement, business rule, testing requirement and submission requirement.

The application must support:

### Normal Users
- Registration and login.
- Browse upcoming events.
- Search and filter events.
- View event details.
- Book tickets.
- View personal bookings.
- Cancel eligible bookings.

### Admin
- Secure admin access.
- Create events.
- View events.
- Update events.
- Delete events.
- Add seats to events.

## 3. Important Business Rules

Implement all rules mentioned in the assessment:

- Unique event codes.
- Valid positive ticket quantities.
- Prevent bookings beyond available seats.
- Prevent bookings for past events.
- Store complete booking records.
- Preserve ticket price at booking time.
- Only booking owners can cancel.
- Cancellation only before the event starts.
- Prevent duplicate cancellation.
- Restore seats after successful cancellation.
- Handle concurrent bookings safely using atomic database operations.

## 4. Architecture

### Frontend Architecture

Use a modular React + TypeScript structure.

Organize code into:

- components/
- pages/
- services/
- hooks/
- context/
- types/
- layouts/
- routes/
- assets/

Use TypeScript interfaces and types for:
- User
- Event
- Booking
- Authentication responses
- API request and response objects

Avoid using `any` unless absolutely necessary.

Use reusable components, typed props, typed API responses and proper error handling.

### Backend Architecture

Organize FastAPI into:

- routes/
- services/
- models/
- schemas/
- dependencies/
- tests/

Keep routes, business logic and database operations separate.

## 5. Initial Development Tasks

For this first stage, do not implement the entire application.

Complete only:

1. Inspect the current workspace.
2. Check Python, Node.js, npm and Git installations.
3. Report their versions.
4. Provide missing software installation instructions for Windows.
5. Propose the final architecture.
6. Create the project folder structure.
7. Initialize React using Vite's React + TypeScript template.
8. Configure Tailwind CSS with a compatible version.
9. Initialize FastAPI and Python virtual environment.
10. Create requirements.txt.
11. Create a basic React homepage.
12. Create a basic FastAPI health-check endpoint.
13. Verify that both applications run successfully.

## 6. MongoDB Configuration

Use MongoDB Atlas.

Do not hardcode credentials.

Create an environment configuration example using `.env.example`.

Explain how to create an Atlas cluster and configure the connection string.

## 7. Coding Standards

- TypeScript must be used for all frontend application code.
- Use `.tsx` for React components and `.ts` for TypeScript utilities.
- Do not create `.jsx` or `.js` frontend application files.
- Avoid unnecessary dependencies.
- Follow clean coding principles.
- Use meaningful naming conventions.
- Handle errors properly.
- Keep code modular and maintainable.
- Never expose secrets in source code.
- Do not overwrite existing files without inspection.

## 8. Testing and TDD

Follow Red-Green-Refactor.

Write tests before implementing important business functionality.

Use:
- Pytest for FastAPI.
- Vitest and React Testing Library for React.

## 9. AI and Git Requirements

Follow the assessment's AI co-authorship requirements for applicable commits.

Maintain meaningful Git commit messages.

Keep the AI conversation history in the `prompts/` directory in the required original format.

Prepare for the mandatory README section titled "My AI Usage".

## 10. Expected Deliverables for This Stage

Provide:

1. Final folder structure.
2. Software installation and version report.
3. Backend setup instructions.
4. Frontend setup instructions.
5. MongoDB Atlas setup instructions.
6. Commands to start both applications.
7. Local application URLs.
8. Completed and pending task lists.

## 11. Development Discipline

Work step by step.

Explain important commands and files.

Do not generate the entire application at once.

Do not skip verification.

Do not claim success without executing and verifying the relevant commands.

After completing initial setup, STOP and wait for my confirmation before proceeding to MongoDB integration and authentication.

Our objective is to build a complete, tested and maintainable Event Ticket Booking System that satisfies the Incubyte assessment requirements.
```

### Session 2 — Subsequent Implementation & Refinement Prompts (Antigravity / Gemini)
- *"when there are two users one user will selected the seats but the booking is not yet confirmed but the other user have booked the same seats .so i want to display the message to the first user as seat as filled by perfoming auto refresh option so just modify the code"*
- *"Seats are filled! Another user just booked the remaining seats.make the error message as mor genral follow industry standards"*
- *"there should be no zero when we are entering the values for the seat booking just give as 1 2 3 4 plz remove zero"* (rephrased note: *"Update the seat count input field so that 0 cannot be entered or selected. Enforce a minimum value of 1 (so valid inputs start at 1, 2, 3, 4...), and prevent users from typing 0 or leaving 0 in the input."*)

