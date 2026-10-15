import { redirect, notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { CourseService } from '@/lib/services/course.service';
import { SyllabusService } from '@/lib/services/syllabus.service';
import { DashboardHeader } from '@/components/dashboard/dashboard-header';
import { CourseWorkspace } from '@/components/course/course-workspace';
import Link from 'next/link';

export default async function CourseLearnPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/auth/signin');
  }

  const course = await CourseService.getCourse(courseId);

  if (!course) {
    notFound();
  }

  // Fetch course structure
  const structure = await SyllabusService.getCourseStructure(courseId);

  // Check which topics have content
  const topicIds = structure.units.flatMap(u => u.topics.map(t => t.id));
  const { data: contentRecords } = await supabase
    .from('topic_content')
    .select('topic_id')
    .in('topic_id', topicIds);

  const topicsWithContent = new Set(
    contentRecords?.map(record => record.topic_id) || []
  );

  // Map structure with content status
  const unitsWithContentStatus = structure.units.map(unit => ({
    id: unit.id,
    title: unit.title,
    description: unit.description,
    orderIndex: unit.order_index,
    topics: unit.topics.map(topic => ({
      id: topic.id,
      title: topic.title,
      description: topic.description,
      orderIndex: topic.order_index,
      hasContent: topicsWithContent.has(topic.id),
    })),
  }));

  return (
    <div className="min-h-screen bg-white">
      <DashboardHeader userEmail={user.email || ''} />

      <main className="max-w-6xl mx-auto px-6 py-12">
        {/* Breadcrumb & Header */}
        <div className="mb-12">
          <Link
            href="/dashboard"
            className="inline-flex items-center text-sm text-black/60 hover:text-black mb-6 transition-colors group"
          >
            <svg
              className="w-4 h-4 mr-2 group-hover:-translate-x-1 transition-transform"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Back to Dashboard
          </Link>

          <div className="flex items-start justify-between gap-6 flex-wrap">
            <div>
              <h1 className="text-5xl sm:text-6xl font-display font-bold mb-3">
                {course.title}
              </h1>
              {course.description && (
                <p className="text-xl text-black/70 max-w-3xl leading-relaxed">
                  {course.description}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Workspace */}
        <CourseWorkspace
          courseId={courseId}
          courseTitle={course.title}
          units={unitsWithContentStatus}
          documentType={structure.documentType}
        />
      </main>
    </div>
  );
}
