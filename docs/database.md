# DjiboutiLearn — Database Design

## 1. Entity List (MVP)

- User, Role, Permission, UserRole, RolePermission
- StudentProfile, TeacherProfile
- Category, Skill
- Course, CourseModule, Lesson, LessonResource
- CourseSkill
- Enrollment, LessonProgress, CourseProgress
- Quiz, Question, QuestionOption
- QuizAttempt, QuizAnswer
- Certificate, CertificateVerification
- MediaFile, AuditLog
- Notification

**Post-MVP (Phase 10+):** Institute, Company, Job, Internship, Application,
Message, Review, Translation.

## 2. ERD (text)

    User 1─┬─0..1 StudentProfile
           ├─0..1 TeacherProfile
           ├─*    UserRole
           ├─*    Enrollment        ─► Course
           ├─*    LessonProgress    ─► Lesson
           ├─*    CourseProgress    ─► Course
           ├─*    QuizAttempt       ─► Quiz
           ├─*    Certificate       ─► Course
           └─*    Notification

    Course ─┬─* CourseModule ─► Lesson ─► LessonResource
            ├─* Quiz ─► Question ─► QuestionOption
            ├─* CourseSkill ─► Skill
            └─* Enrollment

    QuizAttempt ─► QuizAnswer ─► Question
    Certificate ─► CertificateVerification

## 3. Table Definitions (MVP)

### users

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| email | varchar(255) | UNIQUE, NOT NULL |
| password_hash | varchar(255) | NOT NULL |
| full_name | varchar(120) | NOT NULL |
| role | enum | STUDENT, TEACHER, ADMIN, INSTITUTE, COMPANY |
| status | enum | ACTIVE, SUSPENDED, PENDING |
| email_verified_at | timestamptz | NULL |
| avatar_url | text | NULL |
| preferred_locale | varchar(5) | default 'en' |
| created_at | timestamptz | default now() |
| updated_at | timestamptz | |

Indexes: `email`, `role`, `status`, `created_at`.

### student_profiles

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK → users.id UNIQUE | |
| bio | text | |
| languages | text[] | |
| links | jsonb | github, linkedin, portfolio |
| cv_url | text | |
| career_goal | text | |

### teacher_profiles

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK → users.id UNIQUE | |
| bio | text | |
| expertise | text[] | |
| approved_at | timestamptz | NULL until admin approves |

### categories

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| name | varchar(80) | UNIQUE |
| slug | varchar(80) | UNIQUE |
| description | text | |

### skills

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| name | varchar(80) | UNIQUE |
| slug | varchar(80) | UNIQUE |

### courses

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| slug | varchar(120) | UNIQUE |
| title | varchar(200) | |
| description | text | |
| thumbnail_url | text | |
| category_id | uuid FK → categories.id | |
| instructor_id | uuid FK → users.id | |
| level | enum | BEGINNER, INTERMEDIATE, ADVANCED |
| language | varchar(5) | en, fr, ar, so |
| status | enum | DRAFT, PENDING_REVIEW, APPROVED, PUBLISHED, REJECTED, ARCHIVED |
| rejection_reason | text | NULL |
| published_at | timestamptz | NULL |
| created_at, updated_at | timestamptz | |

Indexes: `slug`, `status`, `category_id`, `instructor_id`.

### course_modules

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| course_id | uuid FK → courses.id | ON DELETE CASCADE |
| title | varchar(200) | |
| position | int | 0-based |

Unique: `(course_id, position)`.

### lessons

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| module_id | uuid FK → course_modules.id | ON DELETE CASCADE |
| title | varchar(200) | |
| type | enum | VIDEO, TEXT, PDF |
| content_url | text | |
| content_text | text | for TEXT type |
| duration_seconds | int | nullable |
| position | int | |
| is_preview | bool | default false |

Unique: `(module_id, position)`.

### lesson_resources

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| lesson_id | uuid FK → lessons.id | ON DELETE CASCADE |
| title | varchar(200) | |
| url | text | |
| mime_type | varchar(80) | |
| size_bytes | bigint | |

