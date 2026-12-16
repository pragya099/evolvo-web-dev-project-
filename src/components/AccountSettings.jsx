import { useState } from "react";
import { useAuth } from "../context/auth";
import { useToast } from "../context/toast";
import { changePassword, updateProfile } from "../services/api";
import { Field, PageHeader } from "./ui/Misc";

export default function AccountSettings() {
  const { user, setUser, logout } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({ name: user.name, phone: user.phone || "" });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [pwErrors, setPwErrors] = useState({});
  const [savingPw, setSavingPw] = useState(false);

  const saveProfile = async (event) => {
    event.preventDefault();
    const found = {};
    if (profile.name.trim().length < 2) found.name = "Enter your full name.";
    if (profile.phone && !/^\+?[0-9\s-]{7,15}$/.test(profile.phone)) found.phone = "Enter a valid phone number.";
    setProfileErrors(found);
    if (Object.keys(found).length) return;

    setSavingProfile(true);
    try {
      const data = await updateProfile({ name: profile.name.trim(), phone: profile.phone.trim() });
      setUser(data.user);
      toast.success("Profile updated");
    } catch (error) {
      toast.error(error.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    const found = {};
    if (!pw.currentPassword) found.currentPassword = "Enter your current password.";
    if (pw.newPassword.length < 8 || !/[A-Za-z]/.test(pw.newPassword) || !/\d/.test(pw.newPassword)) found.newPassword = "Use at least 8 characters with a letter and a number.";
    if (pw.confirm !== pw.newPassword) found.confirm = "Passwords do not match.";
    setPwErrors(found);
    if (Object.keys(found).length) return;

    setSavingPw(true);
    try {
      await changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      toast.success("Password changed");
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (error) {
      setPwErrors({ currentPassword: error.status === 401 ? error.message : undefined, newPassword: error.status !== 401 ? error.message : undefined });
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="page narrow">
      <PageHeader eyebrow="Account" title="Profile & settings" />

      <form className="panel" onSubmit={saveProfile} noValidate>
        <h2>Personal details</h2>
        <Field label="Email" id="email" hint="Your email is your login and can’t be changed here."><input id="email" value={user.email} disabled /></Field>
        <Field label="Full name" id="name" error={profileErrors.name}><input id="name" value={profile.name} onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))} /></Field>
        <Field label="Phone" id="phone" error={profileErrors.phone}><input id="phone" type="tel" value={profile.phone} onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))} /></Field>
        <button className="btn btn-primary" disabled={savingProfile}>{savingProfile ? "Saving…" : "Save changes"}</button>
      </form>

      <form className="panel" onSubmit={savePassword} noValidate>
        <h2>Change password</h2>
        <Field label="Current password" id="current" error={pwErrors.currentPassword}><input id="current" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))} /></Field>
        <Field label="New password" id="new" error={pwErrors.newPassword}><input id="new" type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))} /></Field>
        <Field label="Confirm new password" id="confirm" error={pwErrors.confirm}><input id="confirm" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))} /></Field>
        <button className="btn btn-primary" disabled={savingPw}>{savingPw ? "Updating…" : "Update password"}</button>
      </form>

      <section className="panel">
        <h2>Session</h2>
        <p className="muted">Log out of EVOLVO on this device.</p>
        <button type="button" className="btn btn-outline" onClick={logout}>Log out</button>
      </section>
    </div>
  );
}
