"use client";
import { logout } from "@/lib/client";
import { Wordmark } from "./ui";

export default function Header({ clinicDate, userName, roleLabel }: { clinicDate: string; userName: string; roleLabel: string }) {
  return (
    <header className="relative z-20">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <Wordmark />
        <div className="flex flex-wrap items-center gap-2">
          <span className="capsule bg-white px-4 py-2 text-sm">
            <span className="text-ink-soft">Clinic date</span> {clinicDate}
          </span>
          <span className="capsule bg-lilac py-1.5 pl-4 pr-1.5 text-sm">
            <span className="leading-tight">
              {userName}
              <span className="block text-xs font-normal text-ink-soft">{roleLabel}</span>
            </span>
            <span className="grid h-8 w-8 place-items-center rounded-full bg-ink text-xs font-bold text-white">
              {userName
                .replace(/^Dr\.\s*/, "")
                .split(" ")
                .map((s) => s[0])
                .slice(0, 2)
                .join("")}
            </span>
          </span>
          <button onClick={logout} className="ghost text-sm">
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
