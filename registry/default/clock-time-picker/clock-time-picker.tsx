"use client"

import * as React from "react"
import { ClockIcon, KeyboardIcon } from "lucide-react"

import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

type ClockFormat = "24h" | "12h"
type ClockView = "hours" | "minutes"
type Period = "AM" | "PM"

interface Time {
  hours: number
  minutes: number
}

interface ClockTimePickerLabels {
  openClock: string
  dialog: string
  hours: string
  minutes: string
  period: string
  empty: string
  ok: string
  cancel: string
  showKeyboard: string
  showClock: string
}

interface ClockTimePickerProps extends Omit<
  React.ComponentProps<"input">,
  "value" | "defaultValue" | "onChange" | "type"
> {
  /** Selected time as 24-hour `HH:mm`, or an empty string when unset. */
  value?: string
  defaultValue?: string
  /** Receives 24-hour `HH:mm` in both formats, or an empty string when cleared. */
  onChange?: (value: string) => void
  /** Controls how the time is displayed. Does not affect `value`. */
  format?: ClockFormat
  /** Swaps the rings of the 24-hour clock, putting 1–11 outside and 13–23 inside. */
  outerHoursFlip?: boolean
  /** Shows Cancel and OK. Changes made in the clock only apply on OK. */
  showActions?: boolean
  /** Shows a button that switches between the clock and typing the time. */
  showInputToggle?: boolean
  /** Overrides for the button texts and accessible labels. */
  labels?: Partial<ClockTimePickerLabels>
}

const DEFAULT_LABELS: ClockTimePickerLabels = {
  openClock: "Open clock",
  dialog: "Choose a time",
  hours: "Hours",
  minutes: "Minutes",
  period: "AM or PM",
  empty: "Not set",
  ok: "OK",
  cancel: "Cancel",
  showKeyboard: "Switch to typing",
  showClock: "Switch to clock",
}

const OUTER_RADIUS = 41
const INNER_RADIUS = 27
const RING_BOUNDARY = (OUTER_RADIUS + INNER_RADIUS) / 2

const pad = (value: number) => String(value).padStart(2, "0")

const wrap = (value: number, size: number) => ((value % size) + size) % size

const getPeriod = (hours: number): Period => (hours < 12 ? "AM" : "PM")

const toHour12 = (hours: number) => hours % 12 || 12

const withPeriod = (hours: number, period: Period) =>
  (hours % 12) + (period === "PM" ? 12 : 0)

function parseTime(text: string): Time | null {
  const match =
    /^(\d{1,2})(?::?(\d{2})(?::\d{2}(?:\.\d+)?)?)?\s*(?:([ap])\.?m\.?)?$/i.exec(
      text.trim()
    )
  if (!match) return null

  const hours = Number(match[1])
  const minutes = Number(match[2] ?? 0)
  const period = match[3]?.toUpperCase()

  if (minutes > 59) return null
  if (!period) return hours > 23 ? null : { hours, minutes }
  if (hours < 1 || hours > 12) return null
  return { hours: withPeriod(hours, period === "P" ? "PM" : "AM"), minutes }
}

const toValue = ({ hours, minutes }: Time) => `${pad(hours)}:${pad(minutes)}`

function toDisplay(time: Time, format: ClockFormat) {
  if (format === "24h") return toValue(time)
  return `${pad(toHour12(time.hours))}:${pad(time.minutes)} ${getPeriod(time.hours)}`
}

function getPoint(turn: number, radius: number) {
  const angle = turn * 2 * Math.PI
  return {
    x: 50 + radius * Math.sin(angle),
    y: 50 - radius * Math.cos(angle),
  }
}

interface Mark {
  label: string
  turn: number
  radius: number
}

const HOUR_12_LABELS = Array.from({ length: 12 }, (_, i) => String(i || 12))

const createRing = (labels: string[], radius: number): Mark[] =>
  labels.map((label, i) => ({ label, turn: i / 12, radius }))

const isInnerHour = (hours: number, outerHoursFlip: boolean) =>
  hours === 12 || (hours !== 0 && (outerHoursFlip ? hours > 12 : hours < 12))

const createHour24Marks = (outerHoursFlip: boolean): Mark[] =>
  Array.from({ length: 24 }, (_, hours) => ({
    label: hours ? String(hours) : "00",
    turn: (hours % 12) / 12,
    radius: isInnerHour(hours, outerHoursFlip) ? INNER_RADIUS : OUTER_RADIUS,
  }))

