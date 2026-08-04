import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/current-user";
import { LogoutButton } from "@/components/logout-button";

export default async function CandidateLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <div className="flex flex-1 flex-col bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link href="/candidate" className="text-lg font-semibold text-gray-900">
            Candidate Portal
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/candidate" className="text-sm text-gray-600 hover:text-gray-900">
              Dashboard
            </Link>
            <Link href="/candidate/profile" className="text-sm text-gray-600 hover:text-gray-900">
              Profile
            </Link>
            <span className="text-sm text-gray-400">{user?.email}</span>
            <LogoutButton />
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-6 py-10">{children}</main>
    </div>
  );
}
