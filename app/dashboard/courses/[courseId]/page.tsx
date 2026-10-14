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

  return (
    <div className="min-h-screen bg-gray-50">
      <DashboardHeader userEmail={user.email || ""} />

      <main className="max-w-7xl mx-auto px-6 py-12">
        <CourseDetailHeader course={course} />

        <div className="mt-8 grid md:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="md:col-span-2 space-y-6">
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

          {/* Sidebar */}
          <div className="space-y-6">
            <CourseActions course={course} />

            {/* Course Info */}
            <div className="bg-white rounded-lg border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] p-6">
              <h3 className="text-lg font-semibold mb-4">Course Information</h3>
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-gray-600">Status:</span>
                  <span className="ml-2 font-medium capitalize">{course.status}</span>
                </div>
                {structure.documentType && (
                  <div>
                    <span className="text-gray-600">Document Type:</span>
                    <span className="ml-2 font-medium">{getDocumentTypeName(structure.documentType)}</span>
                  </div>
                )}
                {course.subject && (
                  <div>
                    <span className="text-gray-600">Subject:</span>
                    <span className="ml-2 font-medium">{course.subject}</span>
                  </div>
                )}
                <div>
                  <span className="text-gray-600">Created:</span>
                  <span className="ml-2 font-medium">
                    {new Date(course.created_at).toLocaleDateString()}
                  </span>
                </div>
                <div>
                  <span className="text-gray-600">Last Updated:</span>
                  <span className="ml-2 font-medium">
                    {new Date(course.updated_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