const HOUR_12_MARKS = createRing(HOUR_12_LABELS, OUTER_RADIUS)
const HOUR_24_MARKS = createHour24Marks(false)
const HOUR_24_FLIPPED_MARKS = createHour24Marks(true)
const getHour24Marks = (outerHoursFlip: boolean) =>
  outerHoursFlip ? HOUR_24_FLIPPED_MARKS : HOUR_24_MARKS

const MINUTE_MARKS = createRing(
  Array.from({ length: 12 }, (_, i) => pad(i * 5)),
  OUTER_RADIUS
)

function getSelectedMark(
  time: Time,
  view: ClockView,
  format: ClockFormat,
  outerHoursFlip: boolean
): Mark {
  if (view === "minutes") {
    return {
      label: time.minutes % 5 === 0 ? pad(time.minutes) : "",
      turn: time.minutes / 60,
      radius: OUTER_RADIUS,
    }
  }

  const turn = (time.hours % 12) / 12
  if (format === "12h") {
    return { label: String(toHour12(time.hours)), turn, radius: OUTER_RADIUS }
  }

  return getHour24Marks(outerHoursFlip)[time.hours]
}

interface ClockFaceProps {
  time: Time | null
  view: ClockView
  format: ClockFormat
  outerHoursFlip: boolean
  period: Period
  labels: ClockTimePickerLabels
  onSelect: (value: number) => void
  onConfirm: () => void
  onRelease: () => void
}

function ClockFace({
  time,
  view,
  format,
  outerHoursFlip,
  period,
  labels,
  onSelect,
  onConfirm,
  onRelease,
}: ClockFaceProps) {
  const faceRef = React.useRef<HTMLDivElement>(null)
  const isDraggingRef = React.useRef(false)

  React.useEffect(() => {
    faceRef.current?.focus({ preventScroll: true })
  }, [])

  const isHours = view === "hours"
  const isHours12 = isHours && format === "12h"
  const marks = isHours
    ? isHours12
      ? HOUR_12_MARKS
      : getHour24Marks(outerHoursFlip)
    : MINUTE_MARKS
  const selected = time && getSelectedMark(time, view, format, outerHoursFlip)
  const tip = selected && getPoint(selected.turn, selected.radius)

  const min = isHours12 ? 1 : 0
  const max = isHours12 ? 12 : isHours ? 23 : 59
  const current = time && (isHours ? time.hours : time.minutes)
  const valueText =
    current === null
      ? labels.empty
      : isHours12
        ? `${toHour12(current)} ${getPeriod(current)}`
        : pad(current)

  function selectFromPointer(event: React.PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left - rect.width / 2
    const y = event.clientY - rect.top - rect.height / 2
    const turn = Math.atan2(x, -y) / (2 * Math.PI)

    if (!isHours) {
      onSelect(wrap(Math.round(turn * 60), 60))
      return
    }

    const position = wrap(Math.round(turn * 12), 12)
    if (isHours12) {
      onSelect(withPeriod(position, period))
      return
    }

    const isInner = (Math.hypot(x, y) / rect.width) * 100 < RING_BOUNDARY
    if (position === 0) onSelect(isInner ? 12 : 0)
    else if (isInnerHour(position, outerHoursFlip) === isInner)
      onSelect(position)
    else onSelect(position + 12)
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !event.isPrimary) return
    event.currentTarget.setPointerCapture(event.pointerId)
    isDraggingRef.current = true
    selectFromPointer(event)
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    if (isDraggingRef.current && event.isPrimary) selectFromPointer(event)
  }

  function handlePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (!isDraggingRef.current || !event.isPrimary) return
    isDraggingRef.current = false
    onRelease()
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const size = isHours ? 24 : 60
    const step = (delta: number) =>
      onSelect(current === null ? 0 : wrap(current + delta, size))

    switch (event.key) {
      case "ArrowUp":
      case "ArrowRight":
        step(1)
        break
      case "ArrowDown":
      case "ArrowLeft":
        step(-1)
        break
      case "PageUp":
        step(isHours ? 3 : 5)
        break
      case "PageDown":
        step(isHours ? -3 : -5)
        break
      case "Home":
        onSelect(isHours12 ? withPeriod(1, period) : 0)
        break
      case "End":
        onSelect(isHours12 ? withPeriod(12, period) : max)
        break
      case "Enter":
        onConfirm()
        break
      default:
        return
    }
    event.preventDefault()
  }

  return (
    <div
      ref={faceRef}
      role="slider"
      tabIndex={0}
      aria-label={isHours ? labels.hours : labels.minutes}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={
        current === null ? min : isHours12 ? toHour12(current) : current
      }
      aria-valuetext={valueText}
      data-slot="clock-time-picker-face"
      className="relative size-[clamp(11rem,var(--clock-available-size),14rem)] cursor-pointer touch-none rounded-full border border-border bg-background text-foreground outline-none select-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 pointer-coarse:size-[clamp(11rem,var(--clock-available-size),16rem)]"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        isDraggingRef.current = false
      }}
      onKeyDown={handleKeyDown}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {marks.map((mark) => {
          const { x, y } = getPoint(mark.turn, mark.radius)
          return (
            <span
              key={`${mark.radius}-${mark.label}`}
              className={cn(
                "absolute flex size-8 -translate-1/2 items-center justify-center tabular-nums",
                isHours && !isHours12 && mark.radius === OUTER_RADIUS
                  ? "text-xs text-muted-foreground"
                  : "text-sm"
              )}
              style={{ left: `${x}%`, top: `${y}%` }}
            >
              {mark.label}
            </span>
          )
        })}
        {selected && tip && (
          <>
            <svg viewBox="0 0 100 100" className="absolute inset-0 size-full">
              <line
                x1={50}
                y1={50}
                x2={tip.x}
                y2={tip.y}
                strokeWidth={0.75}
                className="stroke-primary"
              />
              <circle cx={50} cy={50} r={1.5} className="fill-primary" />
            </svg>
            <span
              data-slot="clock-time-picker-thumb"
              className="absolute flex size-8 -translate-1/2 items-center justify-center rounded-full bg-primary text-sm font-medium text-primary-foreground tabular-nums"
              style={{ left: `${tip.x}%`, top: `${tip.y}%` }}
            >
              {selected.label || (
                <span className="size-1 rounded-full bg-primary-foreground" />
              )}
            </span>
          </>
        )}
      </div>
    </div>
  )
}

