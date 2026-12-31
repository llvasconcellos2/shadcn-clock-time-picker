import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest"

import { ClockTimePicker } from "@/registry/default/clock-time-picker/clock-time-picker"

const SIZE = 200

beforeAll(() => {
  Element.prototype.setPointerCapture = () => {}
  Element.prototype.getAnimations ??= () => []
})

afterEach(cleanup)

async function openClock() {
  await userEvent.click(screen.getByRole("button", { name: "Open clock" }))
  const face = await screen.findByRole("slider")
  face.getBoundingClientRect = () => new DOMRect(0, 0, SIZE, SIZE)
  return face
}

function pointAt(turn: number, radius: number) {
  const angle = turn * 2 * Math.PI
  return {
    clientX: SIZE / 2 + ((SIZE * radius) / 100) * Math.sin(angle),
    clientY: SIZE / 2 - ((SIZE * radius) / 100) * Math.cos(angle),
    button: 0,
    isPrimary: true,
    pointerId: 1,
  }
}

function pick(face: HTMLElement, turn: number, radius = 41) {
  fireEvent.pointerDown(face, pointAt(turn, radius))
  fireEvent.pointerUp(face, pointAt(turn, radius))
}

describe("typing", () => {
  it.each([
    ["9:05", "09:05"],
    ["930", "09:30"],
    ["2130", "21:30"],
    ["7", "07:00"],
    ["2:15 pm", "14:15"],
    ["12:00 AM", "00:00"],
    ["12 p.m.", "12:00"],
    ["08:45:00", "08:45"],
  ])("reads %s as %s", async (text, expected) => {
    const onChange = vi.fn()
    render(<ClockTimePicker onChange={onChange} />)
    await userEvent.type(screen.getByRole("textbox"), text)
    expect(onChange).not.toHaveBeenCalled()
    await userEvent.tab()
    expect(onChange.mock.calls).toEqual([[expected]])
    expect(screen.getByRole("textbox")).toHaveProperty("value", expected)
  })

  it.each(["24:00", "10:60", "13 pm", "abc"])(
    "restores the previous time after %s",
    async (text) => {
      const onChange = vi.fn()
      render(<ClockTimePicker defaultValue="10:20" onChange={onChange} />)
      const input = screen.getByRole("textbox")
      await userEvent.clear(input)
      await userEvent.type(input, text)
      await userEvent.tab()
      expect(onChange).not.toHaveBeenCalled()
      expect(input).toHaveProperty("value", "10:20")
    }
  )

  it("clears the value", async () => {
    const onChange = vi.fn()
    render(<ClockTimePicker defaultValue="10:20" onChange={onChange} />)
    await userEvent.clear(screen.getByRole("textbox"))
    await userEvent.tab()
    expect(onChange.mock.calls).toEqual([[""]])
  })

  it("commits before Enter submits the form", async () => {
    const submitted = vi.fn()
    render(
      <form
        onSubmit={(event) => {
          event.preventDefault()
          submitted(new FormData(event.currentTarget).get("time"))
        }}
      >
        <ClockTimePicker name="time" format="12h" />
      </form>
    )
    await userEvent.type(screen.getByRole("textbox"), "2:30 pm{Enter}")
    expect(submitted).toHaveBeenCalledWith("14:30")
  })
})

describe("clock face", () => {
  it.each([
    [0, 41, "00:00"],
    [1, 41, "13:00"],
    [11, 41, "23:00"],
    [0, 27, "12:00"],
    [1, 27, "01:00"],
    [11, 27, "11:00"],
  ])(
    "maps position %i at radius %i to %s",
    async (position, radius, expected) => {
      const onChange = vi.fn()
      render(<ClockTimePicker onChange={onChange} />)
      pick(await openClock(), position / 12, radius)
      expect(onChange).toHaveBeenLastCalledWith(expected)
    }
  )

  it.each([
    [0, 41, "00:00"],
    [1, 41, "01:00"],
    [11, 41, "11:00"],
    [0, 27, "12:00"],
    [1, 27, "13:00"],
    [11, 27, "23:00"],
  ])(
    "with 1-11 outside, maps position %i at radius %i to %s",
    async (position, radius, expected) => {
      const onChange = vi.fn()
      render(<ClockTimePicker outerHoursFlip onChange={onChange} />)
      const face = await openClock()
      fireEvent.pointerDown(face, pointAt(position / 12, radius))
      expect(onChange).toHaveBeenLastCalledWith(expected)
      const thumb = face.querySelector<HTMLElement>(
        "[data-slot=clock-time-picker-thumb]"
      )!
      const distance = Math.hypot(
        parseFloat(thumb.style.left) - 50,
        parseFloat(thumb.style.top) - 50
      )
      expect(distance).toBeCloseTo(radius)
      expect(thumb.textContent).toBe(
        position || radius === 27 ? String(Number(expected.slice(0, 2))) : "00"
      )
    }
  )

  it("moves from hours to minutes and accepts any minute", async () => {
    const onChange = vi.fn()
    render(<ClockTimePicker onChange={onChange} />)
    const face = await openClock()
    pick(face, 3 / 12)
    expect(face.getAttribute("aria-label")).toBe("Minutes")
    pick(face, 37 / 60)
    expect(onChange).toHaveBeenLastCalledWith("15:37")
  })

  it("follows a drag and ignores movement without a press", async () => {
    const onChange = vi.fn()
    render(<ClockTimePicker onChange={onChange} />)
    const face = await openClock()
    fireEvent.pointerMove(face, pointAt(2 / 12, 41))
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.pointerDown(face, pointAt(2 / 12, 41))
    fireEvent.pointerMove(face, pointAt(2 / 12, 27))
    fireEvent.pointerMove(face, pointAt(3 / 12, 27))
    expect(onChange.mock.calls).toEqual([["14:00"], ["02:00"], ["03:00"]])
    expect(face.getAttribute("aria-label")).toBe("Hours")
  })

  it("keeps the period in 12-hour mode", async () => {
    const onChange = vi.fn()
    render(
      <ClockTimePicker format="12h" defaultValue="14:30" onChange={onChange} />
    )
    const face = await openClock()
    pick(face, 0)
    expect(onChange).toHaveBeenLastCalledWith("12:30")
    await userEvent.click(screen.getByRole("button", { name: "AM" }))
    expect(onChange).toHaveBeenLastCalledWith("00:30")
    expect(screen.getByDisplayValue("12:30 AM")).toBeTruthy()
  })
})

