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
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader userEmail={user.email || ''} />

      <main className="max-w-5xl mx-auto px-6 py-12">
        {/* Breadcrumb */}
        <div className="mb-6 text-sm text-gray-600">
          <a href="/dashboard" className="hover:text-gray-900">
            Dashboard
          </a>
          <span className="mx-2">/</span>
          <a href={`/dashboard/courses/${course.id}`} className="hover:text-gray-900">
            {course.title}
          </a>
          <span className="mx-2">/</span>
          <span className="text-gray-900">{topic.title}</span>
        </div>

        {/* Topic Header */}
        <div className="mb-8">
          <div className="bg-white rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] p-6">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-3xl font-bold mb-2">{topic.title}</h1>
                <p className="text-gray-600">
                  Unit: {(topic.unit as any).title}
                </p>
                {topic.description && (
                  <p className="text-gray-700 mt-3">{topic.description}</p>
                )}
              </div>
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