interface SegmentInputProps extends Omit<
  React.ComponentProps<typeof Input>,
  "ref" | "value" | "onChange" | "onSelect"
> {
  ref: React.RefObject<HTMLInputElement | null>
  value: string
  min: number
  max: number
  onSelect: (value: number) => void
  onComplete?: () => void
  onEnter: (value: number | null) => void
}

function SegmentInput({
  ref,
  value,
  min,
  max,
  onSelect,
  onComplete,
  onEnter,
  ...props
}: SegmentInputProps) {
  const [draft, setDraft] = React.useState<string | null>(null)

  // Leaving one segment can fill in the other after it has received focus.
  React.useEffect(() => {
    if (draft === null && document.activeElement === ref.current) {
      ref.current?.select()
    }
  }, [draft, ref, value])

  function parse(text: string) {
    const number = Number(text)
    return text && number >= min && number <= max ? number : null
  }

  return (
    <Input
      {...props}
      ref={ref}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      placeholder="--"
      value={draft ?? value}
      aria-invalid={draft?.length === 2 && parse(draft) === null}
      className="h-14 w-20 text-center text-3xl font-semibold tabular-nums md:text-3xl"
      onFocus={(event) => event.target.select()}
      onChange={(event) => {
        const text = event.target.value.replace(/\D/g, "").slice(0, 2)
        const parsed = parse(text)
        setDraft(text)
        if (text.length < 2 || parsed === null) return
        onSelect(parsed)
        onComplete?.()
      }}
      onBlur={(event) => {
        const parsed = draft === null ? null : parse(event.target.value)
        setDraft(null)
        if (parsed !== null) onSelect(parsed)
      }}
      onKeyDown={(event) => {
        if (event.key !== "Enter") return
        event.preventDefault()
        onEnter(draft === null ? null : parse(draft))
      }}
    />
  )
}

interface ClockPanelProps {
  time: Time | null
  format: ClockFormat
  outerHoursFlip: boolean
  labels: ClockTimePickerLabels
  showActions: boolean
  showInputToggle: boolean
  onTimeChange: (time: Time) => void
  onClose: () => void
}