describe("keyboard", () => {
  it("adjusts, advances and closes", async () => {
    const onChange = vi.fn()
    render(<ClockTimePicker defaultValue="23:59" onChange={onChange} />)
    const face = await openClock()
    expect(document.activeElement).toBe(face)
    await userEvent.keyboard("{ArrowUp}")
    expect(onChange).toHaveBeenLastCalledWith("00:59")
    await userEvent.keyboard("{Enter}{ArrowUp}")
    expect(onChange).toHaveBeenLastCalledWith("00:00")
    await userEvent.keyboard("{Enter}")
    await vi.waitFor(() => expect(screen.queryByRole("slider")).toBeNull())
  })

  it("closes on Escape", async () => {
    render(<ClockTimePicker />)
    await openClock()
    await userEvent.keyboard("{Escape}")
    await vi.waitFor(() => expect(screen.queryByRole("slider")).toBeNull())
  })
})

describe("showActions", () => {
  async function openAndPick(onChange: () => void) {
    render(
      <ClockTimePicker showActions defaultValue="10:20" onChange={onChange} />
    )
    const face = await openClock()
    pick(face, 3 / 12)
    pick(face, 37 / 60)
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByDisplayValue("10:20")).toBeTruthy()
  }

  it("applies the time once on OK", async () => {
    const onChange = vi.fn()
    await openAndPick(onChange)
    await userEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(onChange.mock.calls).toEqual([["15:37"]])
    await vi.waitFor(() => expect(screen.queryByRole("slider")).toBeNull())
  })

  it.each([
    [
      "Cancel",
      () => userEvent.click(screen.getByRole("button", { name: "Cancel" })),
    ],
    ["Escape", () => userEvent.keyboard("{Escape}")],
    ["an outside click", () => userEvent.click(document.body)],
  ])("discards the time on %s", async (_, dismiss) => {
    const onChange = vi.fn()
    await openAndPick(onChange)
    await dismiss()
    await vi.waitFor(() => expect(screen.queryByRole("slider")).toBeNull())
    expect(onChange).not.toHaveBeenCalled()
    await openClock()
    expect(screen.getByRole("button", { name: "Hours: 10" })).toBeTruthy()
  })
})

describe("showInputToggle", () => {
  async function openTyping() {
    await openClock()
    await userEvent.click(
      screen.getByRole("button", { name: "Switch to typing" })
    )
    expect(screen.queryByRole("slider")).toBeNull()
    expect(document.activeElement).toBe(screen.getByLabelText("Hours"))
  }

  it("moves to minutes and applies on Enter", async () => {
    const onChange = vi.fn()
    render(<ClockTimePicker showActions showInputToggle onChange={onChange} />)
    await openTyping()
    await userEvent.keyboard("13")
    expect(document.activeElement).toBe(screen.getByLabelText("Minutes"))
    await userEvent.keyboard("5{Enter}")
    expect(onChange.mock.calls).toEqual([["13:05"]])
  })

  it("replaces the minutes filled in after a single-digit hour", async () => {
    const onChange = vi.fn()
    render(<ClockTimePicker showInputToggle onChange={onChange} />)
    await openTyping()
    await userEvent.keyboard("9{Enter}45")
    expect(onChange.mock.calls).toEqual([["09:00"], ["09:45"]])
  })

  it("applies a single digit when OK is clicked", async () => {
    const onChange = vi.fn()
    render(
      <ClockTimePicker
        showActions
        showInputToggle
        defaultValue="10:20"
        onChange={onChange}
      />
    )
    await openTyping()
    await userEvent.keyboard("7")
    await userEvent.click(screen.getByRole("button", { name: "OK" }))
    expect(onChange.mock.calls).toEqual([["07:20"]])
  })

  it("rejects an hour that is out of range", async () => {
    const onChange = vi.fn()
    render(
      <ClockTimePicker
        showInputToggle
        defaultValue="10:20"
        onChange={onChange}
      />
    )
    await openTyping()
    await userEvent.keyboard("30")
    const hours = screen.getByLabelText("Hours")
    expect(hours.getAttribute("aria-invalid")).toBe("true")
    await userEvent.tab()
    expect(hours).toHaveProperty("value", "10")
    expect(onChange).not.toHaveBeenCalled()
  })

  it("keeps the period and returns to the clock", async () => {
    const onChange = vi.fn()
    render(
      <ClockTimePicker
        format="12h"
        showInputToggle
        defaultValue="14:30"
        onChange={onChange}
      />
    )
    await openTyping()
    await userEvent.keyboard("0945")
    expect(onChange).toHaveBeenLastCalledWith("21:45")
    await userEvent.click(
      screen.getByRole("button", { name: "Switch to clock" })
    )
    expect(document.activeElement).toBe(screen.getByRole("slider"))
  })
})

it("does not open when disabled", () => {
  render(<ClockTimePicker disabled />)
  expect(screen.getByRole("textbox")).toHaveProperty("disabled", true)
  expect(screen.getByRole("button", { name: "Open clock" })).toHaveProperty(
    "disabled",
    true
  )
})
