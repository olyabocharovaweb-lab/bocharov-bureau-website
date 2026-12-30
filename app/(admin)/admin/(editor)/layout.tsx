import { AdminUi } from "@/components/admin/Ui";

export const instant = false;

/** The editor takes the whole window. It shows no data by itself: the page checks the session. */
export default function EditorLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="adm">
      <AdminUi>{children}</AdminUi>
    </div>
  );
}
