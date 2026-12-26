"use client";

import { useRef, useState } from "react";
import { Field, Modal } from "@/components/ui";
import { money } from "@/lib/format";
import { useAct } from "./useAct";

export default function UserActions({ user, available, self }) {
  const { act, busy } = useAct();
  const [open, setOpen] = useState(null);
  const [sign, setSign] = useState(1);
  const [password, setPassword] = useState("");
  // Kept until the money has moved, so a retry after a dropped connection cannot pay twice.
  const key = useRef(null);
  const close = () => { setOpen(null); setPassword(""); key.current = null; };
  const patch = async (body, done) => {
    const reply = await act(`users/${user._id}`, "PATCH", body, done);
    if (reply && body.action !== "password") close();
    return reply;
  };
  const values = (e) => { e.preventDefault(); return Object.fromEntries(new FormData(e.currentTarget)); };

  async function wallet(e) {
    const { amount, reason } = values(e);
    key.current ??= crypto.randomUUID();
    const amountCents = sign * Math.round(Number(amount) * 100);
    const reply = await act(`users/${user._id}/wallet`, "POST", { amountCents, reason, idempotencyKey: key.current },
      (r) => `Wallet is now ${money(r.balance.available)}${r.funded ? `, ${r.funded} waiting ${r.funded === 1 ? "order" : "orders"} funded` : ""}`);
    if (reply) close();
  }
  const buttons = (label, tone = "btn-primary") => (
    <div className="flex justify-end gap-2">
      <button type="button" className="btn btn-plain" onClick={close}>Cancel</button>
      <button className={`btn ${tone}`} disabled={busy}>{busy ? "One moment" : label}</button>
    </div>
  );
  const isAdmin = user.role === "admin";
  const TITLE = { details: "Edit details", wallet: "Adjust wallet", password: "Set a new password", signout: "Sign out everywhere?", role: isAdmin ? "Remove admin access?" : "Make this account an admin?", suspend: "Suspend this account?" };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <button className="btn btn-plain" onClick={() => setOpen("details")}>Edit details</button>
        <button className="btn btn-plain" onClick={() => setOpen("wallet")}>Adjust wallet</button>
        <button className="btn btn-plain" onClick={() => setOpen("password")}>New password</button>
        <button className="btn btn-plain" onClick={() => setOpen("signout")}>Sign out everywhere</button>
        {!self && <button className="btn btn-plain" onClick={() => setOpen("role")}>{isAdmin ? "Remove admin" : "Make admin"}</button>}
        {!self && (user.suspendedAt
          ? <button className="btn btn-primary" disabled={busy} onClick={() => patch({ action: "restore" }, "Account restored")}>Restore account</button>
          : <button className="btn btn-danger" onClick={() => setOpen("suspend")}>Suspend</button>)}
      </div>

      <Modal open={Boolean(open)} onClose={close} title={TITLE[open] ?? ""}>
        {open === "details" && (
          <form className="space-y-4" onSubmit={(e) => patch({ action: "details", ...values(e) }, "Details saved")}>
            <Field label="Name" name="name" required maxLength={80} defaultValue={user.name} />
            <Field label="Shop name (optional)" name="businessName" maxLength={80} defaultValue={user.businessName} />
            <Field label="Email" name="email" type="email" required maxLength={200} defaultValue={user.email} hint="This is what they log in with." />
            {buttons("Save details")}
          </form>
        )}
        {open === "wallet" && (
          <form className="space-y-4" onSubmit={wallet} onChange={() => { key.current = null; }}>
            <div className="grid grid-cols-2 rounded-ctl bg-mist p-1" role="group" aria-label="Direction">
              {[[1, "Add money"], [-1, "Take money"]].map(([v, label]) => (
                <button type="button" key={v} aria-pressed={sign === v} onClick={() => { setSign(v); key.current = null; }} className={`min-h-9 rounded-[5px] font-semibold ${sign === v ? "bg-white" : "text-soft hover:text-ink"}`}>{label}</button>
              ))}
            </div>
            <Field label="Amount (USD)" name="amount" type="number" inputMode="decimal" step="0.01" min={0.01} max={sign < 0 ? Math.min(10000, available / 100) : 10000} required hint={`${money(available)} available now.`} />
            <Field label="Reason" name="reason" required maxLength={120} hint="They see this in their billing history." />
            {buttons(sign > 0 ? "Add to wallet" : "Take from wallet")}
          </form>
        )}
        {open === "password" && (password ? (
          <div className="space-y-4">
            <p>Give this to {user.name}. It is not shown again.</p>
            <p className="rounded-ctl bg-mist p-4 text-center text-xl font-bold tracking-wide select-all">{password}</p>
            <div className="flex justify-end"><button className="btn btn-primary" onClick={close}>Done</button></div>
          </div>
        ) : (
          <form className="space-y-4" onSubmit={async (e) => { e.preventDefault(); const r = await patch({ action: "password" }, "New password set"); if (r) setPassword(r.password); }}>
            <p>We make a new password for {user.email}. The old one stops working and they are signed out everywhere.</p>
            {buttons("Make new password")}
          </form>
        ))}
        {open === "signout" && (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); patch({ action: "signout" }, "Signed out everywhere"); }}>
            <p>{user.name} has to log in again on every device. Nothing else changes.</p>
            {buttons("Sign out")}
          </form>
        )}
        {open === "role" && (
          <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); patch({ action: "role", role: isAdmin ? "merchant" : "admin" }, isAdmin ? "Admin access removed" : `${user.name} is now an admin`); }}>
            <p>{isAdmin ? `${user.name} goes back to a normal seller account and loses this panel.` : `${user.name} will see every user and order, and can change wallets, prices and accounts. Their own seller pages are replaced by this panel.`}</p>
            {buttons(isAdmin ? "Remove access" : "Make admin", isAdmin ? "btn-danger" : "btn-primary")}
          </form>
        )}
        {open === "suspend" && (
          <form className="space-y-4" onSubmit={(e) => patch({ action: "suspend", ...values(e) }, "Account suspended")}>
            <p>{user.name} is signed out and cannot log in, and their shops stop sending orders. Orders already here stay, so cancel any you do not want to print. You can restore the account at any time.</p>
            <Field label="Reason" name="reason" required maxLength={300} hint="Only admins see this." />
            {buttons("Suspend account", "btn-danger")}
          </form>
        )}
      </Modal>
    </>
  );
}

export function UserNote({ user }) {
  const { act, busy } = useAct();
  return (
    <form onSubmit={(e) => { e.preventDefault(); act(`users/${user._id}`, "PATCH", { action: "note", note: new FormData(e.currentTarget).get("note") }, "Note saved"); }}>
      <Field label="Private note" hint="Only admins see this.">{(id) => <textarea id={id} name="note" rows={3} maxLength={2000} defaultValue={user.adminNote} className="field" />}</Field>
      <button className="btn btn-plain btn-sm mt-3" disabled={busy}>Save note</button>
    </form>
  );
}
