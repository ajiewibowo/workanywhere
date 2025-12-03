# WA.pro Visual Token System v1

**(Dual Mode, High-Contrast, Premium)**

---

## 🎨 1. Surface Tokens

| Token | Light Mode | Dark Mode | Usage |
|-------|-----------|-----------|-------|
| `--wa-surface-0` | `255 255 255` (pure white) | `3 7 18` (black/neutral) | page background |
| `--wa-surface-1` | `248 250 252` (slate-50) | `13 17 23` (github dark) | main cards |
| `--wa-surface-2` | `241 245 249` (slate-100) | `22 27 34` (github dark 2) | elevated cards (quick facts, highlights) |

**Philosophy:**
- Light mode → calm, clean, white-forward
- Dark mode → deep navy-black, github-like, modern

---

## ✏️ 2. Text Tokens

| Token | Light Mode | Dark Mode | Usage |
|-------|-----------|-----------|-------|
| `--wa-text-primary` | `15 23 42` (slate-900) | `248 250 252` (slate-50) | headings |
| `--wa-text-secondary` | `51 65 85` (slate-700) | `226 232 240` (slate-200) | body text |
| `--wa-text-muted` | `100 116 139` (slate-500) | `148 163 184` (slate-400) | labels, description |

---

## 🧱 3. Border Tokens

| Token | Light | Dark | Usage |
|-------|-------|------|-------|
| `--wa-border-subtle` | `226 232 240` (slate-200) | `30 41 59` (slate-800) | card border subtle |
| `--wa-border-strong` | `203 213 225` (slate-300) | `51 65 85` (slate-700) | highlight blocks |

---

## ✨ 4. Accent Soft Tokens (for chips, badges)

| Token | Light | Dark |
|-------|-------|------|
| `--wa-accent-info` | `56 189 248` (sky-400) | `125 211 252` (sky-300) |
| `--wa-accent-success` | `34 197 94` (green-500) | `74 222 128` (green-400) |
| `--wa-accent-warning` | `234 179 8` (yellow-500) | `250 204 21` (yellow-400) |

---

## 🌫 5. Shadow Tokens

| Token | Light | Dark |
|-------|-------|------|
| `--wa-shadow-1` | `0 0 0 / 0.05` | `0 0 0 / 0.4` |
| `--wa-shadow-2` | `0 0 0 / 0.08` | `0 0 0 / 0.5` |

---

## 📦 Usage Examples

```tsx
// Using utility classes
<div className="bg-wa-surface-1 border border-wa-subtle">
  <h2 className="text-wa-primary">Heading</h2>
  <p className="text-wa-muted">Description text</p>
</div>

// Using CSS variables directly
<div style={{ backgroundColor: 'rgb(var(--wa-surface-2))' }}>
  Premium card
</div>
```

---

**Version:** 1.0
**Last Updated:** 2025-12-03
**Status:** Active
