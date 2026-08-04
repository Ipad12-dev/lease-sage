import Link from "next/link";

export default function CheckEmailPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-zinc-50 px-6">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-2xl">
          ✉️
        </div>
        <h1 className="mt-6 text-2xl font-bold text-zinc-900">Check your email</h1>
        <p className="mt-3 text-zinc-600">
          We sent you a confirmation link. Click it to activate your account, then sign in to
          start analyzing your lease.
        </p>
        <Link
          href="/login"
          className="mt-8 inline-block rounded-xl bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700"
        >
          Go to sign in
        </Link>
      </div>
    </div>
  );
}