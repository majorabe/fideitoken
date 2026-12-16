# FideiToken Design System

## Trustoken-Inspired Professional Purple Theme

Complete design system implementation based on Trustoken's elegant purple aesthetic, adapted for the FideiToken platform.

## Color Palette

### Primary Colors
- **Primary**: `#6D28D9` - Deep purple (main CTA)
- **Primary Dark**: `#7E22CE` - Hover state
- **Foreground**: `#171022` - Near-black text
- **Background**: `#F7F4FC` - Light lavender background

### Extended Color Scale
```
primary: {
  50: "#faf5ff"      - Lightest shade
  100: "#f3e8ff"     - Very light
  200: "#ede9fe"     - Light (secondary/borders)
  300: "#ddd6fe"     - Light-medium
  400: "#c084fc"     - Medium accent
  500: "#a78bfa"     - Medium accent hover
  600: "#9333ea"     - Darker shade
  700: "#7e22ce"     - Dark (hover)
  800: "#6d28d9"     - PRIMARY
  900: "#581c87"     - Darkest
}
```

### Status Colors
- **Success**: `#22C55E` (Green)
- **Warning**: `#EAB308` (Yellow)
- **Error**: `#EF4444` (Red)
- **Info**: `#3B82F6` (Blue)

## Typography

### Font Families
- **Headings**: Poppins
  - Weights: 600 (semibold), 700 (bold)
  - Used for: h1-h6, titles, labels

- **Body**: DM Sans
  - Weights: 100, 400, 500, 600, 700, 900
  - Used for: paragraphs, body text, descriptions

### Type Scale
```
h1: 3rem (48px)      | Poppins 700 | Line-height 1.2
h2: 2rem (32px)      | Poppins 700 | Line-height 1.3
h3: 1.5rem (24px)    | Poppins 600 | Line-height 1.4
h4: 1.25rem (20px)   | Poppins 600 | Line-height 1.5
body: 1rem (16px)    | DM Sans 400 | Line-height 1.6
small: 0.875rem (14px) | DM Sans 400 | Line-height 1.5
```

## Spacing

Consistent spacing following Tailwind's 4px baseline:
```
xs: 0.5rem   (2 units)
sm: 1rem     (4 units)
md: 1.5rem   (6 units)
lg: 2rem     (8 units)
xl: 3rem     (12 units)
2xl: 4rem    (16 units)
```

## Components

### Cards (`.card-clean`)
```
Background:     White (#FFFFFF)
Border:         1px solid #ede9fe
Border-radius:  0.75rem
Padding:        1.5rem
Shadow:         0 1px 3px rgba(109, 40, 217, 0.1)
Hover shadow:   0 4px 6px -1px rgba(109, 40, 217, 0.1)
Transition:     all 0.3s ease
```

### Buttons

#### Primary (`.btn-primary`)
```
Background:     #6D28D9
Text:           White
Border-radius:  0.75rem
Padding:        0.75rem 1.5rem
Font-family:    Poppins 600
Font-weight:    600
Shadow (hover):  0 4px 6px -1px rgba(109, 40, 217, 0.3)
```

#### Secondary (`.btn-secondary`)
```
Background:     #EDE9FE
Text:           #6D28D9
Border:         1px solid #DDD6FE
Border-radius:  0.75rem
Padding:        0.75rem 1.5rem
Font-family:    Poppins 600
Hover border:   #C084FC
```

### Form Elements
```
Input background:    White (#FFFFFF)
Input border:        1px solid #DDD6FE
Focus border:        #6D28D9
Focus shadow:        0 0 0 3px rgba(109, 40, 217, 0.1)
Placeholder color:   #A78BFA
Border-radius:       0.75rem
Padding:             0.5rem 1rem
```

### Status Badges
```
Pending:    bg-yellow-100 text-yellow-800
Active:     bg-green-100 text-green-800
Completed:  bg-primary-100 text-primary-800
Cancelled:  bg-red-100 text-red-800
```

## Shadows

### Box Shadows
```
primary-sm:  0 1px 2px 0 rgba(109, 40, 217, 0.1)
primary-md:  0 4px 6px -1px rgba(109, 40, 217, 0.1)
primary-lg:  0 10px 15px -3px rgba(109, 40, 217, 0.15)
```

## Animations

### Transitions
- Default: `all 0.3s ease`
- Fast: `0.2s ease`
- Smooth: `0.5s ease-out`

### Keyframe Animations
```
fade-in:    0.5s ease-in (opacity 0→1)
slide-up:   0.5s ease-out (translateY 10px→0)
shimmer:    2s infinite (loading animation)
```

## Border Radius

Consistent rounded corners:
```
custom:  0.75rem (12px) - Standard radius
```

