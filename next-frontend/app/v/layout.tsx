import { TopNav } from "@/components/layout/top-nav";
import { getSession } from "@/lib/auth/session";

// The watch page has no side menu.
export default async function WatchLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();

  return (
    <div className="flex flex-1 flex-col">
      <TopNav email={session.isLoggedIn ? session.email : undefined} />
      <main className="flex min-w-0 flex-1 flex-col px-6 pt-6 pb-6">
        {children}
      </main>
    </div>
  );
}
