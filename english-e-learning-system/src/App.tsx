import React, { useState, useEffect } from 'react';
import { ToastProvider } from './hooks/useToast.tsx';
import { AuthProvider, useAuth } from './hooks/useAuth.tsx';
import { Navbar } from './components/common/Navbar.tsx';
import { Footer } from './components/common/Footer.tsx';
import { LandingPage } from './pages/LandingPage.tsx';
import { CoursesPage } from './pages/CoursesPage.tsx';
import { CourseDetailPage } from './pages/CourseDetailPage.tsx';
import { LoginPage } from './pages/LoginPage.tsx';
import { RegisterPage } from './pages/RegisterPage.tsx';
import { AdminDashboard } from './pages/dashboard/AdminDashboard.tsx';
import { TeacherDashboard } from './pages/dashboard/TeacherDashboard.tsx';
import { StudentDashboard } from './pages/dashboard/StudentDashboard.tsx';
import { DashboardLayout } from './layouts/DashboardLayout.tsx';
import { courseService } from './services/courseService.ts';
import { Course } from './types/index.ts';

function AppContent() {
  const { user, getDashboardRoute } = useAuth();
  const [currentPage, setCurrentPage] = useState<string>('home');
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [dashboardTab, setDashboardTab] = useState<string>('overview');
  const [featuredCourses, setFeaturedCourses] = useState<Course[]>([]);

  useEffect(() => {
    // Load initial featured courses
    const loadFeatured = async () => {
      try {
        const res = await courseService.getAllCourses();
        if (res.success && res.data) {
          setFeaturedCourses(res.data);
        }
      } catch (e) {
        console.warn('Could not fetch initial featured courses', e);
      }
    };
    loadFeatured();
  }, []);

  const handleNavigate = (page: string, params?: any) => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (page === 'course-detail' && params?.id) {
      setSelectedCourseId(params.id);
      setCurrentPage('course-detail');
      return;
    }

    if (page.includes('dashboard')) {
      // Default to overview tab
      setDashboardTab('overview');
    }

    setCurrentPage(page);
  };

  const handleSelectCourse = (course: Course) => {
    setSelectedCourseId(course.id);
    setCurrentPage('course-detail');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isDashboardPage =
    currentPage === 'admin-dashboard' ||
    currentPage === 'teacher-dashboard' ||
    currentPage === 'student-dashboard';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-800 font-['Inter'] antialiased">
      {/* Universal Top Navigation Header */}
      <Navbar currentPage={currentPage} onNavigate={handleNavigate} />

      {/* Main Body Switcher */}
      <div className="flex-1 flex flex-col">
        {currentPage === 'home' && (
          <LandingPage
            featuredCourses={featuredCourses}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'courses' && (
          <CoursesPage onSelectCourse={handleSelectCourse} />
        )}

        {currentPage === 'course-detail' && selectedCourseId && (
          <CourseDetailPage
            courseId={selectedCourseId}
            onBack={() => handleNavigate('courses')}
            onNavigate={handleNavigate}
          />
        )}

        {currentPage === 'login' && <LoginPage onNavigate={handleNavigate} />}

        {currentPage === 'register' && <RegisterPage onNavigate={handleNavigate} />}

        {/* Dashboards with Sidebar layout */}
        {isDashboardPage && (
          <DashboardLayout
            activeTab={dashboardTab}
            onTabChange={setDashboardTab}
            onNavigate={handleNavigate}
          >
            {currentPage === 'admin-dashboard' && (
              <AdminDashboard activeTab={dashboardTab} />
            )}

            {currentPage === 'teacher-dashboard' && (
              <TeacherDashboard
                activeTab={dashboardTab}
                onTabChange={setDashboardTab}
                onSelectCourse={handleSelectCourse}
              />
            )}

            {currentPage === 'student-dashboard' && (
              <StudentDashboard
                activeTab={dashboardTab}
                onSelectCourse={handleSelectCourse}
                onNavigate={handleNavigate}
              />
            )}
          </DashboardLayout>
        )}
      </div>

      {/* Footer on public views */}
      {!isDashboardPage && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ToastProvider>
  );
}
