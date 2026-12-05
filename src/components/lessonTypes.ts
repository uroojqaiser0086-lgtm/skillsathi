import type { PublicCourse, PublicLesson, PublicModule } from "@/lib/types";

export type LessonBundleClient = {
  course: PublicCourse;
  module: PublicModule;
  lesson: PublicLesson;
  next: PublicLesson | null;
};
