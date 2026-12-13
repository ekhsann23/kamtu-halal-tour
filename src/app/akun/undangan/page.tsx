import type { Metadata } from "next";
import { AcceptInvite } from "./AcceptInvite";

export const metadata: Metadata = { title: "Terima undangan admin", robots: { index: false, follow: false } };

export default function InvitePage() {
  return (
    <main className="adm grid min-h-dvh place-items-center bg-[var(--adm-canvas)] px-4 py-10">
      <div className="card w-full max-w-md p-6">
        <h1 className="adm-h1">Undangan admin</h1>
        <AcceptInvite />
      </div>
    </main>
  );
}
