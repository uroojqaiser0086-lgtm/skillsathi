import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center p-8 text-center">
      <p className="font-display text-6xl font-extrabold text-jade-600">404</p>
      <h1 className="mt-2 text-2xl font-extrabold">Page not found / Page nahi mila</h1>
      <Link href="/" className="btn btn-primary mt-6">
        SkillSathi
      </Link>
    </div>
  );
}