### course_skills

| Column | Type | Notes |
|---|---|---|
| course_id | uuid FK | composite PK |
| skill_id | uuid FK | composite PK |

### enrollments

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK → users.id | |
| course_id | uuid FK → courses.id | |
| status | enum | ACTIVE, COMPLETED, DROPPED |
| enrolled_at | timestamptz | |
| completed_at | timestamptz | NULL |

Unique: `(user_id, course_id)`.

### lesson_progress

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| lesson_id | uuid FK | |
| completed_at | timestamptz | |

Unique: `(user_id, lesson_id)`.

### course_progress

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| course_id | uuid FK | |
| completed_lessons | int | |
| total_lessons | int | |
| percent | numeric(5,2) | |
| last_lesson_id | uuid FK | for resume |
| updated_at | timestamptz | |

Unique: `(user_id, course_id)`.

### quizzes

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| course_id | uuid FK | |
| title | varchar(200) | |
| passing_score | int | percent |
| max_attempts | int | default 1 |

### questions

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| quiz_id | uuid FK | |
| text | text | |
| position | int | |

### question_options

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| question_id | uuid FK | |
| text | text | |
| is_correct | bool | |
| position | int | |

### quiz_attempts

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| quiz_id | uuid FK | |
| attempt_number | int | |
| score | numeric(5,2) | |
| passed | bool | |
| started_at | timestamptz | |
| submitted_at | timestamptz | |

Unique: `(user_id, quiz_id, attempt_number)`.

### quiz_answers

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| attempt_id | uuid FK | |
| question_id | uuid FK | |
| option_id | uuid FK | |

### certificates

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| number | varchar(20) | UNIQUE (DJL-YYYY-NNNNNN) |
| user_id | uuid FK | |
| course_id | uuid FK | |
| issuer_name | varchar(200) | |
| issued_at | timestamptz | |
| pdf_url | text | |
| status | enum | VALID, REVOKED |

Unique: `number`. Index: `user_id`, `course_id`.

### certificate_verifications

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| certificate_id | uuid FK UNIQUE | |
| verification_hash | varchar(64) | |
| verified_count | int | default 0 |
| last_verified_at | timestamptz | |

### notifications

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| user_id | uuid FK | |
| type | varchar(50) | |
| payload | jsonb | |
| read_at | timestamptz | NULL |
| created_at | timestamptz | |

### media_files

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| owner_id | uuid FK → users.id | |
| url | text | |
| mime_type | varchar(80) | |
| size_bytes | bigint | |
| purpose | enum | AVATAR, COURSE_THUMB, VIDEO, PDF, CV, CERT_PDF |
| created_at | timestamptz | |

### audit_logs

| Column | Type | Notes |
|---|---|---|
| id | uuid PK | |
| actor_id | uuid FK → users.id | |
| action | varchar(80) | e.g. COURSE_APPROVED |
| target_type | varchar(50) | |
| target_id | uuid | |
| metadata | jsonb | |
| created_at | timestamptz | |

Index: `actor_id`, `created_at`, `action`.

## 4. Enums

    Role          = STUDENT | TEACHER | ADMIN | INSTITUTE | COMPANY
    UserStatus    = ACTIVE | SUSPENDED | PENDING
    CourseStatus  = DRAFT | PENDING_REVIEW | APPROVED | PUBLISHED | REJECTED | ARCHIVED
    CourseLevel   = BEGINNER | INTERMEDIATE | ADVANCED
    LessonType    = VIDEO | TEXT | PDF
    EnrollmentStatus = ACTIVE | COMPLETED | DROPPED
    CertificateStatus = VALID | REVOKED
    MediaPurpose  = AVATAR | COURSE_THUMB | VIDEO | PDF | CV | CERT_PDF

## 5. Naming Conventions

- Tables: plural snake_case (`courses`, `quiz_attempts`)
- Columns: snake_case
- Prisma models: PascalCase mapped to snake_case tables with `@@map`
- Primary key: `id` UUID
- Timestamps: `created_at`, `updated_at`