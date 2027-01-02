import { SideNav } from "@/components/layout/side-nav";
import { TopNav } from "@/components/layout/top-nav";
import { getSession } from "@/lib/auth/session";

export default async function AppLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();

  // Protected segments guard themselves; the shell also serves visitors.
  return (
    <div className="flex flex-1 flex-col">
      <TopNav email={session.isLoggedIn ? session.email : undefined} />
      <div className="flex flex-1">
        <SideNav />
        <main className="flex min-w-0 flex-1 flex-col gap-6 px-6 pt-8 pb-6">
          {children}
        </main>
      </div>
    </div>
  );
}
