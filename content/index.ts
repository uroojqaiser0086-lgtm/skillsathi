import type { CourseDef } from "./types";
import { socialMediaCourse } from "./courses/social-media";
import { excelCourse } from "./courses/excel";

/** All courses, in display order. To add a course, create a file in ./courses and add it here. */
export const COURSES: CourseDef[] = [socialMediaCourse, excelCourse];

export * from "./types";
