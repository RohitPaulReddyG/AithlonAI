# DESIGN.md - Aithlon AI Gym Premium Design System Specification

A state-of-the-art, clean, and highly sophisticated visual specification for **Aithlon AI Gym**. Designed to feel like a high-end, $50/month premium subscription service with dynamic glassmorphism, responsive parallax effects, sleek dark modes, and modern micro-interactions.

---

## 🌌 1. Brand Identity & Visual Language

Aithlon AI Gym represents **precision, energy, and premium intelligence**. The design combines deep space charcoal backdrops with high-contrast neon accents, floating glass panels, and smooth parallax depth to create an engaging, alive, and futuristic environment.

---

## 🎨 2. Curated Color Palettes

### 🌙 Premium Dark Mode (Default)
Designed to minimize eye strain in low-light gym environments while evoking strength and power.
* **Core Base Background**: `HSL(224, 25%, 5%)` - Deepest Space Charcoal (`#07080c`)
* **Card & Section Panels**: `HSL(220, 20%, 9%)` - Translucent Slate Charcoal (`#10121a`)
* **Primary Accent Color**: `HSL(174, 100%, 41%)` - Electric Neon Teal (`#00d2c4`)
* **Secondary Accent Color**: `HSL(195, 100%, 48%)` - Cyber Cyan (`#00bfff`)
* **Hyper Accent / Highlights**: `HSL(262, 83%, 58%)` - Royal Violet Glow (`#8b5cf6`)
* **Bright Text Elements**: `HSL(210, 20%, 98%)` - Crisp Silver White (`#fafafa`)
* **Muted / Inactive Elements**: `HSL(220, 15%, 50%)` - Slate Silver (`#6b7280`)

### ☀️ Active Light Mode (High Contrast)
A clean, invigorating, and high-energy theme inspired by bright, open fitness studios.
* **Core Base Background**: `HSL(180, 20%, 98%)` - Light Teal Mist (`#f4fcfb`)
* **Card & Section Panels**: `HSL(0, 0%, 100%)` - Pure White (`#ffffff`)
* **Primary Accent Color**: `HSL(174, 85%, 35%)` - Motivation Teal (`#0a8a81`)
* **Secondary Accent Color**: `HSL(195, 85%, 40%)` - Ocean Blue (`#0c7c9c`)
* **Bright Text Elements**: `HSL(220, 35%, 13%)` - Slate Charcoal (`#151922`)

---

## 💎 3. Glassmorphic UI & Layout

To create a feeling of luxury and modern technological sophistication:

### Floating Glass Navigation Bar (`.glass-nav`)
* **Backdrop Blur**: `backdrop-filter: blur(16px)`
* **Translucency**: 65% background opacity (`bg-background/65`)
* **Premium Borders**: Ultra-thin borders using transparent white `border: 1px solid rgba(255, 255, 255, 0.04)` in dark mode and `border: 1px solid rgba(0, 0, 0, 0.05)` in light mode.
* **Soft Shadows**: Translucent glowing drop shadow `box-shadow: 0 4px 30px rgba(0, 0, 0, 0.1)`.

### Glowing Glass Cards (`.glass-card`)
* **Styling**: `rgba(16, 18, 26, 0.45)` dark charcoal background.
* **Border Gradients**: Accentuate active workout cards with a thin, glowing gradient border that sweeps from Electric Teal to Cyber Cyan.
* **Rounded Elements**: Premium `rounded-2xl` (16px) or `rounded-3xl` (24px) corners for a soft, state-of-the-art aesthetic.

---

## 🎡 4. Parallax & Dynamic Scrolling Effects

Engage the user immediately as they explore the landing page, dashboard, and log histories:

### Parallax Background Grid
* **Background Grid**: A subtle, glowing geometric grid pattern that slowly shifts in position relative to mouse movements (`transform: translate3d(x, y, 0)` with a dampening factor).
* **Floating 3D Orbs**: Out-of-focus glowing neon teal and royal violet blur circles that float behind dashboard card layouts. When the user scrolls, these orbs move at 30% of the scroll speed, creating a stunning depth effect.

### Floating Parallax Cards
* As the user scrolls through their workout history or daily stats, cards should float in from the bottom with a 3D rotation effect:
  ```css
  transform: perspective(1000px) rotateX(10deg) translateY(20px);
  opacity: 0;
  transition: all 0.6s cubic-bezier(0.16, 1, 0.3, 1);
  ```
  Upon scroll-trigger, cards level out to `rotateX(0deg) translateY(0px)` and fade in with 100% opacity.

---

## ✨ 5. Micro-Animations & Hover Interactions

Tactile, responsive interface feedback that makes the app feel alive:

* **Card Scale & Glow (`.glass-card-hover`)**: Hovering over dashboard panels scales the card by `+1.5%`, illuminates the border to `80% opacity electric teal`, and casts a smooth `shadow-primary/20` neon glow underneath.
* **tactile Button Hover (`.btn-premium`)**: Primary buttons use a continuous diagonal shimmer sweep effect (`linear-gradient(90deg, transparent, rgba(255,255,255,0.15), transparent)`). On hover, buttons scale by `1.02` and generate a glowing cyan drop shadow.
* **Checkbox Interaction**: Completing an exercise logs a checkbox with a smooth spring bounce scale animation (`scale(1.2) -> scale(1.0)`) and shoots a tiny confetti burst of electric teal particles across the set.
* **Active Sidebar Links**: The active route in the sidebar has a neon cyan vertical strip on its left edge and glows with a soft cyan radial drop shadow (`shadow-primary/20`).

---

## 📱 6. Typography & Layout Systems

* **Premium Fonts**:
  * **Headers**: `Outfit`, `Sans-Serif` - geometric, clean, modern, and striking.
  * **Body Text**: `Inter`, `Sans-Serif` - extremely readable, functional, and clean.
* **Hierarchy**:
  * Large, bold titles with custom glowing text shadows (`text-glow`) for welcome headers.
  * Sub-headers using light silver text (`text-muted-foreground`) to establish a clear hierarchy.

---

## ⚡ 7. Additional Form Instructions
* **Theme Preference**: Prioritize **Dark Mode** design examples (curated deep space charcoal, glowing electric teal accents).
* **Key Visuals**: Implement backdrop blur float cards, parallax glowing background orbs, shimmering premium buttons, and animated SVG progress rings.
* **Feel**: Sophisticated, motivating, energetic, clean, and luxurious.
