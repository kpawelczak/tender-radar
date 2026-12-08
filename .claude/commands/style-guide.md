---
description: Read the tr-* utility classes and use them when creating or editing component styles, adding a class to the library when one is missing
---

# Styling with `tr-*` classes

Follow this for all styling of Angular components. The classes work like Tailwind's, but they are our own SCSS in `libs/styles`, and Tailwind is not installed.

The library grows on first use. It holds only classes that something uses, so a missing class is normal: add it when you need it, and never in advance.

## Step 1: Read the library

Before writing any styles, read every `.scss` file in `libs/styles`, including `theme/`. The files say what exists. Don't rely on a list from memory or from this guide.

## Step 2: Pick the style

For each CSS declaration the component needs, take the first case that fits:

1. **A class does exactly this:** use it in the template. Don't write the declaration in the component.
2. **A class or a step of the scale is close:** use that step instead of your value. `0.6rem` of padding becomes `tr-p-2`. Consistency matters more than an exact match with the mockup.
3. **No class, but it fits the library:** add it (Step 3).
4. **Truly custom:** write it in the component's styles. That covers animations, transforms, complex selectors and a layout only this component has.

A class fits the library when:
- it's named `tr-<property>-<value>`, like its neighbours;
- it uses the scale below, or a standard CSS keyword;
- it sets one thing;
- another component could use it as it is.

`tr-flex-wrap`, `tr-overflow-x-auto` and `tr-text-center` fit. `tr-tender-card-layout` and `tr-header-spacing` don't.

## Step 3: Add a missing class

1. Put it in the file for its property: padding in `padding.scss`, gaps in `gap.scss`. Start a new file for a new kind of property, and add it to `_index.scss`.
2. Follow the pattern of the classes around it, and keep them in order of size. Add only the steps you use now, not the whole scale.
3. Use it in the template.
4. Name it in your report, or in the PR body under `## What`, so the reviewer sees that the library grew.

```scss
.tr-p-2 {
	padding: 0.5rem;
}
```

## Scale

| What | Values |
|---|---|
| Spacing: `tr-p-*`, `tr-px-*`, `tr-pt-*`, `tr-m-*`, `tr-gap-*` | The number times 0.25rem: `1` is 0.25rem, `4` is 1rem, `6` is 1.5rem |
| Text size: `tr-text-*` | `xs` 0.75rem, `sm` 0.875rem, `md` 1rem, `lg` 1.25rem, `xl` 1.5rem, `2xl` 2rem, `3xl` 4rem |
| Text weight: `tr-font-*` | `regular` 400, `medium` 500, `semibold` 600, `bold` 700 |
| Corners: `tr-rounded-*` | `sm` 2px, no suffix 4px, `md` 6px, `lg` 8px, `xl` 12px, `2xl` 16px |
| Display: `tr-d-*` | The CSS keyword: `tr-d-flex`, `tr-d-grid`, `tr-d-none` |
| Small screens: suffix `-tab` | The class applies only up to 1024px wide: `tr-px-4-tab` |

Extend a scale by its own pattern when a component really needs a value beyond it. A one-off value between two steps is not a reason.

## Colors

- Each color is a CSS variable with a value for each theme: `theme/dark.scss` and `theme/light.scss`. `data-theme` on `<html>` picks the theme.
- Components use color classes: `tr-color-muted` for text, `tr-bg-card` for backgrounds, `tr-border-card` for borders. Name a color by its role, not by how it looks.
- A new color gets its variable in **both** themes in the same change, with a contrast of at least 4.5:1 for text.
- Raw colors appear only in `theme/`.

## Shared elements

An element that looks the same everywhere, such as a button, gets one class that sets several properties: `tr-button`, with variants like `tr-button-outline`. This is the only exception to one class, one thing. Load these before the utilities in `_index.scss`, so a utility can override them. If the element also has behaviour or its own markup, make it a component in `libs/web/components` instead.

## What stays in component CSS

- `:host`;
- `:hover`, `:focus-visible`, `::before` and other pseudo-classes and pseudo-elements;
- media queries that `-tab` doesn't cover;
- overrides of third-party elements.

These still use the theme's variables for colors.

## Report

End with the classes you added (file and name), and any custom CSS with the reason for it.