function ClockPanel({
  time: committedTime,
  format,
  outerHoursFlip,
  labels,
  showActions,
  showInputToggle,
  onTimeChange,
  onClose,
}: ClockPanelProps) {
  const [view, setView] = React.useState<ClockView>("hours")
  const [isTyping, setIsTyping] = React.useState(false)
  const [pendingTime, setPendingTime] = React.useState(committedTime)
  const hoursInputRef = React.useRef<HTMLInputElement>(null)
  const minutesInputRef = React.useRef<HTMLInputElement>(null)
  const inputId = React.useId()

  const time = showActions ? pendingTime : committedTime
  const period = getPeriod(time?.hours ?? 0)
  const isHours12 = format === "12h"

  const segments = {
    hours: time ? pad(isHours12 ? toHour12(time.hours) : time.hours) : "",
    minutes: time ? pad(time.minutes) : "",
  }

  function update(changes: Partial<Time>) {
    const nextTime = { hours: 0, minutes: 0, ...time, ...changes }
    if (showActions) setPendingTime(nextTime)
    else onTimeChange(nextTime)
    return nextTime
  }

  function confirm(nextTime = time) {
    if (showActions && nextTime) onTimeChange(nextTime)
    onClose()
  }

  const renderSegment = (segment: ClockView) => (
    <Button
      type="button"
      variant="ghost"
      aria-label={`${labels[segment]}: ${segments[segment] || labels.empty}`}
      aria-pressed={view === segment}
      className={cn(
        "h-10 px-2 text-3xl font-semibold tabular-nums",
        view === segment ? "bg-muted text-foreground" : "text-muted-foreground"
      )}
      onClick={() => setView(segment)}
    >
      {segments[segment] || "--"}
    </Button>
  )

  const separator = (
    <span aria-hidden className="text-3xl font-semibold text-muted-foreground">
      :
    </span>
  )

  const periodSwitch = isHours12 && (
    <div
      role="group"
      aria-label={labels.period}
      className="ml-2 flex flex-col gap-0.5"
    >
      {(["AM", "PM"] as const).map((option) => (
        <Button
          key={option}
          type="button"
          variant={period === option ? "default" : "ghost"}
          aria-pressed={period === option}
          className="h-6 px-2 text-xs"
          onClick={() =>
            update({ hours: withPeriod(time?.hours ?? 0, option) })
          }
        >
          {option}
        </Button>
      ))}
    </div>
  )

  return (
    <>
      {isTyping ? (
        <div className="flex items-start justify-center gap-2 p-4">
          <div className="flex flex-col gap-1">
            <SegmentInput
              id={`${inputId}-hours`}
              ref={hoursInputRef}
              autoFocus
              value={segments.hours}
              min={isHours12 ? 1 : 0}
              max={isHours12 ? 12 : 23}
              onSelect={(hours) =>
                update({ hours: isHours12 ? withPeriod(hours, period) : hours })
              }
              onComplete={() => minutesInputRef.current?.focus()}
              onEnter={() => minutesInputRef.current?.focus()}
            />
            <label
              htmlFor={`${inputId}-hours`}
              className="text-xs text-muted-foreground"
            >
              {labels.hours}
            </label>
          </div>
          <div className="flex h-14 items-center">{separator}</div>
          <div className="flex flex-col gap-1">
            <SegmentInput
              id={`${inputId}-minutes`}
              ref={minutesInputRef}
              value={segments.minutes}
              min={0}
              max={59}
              onSelect={(minutes) => update({ minutes })}
              onEnter={(minutes) =>
                confirm(minutes === null ? time : update({ minutes }))
              }
            />
            <label
              htmlFor={`${inputId}-minutes`}
              className="text-xs text-muted-foreground"
            >
              {labels.minutes}
            </label>
          </div>
          <div className="flex h-14 items-center empty:hidden">
            {periodSwitch}
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-center gap-1 border-b border-border p-2">
            {renderSegment("hours")}
            {separator}
            {renderSegment("minutes")}
            {periodSwitch}
          </div>
          <div className="flex justify-center bg-muted/50 p-3">
            <ClockFace
              time={time}
              view={view}
              format={format}
              outerHoursFlip={outerHoursFlip}
              period={period}
              labels={labels}
              onSelect={(selected) => update({ [view]: selected })}
              onRelease={() => setView("minutes")}
              onConfirm={() =>
                view === "hours" ? setView("minutes") : confirm()
              }
            />
          </div>
        </>
      )}
      {(showActions || showInputToggle) && (
        <div className="flex items-center gap-1 border-t border-border p-2">
          {showInputToggle && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={isTyping ? labels.showClock : labels.showKeyboard}
              onClick={() => setIsTyping(!isTyping)}
            >
              {isTyping ? <ClockIcon /> : <KeyboardIcon />}
            </Button>
          )}
          {showActions && (
            <div className="ml-auto flex gap-1">
              <Button type="button" variant="ghost" onClick={onClose}>
                {labels.cancel}
              </Button>
              <Button type="button" onClick={() => confirm()}>
                {labels.ok}
              </Button>
            </div>
          )}
        </div>
      )}
    </>
  )
}

