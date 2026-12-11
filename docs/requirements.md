# Djibouti Skills Center â€” Requirements

**Version:** 1.0
**Status:** Approved for MVP
**Last updated:** Phase 0

## 1. Project Overview

Djibouti Skills Center is a multilingual e-learning and skills platform that connects
students, teachers, institutes, and companies. Its core loop is:

> Learn â†’ Practice â†’ Assess â†’ Certify â†’ Build Skills â†’ Find Opportunities

Initial market: Djibouti. Designed to expand to other countries later.

## 2. User Roles

| Role | Description |
|---|---|
| **Student** | Learns, takes quizzes, earns certificates, builds a skills profile |
| **Teacher** | Creates and manages courses, quizzes, and assignments |
| **Institute** | Manages programs, cohorts, instructors, and learners (post-MVP) |
| **Company** | Posts jobs and internships, reviews candidates (Phase 10) |
| **Administrator** | Manages users, courses, categories, and platform content |

## 3. Functional Requirements

### 3.1 Authentication (FR-AUTH)

- **FR-AUTH-001:** A user can register with email, password, and role.
- **FR-AUTH-002:** A user can log in with email and password.
- **FR-AUTH-003:** A user can log out, which revokes their refresh token.
- **FR-AUTH-004:** The system issues a short-lived access token (15 min) and
  a long-lived refresh token (7 days).
- **FR-AUTH-005:** Refresh tokens are stored as HttpOnly cookies.
- **FR-AUTH-006:** Passwords are hashed with bcrypt (cost â‰¥ 12).
- **FR-AUTH-007:** A user can request a password reset via email.
- **FR-AUTH-008:** A user can verify their email address.
- **FR-AUTH-009:** Backend enforces role-based authorization on every
  protected endpoint.

### 3.2 Student (FR-STUDENT)

- **FR-STUDENT-001:** A student has a dashboard showing enrolled courses,
  progress, and recommended courses.
- **FR-STUDENT-002:** A student can edit their profile (name, bio, avatar,
  languages, links).
- **FR-STUDENT-003:** A student can browse the course catalog.
- **FR-STUDENT-004:** A student can search courses by keyword.
- **FR-STUDENT-005:** A student can filter courses by category, level, and
  language.
- **FR-STUDENT-006:** A student can view a course detail page.
- **FR-STUDENT-007:** A student can enroll in a published course.
- **FR-STUDENT-008:** A student can view all enrolled courses in "My Courses".
- **FR-STUDENT-009:** A student can unenroll from a course (with progress
  warning).

### 3.3 Teacher (FR-TEACHER)

- **FR-TEACHER-001:** A teacher can create a course (title, description,
  category, level, language, thumbnail).
- **FR-TEACHER-002:** A teacher can add modules to a course.
- **FR-TEACHER-003:** A teacher can add lessons to a module (video, text, PDF).
- **FR-TEACHER-004:** A teacher can attach resources to a lesson.
- **FR-TEACHER-005:** A teacher can create quizzes inside a course.
- **FR-TEACHER-006:** A teacher can submit a course for admin review.
- **FR-TEACHER-007:** A teacher can view students enrolled in their course.
- **FR-TEACHER-008:** A teacher can view basic course analytics.

### 3.4 Learning (FR-LEARNING)

- **FR-LEARNING-001:** A student can play video lessons.
- **FR-LEARNING-002:** A student can read text lessons.
- **FR-LEARNING-003:** A student can view PDF resources inline.
- **FR-LEARNING-004:** A student can mark a lesson as complete.
- **FR-LEARNING-005:** The system tracks lesson-level and course-level
  progress.
- **FR-LEARNING-006:** A student can resume a course at the last incomplete
  lesson.
- **FR-LEARNING-007:** The system marks a course as complete when all lessons
  are done and required quizzes are passed.

### 3.5 Assessment (FR-ASSESS)

- **FR-ASSESS-001:** A teacher can create multiple-choice questions with
  2â€“6 options.
- **FR-ASSESS-002:** A student can attempt a quiz once per enrollment unless
  the teacher allows retakes.
- **FR-ASSESS-003:** The system scores a quiz automatically.
- **FR-ASSESS-004:** A student can view quiz results with correct answers.
- **FR-ASSESS-005:** A quiz has a configurable passing score.

### 3.6 Certificates (FR-CERT)

- **FR-CERT-001:** The system generates a certificate when a course is
  completed.
- **FR-CERT-002:** Each certificate has a unique number (`DJL-YYYY-NNNNNN`).
- **FR-CERT-003:** A certificate is downloadable as a PDF.
- **FR-CERT-004:** Anyone can verify a certificate at
  `/verify-certificate/:number` without logging in.
- **FR-CERT-005:** A certificate displays student name, course title,
  issuing organization, and issue date.

### 3.7 Admin (FR-ADMIN)

- **FR-ADMIN-001:** An admin can view a dashboard with platform metrics.
- **FR-ADMIN-002:** An admin can list, search, and filter users.
- **FR-ADMIN-003:** An admin can suspend or reactivate a user.
- **FR-ADMIN-004:** An admin can review pending courses and approve or reject
  them with a reason.
- **FR-ADMIN-005:** An admin can manage categories.
- **FR-ADMIN-006:** An admin can manage skills.
- **FR-ADMIN-007:** All admin actions are recorded in an audit log.

## 4. Non-Functional Requirements

### 4.1 Performance (NFR-PERF)

- **NFR-PERF-001:** Pages load in under 3 seconds on a 3G connection.
- **NFR-PERF-002:** Images are served in modern formats (WebP/AVIF).
- **NFR-PERF-003:** API responses for list endpoints are paginated (max 50
  items per page).

### 4.2 Security (NFR-SEC)

- **NFR-SEC-001:** All traffic is served over HTTPS.
- **NFR-SEC-002:** Inputs are validated on both frontend and backend.
- **NFR-SEC-003:** Rate limiting is applied to auth endpoints.
- **NFR-SEC-004:** File uploads are validated by MIME type and size.
- **NFR-SEC-005:** No secrets are hard-coded; all use environment variables.
- **NFR-SEC-006:** The API follows OWASP Top 10 mitigations.

### 4.3 Accessibility (NFR-A11Y)

- **NFR-A11Y-001:** Interactive components are keyboard navigable.
- **NFR-A11Y-002:** Color contrast meets WCAG AA.

### 4.4 Internationalization (NFR-I18N)

- **NFR-I18N-001:** UI text is externalized; no hard-coded strings.
- **NFR-I18N-002:** English, French, and Arabic are supported.
- **NFR-I18N-003:** Arabic triggers RTL layout.
- **NFR-I18N-004:** Somali is planned for a future release.

### 4.5 Maintainability (NFR-MAINT)

- **NFR-MAINT-001:** TypeScript strict mode is enabled.
- **NFR-MAINT-002:** All API endpoints have integration tests.
- **NFR-MAINT-003:** Every module has a README or doc section.

## 5. Constraints

- Mobile-first (majority of users on phones).
- Low-bandwidth friendly.
- Solo developer; must remain maintainable.

## 6. Assumptions

- Users have a valid email address.
- An S3-compatible storage provider is available.
- The team has access to a managed PostgreSQL instance for production.