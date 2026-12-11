import { PrismaClient, Role, CourseStatus, CourseLevel, LessonType } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

const SALT_ROUNDS = 12;

async function main() {
  console.log('ðŸŒ± Seeding Djibouti Skills Center database...\n');

  // ---------- Users ----------
  const passwordHash = await bcrypt.hash('Password123!', SALT_ROUNDS);

    const admin = await prisma.user.upsert({
    where: { email: 'admin@Djibouti Skills Center.com' },
    update: { fullName: 'ABDOURAHMAN BARKAD' },
    create: {
      email: 'admin@Djibouti Skills Center.com',
      passwordHash,
      fullName: 'ABDOURAHMAN BARKAD',
      role: Role.ADMIN,
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
    },
  });
  console.log(`âœ“ Admin:      ${admin.email}  (password: Password123!)`);

  const teacher = await prisma.user.upsert({
    where: { email: 'teacher@Djibouti Skills Center.com' },
    update: {},
    create: {
      email: 'teacher@Djibouti Skills Center.com',
      passwordHash,
      fullName: 'Ahmed Omar',
      role: Role.TEACHER,
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      teacherProfile: {
        create: {
          bio: 'Full-stack developer with 8 years of experience building web applications for East African startups.',
          expertise: ['React', 'Node.js', 'TypeScript', 'PostgreSQL'],
          approvedAt: new Date(),
        },
      },
    },
  });
  console.log(`âœ“ Teacher:    ${teacher.email}  (password: Password123!)`);

  const student1 = await prisma.user.upsert({
    where: { email: 'sara@example.com' },
    update: {},
    create: {
      email: 'sara@example.com',
      passwordHash,
      fullName: 'Sara Ali',
      role: Role.STUDENT,
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      preferredLocale: 'fr',
      studentProfile: {
        create: {
          bio: 'Computer science student passionate about web development.',
          languages: ['Somali', 'French', 'Arabic', 'English'],
          careerGoal: 'Become a full-stack developer at a Djiboutian tech company.',
          links: {
            github: 'https://github.com/sara-dev',
            linkedin: 'https://linkedin.com/in/sara-ali',
          },
        },
      },
    },
  });
  console.log(`âœ“ Student:    ${student1.email}  (password: Password123!)`);

  const student2 = await prisma.user.upsert({
    where: { email: 'youssef@example.com' },
    update: {},
    create: {
      email: 'youssef@example.com',
      passwordHash,
      fullName: 'Youssef Ibrahim',
      role: Role.STUDENT,
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      studentProfile: {
        create: {
          bio: 'Learning web development to build apps for local businesses.',
          languages: ['Somali', 'Arabic'],
          careerGoal: 'Freelance web developer.',
        },
      },
    },
  });
  console.log(`âœ“ Student:    ${student2.email}  (password: Password123!)`);

  // ---------- Categories ----------
  const categories = await Promise.all([
    prisma.category.upsert({
      where: { slug: 'web-development' },
      update: {},
      create: {
        name: 'Web Development',
        slug: 'web-development',
        description: 'Build modern websites and web applications.',
      },
    }),
    prisma.category.upsert({
      where: { slug: 'data-science' },
      update: {},
      create: {
        name: 'Data Science',
        slug: 'data-science',
        description: 'Analyze data and build machine learning models.',
      },
    }),
    prisma.category.upsert({
      where: { slug: 'digital-marketing' },
      update: {},
      create: {
        name: 'Digital Marketing',
        slug: 'digital-marketing',
        description: 'Grow brands and reach audiences online.',
      },
    }),
  ]);
  console.log(`âœ“ Categories: ${categories.length} created`);

  // ---------- Skills ----------
  const skillNames = [
    { name: 'JavaScript', slug: 'javascript' },
    { name: 'React', slug: 'react' },
    { name: 'Node.js', slug: 'nodejs' },
    { name: 'TypeScript', slug: 'typescript' },
    { name: 'HTML', slug: 'html' },
    { name: 'CSS', slug: 'css' },
    { name: 'Python', slug: 'python' },
    { name: 'SQL', slug: 'sql' },
    { name: 'SEO', slug: 'seo' },
    { name: 'Social Media', slug: 'social-media' },
  ];

  const skills = await Promise.all(
    skillNames.map((s) =>
      prisma.skill.upsert({
        where: { slug: s.slug },
        update: {},
        create: s,
      }),
    ),
  );
  console.log(`âœ“ Skills:     ${skills.length} created`);

  // ---------- Course 1: React Basics (published) ----------
  const webCategory = categories.find((c) => c.slug === 'web-development')!;
  const reactSkill = skills.find((s) => s.slug === 'react')!;
  const jsSkill = skills.find((s) => s.slug === 'javascript')!;
  const htmlSkill = skills.find((s) => s.slug === 'html')!;

  const course1 = await prisma.course.upsert({
    where: { slug: 'react-basics' },
    update: {},
    create: {
      slug: 'react-basics',
      title: 'React Basics: Build Your First App',
      description:
        'Learn React from scratch. Build a complete task manager app with components, state, and hooks.',
      categoryId: webCategory.id,
      instructorId: teacher.id,
      level: CourseLevel.BEGINNER,
      language: 'en',
      status: CourseStatus.PUBLISHED,
      publishedAt: new Date(),
      modules: {
        create: [
          {
            title: 'Getting Started',
            position: 0,
            lessons: {
              create: [
                {
                  title: 'Welcome to React',
                  type: LessonType.VIDEO,
                  contentUrl: 'https://example.com/videos/welcome.mp4',
                  durationSeconds: 300,
                  position: 0,
                  isPreview: true,
                },
                {
                  title: 'Setting up your environment',
                  type: LessonType.TEXT,
                  contentText:
                    'In this lesson we install Node.js, VS Code, and create our first Vite project.',
                  position: 1,
                },
              ],
            },
          },
          {
            title: 'Components and JSX',
            position: 1,
            lessons: {
              create: [
                {
                  title: 'Your first component',
                  type: LessonType.VIDEO,
                  contentUrl: 'https://example.com/videos/first-component.mp4',
                  durationSeconds: 600,
                  position: 0,
                },
                {
                  title: 'Props and state',
                  type: LessonType.VIDEO,
                  contentUrl: 'https://example.com/videos/props-state.mp4',
                  durationSeconds: 720,
                  position: 1,
                },
                {
                  title: 'Cheat sheet PDF',
                  type: LessonType.PDF,
                  contentUrl: 'https://example.com/pdfs/react-cheatsheet.pdf',
                  position: 2,
                },
              ],
            },
          },
        ],
      },
      skills: {
        create: [
          { skillId: reactSkill.id },
          { skillId: jsSkill.id },
          { skillId: htmlSkill.id },
        ],
      },
      quizzes: {
        create: [
          {
            title: 'React Fundamentals Quiz',
            passingScore: 70,
            maxAttempts: 1,
            questions: {
              create: [
                {
                  text: 'What is JSX?',
                  position: 0,
                  options: {
                    create: [
                      { text: 'A JavaScript syntax extension that looks like HTML', isCorrect: true, position: 0 },
                      { text: 'A database query language', isCorrect: false, position: 1 },
                      { text: 'A CSS framework', isCorrect: false, position: 2 },
                      { text: 'A programming language', isCorrect: false, position: 3 },
                    ],
                  },
                },
                {
                  text: 'Which hook is used for state in function components?',
                  position: 1,
                  options: {
                    create: [
                      { text: 'useState', isCorrect: true, position: 0 },
                      { text: 'useEffect', isCorrect: false, position: 1 },
                      { text: 'useContext', isCorrect: false, position: 2 },
                      { text: 'useRef', isCorrect: false, position: 3 },
                    ],
                  },
                },
                {
                  text: 'What does a React component return?',
                  position: 2,
                  options: {
                    create: [
                      { text: 'JSX (or null)', isCorrect: true, position: 0 },
                      { text: 'A string only', isCorrect: false, position: 1 },
                      { text: 'A database row', isCorrect: false, position: 2 },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  });
  console.log(`âœ“ Course 1:   ${course1.title} [${course1.status}]`);

  // ---------- Course 2: Python for Data Science (draft) ----------
  const dataCategory = categories.find((c) => c.slug === 'data-science')!;
  const pythonSkill = skills.find((s) => s.slug === 'python')!;
  const sqlSkill = skills.find((s) => s.slug === 'sql')!;

  const course2 = await prisma.course.upsert({
    where: { slug: 'python-data-science' },
    update: {},
    create: {
      slug: 'python-data-science',
      title: 'Python for Data Science',
      description: 'Analyze data with Python, pandas, and matplotlib.',
      categoryId: dataCategory.id,
      instructorId: teacher.id,
      level: CourseLevel.INTERMEDIATE,
      language: 'en',
      status: CourseStatus.DRAFT,
      modules: {
        create: [
          {
            title: 'Python Refresher',
            position: 0,
            lessons: {
              create: [
                {
                  title: 'Setting up Jupyter',
                  type: LessonType.VIDEO,
                  contentUrl: 'https://example.com/videos/jupyter.mp4',
                  durationSeconds: 480,
                  position: 0,
                },
              ],
            },
          },
        ],
      },
      skills: {
        create: [{ skillId: pythonSkill.id }, { skillId: sqlSkill.id }],
      },
    },
  });
  console.log(`âœ“ Course 2:   ${course2.title} [${course2.status}]`);

  // ---------- Course 3: Digital Marketing (pending review) ----------
  const marketingCategory = categories.find((c) => c.slug === 'digital-marketing')!;
  const seoSkill = skills.find((s) => s.slug === 'seo')!;
  const socialSkill = skills.find((s) => s.slug === 'social-media')!;

  const course3 = await prisma.course.upsert({
    where: { slug: 'digital-marketing-essentials' },
    update: {},
    create: {
      slug: 'digital-marketing-essentials',
      title: 'Digital Marketing Essentials',
      description: 'Learn SEO, social media, and content marketing to grow any brand.',
      categoryId: marketingCategory.id,
      instructorId: teacher.id,
      level: CourseLevel.BEGINNER,
      language: 'fr',
      status: CourseStatus.PENDING_REVIEW,
      modules: {
        create: [
          {
            title: 'Introduction',
            position: 0,
            lessons: {
              create: [
                {
                  title: 'What is digital marketing?',
                  type: LessonType.TEXT,
                  contentText:
                    'Digital marketing encompasses all marketing efforts that use an electronic device or the internet.',
                  position: 0,
                },
              ],
            },
          },
        ],
      },
      skills: {
        create: [{ skillId: seoSkill.id }, { skillId: socialSkill.id }],
      },
    },
  });
  console.log(`âœ“ Course 3:   ${course3.title} [${course3.status}]`);

  // ---------- Enrollment: Sara in React Basics ----------
  const enrollment = await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: student1.id, courseId: course1.id } },
    update: {},
    create: {
      userId: student1.id,
      courseId: course1.id,
      status: 'ACTIVE',
    },
  });
  console.log(`âœ“ Enrollment: ${student1.fullName} â†’ ${course1.title}`);

  console.log('\nðŸŽ‰ Seed complete!\n');
  console.log('Login credentials (all users):');
  console.log('  admin@Djibouti Skills Center.com     / Password123!   (ADMIN)');
  console.log('  teacher@Djibouti Skills Center.com   / Password123!   (TEACHER)');
  console.log('  sara@example.com            / Password123!   (STUDENT)');
  console.log('  youssef@example.com         / Password123!   (STUDENT)\n');
}

main()
  .catch((e) => {
    console.error('âŒ Seed failed:');
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });