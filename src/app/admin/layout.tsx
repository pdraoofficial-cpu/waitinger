import Link from "next/link";
import { getCurrentUser } from "@/lib/auth/current-user";
import { LogoutButton } from "@/components/logout-button";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <div className="flex flex-1 flex-col bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link href="/admin" className="text-lg font-semibold text-gray-900">
            Admin
          </Link>
          <nav className="flex items-center gap-4">
            <Link href="/admin/roles" className="text-sm text-gray-600 hover:text-gray-900">
              Roles
            </Link>
            <Link href="/admin/questions" className="text-sm text-gray-600 hover:text-gray-900">
              Questions
            </Link>
            <Link href="/admin/assessments" className="text-sm text-gray-600 hover:text-gray-900">
              Assessments
            </Link>
            <Link href="/hr" className="text-sm text-gray-600 hover:text-gray-900">
              HR Dashboard
            </Link>
            <span className="text-sm text-gray-400">{user?.email}</span>
            <LogoutButton />
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-10">{children}</main>
    </div>
  );
}
