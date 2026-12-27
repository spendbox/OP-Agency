import { LoginForm } from "@/components/AuthForms";
export const metadata = { title: "Log in", robots: { index: false } };
export default async function Login({ searchParams }: { searchParams: Promise<{ off?: string }> }) { return <LoginForm off={!!(await searchParams).off} />; }
