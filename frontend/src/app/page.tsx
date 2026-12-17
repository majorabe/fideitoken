"use client";

import { LoginForm } from "@/components/LoginForm";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-md px-6 py-16">
        <LoginForm />
      </div>
    </div>
  );
}