Used for:
- Cards
- Buttons
- Form inputs
- Badges
- Containers

## Layout Principles

### Container Widths
- Mobile: Full width with 1.5rem (6 units) padding
- Tablet: 7xl (80rem)
- Desktop: max-w-7xl (80rem)

### Grid Columns
- Mobile (< 768px): 1 column
- Tablet (768px+): 2 columns
- Desktop (1024px+): 3-4 columns
- Large (1280px+): 4+ columns

### Spacing Rules
- Section padding: 3rem vertical (py-12)
- Component gaps: 1rem (gap-4)
- Card internal padding: 1.5rem
- Button padding: 0.75rem 1.5rem

## Component Library

### Status Indicators
```jsx
// Connected
<div className="flex items-center gap-2">
  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
  <span>Connected</span>
</div>

// Network Status
<span className="px-3 py-1 rounded-custom font-semibold bg-green-100 text-green-800">
  ACTIVE
</span>
```

### Progress Bar
```jsx
<div className="w-full bg-secondary rounded-full h-3 overflow-hidden">
  <div
    className="bg-gradient-to-r from-primary-800 to-primary-600 h-full"
    style={{ width: `${percentage}%` }}
  ></div>
</div>
```

### Info Card (with Left Border)
```jsx
<div className="card-clean border-l-4 border-l-primary-800 bg-primary-50">
  <h3 className="font-poppins font-bold text-foreground mb-3">Title</h3>
  <p className="text-sm text-primary-700">Content</p>
</div>
```

### Error Message
```jsx
<div className="bg-red-50 border-l-4 border-l-red-500 rounded-custom p-4">
  <p className="text-red-700 text-sm font-semibold">Error text</p>
</div>
```

## Implementation Examples

### Dashboard Header
```jsx
<nav className="bg-white border-b border-secondary shadow-primary-sm sticky top-0 z-50">
  {/* Logo and navigation */}
</nav>
```

### Status Card
```jsx
<div className="card-clean">
  <div className="flex items-center gap-3 mb-4">
    <div className="w-10 h-10 bg-primary-100 rounded-custom flex items-center justify-center">
      👤
    </div>
    <h3 className="font-poppins font-bold text-foreground">Account</h3>
  </div>
  {/* Card content */}
</div>
```

### Feature Grid
```jsx
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
  {features.map(feature => (
    <div className="card-clean text-center">
      <div className="text-4xl mb-3">{feature.icon}</div>
      <h3 className="font-poppins font-bold">{feature.title}</h3>
      <p className="text-sm text-primary-500">{feature.description}</p>
    </div>
  ))}
</div>
```

## Responsive Behavior

### Mobile First Approach
```css
/* Base (mobile) styles apply first */
.component { /* 1 column */ }

/* Tablet and up */
@media (min-width: 768px) {
  .component { /* 2 columns */ }
}

/* Desktop and up */
@media (min-width: 1024px) {
  .component { /* 3-4 columns */ }
}
```

### Tailwind Breakpoints
- `sm`: 640px
- `md`: 768px
- `lg`: 1024px
- `xl`: 1280px
- `2xl`: 1536px

## Accessibility

### Color Contrast
- Normal text: 4.5:1 or higher
- Large text: 3:1 or higher
- Status indicators use color + icons/text

### Focus States
```css
/* Button focus */
button:focus-visible {
  outline: 2px solid #6d28d9;
  outline-offset: 2px;
}

/* Input focus */
input:focus-visible {
  outline: 2px solid #6d28d9;
  border-color: #6d28d9;
  box-shadow: 0 0 0 3px rgba(109, 40, 217, 0.1);
}
```

### Interactive Elements
- Buttons have clear focus indicators
- Form inputs have visible labels
- Status messages have color + text
- Hover states provide visual feedback

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers supporting CSS Grid

## Dark Mode (Future)

Design system prepared for dark mode:
- Color variables can be switched via CSS custom properties
- Shadows already use semi-transparent colors
- Contrast maintained in both light and dark variants

## Customization

To customize the design system, modify `frontend/tailwind.config.ts`:

```typescript
theme: {
  extend: {
    colors: {
      primary: { /* custom colors */ },
      background: "/* custom color */",
      foreground: "/* custom color */",
    },
    fontFamily: {
      poppins: ["Poppins", "sans-serif"],
      "dm-sans": ["DM Sans", "sans-serif"],
    },
  }
}
```

## Resources

- [Tailwind CSS Documentation](https://tailwindcss.com/docs)
- [Google Fonts](https://fonts.google.com)
- [Design System Best Practices](https://www.designsystems.com)
- [Accessibility Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)

---

**Last Updated**: December 15, 2026
**Version**: 1.0
**Status**: Complete and Ready for Implementation
