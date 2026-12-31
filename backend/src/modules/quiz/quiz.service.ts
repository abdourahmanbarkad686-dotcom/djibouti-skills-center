import { prisma } from '../../config/database.js';
import { AppError } from '../../utils/AppError.js';
import { maybeIssueCertificate } from '../learning/learning.service.js';

// ============================================================================
// TEACHER: quiz CRUD
// ============================================================================

export async function listQuizzesForCourse(courseId: string, userId: string, role: string) {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) throw new AppError(404, 'COURSE_NOT_FOUND', 'Course not found');
  if (role !== 'ADMIN' && course.instructorId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'Not your course');
  }

  return prisma.quiz.findMany({
    where: { courseId },
    include: { _count: { select: { questions: true, attempts: true } } },
    orderBy: { createdAt: 'asc' },
  });
}

export async function getQuizForTeacher(quizId: string, userId: string, role: string) {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: {
      course: { select: { id: true, instructorId: true, title: true } },
      questions: {
        orderBy: { position: 'asc' },
        include: { options: { orderBy: { position: 'asc' } } },
      },
    },
  });
  if (!quiz) throw new AppError(404, 'QUIZ_NOT_FOUND', 'Quiz not found');
  if (role !== 'ADMIN' && quiz.course.instructorId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'Not your quiz');
  }
  return quiz;
}

export async function createQuiz(
  courseId: string,
  data: { title: string; passingScore: number; maxAttempts: number },
  userId: string,
  role: string,
) {
  const course = await prisma.course.findUnique({ where: { id: courseId } });
  if (!course) throw new AppError(404, 'COURSE_NOT_FOUND', 'Course not found');
  if (role !== 'ADMIN' && course.instructorId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'Not your course');
  }
  return prisma.quiz.create({ data: { ...data, courseId } });
}

export async function updateQuiz(
  quizId: string,
  data: Partial<{ title: string; passingScore: number; maxAttempts: number }>,
  userId: string,
  role: string,
) {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: { course: { select: { instructorId: true } } },
  });
  if (!quiz) throw new AppError(404, 'QUIZ_NOT_FOUND', 'Quiz not found');
  if (role !== 'ADMIN' && quiz.course.instructorId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'Not your quiz');
  }
  return prisma.quiz.update({ where: { id: quizId }, data });
}

export async function deleteQuiz(quizId: string, userId: string, role: string) {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: { course: { select: { instructorId: true } } },
  });
  if (!quiz) throw new AppError(404, 'QUIZ_NOT_FOUND', 'Quiz not found');
  if (role !== 'ADMIN' && quiz.course.instructorId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'Not your quiz');
  }
  await prisma.quiz.delete({ where: { id: quizId } });
}

export async function addQuestion(quizId: string, text: string, userId: string, role: string) {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: {
      course: { select: { instructorId: true } },
      _count: { select: { questions: true } },
    },
  });
  if (!quiz) throw new AppError(404, 'QUIZ_NOT_FOUND', 'Quiz not found');
  if (role !== 'ADMIN' && quiz.course.instructorId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'Not your quiz');
  }
   return prisma.question.create({
    data: { quizId, text, position: quiz._count.questions },
    include: { options: { orderBy: { position: 'asc' } } },
  });
}

export async function updateQuestion(questionId: string, text: string, userId: string, role: string) {
  const q = await prisma.question.findUnique({
    where: { id: questionId },
    include: { quiz: { include: { course: { select: { instructorId: true } } } } },
  });
  if (!q) throw new AppError(404, 'QUESTION_NOT_FOUND', 'Question not found');
  if (role !== 'ADMIN' && q.quiz.course.instructorId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'Not your question');
  }
   return prisma.question.update({
    where: { id: questionId },
    data: { text },
    include: { options: { orderBy: { position: 'asc' } } },
  });
}

export async function deleteQuestion(questionId: string, userId: string, role: string) {
  const q = await prisma.question.findUnique({
    where: { id: questionId },
    include: { quiz: { include: { course: { select: { instructorId: true } } } } },
  });
  if (!q) throw new AppError(404, 'QUESTION_NOT_FOUND', 'Question not found');
  if (role !== 'ADMIN' && q.quiz.course.instructorId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'Not your question');
  }
  await prisma.question.delete({ where: { id: questionId } });
}

export async function addOption(
  questionId: string,
  data: { text: string; isCorrect: boolean },
  userId: string,
  role: string,
) {
  const q = await prisma.question.findUnique({
    where: { id: questionId },
    include: {
      quiz: { include: { course: { select: { instructorId: true } } } },
      _count: { select: { options: true } },
    },
  });
  if (!q) throw new AppError(404, 'QUESTION_NOT_FOUND', 'Question not found');
  if (role !== 'ADMIN' && q.quiz.course.instructorId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'Not your question');
  }
  return prisma.questionOption.create({
    data: {
      questionId,
      text: data.text,
      isCorrect: data.isCorrect,
      position: q._count.options,
    },
  });
}

export async function updateOption(
  optionId: string,
  data: { text?: string; isCorrect?: boolean },
  userId: string,
  role: string,
) {
  const opt = await prisma.questionOption.findUnique({
    where: { id: optionId },
    include: {
      question: {
        include: { quiz: { include: { course: { select: { instructorId: true } } } } },
      },
    },
  });
  if (!opt) throw new AppError(404, 'OPTION_NOT_FOUND', 'Option not found');
  if (role !== 'ADMIN' && opt.question.quiz.course.instructorId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'Not your option');
  }
  return prisma.questionOption.update({ where: { id: optionId }, data });
}