function ClockTimePicker({
  value,
  defaultValue = "",
  onChange,
  format = "24h",
  outerHoursFlip = false,
  showActions = false,
  showInputToggle = false,
  labels: labelOverrides,
  disabled,
  readOnly,
  placeholder = format === "12h" ? "hh:mm AM" : "HH:mm",
  className,
  name,
  form,
  onBlur,
  onKeyDown,
  ...props
}: ClockTimePickerProps) {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const [internalValue, setInternalValue] = React.useState(defaultValue)
  const [draft, setDraft] = React.useState<string | null>(null)
  const [open, setOpen] = React.useState(false)
  const [alignOffset, setAlignOffset] = React.useState(0)

  const labels = { ...DEFAULT_LABELS, ...labelOverrides }
  const currentValue = value ?? internalValue
  const time = parseTime(currentValue)

  function commit(nextValue: string) {
    if (nextValue === currentValue) return
    setInternalValue(nextValue)
    onChange?.(nextValue)
  }

  function commitDraft() {
    if (draft === null) return
    setDraft(null)
    const parsed = parseTime(draft)
    if (parsed) commit(toValue(parsed))
    else if (!draft.trim()) commit("")
  }

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      const input = rootRef.current?.querySelector("input")
      setAlignOffset(-(input?.offsetWidth ?? 0))
    }
    setOpen(nextOpen)
  }

  return (
    <div
      ref={rootRef}
      data-slot="clock-time-picker"
      className={cn("flex w-36 items-center", className)}
    >
      <Input
        {...props}
        type="text"
        inputMode={format === "24h" ? "numeric" : "text"}
        autoComplete="off"
        form={form}
        disabled={disabled}
        readOnly={readOnly}
        placeholder={placeholder}
        value={draft ?? (time ? toDisplay(time, format) : "")}
        className="min-w-0 flex-1 rounded-r-none tabular-nums focus-visible:z-10"
        onChange={(event) => setDraft(event.target.value)}
        onBlur={(event) => {
          commitDraft()
          onBlur?.(event)
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter") commitDraft()
          onKeyDown?.(event)
        }}
      />
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger
          type="button"
          aria-label={labels.openClock}
          disabled={disabled || readOnly}
          className={cn(
            buttonVariants({ variant: "outline", size: "icon" }),
            "shrink-0 rounded-l-none border-l-0"
          )}
        >
          <ClockIcon />
        </PopoverTrigger>
        <PopoverContent
          align="start"
          alignOffset={alignOffset}
          aria-label={labels.dialog}
          className="w-auto gap-0 overflow-hidden p-0 [--clock-available-size:calc(var(--available-height,var(--radix-popover-content-available-height,100vh))-9rem)]"
        >
          <ClockPanel
            time={time}
            format={format}
            outerHoursFlip={outerHoursFlip}
            labels={labels}
            showActions={showActions}
            showInputToggle={showInputToggle}
            onTimeChange={(nextTime) => commit(toValue(nextTime))}
            onClose={() => setOpen(false)}
          />
        </PopoverContent>
      </Popover>
      {name && (
        <input
          type="hidden"
          name={name}
          form={form}
          value={time ? toValue(time) : ""}
          disabled={disabled}
        />
      )}
    </div>
  )
}

export { ClockTimePicker }
export type { ClockFormat, ClockTimePickerLabels, ClockTimePickerProps }
