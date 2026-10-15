import { redirect, notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CourseService } from "@/lib/services/course.service";
import { DocumentService } from "@/lib/services/document.service";
import { SyllabusService } from "@/lib/services/syllabus.service";
import { getDocumentTypeName } from "@/lib/utils/document-labels";
import { DashboardHeader } from "@/components/dashboard/dashboard-header";
import { CourseDetailHeader } from "@/components/course/course-detail-header";
import { CourseActions } from "@/components/course/course-actions";
import { DocumentsSection } from "@/components/course/documents-section";
import { StructureSection } from "@/components/course/structure-section";

export default async function CourseDetailPage({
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
    redirect("/auth/signin");
  }

  const course = await CourseService.getCourse(courseId);

  if (!course) {
    notFound();
  }

  // Fetch documents for this course
  const documents = await DocumentService.listDocuments(courseId);

  // Fetch course structure
  const structure = await SyllabusService.getCourseStructure(courseId);

  // Check if there are any completed documents
  const hasCompletedDocuments = documents.some((doc) => doc.status === 'completed');

  // Determine workflow progress
  const hasDocuments = documents.length > 0;
  const hasProcessedDocuments = hasCompletedDocuments;
  const hasStructure = structure.units.length > 0;
  const hasTopics = structure.units.some(u => u.topics.length > 0);

  return (
    <div className="min-h-screen bg-white">
      <DashboardHeader userEmail={user.email || ""} />

      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* Breadcrumb & Header */}
        <CourseDetailHeader course={course} />

        {/* Progress Guide */}
        <div className="mt-8 mb-12">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            {/* Step 1: Upload */}
            <div className={`flex-1 min-w-[200px] p-4 rounded-xl border-2 transition-all ${
              hasDocuments 
                ? 'bg-mint/20 border-mint' 
                : 'bg-white border-black/10'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                  hasDocuments ? 'bg-mint text-black' : 'bg-black/5 text-black/40'
                }`}>
                  {hasDocuments ? '✓' : '1'}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-sm">Upload Materials</div>
                  <div className="text-xs text-black/60">
                    {documents.length > 0 ? `${documents.length} document${documents.length > 1 ? 's' : ''}` : 'Add PDFs'}
                  </div>
                </div>
              </div>
            </div>

            <svg className="w-4 h-4 text-black/20 hidden sm:block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>

            {/* Step 2: Process */}
            <div className={`flex-1 min-w-[200px] p-4 rounded-xl border-2 transition-all ${
              hasProcessedDocuments 
                ? 'bg-sky/20 border-sky' 
                : hasDocuments ? 'bg-white border-black/10' : 'bg-white border-black/5'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                  hasProcessedDocuments ? 'bg-sky text-black' : 'bg-black/5 text-black/40'
                }`}>
                  {hasProcessedDocuments ? '✓' : '2'}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-sm">Process Documents</div>
                  <div className="text-xs text-black/60">
                    {hasProcessedDocuments ? 'Ready' : 'Extract text'}
                  </div>
                </div>
              </div>
            </div>

            <svg className="w-4 h-4 text-black/20 hidden sm:block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>

            {/* Step 3: Structure */}
            <div className={`flex-1 min-w-[200px] p-4 rounded-xl border-2 transition-all ${
              hasStructure 
                ? 'bg-lavender/20 border-lavender' 
                : hasProcessedDocuments ? 'bg-white border-black/10' : 'bg-white border-black/5'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                  hasStructure ? 'bg-lavender text-black' : 'bg-black/5 text-black/40'
                }`}>
                  {hasStructure ? '✓' : '3'}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-sm">Review Structure</div>
                  <div className="text-xs text-black/60">
                    {hasStructure ? `${structure.units.length} sections` : 'Parse syllabus'}
                  </div>
                </div>
              </div>
            </div>

            <svg className="w-4 h-4 text-black/20 hidden sm:block" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>

            {/* Step 4: Learn */}
            <div className={`flex-1 min-w-[200px] p-4 rounded-xl border-2 transition-all ${
              hasTopics 
                ? 'bg-peach/20 border-peach' 
                : hasStructure ? 'bg-white border-black/10' : 'bg-white border-black/5'
            }`}>
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                  hasTopics ? 'bg-peach text-black' : 'bg-black/5 text-black/40'
                }`}>
                  {hasTopics ? '✓' : '4'}
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-sm">Study Topics</div>
                  <div className="text-xs text-black/60">
                    {hasTopics ? `${structure.units.reduce((sum, u) => sum + u.topics.length, 0)} topics` : 'Generate notes'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Start Learning CTA */}
          {hasTopics && (
            <div className="mt-6 flex justify-center">
              <a
                href={`/dashboard/courses/${courseId}/learn`}
                className="inline-flex items-center gap-3 px-8 py-4 bg-black text-white rounded-full text-lg font-semibold hover:bg-black/80 transition-all hover:scale-105 shadow-lg"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                Start Learning
              </a>
            </div>
          )}
        </div>

        {/* Main Content Grid */}
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Main Content - 2 columns */}
          <div className="lg:col-span-2 space-y-8">
            {/* Documents Section */}
            <DocumentsSection
              courseId={courseId}
              initialDocuments={documents.map((doc) => ({
                id: doc.id,
                filename: doc.filename,
                fileSize: doc.file_size,
                status: doc.status,
                errorMessage: doc.error_message,
                createdAt: doc.created_at,
              }))}
            />

            {/* Course Structure */}
            <StructureSection
              courseId={courseId}
              initialUnits={structure.units.map((unit) => ({
                id: unit.id,
                title: unit.title,
                description: unit.description,
                orderIndex: unit.order_index,
                topics: unit.topics.map((topic) => ({
                  id: topic.id,
                  title: topic.title,
                  description: topic.description,
                  orderIndex: topic.order_index,
                })),
              }))}
              documentType={structure.documentType}
              hasCompletedDocuments={hasCompletedDocuments}
            />
          </div>

          {/* Sidebar - 1 column */}
          <div className="space-y-6">
            {/* Course Info */}
            <div className="bg-butter/10 rounded-2xl border-2 border-butter/30 p-6">
              <h3 className="text-lg font-display font-bold mb-4">course info.</h3>
              <div className="space-y-3 text-sm">
                {course.subject && (
                  <div>
                    <div className="text-black/50 text-xs mb-1">Subject</div>
                    <div className="font-medium">{course.subject}</div>
                  </div>
                )}
                {structure.documentType && (
                  <div>
                    <div className="text-black/50 text-xs mb-1">Document Type</div>
                    <div className="font-medium">{getDocumentTypeName(structure.documentType)}</div>
                  </div>
                )}
                <div>
                  <div className="text-black/50 text-xs mb-1">Status</div>
                  <div className="font-medium capitalize">{course.status}</div>
                </div>
                <div>
                  <div className="text-black/50 text-xs mb-1">Created</div>
                  <div className="font-medium">
                    {new Date(course.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </div>
                </div>
                <div>
                  <div className="text-black/50 text-xs mb-1">Last Updated</div>
                  <div className="font-medium">
                    {new Date(course.updated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <CourseActions course={course} />
          </div>
        </div>
      </main>
    </div>
  );
}
