import { Sidebar } from "@/components/admin/Sidebar";
import { AdminUi } from "@/components/admin/Ui";

/** Pages wait for the session and the database; loading.tsx is shown meanwhile. */
export const instant = false;

/** Static frame of the signed-in pages. It shows no data: each page checks the session itself. */
export default function PanelLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="adm flex min-h-dvh flex-col lg:flex-row">
      <AdminUi>
        <Sidebar />
        <main className="min-w-0 flex-1 px-16 pt-24 pb-120 md:px-32 lg:px-48 lg:pt-40">
          <div className="mx-auto w-full max-w-adm-content">{children}</div>
        </main>
      </AdminUi>
    </div>
  );
}
