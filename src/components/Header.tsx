"use client";
import Link from "next/link";
import { logout } from "@/lib/client";
import { Wordmark, initials } from "./ui";

export default function Header({ clinicDate, userName, roleLabel }: { clinicDate: string; userName: string; roleLabel: string }) {
  return (
    <header className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-4 pb-2 pt-5 sm:px-8">
      <Link href="/" aria-label="Raabta home">
        <Wordmark />
      </Link>
      <div className="ml-auto flex flex-wrap items-center gap-1.5">
        <span className="tab cursor-default hover:bg-chip max-sm:hidden">
          <span className="text-muted">Clinic date</span> {clinicDate}
        </span>
        <span className="inline-flex items-center gap-2 rounded-full bg-chip p-1">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-ink text-xs font-bold text-white" aria-hidden>
            {initials(userName)}
          </span>
          <span className="pr-1 text-sm leading-tight">
            <span className="block font-semibold">{userName}</span>
            <span className="block text-xs text-muted">{roleLabel}</span>
          </span>
          <button onClick={logout} className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-butter">
            Log out
          </button>
        </span>
      </div>
    </header>
  );
}
