import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { CheckIcon, CopyIcon, MoonIcon, SunIcon } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"

import { useTheme } from "@/components/theme-provider"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { cn } from "@/lib/utils"
import { ClockTimePicker } from "@/registry/default/clock-time-picker/clock-time-picker"

const REPOSITORY_URL =
  "https://github.com/llvasconcellos2/shadcn-clock-time-picker"
const AUTHOR_URL = "https://leonardo-vasconcellos.vercel.app/"
const INSTALL_COMMAND =
  "npx shadcn@latest add https://llvasconcellos2.github.io/shadcn-clock-time-picker/r/clock-time-picker.json"

const openingHoursSchema = z
  .object({
    opensAt: z.string().min(1, "Choose an opening time."),
    closesAt: z.string().min(1, "Choose a closing time."),
  })
  .refine(
    ({ opensAt, closesAt }) => !opensAt || !closesAt || opensAt < closesAt,
    { path: ["closesAt"], message: "Closing time must be after opening time." }
  )

type OpeningHours = z.infer<typeof openingHoursSchema>

function ThemeToggle() {
  const { setTheme } = useTheme()

  return (
    <Button
      variant="outline"
      size="icon"
      aria-label="Toggle theme"
      onClick={() =>
        setTheme(
          document.documentElement.classList.contains("dark") ? "light" : "dark"
        )
      }
    >
      <SunIcon className="dark:hidden" />
      <MoonIcon className="hidden dark:block" />
    </Button>
  )
}

function InstallCommand() {
  const [copied, setCopied] = React.useState(false)

  React.useEffect(() => {
    if (!copied) return
    const timeout = setTimeout(() => setCopied(false), 2000)
    return () => clearTimeout(timeout)
  }, [copied])

  return (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-muted/50 p-2 pl-4">
      <code className="min-w-0 flex-1 overflow-x-auto py-1 font-mono text-xs whitespace-nowrap">
        {INSTALL_COMMAND}
      </code>
      <Button
        variant="ghost"
        size="icon"
        aria-label={copied ? "Copied" : "Copy install command"}
        onClick={async () => {
          await navigator.clipboard.writeText(INSTALL_COMMAND)
          setCopied(true)
        }}
      >
        {copied ? <CheckIcon /> : <CopyIcon />}
      </Button>
    </div>
  )
}

function Example({
  title,
  description,
  children,
}: {
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-4 rounded-xl border border-border p-6">
      <div className="flex flex-col gap-1">
        <h2 className="font-medium">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  )
}

function ControlledExample() {
  const [time, setTime] = React.useState("23:00")

  return (
    <div className="flex flex-col gap-3">
      <ClockTimePicker
        value={time}
        onChange={setTime}
        aria-label="Controlled time"
      />
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" onClick={() => setTime("12:00")}>
          Noon
        </Button>
        <Button variant="secondary" size="sm" onClick={() => setTime("")}>
          Clear
        </Button>
        <output className="font-mono text-xs text-muted-foreground">
          value = "{time}"
        </output>
      </div>
    </div>
  )
}

function FormExample() {
  const [submitted, setSubmitted] = React.useState<OpeningHours | null>(null)
  const { control, handleSubmit } = useForm<OpeningHours>({
    resolver: zodResolver(openingHoursSchema),
    defaultValues: { opensAt: "08:00", closesAt: "" },
  })

  return (
    <form onSubmit={handleSubmit(setSubmitted)} noValidate>
      <FieldGroup>
        <Controller
          name="opensAt"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="opens-at">Opens at</FieldLabel>
              <ClockTimePicker
                {...field}
                id="opens-at"
                aria-invalid={fieldState.invalid}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />
        <Controller
          name="closesAt"
          control={control}
          render={({ field, fieldState }) => (
            <Field data-invalid={fieldState.invalid}>
              <FieldLabel htmlFor="closes-at">Closes at</FieldLabel>
              <ClockTimePicker
                {...field}
                id="closes-at"
                aria-invalid={fieldState.invalid}
              />
              {fieldState.error ? (
                <FieldError errors={[fieldState.error]} />
              ) : (
                <FieldDescription>Must be after opening time.</FieldDescription>
              )}
            </Field>
          )}
        />
        <Button type="submit" className="self-start">
          Save
        </Button>
        {submitted && (
          <output className="font-mono text-xs text-muted-foreground">
            {JSON.stringify(submitted)}
          </output>
        )}
      </FieldGroup>
    </form>
  )
}

export function App() {
  return (
    <main className="mx-auto flex min-h-svh max-w-4xl flex-col gap-8 px-6 py-12">
      <header className="flex flex-col gap-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-semibold tracking-tight">
              Clock Time Picker
            </h1>
            <p className="text-muted-foreground">
              An analog clock time picker for shadcn/ui. Type, click, drag or
              use the keyboard.
            </p>
          </div>
          <div className="flex gap-2">
            <a
              href={REPOSITORY_URL}
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              GitHub
            </a>
            <ThemeToggle />
          </div>
        </div>
        <InstallCommand />
      </header>

      <div className="grid items-start gap-6 md:grid-cols-2">
        <Example
          title="24-hour"
          description="The default format, with two rings of hours."
        >
          <ClockTimePicker defaultValue="14:30" aria-label="24-hour time" />
        </Example>
        <Example
          title="12-hour"
          description="One ring of hours and an AM/PM switch."
        >
          <ClockTimePicker
            format="12h"
            defaultValue="14:30"
            aria-label="12-hour time"
          />
        </Example>
        <Example
          title="Controlled"
          description="The value is always a 24-hour HH:mm string."
        >
          <ControlledExample />
        </Example>
        <Example
          title="Android style"
          description="OK and Cancel, typing, and 1–11 on the outer ring. Each option can be used alone."
        >
          <ClockTimePicker
            showActions
            showInputToggle
            outerHoursFlip
            defaultValue="13:55"
            aria-label="Android style time"
          />
        </Example>
        <Example
          title="Disabled"
          description="Blocks both typing and the clock."
        >
          <ClockTimePicker
            disabled
            defaultValue="09:00"
            aria-label="Disabled time"
          />
        </Example>
        <Example
          title="Form"
          description="Validated with react-hook-form and zod."
        >
          <FormExample />
        </Example>
      </div>

      <footer className="text-sm text-muted-foreground">
        Made by{" "}
        <a
          href={AUTHOR_URL}
          className="font-medium text-foreground underline underline-offset-4"
        >
          Leonardo Vasconcellos
        </a>
      </footer>
    </main>
  )
}

export default App
