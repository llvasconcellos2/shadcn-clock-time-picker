# shadcn clock time picker

[![Deploy](https://github.com/llvasconcellos2/shadcn-clock-time-picker/actions/workflows/deploy.yml/badge.svg)](https://github.com/llvasconcellos2/shadcn-clock-time-picker/actions/workflows/deploy.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

An analog clock time picker for [shadcn/ui](https://ui.shadcn.com). Type a time, or pick it on a clock face by clicking, dragging or using the keyboard.

**[Live demo](https://llvasconcellos2.github.io/shadcn-clock-time-picker/)**

![The clock time picker in light and dark mode](docs/screenshot.png)

- 24-hour clock with two rings, or 12-hour clock with an AM/PM switch
- Any minute from 00 to 59
- Mouse, touch and keyboard input
- Uses your theme's tokens, so light and dark mode work without setup
- Works with both the Radix and Base UI versions of shadcn/ui

## Installation

Requires React 19 and Tailwind CSS 4.

### CLI

```bash
npx shadcn@latest add https://llvasconcellos2.github.io/shadcn-clock-time-picker/r/clock-time-picker.json
```

### Manual

1. Add the components it depends on:

   ```bash
   npx shadcn@latest add popover button input
   npm install lucide-react
   ```

2. Copy [`clock-time-picker.tsx`](registry/default/clock-time-picker/clock-time-picker.tsx) to `components/ui/clock-time-picker.tsx`.

## Usage

```tsx
import { useState } from "react"

import { ClockTimePicker } from "@/components/ui/clock-time-picker"

export function Example() {
  const [time, setTime] = useState("23:00")

  return <ClockTimePicker value={time} onChange={setTime} aria-label="Time" />
}
```

`value` is always a 24-hour `HH:mm` string, or `""` when empty. `format` only changes what is displayed:

```tsx
<ClockTimePicker format="12h" defaultValue="14:30" /> // shows 02:30 PM
```

### Android style

By default, every change applies immediately. Three independent options bring it closer to the Android clock:

```tsx
<ClockTimePicker showActions showInputToggle outerHoursFlip />
```

With `showActions`, the time only changes on OK. Cancel, `Escape` and clicking outside discard it. `showInputToggle` adds a button that switches between the clock and two large fields for typing. `outerHoursFlip` swaps the rings of the 24-hour clock, putting 13–23 on the inside.

### react-hook-form and zod

```tsx
import { zodResolver } from "@hookform/resolvers/zod"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"

import { ClockTimePicker } from "@/components/ui/clock-time-picker"

const schema = z.object({
  opensAt: z.string().min(1, "Choose an opening time."),
})

export function OpeningTimeForm() {
  const { control, handleSubmit } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { opensAt: "" },
  })

  return (
    <form onSubmit={handleSubmit(console.log)}>
      <Controller
        name="opensAt"
        control={control}
        render={({ field, fieldState }) => (
          <>
            <label htmlFor="opens-at">Opens at</label>
            <ClockTimePicker
              {...field}
              id="opens-at"
              aria-invalid={fieldState.invalid}
            />
            {fieldState.error && <p role="alert">{fieldState.error.message}</p>}
          </>
        )}
      />
      <button type="submit">Save</button>
    </form>
  )
}
```

### Translating labels

```tsx
<ClockTimePicker
  labels={{
    openClock: "Abrir relógio",
    dialog: "Escolha um horário",
    hours: "Horas",
    minutes: "Minutos",
    period: "AM ou PM",
    empty: "Não definido",
    ok: "OK",
    cancel: "Cancelar",
    showKeyboard: "Digitar horário",
    showClock: "Mostrar relógio",
  }}
/>
```

## Props

| Prop              | Type                             | Default                   | Description                                                                                         |
| ----------------- | -------------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------- |
| `value`           | `string`                         | –                         | Selected time as `HH:mm`, or `""`. Makes the component controlled.                                  |
| `defaultValue`    | `string`                         | `""`                      | Initial time when uncontrolled.                                                                     |
| `onChange`        | `(value: string) => void`        | –                         | Called with `HH:mm`, or `""` when cleared. Also called while dragging, unless `showActions` is set. |
| `format`          | `"24h" \| "12h"`                 | `"24h"`                   | Display format.                                                                                     |
| `outerHoursFlip`  | `boolean`                        | `false`                   | Swaps the rings of the 24-hour clock, putting 1–11 outside and 13–23 inside.                        |
| `showActions`     | `boolean`                        | `false`                   | Shows Cancel and OK, and applies changes only on OK.                                                |
| `showInputToggle` | `boolean`                        | `false`                   | Shows a button that switches between the clock and typing.                                          |
| `disabled`        | `boolean`                        | `false`                   | Disables the input and the clock.                                                                   |
| `readOnly`        | `boolean`                        | `false`                   | Shows the time without allowing changes.                                                            |
| `placeholder`     | `string`                         | `"HH:mm"` or `"hh:mm AM"` | Shown when empty.                                                                                   |
| `name`            | `string`                         | –                         | Submits the `HH:mm` value with a native form.                                                       |
| `labels`          | `Partial<ClockTimePickerLabels>` | English                   | Button texts and accessible labels.                                                                 |
| `className`       | `string`                         | –                         | Applied to the wrapper. The default width is `w-36`.                                                |

Other `input` props, such as `id`, `ref`, `onBlur` and `aria-invalid`, are passed to the text input.

Typed text is applied on blur or Enter. Shorthand such as `930`, `7` and `2:15 pm` is accepted, and invalid text restores the previous time.

## Keyboard

| Key                     | Action                                |
| ----------------------- | ------------------------------------- |
| Arrow keys              | Change by one hour or minute          |
| `Page Up` / `Page Down` | Change by three hours or five minutes |
| `Home` / `End`          | Go to the first or last value         |
| `Enter`                 | Go from hours to minutes, then close  |
| `Tab`                   | Move between the clock and the header |
| `Escape`                | Close                                 |

## Development

```bash
npm install
npm run registry:build
npm run dev
```

The demo runs at `http://localhost:5173/shadcn-clock-time-picker/`. Run the tests with `npm test`.

## License

[MIT](LICENSE)
