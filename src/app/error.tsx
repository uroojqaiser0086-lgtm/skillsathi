"use client";

export default function Error({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center p-8 text-center">
      <h1 className="text-2xl font-extrabold">Something went wrong / Kuch ghalat ho gaya</h1>
      <p className="mt-2 max-w-md text-sm text-muted">{error.message}</p>
      <button className="btn btn-primary mt-6" onClick={reset}>
        Try again / Dobara koshish
      </button>
    </div>
  );
}
