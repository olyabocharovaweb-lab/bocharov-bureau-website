import { LoginForm } from "@/components/admin/LoginForm";

export default function LoginPage() {
  return (
    <main className="mx-auto flex w-full max-w-page-lede flex-col gap-40 px-20 pt-72 lg:pt-160">
      <h1 className="text-text-primary heading-h2">Sign in</h1>
      <LoginForm />
    </main>
  );
}
