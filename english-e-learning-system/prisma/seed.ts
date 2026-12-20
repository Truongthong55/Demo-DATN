import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seeding...');

  // 1. Clean existing data (if any)
  await prisma.quizAttemptAnswer.deleteMany();
  await prisma.quizAttempt.deleteMany();
  await prisma.quizOption.deleteMany();
  await prisma.quizQuestion.deleteMany();
  await prisma.quiz.deleteMany();
  await prisma.lessonProgress.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.lesson.deleteMany();
  await prisma.course.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  // 2. Hash default password
  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash('Password123@', salt);

  // 3. Create Users
  const admin = await prisma.user.create({
    data: {
      email: 'admin@edulink.vn',
      password: hashedPassword,
      fullName: 'Quản Trị Viên (Admin)',
      role: 'ADMIN',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=250',
    },
  });

  const teacher = await prisma.user.create({
    data: {
      email: 'teacher@edulink.vn',
      password: hashedPassword,
      fullName: 'ThS. Nguyễn Văn Anh (IELTS 8.5)',
      role: 'TEACHER',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&q=80&w=250',
    },
  });

  const student = await prisma.user.create({
    data: {
      email: 'student@edulink.vn',
      password: hashedPassword,
      fullName: 'Trần Minh Đức',
      role: 'STUDENT',
      avatar: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&q=80&w=250',
    },
  });

  console.log('✅ Created default users:');
  console.log('  - Admin: admin@edulink.vn / Password123@');
  console.log('  - Teacher: teacher@edulink.vn / Password123@');
  console.log('  - Student: student@edulink.vn / Password123@');

  // 4. Create Categories
  const categoriesData = [
    {
      name: 'IELTS Preparation',
      slug: 'ielts-prep',
      description: 'Luyện thi chứng chỉ quốc tế IELTS 4 kỹ năng (Nghe - Nói - Đọc - Viết) từ căn bản đến 8.0+.',
    },
    {
      name: 'English Communication',
      slug: 'communication',
      description: 'Phát âm chuẩn IPA, phản xạ tiếng Anh giao tiếp tự tin trong đời sống và môi trường làm việc.',
    },
    {
      name: 'CEFR Standards',
      slug: 'cefr-standards',
      description: 'Khóa học tiếng Anh chuẩn khung tham chiếu Châu Âu từ A1 đến C2.',
    },
    {
      name: 'Academic English',
      slug: 'academic-english',
      description: 'Tiếng Anh học thuật, viết luận luận văn, nghiên cứu và thuyết trình chuyên nghiệp.',
    },
    {
      name: 'High School English',
      slug: 'high-school',
      description: 'Hệ thống ngữ pháp, từ vựng bám sát chương trình THPT và luyện đề thi Tốt nghiệp THPT Quốc gia.',
    },
  ];

  const categories = [];
  for (const cat of categoriesData) {
    const created = await prisma.category.create({ data: cat });
    categories.push(created);
  }
  console.log(`✅ Created ${categories.length} categories.`);

  // 5. Create Courses
  const coursesData = [
    {
      title: 'IELTS Masterclass 7.5+ Toàn Diện 4 Kỹ Năng',
      slug: 'ielts-masterclass-7-5',
      description: 'Chiến thuật giải quyết các dạng bài khó trong Listening, Reading, công thức tư duy Writing Task 1 & 2, cùng phản xạ tự nhiên trong Speaking.',
      price: 2490000,
      duration: '48 giờ học',
      accessDurationDays: 180,
      level: 'B2',
      thumbnail: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&q=80&w=600',
      status: 'PUBLISHED',
      categoryId: categories[0].id,
      teacherId: teacher.id,
      lessons: [
        { title: 'Giới thiệu cấu trúc đề thi IELTS và lộ trình mục tiêu 7.5+', duration: '20 phút', order: 1, content: 'Tổng quan bài thi, thang điểm chấm bài và phương pháp tự đánh giá năng lực.' },
        { title: 'Listening Section 1 & 2: Kỹ năng xử lý số, chính tả & Paraphrase', duration: '35 phút', order: 2, content: 'Bẫy thường gặp trong Section 1, kỹ năng gạch từ khóa và đoán loại từ.' },
        { title: 'Reading: Kỹ thuật Skimming, Scanning & True/False/Not Given', duration: '40 phút', order: 3, content: 'Phương pháp phân biệt False vs Not Given dứt khoát không gây nhầm lẫn.' },
        { title: 'Writing Task 1: Bố cục biểu đồ và từ vựng mô tả xu hướng', duration: '45 phút', order: 4, content: 'Cấu trúc bài viết 150 từ tiêu chuẩn Band 8.0 kèm phân tích biểu đồ Line & Bar.' },
      ],
    },
    {
      title: 'Tiếng Anh Giao Tiếp Phản Xạ Đời Thường (A2 - B1)',
      slug: 'tieng-anh-giao-tiep-phan-xa-a2-b1',
      description: 'Lấy lại căn bản tiếng Anh, chuẩn hóa 44 âm IPA và rèn phản xạ giao tiếp tự nhiên qua 50 tình huống thực tế thường gặp.',
      price: 1250000,
      duration: '32 giờ học',
      accessDurationDays: 90,
      level: 'A2',
      thumbnail: 'https://images.unsplash.com/photo-1543269865-cbf427effbad?auto=format&fit=crop&q=80&w=600',
      status: 'PUBLISHED',
      categoryId: categories[1].id,
      teacherId: teacher.id,
      lessons: [
        { title: 'Phát âm chuẩn 44 âm IPA & Trọng âm từ', duration: '30 phút', order: 1, content: 'Nguyên âm đơn, nguyên âm đôi và quy tắc nhấn trọng âm không thể sai.' },
        { title: 'Giao tiếp hàng ngày: Chào hỏi, giới thiệu bản thân & sở thích', duration: '25 phút', order: 2, content: 'Mẫu câu tự giới thiệu mượt mà và cách giữ mạch hội thoại với người nước ngoài.' },
        { title: 'Đặt phòng khách sạn, hỏi đường và mua sắm khi đi du lịch', duration: '30 phút', order: 3, content: 'Cụm từ sinh tồn và xử lý các tình huống khó khăn khi du lịch quốc tế.' },
      ],
    },
    {
      title: 'Ngữ Pháp Tiếng Anh Nền Tảng Cho Người Mới Bắt Đầu (A1)',
      slug: 'ngu-phap-tieng-anh-nen-tang-a1',
      description: 'Xóa bỏ nỗi sợ mất gốc tiếng Anh. Nắm vững 12 thì cơ bản, cấu trúc câu tiếng Anh và cách tạo câu đúng chuẩn.',
      price: 850000,
      duration: '24 giờ học',
      accessDurationDays: 60,
      level: 'A1',
      thumbnail: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&q=80&w=600',
      status: 'PUBLISHED',
      categoryId: categories[2].id,
      teacherId: teacher.id,
      lessons: [
        { title: 'Các thành phần chính trong câu: S + V + O', duration: '20 phút', order: 1, content: 'Tìm hiểu danh từ, đại từ, động từ to be và động từ thường.' },
        { title: 'Thì Hiện Tại Đơn (Present Simple) & Hiện Tại Tiếp Diễn', duration: '35 phút', order: 2, content: 'Cách dùng, dấu hiệu nhận biết và bài tập thực hành ứng dụng.' },
        { title: 'Thì Quá Khứ Đơn & Cách phát âm đuôi -ed chuẩn xác', duration: '30 phút', order: 3, content: 'Quy tắc chia động từ có quy tắc và bảng động từ bất quy tắc thông dụng.' },
      ],
    },
    {
      title: 'Academic Writing: Kỹ Thuật Viết Luận Học Thuật (C1)',
      slug: 'academic-writing-c1',
      description: 'Phát triển lập luận chặt chẽ, tư duy phản biện và phong cách diễn đạt trang trọng cho các bài tiểu luận, nghiên cứu học thuật.',
      price: 2900000,
      duration: '40 giờ học',
      accessDurationDays: 180,
      level: 'C1',
      thumbnail: 'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&q=80&w=600',
      status: 'PUBLISHED',
      categoryId: categories[3].id,
      teacherId: teacher.id,
      lessons: [
        { title: 'Cấu trúc một bài Essay học thuật tiêu chuẩn quốc tế', duration: '30 phút', order: 1, content: 'Introduction, Thesis statement, Topic sentences và Conclusion.' },
        { title: 'Nghệ thuật Paraphrasing và tránh lỗi đạo văn (Plagiarism)', duration: '40 phút', order: 2, content: 'Các phương pháp biến đổi cấu trúc câu và dùng từ đồng nghĩa học thuật.' },
        { title: 'Xây dựng lập luận phản biện (Counter-argument & Rebuttal)', duration: '45 phút', order: 3, content: 'Cách trình bày quan điểm đối lập và củng cố luận điểm của chính mình.' },
      ],
    },
    {
      title: 'Luyện Thi Tốt Nghiệp THPT Môn Tiếng Anh 9+ (B1 - B2)',
      slug: 'luyen-thi-thpt-quoc-gia-tieng-anh',
      description: 'Tổng ôn toàn bộ chuyên đề ngữ pháp trọng tâm, mẹo làm bài đọc hiểu, phát hiện lỗi sai và bộ 30 đề thi thử bám sát ma trận Bộ GD&ĐT.',
      price: 1500000,
      duration: '50 giờ học',
      accessDurationDays: 120,
      level: 'B1',
      thumbnail: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&q=80&w=600',
      status: 'PUBLISHED',
      categoryId: categories[4].id,
      teacherId: teacher.id,
      lessons: [
        { title: 'Chuyên đề Mệnh Đề Quan Hệ & Rút Gọn Mệnh Đề', duration: '35 phút', order: 1, content: 'Bí quyết ăn trọn điểm câu hỏi mệnh đề quan hệ và bài tập bẫy.' },
        { title: 'Chuyên đề Câu Gián Tiếp & Câu Điều Kiện Hỗn Hợp', duration: '30 phút', order: 2, content: 'Công thức chuyển đổi câu và các dạng đảo ngữ câu điều kiện.' },
        { title: 'Chiến thuật xử lý bài Đọc Điền Từ & Đọc Hiểu 7 câu', duration: '40 phút', order: 3, content: 'Cách định vị thông tin nhanh trong 1 phút và suy luận nghĩa từ mới trong ngữ cảnh.' },
      ],
    },
    {
      title: 'English Pronunciation & Accent Reduction (A2)',
      slug: 'pronunciation-accent-reduction',
      description: 'Luyện ngữ điệu, nối âm, nuốt âm và giảm ngữ điệu bản địa để phát âm tiếng Anh tự nhiên như người bản xứ.',
      price: 990000,
      duration: '20 giờ học',
      accessDurationDays: 60,
      level: 'A2',
      thumbnail: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&q=80&w=600',
      status: 'PUBLISHED',
      categoryId: categories[1].id,
      teacherId: teacher.id,
      lessons: [
        { title: 'Linking Sounds (Nối âm Phụ âm - Nguyên âm)', duration: '20 phút', order: 1, content: 'Nguyên tắc nối âm liền mạch và bài tập lặp lại theo nhịp điệu.' },
        { title: 'Intonation (Ngữ điệu trong câu hỏi & câu trần thuật)', duration: '25 phút', order: 2, content: 'Cao độ giọng nói, ngắt nghỉ câu mang lại cảm xúc tự nhiên.' },
      ],
    },
  ];

  for (const cData of coursesData) {
    const { lessons, ...courseFields } = cData;
    const course = await prisma.course.create({
      data: {
        ...courseFields,
        level: courseFields.level as any,
        status: courseFields.status as any,
      },
    });

    for (const l of lessons) {
      await prisma.lesson.create({
        data: {
          ...l,
          courseId: course.id,
        },
      });
    }
  }

  // 6. Enroll student in first 2 courses
  const allCourses = await prisma.course.findMany();
  if (allCourses.length > 0) {
    const now = new Date();
    const enrolledCourse1 = allCourses[0];
    await prisma.enrollment.create({
      data: {
        userId: student.id,
        courseId: enrolledCourse1.id,
        status: 'ACTIVE',
        progress: 50,
        startDate: now,
        expiresAt: new Date(now.getTime() + (enrolledCourse1.accessDurationDays || 180) * 24 * 60 * 60 * 1000),
      },
    });

    const enrolledCourse2 = allCourses[1];
    await prisma.enrollment.create({
      data: {
        userId: student.id,
        courseId: enrolledCourse2.id,
        status: 'ACTIVE',
        progress: 33,
        startDate: now,
        expiresAt: new Date(now.getTime() + (enrolledCourse2.accessDurationDays || 90) * 24 * 60 * 60 * 1000),
      },
    });

    // Mark first lesson completed
    const lessonsCourse1 = await prisma.lesson.findMany({ where: { courseId: enrolledCourse1.id } });
    if (lessonsCourse1.length > 0) {
      await prisma.lessonProgress.create({
        data: {
          userId: student.id,
          lessonId: lessonsCourse1[0].id,
          isCompleted: true,
          completedAt: new Date(),
        },
      });
    }

    // Seed sample quiz for first course
    await prisma.quiz.create({
      data: {
        title: 'Kiểm tra Ngữ pháp & Từ vựng IELTS Unit 1',
        description: 'Đánh giá kiến thức thì hiện tại hoàn thành, câu điều kiện và từ vựng học thuật cơ bản.',
        status: 'PUBLISHED',
        courseId: enrolledCourse1.id,
        createdById: teacher.id,
        questions: {
          create: [
            {
              questionText: 'Choose the correct sentence using the Present Perfect tense:',
              points: 2,
              order: 1,
              options: {
                create: [
                  { optionText: 'She has lived in London since 2020.', isCorrect: true, order: 1 },
                  { optionText: 'She is living in London since 2020.', isCorrect: false, order: 2 },
                  { optionText: 'She lived in London since 2020.', isCorrect: false, order: 3 },
                  { optionText: 'She has live in London since 2020.', isCorrect: false, order: 4 },
                ],
              },
            },
            {
              questionText: 'Which word is a synonym of "significant" in Academic English?',
              points: 2,
              order: 2,
              options: {
                create: [
                  { optionText: 'trivial', isCorrect: false, order: 1 },
                  { optionText: 'substantial', isCorrect: true, order: 2 },
                  { optionText: 'negligible', isCorrect: false, order: 3 },
                  { optionText: 'temporary', isCorrect: false, order: 4 },
                ],
              },
            },
          ],
        },
      },
    });
  }

  console.log('🎉 Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
