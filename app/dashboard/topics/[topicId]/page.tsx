import { redirect, notFound } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { ContentService } from '@/lib/services/content.service';
import { DashboardHeader } from '@/components/dashboard/dashboard-header';
import { TopicContentView } from '@/components/topic/topic-content-view';

export default async function TopicDetailPage({
  params,
}: {
  params: Promise<{ topicId: string }>;
}) {
  const { topicId } = await params;
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/auth/signin');
  }

  // Get topic with course and unit context
  const { data: topic, error: topicError } = await supabase
    .from('topics')
    .select(
      `
      id,
      title,
      description,
      unit:units!inner(
        id,
        title,
        course:courses!inner(
          id,
          title,
          user_id
        )
      )
    `
    )
    .eq('id', topicId)
    .single();

  if (topicError || !topic) {
    notFound();
  }

  // Verify ownership
  const course = (topic.unit as any).course;
  if (course.user_id !== user.id) {
    notFound();
  }

  // Get existing content if available
  const content = await ContentService.getContent(topicId);

  return (
    <div className="min-h-screen bg-white">
      <DashboardHeader userEmail={user.email || ''} />

      <main className="max-w-5xl mx-auto px-6 py-12">
        {/* Breadcrumb */}
        <div className="mb-6 flex items-center gap-2 text-sm text-black/60">
          <a href="/dashboard" className="hover:text-black transition-colors">
            Dashboard
          </a>
          <span>/</span>
          <a href={`/dashboard/courses/${course.id}/learn`} className="hover:text-black transition-colors">
            {course.title}
          </a>
          <span>/</span>
          <span className="text-black font-medium">{topic.title}</span>
        </div>

        {/* Topic Header */}
        <div className="mb-10">
          <div className="bg-gradient-to-br from-sky/10 via-lavender/10 to-peach/10 rounded-2xl border-2 border-black/10 p-8">
            <div className="flex items-start justify-between gap-6">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-3 py-1 bg-white/60 rounded-full text-xs font-semibold text-black/70 border border-black/10">
                    {(topic.unit as any).title}
                  </span>
                </div>
                <h1 className="text-4xl sm:text-5xl font-display font-bold mb-3">
                  {topic.title}
                </h1>
                {topic.description && (
                  <p className="text-lg text-black/70 leading-relaxed">
                    {topic.description}
                  </p>
                )}
              </div>
              <a
                href={`/dashboard/courses/${course.id}/learn`}
                className="px-4 py-2 bg-white border-2 border-black/10 rounded-xl font-medium text-sm hover:bg-black/5 transition-colors flex items-center gap-2 flex-shrink-0"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
                All Topics
              </a>
            </div>
          </div>
        </div>

        {/* Content View */}
        <TopicContentView
          topicId={topicId}
          topicTitle={topic.title}
          initialContent={
            content
              ? {
                  id: content.id,
                  topicId: content.topic_id,
                  data: content.content_data,
                  promptVersion: content.prompt_version,
                  modelVersion: content.model_version,
                  createdAt: content.created_at,
                  updatedAt: content.updated_at,
                }
              : null
          }
        />
      </main>
    </div>
  );
}
