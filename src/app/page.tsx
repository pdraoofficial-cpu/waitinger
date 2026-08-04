import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-gray-50 px-6">
      <div className="max-w-2xl text-center">
        <h1 className="text-4xl font-bold tracking-tight text-gray-900 sm:text-5xl">
          AI Recruitment Assessment Platform
        </h1>
        <p className="mt-6 text-lg text-gray-600">
          Register, verify your identity, and complete a randomized aptitude and technical
          assessment tailored to the role you&apos;re applying for.
        </p>
        <div className="mt-10 flex items-center justify-center gap-4">
          <Link href="/register">
            <Button size="lg">Apply as a Candidate</Button>
          </Link>
          <Link href="/login">
            <Button size="lg" variant="secondary">
              Sign In
            </Button>
          </Link>
        </div>
        <p className="mt-6 text-sm text-gray-400">HR or admin? Sign in with your work account above.</p>
      </div>
    </div>
  );
}
