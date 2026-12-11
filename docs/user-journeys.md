# Djibouti Skills Center â€” User Journeys

These are the end-to-end stories each role experiences. Every screen, API
endpoint, and test ultimately serves one of these journeys.

## Journey 1 â€” Sara becomes a certified learner

**Role:** Student
**Goal:** Learn web development and share a verifiable certificate.

1. Sara lands on the home page and reads what Djibouti Skills Center offers.
2. She clicks "Sign Up", chooses "Student", and registers with email + password.
3. She verifies her email via the link sent to her inbox.
4. She logs in and lands on her empty dashboard.
5. She clicks "Browse Courses" and sees the catalog.
6. She filters by category "Web Development" and language "French".
7. She opens a course, reads the description and syllabus.
8. She clicks "Enroll" and is taken to the course player.
9. She watches lesson 1 (video) and marks it complete.
10. She reads lesson 2 (text) and marks it complete.
11. She downloads a PDF resource from lesson 3.
12. She marks lesson 3 complete after reviewing it.
13. She reaches the end-of-course quiz and passes with 80%.
14. The system marks the course complete and generates a certificate.
15. She downloads the PDF and copies the verification link.
16. She sends the link to a recruiter, who opens
    `/verify-certificate/DJL-2026-000042` and sees the valid certificate.

## Journey 2 â€” Ahmed publishes his first course

**Role:** Teacher
**Goal:** Publish a course and see students enroll.

1. Ahmed registers and selects "Teacher".
2. He fills in his teacher profile (bio, expertise, photo).
3. He lands on the teacher dashboard with an empty course list.
4. He clicks "Create Course" and fills in title, description, category,
   level, and language.
5. He adds Module 1 with three lessons: two videos, one text.
6. He adds Module 2 with a video and a PDF resource.
7. He creates a quiz with 5 questions and sets the passing score to 70%.
8. He previews the course.
9. He clicks "Submit for Review".
10. The course status changes to `PENDING_REVIEW`.
11. A day later, he receives a notification that the course was approved.
12. He clicks "Publish" and the course is now live in the catalog.
13. Two days later, students start enrolling.
14. He opens the course analytics page and sees 12 students, 4 completions.

## Journey 3 â€” Fatima approves content as Admin

**Role:** Administrator
**Goal:** Keep the catalog high-quality and clean.

1. Fatima logs in with her admin account.
2. She lands on the admin dashboard and sees:
   - Total users
   - Pending courses
   - Recent sign-ups
3. She clicks "Pending Courses".
4. She opens Ahmed's course and reviews each lesson.
5. She notices one lesson has a broken video link.
6. She rejects the course with the reason:
   "Lesson 2 video is unavailable. Please re-upload."
7. Ahmed receives a notification and fixes the issue.
8. He resubmits the course.
9. Fatima reviews and approves it.
10. Later, she opens "Users", searches for a reported account, and
    suspends it after reviewing recent activity.
11. Every action she took is logged in the audit log.

## Journey 4 â€” Omar hires through Djibouti Skills Center (Phase 10)

**Role:** Company / Employer
**Goal:** Hire an intern with verified skills.

1. Omar registers as a "Company".
2. He completes the company profile and submits for verification.
3. An admin verifies the company.
4. Omar posts an internship: "Frontend Intern â€” 3 months".
5. Sara sees the internship on the public Jobs page.
6. She clicks "Apply" and attaches her CV and portfolio links.
7. Omar receives the application and views Sara's profile:
   - Completed courses
   - Verified certificate
   - Skills
8. He shortlists her and updates the application status.
9. Sara receives a notification and a message.
10. They communicate through the platform.

## Journey 5 â€” Institut SupÃ©rieur shares a cohort (post-MVP)

**Role:** Institute
**Goal:** Deliver a blended learning program to its students.

1. The institute registers as "Institute".
2. Admin verifies the institute.
3. The institute creates a program and links three courses.
4. They invite 40 students, creating a "Cohort 2026-A".
5. Teachers from the institute are assigned as instructors.
6. Students access their courses through the institute portal.
7. The institute views a report on progress and completion.
8. Certificates are issued with the institute as the issuer.