export async function deleteOption(optionId: string, userId: string, role: string) {
  const opt = await prisma.questionOption.findUnique({
    where: { id: optionId },
    include: {
      question: {
        include: { quiz: { include: { course: { select: { instructorId: true } } } } },
      },
    },
  });
  if (!opt) throw new AppError(404, 'OPTION_NOT_FOUND', 'Option not found');
  if (role !== 'ADMIN' && opt.question.quiz.course.instructorId !== userId) {
    throw new AppError(403, 'FORBIDDEN', 'Not your option');
  }
  await prisma.questionOption.delete({ where: { id: optionId } });
}

// ============================================================================
// STUDENT: take quiz
// ============================================================================

async function assertLessonsComplete(userId: string, courseId: string) {
  const lessons = await prisma.lesson.findMany({
    where: { module: { courseId } },
    select: { id: true },
  });
  if (lessons.length === 0) return;
  const completed = await prisma.lessonProgress.count({
    where: { userId, lessonId: { in: lessons.map((l) => l.id) } },
  });
  if (completed < lessons.length) {
    throw new AppError(403, 'LESSONS_INCOMPLETE', 'Complete all lessons before taking the quiz');
  }
}

export async function getQuizForStudent(quizId: string, userId: string) {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: {
      course: { select: { id: true, title: true, slug: true } },
      questions: {
        orderBy: { position: 'asc' },
        include: {
          options: { orderBy: { position: 'asc' }, select: { id: true, text: true } },
        },
      },
    },
  });
  if (!quiz) throw new AppError(404, 'QUIZ_NOT_FOUND', 'Quiz not found');

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId: quiz.courseId } },
  });
  if (!enrollment) throw new AppError(403, 'NOT_ENROLLED', 'Not enrolled in this course');

  await assertLessonsComplete(userId, quiz.courseId);

  const attemptsRaw = await prisma.quizAttempt.findMany({
    where: { userId, quizId },
    orderBy: { startedAt: 'desc' },
    select: { id: true, score: true, passed: true, startedAt: true, submittedAt: true },
  });

  const attempts = attemptsRaw.map((a) => ({
    id: a.id,
    score: Number(a.score),
    passed: a.passed,
    submittedAt: a.submittedAt ?? a.startedAt,
  }));

  const alreadyPassed = attempts.some((a) => a.passed);
  const remainingAttempts = Math.max(0, quiz.maxAttempts - attempts.length);

  return {
    quiz: {
      id: quiz.id,
      title: quiz.title,
      passingScore: quiz.passingScore,
      maxAttempts: quiz.maxAttempts,
      courseId: quiz.courseId,
      courseTitle: quiz.course.title,
      courseSlug: quiz.course.slug,
      questions: quiz.questions,
    },
    attempts,
    alreadyPassed,
    remainingAttempts,
    canTake: !alreadyPassed && remainingAttempts > 0,
  };
}

export async function submitAttempt(
  quizId: string,
  userId: string,
  answers: { questionId: string; optionId: string }[],
) {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: {
      questions: { include: { options: { select: { id: true, isCorrect: true } } } },
    },
  });
  if (!quiz) throw new AppError(404, 'QUIZ_NOT_FOUND', 'Quiz not found');

  const enrollment = await prisma.enrollment.findUnique({
    where: { userId_courseId: { userId, courseId: quiz.courseId } },
  });
  if (!enrollment) throw new AppError(403, 'NOT_ENROLLED', 'Not enrolled');

  await assertLessonsComplete(userId, quiz.courseId);

  const attemptCount = await prisma.quizAttempt.count({ where: { userId, quizId } });
  const hasPassed =
    (await prisma.quizAttempt.count({ where: { userId, quizId, passed: true } })) > 0;
  if (hasPassed) throw new AppError(400, 'ALREADY_PASSED', 'You already passed this quiz');
  if (attemptCount >= quiz.maxAttempts) {
    throw new AppError(403, 'NO_ATTEMPTS', 'No attempts remaining');
  }

  // Score
  let correctCount = 0;
  const answerRows: { questionId: string; optionId: string }[] = [];
  const correctAnswers: Record<string, string> = {};

  for (const q of quiz.questions) {
    const correctOpt = q.options.find((o) => o.isCorrect);
    if (correctOpt) correctAnswers[q.id] = correctOpt.id;
    const submitted = answers.find((a) => a.questionId === q.id);
    const isCorrect = submitted
      ? q.options.find((o) => o.id === submitted.optionId)?.isCorrect === true
      : false;
    if (isCorrect) correctCount++;
    if (submitted) {
      answerRows.push({ questionId: q.id, optionId: submitted.optionId });
    }
  }

  const score = Math.round((correctCount / Math.max(1, quiz.questions.length)) * 100);
  const passed = score >= quiz.passingScore;

  const attemptNumber = attemptCount + 1;

  const attempt = await prisma.quizAttempt.create({
    data: {
      quizId,
      userId,
      attemptNumber,
      score,
      passed,
      submittedAt: new Date(),
    },
  });

  if (answerRows.length > 0) {
    await prisma.quizAnswer.createMany({
      data: answerRows.map((a) => ({
        attemptId: attempt.id,
        questionId: a.questionId,
        optionId: a.optionId,
      })),
    });
  }

  let certificate: { id: string; number: string } | null = null;
  if (passed) {
    certificate = await maybeIssueCertificate(userId, quiz.courseId);
  }

    return {
    attempt: {
      id: attempt.id,
      score: Number(attempt.score),
      passed: attempt.passed,
      submittedAt: attempt.submittedAt,
    },
    // Only reveal correct answers when the student PASSED.
    // On fail, do NOT leak answers — the student must go back to the
    // lessons and retake the quiz (the answers are in the course material).
    correctAnswers: passed ? correctAnswers : undefined,
    certificate,
  };
}