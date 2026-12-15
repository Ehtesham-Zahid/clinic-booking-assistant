"use client";
import { logout } from "@/lib/client";

export default function Header({ clinicDate, userName, roleLabel }: { clinicDate: string; userName: string; roleLabel: string }) {
  return (
    <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-lg bg-teal-600 font-bold text-white">S</div>
          <div>
            <div className="font-semibold leading-tight">ShifaCare Family Clinic</div>
            <div className="text-xs text-slate-500">Clinic date: {clinicDate}</div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-sm font-medium">{userName}</div>
            <div className="text-xs text-slate-500">{roleLabel}</div>
          </div>
          <button onClick={logout} className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-100">
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
