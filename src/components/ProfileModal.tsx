import { Camera, Trash2, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  ALL_INDIA_CITIES,
  CandidateProfile,
  CityName,
  DayOfWeek,
  WORK_WEEK_DAYS,
  WorkPreference,
} from '../types/jobmate';
import { ValidationErrors, validateProfileInput } from '../utils/matching';
import { Avatar } from './Avatar';

interface ProfileModalProps {
  open: boolean;
  profile: CandidateProfile;
  onClose: () => void;
  onSave: (updated: CandidateProfile) => void;
}

const CITIES = ALL_INDIA_CITIES;

export function ProfileModal({ open, profile, onClose, onSave }: ProfileModalProps) {
  const [name, setName] = useState(profile.name);
  const [headline, setHeadline] = useState(profile.headline);
  const [city, setCity] = useState<CityName>(profile.city);
  const [workPreference, setWorkPreference] = useState<WorkPreference>(
    profile.workPreference
  );
  const [expectedMonthlySalary, setExpectedMonthlySalary] = useState(
    String(profile.expectedMonthlySalary)
  );
  const [skillsText, setSkillsText] = useState(profile.skills.join(', '));
  const [preferredDays, setPreferredDays] = useState<DayOfWeek[]>(profile.preferredDays);
  const [bio, setBio] = useState(profile.bio);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(profile.avatarUrl);
  const [dpError, setDpError] = useState<string>('');
  const [errors, setErrors] = useState<ValidationErrors>({});
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setName(profile.name);
      setHeadline(profile.headline);
      setCity(profile.city);
      setWorkPreference(profile.workPreference);
      setExpectedMonthlySalary(String(profile.expectedMonthlySalary));
      setSkillsText(profile.skills.join(', '));
      setPreferredDays(profile.preferredDays);
      setBio(profile.bio);
      setAvatarUrl(profile.avatarUrl);
      setDpError('');
      setErrors({});
    }
  }, [open, profile]);

  useEffect(() => {
    if (!open) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [open, onClose]);

  if (!open) return null;

  const handleDpUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setDpError('Please choose an image file (PNG, JPG, or WebP).');
      return;
    }
    setDpError('');
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        setDpError('Could not read the selected image.');
        return;
      }
      const img = new Image();
      img.onload = () => {
        const size = 240;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setAvatarUrl(result);
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = Math.max(0, (img.width - minSide) / 2);
        const sy = Math.max(0, (img.height - minSide) / 2);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        setAvatarUrl(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => {
        setDpError('Could not decode the selected image file.');
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleDay = (day: DayOfWeek) => {
    setPreferredDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateProfileInput({
      name,
      headline,
      expectedMonthlySalary,
      skillsText,
      preferredDays,
      bio,
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    onSave({
      ...profile,
      name: name.trim(),
      headline: headline.trim(),
      city,
      workPreference,
      expectedMonthlySalary: Number(expectedMonthlySalary),
      skills: skillsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      preferredDays,
      bio: bio.trim(),
      avatarUrl,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="profile-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <h2 id="profile-modal-title" className="font-display text-xl font-bold text-slate-900">
            Edit Job Seeker Profile
          </h2>
          <button
            type="button"
            aria-label="Close profile editor"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* Individual Display Picture (DP) Editor */}
          <div className="flex flex-wrap items-center gap-4 pb-4 border-b border-slate-200">
            <Avatar name={name || profile.name} src={avatarUrl} size="lg" />
            <div className="flex-1 min-w-[200px] space-y-2">
              <div>
                <p className="text-xs font-semibold text-slate-800">
                  Individual Display Picture (DP)
                </p>
                <p className="text-xs text-slate-500">
                  Shown to prospective job partners and employers on joint applications.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  ref={fileInputRef}
                  id="prof-dp-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleDpUpload}
                  className="sr-only"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 rounded-lg whitespace-nowrap"
                >
                  <Camera className="w-3.5 h-3.5" />
                  <span>{avatarUrl ? 'Change DP' : 'Upload DP'}</span>
                </button>
                {avatarUrl && (
                  <button
                    type="button"
                    onClick={() => setAvatarUrl(undefined)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
              {dpError && <p className="text-xs text-rose-700">{dpError}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="prof-name" className="block text-xs font-semibold text-slate-700">
                Full Name
              </label>
              <input
                id="prof-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              />
              {errors.name && <p className="text-xs text-rose-700">{errors.name}</p>}
            </div>

            <div className="space-y-1">
              <label htmlFor="prof-salary" className="block text-xs font-semibold text-slate-700">
                Expected Monthly Share (₹)
              </label>
              <input
                id="prof-salary"
                type="number"
                value={expectedMonthlySalary}
                onChange={(e) => setExpectedMonthlySalary(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
              />
              {errors.expectedMonthlySalary && (
                <p className="text-xs text-rose-700">{errors.expectedMonthlySalary}</p>
              )}
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="prof-headline" className="block text-xs font-semibold text-slate-700">
              Role Headline
            </label>
            <input
              id="prof-headline"
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
            />
            {errors.headline && <p className="text-xs text-rose-700">{errors.headline}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label htmlFor="prof-city" className="block text-xs font-semibold text-slate-700">
                City
              </label>
              <select
                id="prof-city"
                value={city}
                onChange={(e) => setCity(e.target.value as CityName)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-teal-700"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="prof-pref" className="block text-xs font-semibold text-slate-700">
                Work Preference
              </label>
              <select
                id="prof-pref"
                value={workPreference}
                onChange={(e) => setWorkPreference(e.target.value as WorkPreference)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-teal-700"
              >
                <option value="On-site">On-site</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Remote">Remote</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-semibold text-slate-700">
              Preferred Working Days
            </span>
            <div className="grid grid-cols-6 gap-1.5">
              {WORK_WEEK_DAYS.map((day) => {
                const active = preferredDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleDay(day)}
                    className={`py-2 text-xs font-semibold rounded-lg border ${
                      active
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
            {errors.preferredDays && (
              <p className="text-xs text-rose-700">{errors.preferredDays}</p>
            )}
          </div>

          <div className="space-y-1">
            <label htmlFor="prof-skills" className="block text-xs font-semibold text-slate-700">
              Skills (comma-separated)
            </label>
            <input
              id="prof-skills"
              type="text"
              value={skillsText}
              onChange={(e) => setSkillsText(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
            />
            {errors.skillsText && <p className="text-xs text-rose-700">{errors.skillsText}</p>}
          </div>

          <div className="space-y-1">
            <label htmlFor="prof-bio" className="block text-xs font-semibold text-slate-700">
              Short Bio
            </label>
            <textarea
              id="prof-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-semibold text-white bg-gradient-to-r from-indigo-600 to-teal-600 hover:from-indigo-700 hover:to-teal-700 rounded-lg"
            >
              Save Profile
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
