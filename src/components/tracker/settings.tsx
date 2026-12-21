import { useState } from "react";
import { getImage } from "@/lib/tracker/images";
import { localizeNumber, subjectName, tx } from "@/lib/tracker/logic";
import { snapshotData, useTracker } from "@/lib/tracker/store";
import { Btn, fieldClass, hueChip, Sheet } from "./ui";

export function SettingsSheet({ onClose }: { onClose: () => void }) {
  const profile = useTracker((s) => s.profile);
  const subjects = useTracker((s) => s.subjects);
  const patchProfile = useTracker((s) => s.patchProfile);
  const toggleLang = useTracker((s) => s.toggleLang);
  const addSubject = useTracker((s) => s.addSubject);
  const removeSubject = useTracker((s) => s.removeSubject);
  const resetAll = useTracker((s) => s.resetAll);
  const importData = useTracker((s) => s.importData);
  const pushToast = useTracker((s) => s.pushToast);
  const lang = profile.lang;
  const [bn, setBn] = useState("");
  const [en, setEn] = useState("");
  const [teacher, setTeacher] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);

  async function exportBackup() {
    const data = snapshotData();
    const images: Record<string, string> = {};
    for (const log of data.habitLogs) {
      if (!log.imageId) continue;
      const pic = await getImage(log.imageId).catch(() => null);
      if (pic) images[log.imageId] = pic;
    }
    const blob = new Blob([JSON.stringify({ version: 1, ...data, images }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "student-life-tracker-backup.json";
    link.click();
    URL.revokeObjectURL(url);
    pushToast(tx(lang, "ব্যাকআপ ডাউনলোড হয়েছে", "Backup downloaded"));
  }

  async function onImport(file: File | undefined) {
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      importData(parsed);
    } catch {
      pushToast(tx(lang, "ফাইল পড়া যায়নি", "Could not read that file"));
    }
  }

  return (
    <Sheet title={tx(lang, "সেটিংস", "Settings")} onClose={onClose}>
      <div className="grid gap-4">
        <label className="grid gap-1 text-sm font-medium text-ink">
          {tx(lang, "তোমার নাম", "Your name")}
          <input className={fieldClass} value={profile.name} onChange={(e) => patchProfile({ name: e.target.value })} />
        </label>

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium">{tx(lang, "ভাষা", "Language")}</span>
          <button type="button" onClick={toggleLang} className="min-h-11 rounded-full bg-primary-soft px-4 text-sm font-semibold text-primary">
            {lang === "bn" ? "English" : "বাংলা"}
          </button>
        </div>

        <div>
          <p className="mb-2 text-sm font-medium">{tx(lang, "দৈনিক লক্ষ্য", "Daily goal")}</p>
          <div className="grid grid-cols-4 gap-2">
            {[120, 180, 240, 300].map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => patchProfile({ dailyGoalMin: min })}
                className={`min-h-11 rounded-2xl text-sm font-semibold ${profile.dailyGoalMin === min ? "bg-primary text-on-primary" : "bg-canvas text-ink"}`}
              >
                {localizeNumber(min / 60, lang)}
                {tx(lang, "ঘ", "h")}
              </button>
            ))}
          </div>
        </div>

        <label className="grid gap-1 text-sm font-medium">
          {tx(lang, "পড়ার রিমাইন্ডার", "Study reminder")}
          <input
            type="time"
            className={fieldClass}
            value={profile.reminder}
            onChange={(e) => patchProfile({ reminder: e.target.value })}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Btn
            tone="soft"
            onClick={() => {
              if (typeof Notification === "undefined") return;
              void Notification.requestPermission();
            }}
          >
            {tx(lang, "নোটিফিকেশন চালু", "Allow notifications")}
          </Btn>
          <Btn tone="ghost" onClick={() => patchProfile({ reminder: "" })}>
            {tx(lang, "রিমাইন্ডার বন্ধ", "Turn reminder off")}
          </Btn>
        </div>

        <div className="grid gap-2">
          <p className="text-sm font-medium">{tx(lang, "বিষয়", "Subjects")}</p>
          {subjects.map((subject) => (
            <div key={subject.id} className="flex items-center justify-between gap-2 rounded-2xl bg-canvas px-3 py-2">
              <span className={`rounded-full px-2 py-1 text-xs font-semibold ${hueChip[subject.hue]}`}>{subjectName(subject, lang)}</span>
              <button type="button" className="text-xs font-semibold text-coral" onClick={() => removeSubject(subject.id)}>
                {tx(lang, "মুছো", "Remove")}
              </button>
            </div>
          ))}
          <input className={fieldClass} placeholder={tx(lang, "বাংলা নাম", "Bangla name")} value={bn} onChange={(e) => setBn(e.target.value)} />
          <input className={fieldClass} placeholder={tx(lang, "ইংরেজি নাম", "English name")} value={en} onChange={(e) => setEn(e.target.value)} />
          <input className={fieldClass} placeholder={tx(lang, "শিক্ষক", "Teacher")} value={teacher} onChange={(e) => setTeacher(e.target.value)} />
          <Btn
            tone="soft"
            onClick={() => {
              addSubject({ nameBn: bn, nameEn: en, teacher });
              setBn("");
              setEn("");
              setTeacher("");
            }}
          >
            {tx(lang, "বিষয় যোগ", "Add subject")}
          </Btn>
        </div>

        <div className="flex flex-wrap gap-2">
          <Btn tone="ghost" onClick={() => void exportBackup()}>
            {tx(lang, "ব্যাকআপ নামো", "Export backup")}
          </Btn>
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-2xl border border-line bg-canvas px-4 text-sm font-semibold">
            {tx(lang, "ব্যাকআপ বসাও", "Import backup")}
            <input
              type="file"
              accept="application/json"
              className="sr-only"
              onChange={(e) => {
                void onImport(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </label>
        </div>

        {confirmReset ? (
          <div className="grid gap-2 rounded-2xl bg-coral-soft p-3">
            <p className="text-sm text-coral">{tx(lang, "সব ডেটা মুছে নমুনা দিয়ে শুরু হবে।", "This clears your data and loads the sample again.")}</p>
            <div className="flex gap-2">
              <Btn tone="danger" onClick={resetAll}>
                {tx(lang, "হ্যাঁ, রিসেট", "Yes, reset")}
              </Btn>
              <Btn tone="ghost" onClick={() => setConfirmReset(false)}>
                {tx(lang, "না", "No")}
              </Btn>
            </div>
          </div>
        ) : (
          <Btn tone="danger" onClick={() => setConfirmReset(true)}>
            {tx(lang, "ডেটা রিসেট", "Reset data")}
          </Btn>
        )}
      </div>
    </Sheet>
  );
}
